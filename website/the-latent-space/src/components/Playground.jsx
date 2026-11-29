import SectionReveal from "./SectionReveal";
import { useState, useCallback } from "react";
import "./../styles/playground.css";

const TOKEN_COLORS = ["#5685FF", "#A78BFA", "#55D6E8", "#E8EDF5"];

// Simple BPE-style demonstration tokenizer (labelled as a demo)
const demoTokenize = (text) => {
  if (!text.trim()) return [];
  const commonTokens = [
    "ing", "ed", "tion", "ment", "ness", "able", "ible", "ly", "er", "est",
    "pre", "re", "un", "dis", "over", "under", "out", "up", "down",
  ];
  const tokens = [];
  let i = 0;
  const lower = text.toLowerCase();
  while (i < text.length) {
    // Skip whitespace as its own token
    if (/\s/.test(text[i])) {
      tokens.push({ text: text[i], index: tokens.length });
      i++;
      continue;
    }
    let matched = false;
    for (const t of commonTokens) {
      if (lower.slice(i, i + t.length) === t && text.slice(i, i + t.length).toLowerCase() === t) {
        tokens.push({ text: text.slice(i, i + t.length), index: tokens.length });
        i += t.length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      tokens.push({ text: text[i], index: tokens.length });
      i++;
    }
  }
  return tokens;
};

const TEMP_EXAMPLES = [
  { temp: 0.2, label: "Low", text: "The capital of France is Paris." },
  { temp: 0.7, label: "Balanced", text: "Paris, the capital of France, is known for its art and history." },
  { temp: 1.4, label: "High", text: "France dreams in paint; Paris hums, a capital of whispered streets." },
];

const PRECOMPUTED_VECTORS = {
  "hello world": [0.72, -0.14, 0.58, 0.33, -0.09, 0.41, 0.12, -0.27],
  "greetings earth": [0.68, -0.11, 0.55, 0.30, -0.07, 0.39, 0.10, -0.24],
  "goodbye moon": [-0.41, 0.63, -0.22, -0.18, 0.55, -0.31, 0.08, 0.44],
  "farewell lunar": [-0.38, 0.60, -0.20, -0.15, 0.52, -0.28, 0.06, 0.41],
  "machine learning": [0.12, 0.81, -0.33, 0.44, -0.11, 0.67, -0.29, 0.15],
  "deep learning": [0.10, 0.78, -0.31, 0.41, -0.09, 0.64, -0.27, 0.13],
};

const cosineSimilarity = (a, b) => {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
};

export default function Playground() {
  const [tokens, setTokens] = useState([]);
  const [inputText, setInputText] = useState("The latent space is vast.");
  const [temperature, setTemperature] = useState(0.7);
  const [sentenceA, setSentenceA] = useState("hello world");
  const [sentenceB, setSentenceB] = useState("greetings earth");

  const handleTokenize = useCallback(() => {
    setTokens(demoTokenize(inputText));
  }, [inputText]);

  const vecA = PRECOMPUTED_VECTORS[sentenceA.toLowerCase()] || [0, 0, 0, 0, 0, 0, 0, 0];
  const vecB = PRECOMPUTED_VECTORS[sentenceB.toLowerCase()] || [0, 0, 0, 0, 0, 0, 0, 0];
  const similarity = cosineSimilarity(vecA, vecB);

  return (
    <section className="section playground" id="playground" aria-label="Interactive playground">
      <div className="container">
        <SectionReveal className="section-header reveal-stagger">
          <span className="section-label">LEARN BY EXPERIMENTING</span>
          <h2 className="section-heading">Small experiments. Big ideas.</h2>
          <p className="section-description">
            Interactive demonstrations that explain core AI concepts. All
            examples run in your browser and are labelled as simulations where
            no live model is involved.
          </p>
        </SectionReveal>

        <div className="playground-grid reveal-stagger">
          {/* Experiment 001: Tokenization */}
          <div className="playground-card card reveal">
            <div className="playground-header">
              <span className="playground-experiment-id">EXPERIMENT 001</span>
              <h3 className="playground-title">Tokenization Playground</h3>
              <p className="playground-note">Demonstration — simplified tokeniser, not a production LLM tokenizer.</p>
            </div>
            <div className="playground-body">
              <textarea
                className="token-input"
                rows={3}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Enter text to tokenize…"
              />
              <button className="btn btn--primary btn--sm" onClick={handleTokenize}>
                Tokenize
              </button>
              <div className="token-grid">
                {tokens.map((t) => (
                  <span key={t.index} className="token" style={{ borderColor: TOKEN_COLORS[t.index % TOKEN_COLORS.length] }}>
                    <span className="token-index">{t.index}</span>
                    {t.text === " " ? "␣" : t.text === "\n" ? "⏎" : t.text}
                  </span>
                ))}
              </div>
              {tokens.length > 0 && (
                <div className="token-count">
                  <span>Token count <span className="value">{tokens.length}</span></span>
                  <span>Character count <span className="value">{inputText.length}</span></span>
                </div>
              )}
              <p className="explanation">
                Large language models do not read characters or words directly.
                Text is first split into tokens — subword units that are then
                converted into numerical vectors. This is a simplified
                demonstration of that process.
              </p>
            </div>
          </div>

          {/* Experiment 002: Temperature */}
          <div className="playground-card card reveal">
            <div className="playground-header">
              <span className="playground-experiment-id">EXPERIMENT 002</span>
              <h3 className="playground-title">Temperature Playground</h3>
              <p className="playground-note">Simulated outputs — no live model inference.</p>
            </div>
            <div className="playground-body">
              <p className="explanation">
                Temperature controls randomness in token sampling. Low
                temperature makes output focused and deterministic; high
                temperature makes it more creative and varied.
              </p>
              <div className="slider-row">
                <label className="slider-label">Temperature</label>
                <input
                  type="range"
                  min="0"
                  max="1.5"
                  step="0.1"
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                />
                <span className="slider-value">{temperature.toFixed(1)}</span>
              </div>
              <div className="temperature-output">
                {TEMP_EXAMPLES.map((ex) => (
                  <div key={ex.temp} className="temp-example">
                    <strong>{ex.label} (temp {ex.temp})</strong>: {ex.text}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Experiment 003: Embedding Explorer */}
          <div className="playground-card card reveal">
            <div className="playground-header">
              <span className="playground-experiment-id">EXPERIMENT 003</span>
              <h3 className="playground-title">Embedding Explorer</h3>
              <p className="playground-note">Precomputed vectors for demonstration.</p>
            </div>
            <div className="playground-body">
              <p className="explanation">
                Embeddings represent text as vectors. Cosine similarity measures
                how closely two sentences align in meaning.
              </p>
              <input
                className="text-input"
                value={sentenceA}
                onChange={(e) => setSentenceA(e.target.value)}
                placeholder="First sentence…"
              />
              <input
                className="text-input"
                value={sentenceB}
                onChange={(e) => setSentenceB(e.target.value)}
                placeholder="Second sentence…"
              />
              <div className="similarity-score">
                {similarity.toFixed(2)}<span>cosine similarity</span>
              </div>
              <p className="explanation">
                Vectors shown are precomputed examples. In production, embeddings
                are generated by an embedding model such as text-embedding-3-small.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
