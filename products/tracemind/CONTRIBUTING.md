# Contributing to TraceMind

Thank you for considering contributing to TraceMind! We welcome contributions from the community.

## Getting Started

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Make your changes
4. Run tests: `make test`
5. Run lint: `make lint`
6. Commit and push: `git commit -m "feat: your feature" && git push`
7. Open a pull request

## Development Setup

```bash
make install
```

## Testing

```bash
make test
```

## Linting

```bash
make lint
make format
make typecheck
```

## Code Style

- Python: Follow PEP 8, use ruff for linting and formatting
- TypeScript: Follow the existing code style, use prettier for formatting
- All code must be typed (mypy strict for Python, strict TypeScript)

## License

By contributing, you agree that your contributions will be licensed under the Apache License 2.0.