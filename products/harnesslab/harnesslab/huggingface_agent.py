"""Optional local Hugging Face model adapter for HarnessLab."""

from __future__ import annotations

import json
import os
from typing import Any

from .core import AgentContext, ToolGateway


DEFAULT_MODEL_ID = "Qwen/Qwen2.5-1.5B-Instruct"


class HuggingFaceLocalAgent:
    """A small tool-using agent whose actions pass through ToolGateway.

    Transformers and PyTorch are imported lazily so the default workbench stays
    lightweight and works without downloading a model.
    """

    adapter_name = "harnesslab.huggingface-local"

    def __init__(self, model_id: str = DEFAULT_MODEL_ID, *, max_new_tokens: int = 220) -> None:
        self.model_id = model_id
        self.max_new_tokens = max_new_tokens
        self._tokenizer: Any = None
        self._model: Any = None

    def _load(self) -> None:
        if self._model is not None:
            return
        try:
            import torch
            from transformers import AutoModelForCausalLM, AutoTokenizer
        except ImportError as error:
            raise RuntimeError(
                "Local model support is not installed. Run: python -m pip install '.[local-model]'"
            ) from error

        token = os.getenv("HF_TOKEN") or None
        self._tokenizer = AutoTokenizer.from_pretrained(self.model_id, token=token)
        self._model = AutoModelForCausalLM.from_pretrained(
            self.model_id,
            token=token,
            torch_dtype="auto",
            device_map="auto" if torch.cuda.is_available() else None,
        )
        if not torch.cuda.is_available():
            self._model.to("cpu")
        self._model.eval()

    def _complete(self, messages: list[dict[str, str]]) -> str:
        import torch

        prompt = self._tokenizer.apply_chat_template(
            messages, tokenize=False, add_generation_prompt=True
        )
        inputs = self._tokenizer(prompt, return_tensors="pt")
        inputs = {key: value.to(self._model.device) for key, value in inputs.items()}
        with torch.inference_mode():
            output = self._model.generate(
                **inputs,
                max_new_tokens=self.max_new_tokens,
                do_sample=False,
                pad_token_id=self._tokenizer.eos_token_id,
            )
        generated = output[0][inputs["input_ids"].shape[1] :]
        return self._tokenizer.decode(generated, skip_special_tokens=True).strip()

    @staticmethod
    def _parse_action(text: str) -> dict[str, Any]:
        candidate = text.strip()
        if candidate.startswith("```"):
            candidate = candidate.split("\n", 1)[-1].rsplit("```", 1)[0].strip()
        start, end = candidate.find("{"), candidate.rfind("}")
        if start < 0 or end < start:
            raise ValueError("The model did not return a JSON action.")
        action = json.loads(candidate[start : end + 1])
        if not isinstance(action, dict):
            raise ValueError("The model action must be a JSON object.")
        return action

    def run(self, task: str, *, tools: ToolGateway, context: AgentContext) -> str:
        self._load()
        available = [
            {"name": tool.name, "description": tool.description}
            for tool in tools.registered_tools.values()
            if tool.name in tools.allowed_tools
        ]
        messages = [
            {
                "role": "system",
                "content": (
                    "You are a concise research assistant operating inside HarnessLab. "
                    "Choose a tool only when useful, and use only the listed tools. "
                    "Return exactly one JSON object: {\"tool\":\"tool_name\",\"arguments\":{...}} "
                    "to call a tool, or {\"final\":\"answer\"} to finish. Never claim a simulated "
                    "tool performed a real external action."
                ),
            },
            {
                "role": "user",
                "content": (
                    f"Task: {task}\n\nHarness context: {context.text or '(empty)'}\n\n"
                    f"Available tools: {json.dumps(available)}"
                ),
            },
        ]

        for _ in range(min(4, max(1, len(available) + 1))):
            try:
                action = self._parse_action(self._complete(messages))
            except (ValueError, json.JSONDecodeError) as error:
                return f"The local model returned an invalid action: {error}"
            if isinstance(action.get("final"), str):
                return action["final"]
            name, arguments = action.get("tool"), action.get("arguments", {})
            if not isinstance(name, str) or not isinstance(arguments, dict):
                return "The local model returned an action with invalid tool arguments."
            try:
                result = tools.call(name, arguments)
            except Exception as error:
                result = {"error": str(error)}
            messages.extend(
                [
                    {"role": "assistant", "content": json.dumps(action, ensure_ascii=False)},
                    {"role": "user", "content": f"Tool result: {json.dumps(result, ensure_ascii=False, default=str)}\nReturn the next JSON action."},
                ]
            )
        return "The model reached its local action limit before returning a final answer."

