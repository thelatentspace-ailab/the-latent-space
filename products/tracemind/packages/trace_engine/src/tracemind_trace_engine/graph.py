"""Execution graph reconstruction: rebuilds parent-child span hierarchies."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from tracemind_core.models.span import Span


@dataclass(frozen=True)
class GraphNode:
    """A node in the execution graph representing a span."""

    span: Span
    depth: int = 0
    children: list[str] = field(default_factory=list)  # span_ids


@dataclass(frozen=True)
class GraphEdge:
    """A directed edge from parent span to child span."""

    parent_span_id: str
    child_span_id: str


@dataclass(frozen=True)
class ExecutionGraph:
    """Reconstructed execution graph for a trace."""

    trace_id: str
    nodes: dict[str, GraphNode]  # span_id -> GraphNode
    edges: list[GraphEdge]
    root_span_ids: list[str]
    orphan_span_ids: list[str]
    warnings: list[str]

    def get_span(self, span_id: str) -> GraphNode | None:
        """Get a graph node by span ID."""
        return self.nodes.get(span_id)

    def get_children(self, span_id: str) -> list[GraphNode]:
        """Get child nodes of a span."""
        node = self.nodes.get(span_id)
        if node is None:
            return []
        return [self.nodes[cid] for cid in node.children if cid in self.nodes]

    def get_ancestors(self, span_id: str) -> list[GraphNode]:
        """Get all ancestor nodes of a span (parent, grandparent, ...)."""
        ancestors: list[GraphNode] = []
        current_id = span_id
        visited: set[str] = set()
        while current_id:
            node = self.nodes.get(current_id)
            if node is None or current_id in visited:
                break
            visited.add(current_id)
            # Find parent via edges
            parent_id = None
            for edge in self.edges:
                if edge.child_span_id == current_id:
                    parent_id = edge.parent_span_id
                    break
            if parent_id:
                parent_node = self.nodes.get(parent_id)
                if parent_node:
                    ancestors.append(parent_node)
                current_id = parent_id
            else:
                break
        return ancestors

    def get_descendants(self, span_id: str) -> list[GraphNode]:
        """Get all descendant nodes of a span (children, grandchildren, ...)."""
        descendants: list[GraphNode] = []
        queue = list(self.get_children(span_id))
        visited: set[str] = {span_id}
        while queue:
            node = queue.pop(0)
            if node.span.span_id in visited:
                continue
            visited.add(node.span.span_id)
            descendants.append(node)
            queue.extend(self.get_children(node.span.span_id))
        return descendants

    def get_timeline(self) -> list[GraphNode]:
        """Get all nodes sorted by start time."""
        return sorted(self.nodes.values(), key=lambda n: n.span.start_time)

    def get_critical_path(self) -> list[GraphNode]:
        """Estimate the critical path (longest duration chain from root to leaf).

        This is a heuristic based on span durations. Returns an empty list
        if no root spans exist.
        """
        if not self.root_span_ids:
            return []

        best_path: list[GraphNode] = []

        def dfs(node: GraphNode, path: list[GraphNode]) -> None:
            nonlocal best_path
            current_path = path + [node]
            children = self.get_children(node.span.span_id)
            if not children:
                # Leaf node - compare total duration
                current_duration = sum(n.span.duration_ms or 0 for n in current_path)
                best_duration = sum(n.span.duration_ms or 0 for n in best_path)
                if current_duration > best_duration:
                    best_path = current_path
                return
            for child in children:
                dfs(child, current_path)

        for root_id in self.root_span_ids:
            root = self.nodes.get(root_id)
            if root:
                dfs(root, [])

        return best_path

    def to_dict(self) -> dict[str, Any]:
        """Convert the graph to a dictionary for API serialization."""
        return {
            "trace_id": self.trace_id,
            "root_span_ids": self.root_span_ids,
            "orphan_span_ids": self.orphan_span_ids,
            "warnings": self.warnings,
            "node_count": len(self.nodes),
            "edge_count": len(self.edges),
            "nodes": {
                sid: {
                    "span_id": n.span.span_id,
                    "trace_id": n.span.trace_id,
                    "parent_span_id": n.span.parent_span_id,
                    "name": n.span.name,
                    "kind": n.span.kind,
                    "start_time": n.span.start_time.isoformat() if n.span.start_time else None,
                    "end_time": n.span.end_time.isoformat() if n.span.end_time else None,
                    "duration_ms": n.span.duration_ms,
                    "status": n.span.status,
                    "depth": n.depth,
                    "children": n.children,
                    "has_error": n.span.has_error,
                    "is_ai_span": n.span.is_ai_span(),
                }
                for sid, n in self.nodes.items()
            },
        }


class GraphReconstructor:
    """Reconstructs an execution graph from a list of spans."""

    def reconstruct(self, trace_id: str, spans: list[Span]) -> ExecutionGraph:
        """Build an execution graph from spans.

        Handles:
        - Parent-child relationships
        - Root span detection
        - Orphan span detection (missing parents)
        - Circular relationship detection
        - Depth calculation

        Returns an ExecutionGraph with warnings for any integrity issues.
        """
        warnings: list[str] = []
        span_map: dict[str, Span] = {s.span_id: s for s in spans}
        all_span_ids = set(span_map.keys())

        # Build edges and detect issues
        edges: list[GraphEdge] = []
        children_map: dict[str, list[str]] = {sid: [] for sid in all_span_ids}
        parent_of: dict[str, str] = {}  # child -> parent
        cycle_detected = False

        for span in spans:
            if span.parent_span_id:
                if span.parent_span_id not in all_span_ids:
                    warnings.append(
                        f"Span {span.span_id_short} references missing parent {span.parent_span_id[:16] if span.parent_span_id else 'unknown'}"
                    )
                    continue
                edge = GraphEdge(parent_span_id=span.parent_span_id, child_span_id=span.span_id)
                edges.append(edge)
                children_map[span.parent_span_id].append(span.span_id)
                parent_of[span.span_id] = span.parent_span_id

        # Detect cycles using DFS
        white, gray, black = 0, 1, 2
        color: dict[str, int] = dict.fromkeys(all_span_ids, white)

        def dfs_cycle(node_id: str) -> bool:
            nonlocal cycle_detected
            color[node_id] = gray
            for child_id in children_map.get(node_id, []):
                if color[child_id] == gray:
                    cycle_detected = True
                    warnings.append(
                        f"Cycle detected involving span {child_id[:16] if child_id else 'unknown'}"
                    )
                    return True
                if color[child_id] == white:
                    if dfs_cycle(child_id):
                        return True
            color[node_id] = black
            return False

        for sid in all_span_ids:
            if color[sid] == white:
                dfs_cycle(sid)

        # Find roots (spans with no parent, or whose parent is missing)
        root_span_ids: list[str] = []
        orphan_span_ids: list[str] = []

        for span in spans:
            if span.parent_span_id is None:
                root_span_ids.append(span.span_id)
            elif span.parent_span_id not in all_span_ids:
                # Parent missing - treat as root for graph purposes but flag as orphan
                orphan_span_ids.append(span.span_id)
                root_span_ids.append(span.span_id)

        # If no roots found but spans exist, treat all as roots
        if not root_span_ids and spans:
            warnings.append("No root spans detected; treating all spans as roots")
            root_span_ids = [s.span_id for s in spans]

        # Calculate depths
        depth_map: dict[str, int] = {}

        def calc_depth(sid: str, visited: set[str] | None = None) -> int:
            if visited is None:
                visited = set()
            if sid in depth_map:
                return depth_map[sid]
            if sid in visited:
                return 0  # cycle, break
            visited.add(sid)
            parent_id = parent_of.get(sid)
            if parent_id and parent_id in span_map:
                depth_map[sid] = calc_depth(parent_id, visited) + 1
            else:
                depth_map[sid] = 0
            return depth_map[sid]

        for sid in all_span_ids:
            calc_depth(sid)

        # Build nodes
        nodes: dict[str, GraphNode] = {}
        for span in spans:
            nodes[span.span_id] = GraphNode(
                span=span,
                depth=depth_map.get(span.span_id, 0),
                children=children_map.get(span.span_id, []),
            )

        if cycle_detected:
            warnings.append("Execution graph contains cycles; hierarchy may be incomplete")

        return ExecutionGraph(
            trace_id=trace_id,
            nodes=nodes,
            edges=edges,
            root_span_ids=root_span_ids,
            orphan_span_ids=orphan_span_ids,
            warnings=warnings,
        )
