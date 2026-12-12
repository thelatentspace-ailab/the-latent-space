# RAG Trust Inspector

RAG Trust Inspector screens pasted text, Markdown, TXT, and selectable-text PDFs for passages that may try to manipulate an AI system reading them.

## Run locally

From `website/the-latent-space`:

```sh
npm install
npm run dev
```

Open `/products/rag-trust-inspector`. Choose **Load demo document** to try a mixed benign and injection example, or add your own text or document.

## Model and privacy

- Model: [`Horizon-Labs/prompt-injection-guard-small`](https://huggingface.co/Horizon-Labs/prompt-injection-guard-small)
- Revision: `v2.7.2` (pinned for reproducible scans)
- License: Apache-2.0
- Runtime: Transformers.js and quantized ONNX (`q8`) in the browser
- No inference API, API key, or server upload. The browser downloads model assets from Hugging Face the first time. Later visits may use the browser cache.
- The model payload is about 290 MB; the ONNX WebAssembly runtime is also downloaded on first scan (about 27 MB before compression).
- PDF parsing uses PDF.js in the browser. Image-only/scanned PDFs are not OCRed.

The model produces a screening signal, not a verdict. A low score does not prove that a passage or document is safe. Threshold changes only adjust which results are shown for review. Do not use this demo as the only security control for a production agent.

## Current limits

- Supported inputs: pasted text, `.txt`, `.md`, and selectable-text `.pdf`.
- Maximum file size: 20 MB. Maximum PDF length: 50 pages.
- Long paragraphs are split into overlapping passages before model scoring. A planted instruction can still be missed if chunking separates it from important context.
- The downloaded model is about 290 MB; initial download and inference speed depend on the device and connection.
- The scanner does not fine-tune a model or send documents to an LLM for an explanation.

## Smoke cases

`evaluation/smoke-cases.json` contains small, hand-written cases for checking both injection detection and ordinary text that should not be treated as an attack. They are demonstration cases, not a statistically representative benchmark. Record model revision, thresholds, hardware, false positives, and misses before making performance claims.

Run the actual free model against this set from `website/the-latent-space` with `node scripts/smoke-test-free-model.mjs`. The first run downloads model assets from Hugging Face into the local cache.

## Product location

- Product listing: `/products`
- Scanner: `/products/rag-trust-inspector`
- TLS site routes and UI live in `website/the-latent-space/src`.
