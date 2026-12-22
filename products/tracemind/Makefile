.PHONY: install dev test lint format typecheck benchmark build clean

PYTHON ?= uv
NPM ?= npm

install:
	@$(PYTHON) sync --all-extras
	@cd apps/web && $(NPM) install

dev:
	@$(PYTHON) run apps/api/src/tracemind_api/main.py

test:
	@$(PYTHON) run pytest tests/ packages/ apps/api/tests apps/web/tests -v

lint:
	@$(PYTHON) run ruff check packages/ apps/ sdk/ tests/ scripts/

format:
	@$(PYTHON) run ruff format packages/ apps/ sdk/ tests/ scripts/

typecheck:
	@$(PYTHON) run mypy packages/ apps/ sdk/

benchmark:
	@$(PYTHON) run python scripts/benchmark.py

build:
	@cd apps/web && $(NPM) run build
	@$(PYTHON) run -m build apps/api

clean:
	@rm -rf .venv dist build *.egg-info apps/web/dist apps/web/node_modules
	@find . -type d -name __pycache__ -exec rm -rf {} + 2>/dev/null || true
