# ADR-004: Deterministic Diagnostics (No Mandatory LLM)

## Status

Accepted

## Context

AI-assisted analysis can introduce hallucinations, non-determinism, and dependency on external APIs or paid models. TraceMind's core diagnostic capability must work without any LLM.

## Decision

Implement a fully deterministic diagnostic engine:
- Independent detectors that produce structured findings
- Each detector has defined triggering conditions and evidence requirements
- No invented findings or fabricated confidence values
- Confidence uses qualitative levels (LOW, MEDIUM, HIGH) with documented rules
- Optional local AI (Ollama) for explaining findings, disabled by default
- AI-generated explanations are clearly labeled and never overwrite deterministic results

## Consequences

### Positive
- Reproducible diagnoses (same trace → same findings)
- No API keys or paid services required
- Works offline
- Easy to test and validate
- Transparent reasoning (each finding has supporting evidence)

### Negative
- Cannot discover novel failure patterns not encoded in detectors
- Less nuanced than LLM-based analysis for complex cases
- Requires manual detector development for new failure modes

## Alternatives considered

- **LLM-only diagnostics**: Rejected — non-deterministic, requires API keys, not credible for forensics
- **LLM-first with deterministic fallback**: Rejected — undermines the core promise of deterministic analysis
- **Deterministic with optional LLM explanation**: Selected — best balance of reliability and usability