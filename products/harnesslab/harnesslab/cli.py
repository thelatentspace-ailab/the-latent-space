"""Validate and run HarnessLab configurations from the command line."""

from __future__ import annotations

import argparse
from pathlib import Path

from .core import HarnessConfig, HarnessRunner
from .demo import DemoResearchAgent, build_demo_tools
from .profiles import make_profile


def main() -> None:
    parser = argparse.ArgumentParser(prog="harnesslab", description="Validate and run local agent harness configurations.")
    subparsers = parser.add_subparsers(dest="command", required=True)
    validate = subparsers.add_parser("validate", help="Validate a harness YAML file")
    validate.add_argument("config", type=Path)
    demo = subparsers.add_parser("demo", help="Run the offline example agent")
    demo.add_argument("--config", type=Path)
    demo.add_argument("--profile", default="safe-default")
    demo.add_argument("--task", default="Research agent harness design patterns")
    args = parser.parse_args()

    if args.command == "validate":
        config = HarnessConfig.from_yaml(args.config.read_text(encoding="utf-8"))
        print(f"Valid configuration · profile={config.profile} · max_steps={config.max_steps}")
        return

    config = HarnessConfig.from_yaml(args.config.read_text(encoding="utf-8")) if args.config else make_profile(args.profile)
    approved = lambda _tool, _args: False
    result = HarnessRunner(config).run(args.task, DemoResearchAgent(), build_demo_tools(), approve=approved)
    print(result.output)
    print(f"\nstatus={result.status} · tool_calls={result.metrics['tool_calls']} · retries={result.metrics['retries']} · elapsed={result.metrics['elapsed_ms']}ms")


if __name__ == "__main__":
    main()
