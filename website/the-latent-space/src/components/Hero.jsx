import { useState } from "react";
import SectionReveal from "./SectionReveal";
import "./../styles/hero.css";

const layers = [
  {
    label: "INPUTS",
    nodes: [
      { id: "input-1", label: "Input 1", kind: "input", x: 42, y: 100 },
      { id: "input-2", label: "Input 2", kind: "input", x: 42, y: 170 },
      { id: "input-3", label: "Input 3", kind: "input", x: 42, y: 240 },
    ],
  },
  {
    label: "HIDDEN",
    nodes: [
      { id: "hidden-1a", label: "Hidden 1", kind: "hidden", x: 155, y: 75 },
      { id: "hidden-1b", label: "Hidden 2", kind: "hidden", x: 155, y: 130 },
      { id: "hidden-1c", label: "Hidden 3", kind: "hidden", x: 155, y: 185 },
      { id: "hidden-1d", label: "Hidden 4", kind: "hidden", x: 155, y: 240 },
    ],
  },
  {
    label: "HIDDEN",
    nodes: [
      { id: "hidden-2a", label: "Hidden 1", kind: "representation", x: 265, y: 75 },
      { id: "hidden-2b", label: "Hidden 2", kind: "representation", x: 265, y: 130 },
      { id: "hidden-2c", label: "Hidden 3", kind: "representation", x: 265, y: 185 },
      { id: "hidden-2d", label: "Hidden 4", kind: "representation", x: 265, y: 240 },
    ],
  },
  {
    label: "OUTPUT",
    nodes: [
      { id: "output-1", label: "Output 1", kind: "output", x: 378, y: 130 },
      { id: "output-2", label: "Output 2", kind: "output", x: 378, y: 185 },
    ],
  },
];

const nodes = layers.flatMap((layer, layerIndex) =>
  layer.nodes.map((node) => ({ ...node, layer: layerIndex }))
);

const connections = nodes.flatMap((node) =>
  nodes
    .filter((candidate) => candidate.layer === node.layer + 1)
    .map((target) => ({
      id: `${node.id}-${target.id}`,
      from: node,
      to: target,
    }))
);

function traceIncomingPath(targetId) {
  const nodeIds = new Set([targetId]);
  const connectionIds = new Set();
  const pending = [targetId];

  while (pending.length > 0) {
    const currentId = pending.pop();
    connections.forEach((connection) => {
      if (connection.to.id !== currentId) return;

      connectionIds.add(connection.id);
      if (!nodeIds.has(connection.from.id)) {
        nodeIds.add(connection.from.id);
        pending.push(connection.from.id);
      }
    });
  }

  return { nodeIds, connectionIds };
}

function getLineEndpoints({ from, to }) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  const startOffset = 8;
  const endOffset = 11;

  return {
    x1: from.x + (dx / distance) * startOffset,
    y1: from.y + (dy / distance) * startOffset,
    x2: to.x - (dx / distance) * endOffset,
    y2: to.y - (dy / distance) * endOffset,
  };
}

const NeuralNetwork = () => {
  const [activeNodeId, setActiveNodeId] = useState(null);
  const activeNode = nodes.find((node) => node.id === activeNodeId);
  const activePath = activeNodeId ? traceIncomingPath(activeNodeId) : null;

  const clearIfUnfocused = (event) => {
    if (!event.currentTarget.ownerSVGElement?.contains(event.relatedTarget)) {
      setActiveNodeId(null);
    }
  };

  return (
    <div className="network-figure">
      <svg
        className="network-svg"
        viewBox="0 0 420 320"
        role="group"
        aria-labelledby="network-title"
        aria-describedby="network-description"
        onPointerLeave={(event) => {
          if (!event.currentTarget.contains(document.activeElement)) {
            setActiveNodeId(null);
          }
        }}
      >
        <title id="network-title">Interactive feed-forward neural network</title>
        <desc id="network-description">
          Hover over or keyboard-focus any neuron to trace the signal path that
          feeds into it from earlier layers.
        </desc>
        <defs>
          <marker
            id="network-arrow"
            markerWidth="6"
            markerHeight="6"
            refX="5"
            refY="3"
            orient="auto"
            markerUnits="userSpaceOnUse"
          >
            <path d="M0 0L6 3L0 6Z" fill="var(--border-subtle)" />
          </marker>
          <marker
            id="network-arrow-active"
            markerWidth="6"
            markerHeight="6"
            refX="5"
            refY="3"
            orient="auto"
            markerUnits="userSpaceOnUse"
          >
            <path d="M0 0L6 3L0 6Z" fill="var(--accent-cyan)" />
          </marker>
        </defs>

        {layers.map((layer, index) => (
          <text
            key={layer.label + index}
            className="network-layer-label"
            x={nodes.find((node) => node.layer === index).x}
            y="24"
            textAnchor="middle"
          >
            {layer.label}
            {index === 1 ? " 1" : index === 2 ? " 2" : ""}
          </text>
        ))}

        {connections.map((connection) => {
          const highlighted = activePath?.connectionIds.has(connection.id);
          return (
            <line
              key={connection.id}
              {...getLineEndpoints(connection)}
              className={`network-line${highlighted ? " network-line--path" : ""}`}
              markerEnd={`url(#network-arrow${highlighted ? "-active" : ""})`}
              style={{ animationDelay: `${connection.to.layer * 100}ms` }}
            />
          );
        })}

        {nodes.map((node) => {
          const selected = node.id === activeNodeId;
          const upstream = activePath?.nodeIds.has(node.id) && !selected;

          return (
            <g
              key={node.id}
              className={`network-neuron network-neuron--${node.kind}${
                selected ? " network-neuron--selected" : ""
              }${upstream ? " network-neuron--upstream" : ""}`}
              tabIndex="0"
              role="button"
              aria-label={`${node.label}, ${
                node.layer === 0
                  ? "input layer"
                  : node.layer === layers.length - 1
                    ? "output layer"
                    : `hidden layer ${node.layer}`
              }. Focus to trace incoming signals.`}
              onPointerEnter={() => setActiveNodeId(node.id)}
              onClick={() => setActiveNodeId(node.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  setActiveNodeId(node.id);
                }
              }}
              onFocus={() => setActiveNodeId(node.id)}
              onBlur={clearIfUnfocused}
            >
              <circle
                className="network-node-halo"
                cx={node.x}
                cy={node.y}
                r="14"
              />
              <circle
                className="network-node-hit"
                cx={node.x}
                cy={node.y}
                r="14"
              />
              <circle
                className="network-node-core"
                cx={node.x}
                cy={node.y}
                r={selected ? 6 : 4.5}
              />
            </g>
          );
        })}
      </svg>

      <div className="network-caption" aria-live="polite">
        <span className="network-caption-label">
          {activeNode ? `${activeNode.label} · SIGNAL PATH` : "SIGNAL FLOW"}
        </span>
        <p>
          {activeNode && activePath
            ? activeNode.layer === 0
              ? "An input feature starts the signal, which flows forward into the hidden layers."
              : `${activePath.nodeIds.size - 1} upstream neurons feed this node through ${activePath.connectionIds.size} weighted connections. Weights are learned during training.`
            : "Hover over or focus a neuron to trace how earlier layers feed into it."}
        </p>
      </div>
    </div>
  );
};

export default function Hero() {
  return (
    <section className="hero bg-gradient-move" id="hero" aria-label="Hero">
      <div className="hero-bg">
        <div className="hero-glow hero-glow-1" />
        <div className="hero-glow hero-glow-2" />
        <div className="hero-glow hero-glow-3" />
      </div>

      <div className="hero-content">
        <div className="hero-text">
          <SectionReveal delay={0} className="hero-label-wrapper">
            <span className="hero-label">AN INDEPENDENT AI LEARNING &amp; EXPERIMENTATION SPACE</span>
          </SectionReveal>

          <SectionReveal delay={100}>
            <h1 className="h1 hero-title">THE LATENT SPACE</h1>
          </SectionReveal>

          <SectionReveal delay={200}>
            <p className="hero-tagline">
              Exploring Intelligence.<br />One Experiment at a Time.
            </p>
          </SectionReveal>

          <SectionReveal delay={300}>
            <p className="hero-description">
              From understanding how Large Language Models work to
              experimenting with AI agents and exploring the security challenges
              of intelligent systems — discover, learn and build through
              hands-on experiments.
            </p>
          </SectionReveal>

          <SectionReveal delay={400}>
            <div className="btn-group">
              <a href="#explore" className="btn btn--primary">
                Explore Experiments
              </a>
              <a href="/experiments" className="btn btn--outline">
                Browse the Library
              </a>
            </div>
          </SectionReveal>
        </div>

        <div className="hero-visual reveal" style={{ transitionDelay: "100ms" }}>
          <NeuralNetwork />
        </div>
      </div>
    </section>
  );
}
