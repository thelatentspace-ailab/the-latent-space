import SectionReveal from "./SectionReveal";
import { useMemo, useState } from "react";
import "./../styles/playground.css";

const TOKEN_COLORS = ["#5685FF", "#A78BFA", "#55D6E8", "#E8EDF5"];

/* --------------------------------------------------------------------------
   Deterministic hashing / PRNG helpers shared by the simulations
   -------------------------------------------------------------------------- */

const hashString = (value) => {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

const mulberry32 = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/* --------------------------------------------------------------------------
   Experiment 001 — simplified subword tokenizer (demo)
   -------------------------------------------------------------------------- */

const COMMON_WORDS = new Set([
  "the", "a", "an", "and", "or", "but", "is", "are", "was", "were", "be",
  "been", "being", "am", "of", "to", "in", "on", "at", "for", "with", "from",
  "by", "as", "that", "this", "these", "those", "it", "its", "he", "she",
  "they", "we", "you", "i", "his", "her", "their", "our", "your", "my",
  "not", "no", "yes", "do", "does", "did", "have", "has", "had", "will",
  "would", "can", "could",
]);

const COMMON_PREFIXES = [
  "under", "inter", "over", "super", "anti", "auto", "pre", "post", "dis",
  "un", "re",
].sort((a, b) => b.length - a.length);

const COMMON_SUFFIXES = [
  "ization", "ation", "tion", "sion", "ment", "ness", "able", "ible", "ing",
  "est", "ed", "ly", "er",
].sort((a, b) => b.length - a.length);

const WHITESPACE_LABELS = { " ": "␣", "\n": "⏎", "\t": "⇥", "\r": "⏎" };
const PUNCTUATION_RE = /[\p{P}\p{S}]/u;

const isWhitespace = (ch) => /\s/.test(ch);
const isPunctuation = (ch) => PUNCTUATION_RE.test(ch);

const splitWord = (word) => {
  const lower = word.toLowerCase();
  if (COMMON_WORDS.has(lower)) return [word];

  const pieces = [];
  let rest = word;
  let restLower = lower;

  const prefix = COMMON_PREFIXES.find(
    (p) => restLower.startsWith(p) && rest.length - p.length >= 3
  );
  if (prefix) {
    pieces.push(rest.slice(0, prefix.length));
    rest = rest.slice(prefix.length);
    restLower = restLower.slice(prefix.length);
  }

  const suffixes = [];
  let stripped = true;
  while (stripped) {
    stripped = false;
    for (const suffix of COMMON_SUFFIXES) {
      if (restLower.length - suffix.length >= 2 && restLower.endsWith(suffix)) {
        suffixes.unshift(rest.slice(rest.length - suffix.length));
        rest = rest.slice(0, rest.length - suffix.length);
        restLower = restLower.slice(0, restLower.length - suffix.length);
        stripped = true;
        break;
      }
    }
  }

  if (rest) {
    for (let i = 0; i < rest.length; i += 6) {
      pieces.push(rest.slice(i, i + 6));
    }
  }

  return [...pieces, ...suffixes];
};

const demoTokenize = (text) => {
  const tokens = [];
  let i = 0;

  const pushToken = (piece) => {
    tokens.push({ text: piece, index: tokens.length });
  };

  while (i < text.length) {
    const ch = text[i];

    if (isWhitespace(ch)) {
      pushToken(ch);
      i += 1;
      continue;
    }

    if (isPunctuation(ch)) {
      pushToken(ch);
      i += 1;
      continue;
    }

    let j = i + 1;
    while (j < text.length && !isWhitespace(text[j]) && !isPunctuation(text[j])) {
      j += 1;
    }
    splitWord(text.slice(i, j)).forEach(pushToken);
    i = j;
  }

  return tokens;
};

const displayToken = (text) => WHITESPACE_LABELS[text] ?? text;

/* --------------------------------------------------------------------------
   Experiment 002 — temperature-scaled sampling (simulated logits)
   -------------------------------------------------------------------------- */

const NEXT_TOKEN_CANDIDATES = [
  { token: "Paris", logit: 4.2 },
  { token: "Lyon", logit: 2.4 },
  { token: "Marseille", logit: 1.9 },
  { token: "Rome", logit: 1.0 },
  { token: "Atlantis", logit: 0.2 },
];

const temperatureProbabilities = (candidates, temperature) => {
  const maxLogit = Math.max(...candidates.map((c) => c.logit));
  if (temperature <= 0) {
    return candidates.map((c) => (c.logit === maxLogit ? 1 : 0));
  }
  const exps = candidates.map((c) => Math.exp((c.logit - maxLogit) / temperature));
  const sum = exps.reduce((total, value) => total + value, 0);
  return exps.map((value) => value / sum);
};

const sampleToken = (candidates, probabilities, random) => {
  const r = random();
  let cumulative = 0;
  for (let i = 0; i < candidates.length; i++) {
    cumulative += probabilities[i];
    if (r < cumulative) return candidates[i].token;
  }
  return candidates[candidates.length - 1].token;
};

/* --------------------------------------------------------------------------
   Experiment 003 — deterministic toy embeddings (local simulation)
   -------------------------------------------------------------------------- */

const DIMENSIONS = 8;

const seededVector = (word) => {
  const random = mulberry32(hashString(word));
  const vector = Array.from({ length: DIMENSIONS }, () => random() * 2 - 1);
  const norm = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0)) || 1;
  return vector.map((v) => v / norm);
};

const WORD_CLUSTERS = [
  {
    words: ["hello", "hi", "hey", "greetings", "greeting", "howdy", "greet"],
    vector: [0.7, -0.13, 0.56, 0.32, -0.08, 0.4, 0.11, -0.26],
  },
  {
    words: ["goodbye", "bye", "farewell", "adieu", "ciao", "cya"],
    vector: [-0.4, 0.62, -0.21, -0.17, 0.54, -0.3, 0.07, 0.43],
  },
  {
    words: ["world", "earth", "planet", "globe", "terra"],
    vector: [0.05, 0.03, 0.04, 0.02, 0.01, 0.02, -0.01, 0.03],
  },
  {
    words: ["moon", "lunar", "satellite", "crescent"],
    vector: [-0.03, 0.05, -0.02, -0.04, 0.02, 0.01, 0.06, 0.04],
  },
  {
    words: [
      "machine", "learning", "deep", "ai", "artificial", "intelligence",
      "neural", "network", "model", "models", "ml", "data", "algorithm",
      "algorithms", "training", "train",
    ],
    vector: [0.12, 0.81, -0.33, 0.44, -0.11, 0.67, -0.29, 0.15],
  },
  {
    words: ["france", "french", "paris", "capital"],
    vector: [0.1, 0.22, 0.6, -0.4, 0.5, 0.12, 0.2, 0.08],
  },
];

const WORD_VECTOR_MAP = new Map();
WORD_CLUSTERS.forEach(({ words, vector }) => {
  words.forEach((word) => WORD_VECTOR_MAP.set(word, vector));
});

const STOP_WORDS = new Set([
  "the", "a", "an", "is", "are", "was", "were", "of", "to", "and", "or", "in",
  "on", "at", "for", "with", "it", "its", "this", "that", "these", "those",
  "i", "you", "we", "they", "he", "she", "my", "your", "our", "their", "as",
  "by", "from", "be", "very", "really", "some", "about", "me", "so", "but",
]);

const wordEmbedding = (word) => {
  const base = WORD_VECTOR_MAP.get(word);
  if (!base) return seededVector(word);
  const noise = seededVector(word);
  return base.map((value, i) => value + noise[i] * 0.06);
};

const embedText = (text) => {
  const words = (text.toLowerCase().match(/[a-z0-9']+/g) || []).filter(
    (word) => word.length > 0 && !STOP_WORDS.has(word)
  );
  if (words.length === 0) return null;

  const vector = new Array(DIMENSIONS).fill(0);
  words.forEach((word) => {
    const contribution = wordEmbedding(word);
    for (let i = 0; i < DIMENSIONS; i++) vector[i] += contribution[i];
  });

  const norm = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0));
  return norm < 1e-9 ? null : vector.map((v) => v / norm);
};

const cosineSimilarity = (a, b) => {
  if (!a || !b) return null;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA < 1e-9 || normB < 1e-9) return null;
  return Math.max(-1, Math.min(1, dot / (Math.sqrt(normA) * Math.sqrt(normB))));
};

export default function Playground() {
  const [inputText, setInputText] = useState("The latent space is vast.");
  const [temperature, setTemperature] = useState(0.7);
  const [sampleNonce, setSampleNonce] = useState(0);
  const [sentenceA, setSentenceA] = useState("hello world");
  const [sentenceB, setSentenceB] = useState("greetings earth");

  const tokens = useMemo(() => demoTokenize(inputText), [inputText]);

  const probabilities = useMemo(
    () => temperatureProbabilities(NEXT_TOKEN_CANDIDATES, temperature),
    [temperature]
  );

  const samples = useMemo(() => {
    const random = mulberry32(hashString(`${temperature.toFixed(1)}:${sampleNonce}`));
    return Array.from({ length: 5 }, () =>
      sampleToken(NEXT_TOKEN_CANDIDATES, probabilities, random)
    );
  }, [probabilities, temperature, sampleNonce]);

  const similarity = useMemo(
    () => cosineSimilarity(embedText(sentenceA), embedText(sentenceB)),
    [sentenceA, sentenceB]
  );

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
                aria-label="Text to tokenize"
              />
              <div className="token-grid" aria-live="polite">
                {tokens.length === 0 ? (
                  <p className="playground-hint">Type some text to see its tokens.</p>
                ) : (
                  tokens.map((t) => (
                    <span
                      key={t.index}
                      className="token"
                      style={{ borderColor: TOKEN_COLORS[t.index % TOKEN_COLORS.length] }}
                    >
                      <span className="token-index">{t.index}</span>
                      {displayToken(t.text)}
                    </span>
                  ))
                )}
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
                converted into numerical vectors. This simplified demo updates
                live as you type and splits on whitespace, punctuation, common
                words, affixes, and short word chunks.
              </p>
            </div>
          </div>

          {/* Experiment 002: Temperature */}
          <div className="playground-card card reveal">
            <div className="playground-header">
              <span className="playground-experiment-id">EXPERIMENT 002</span>
              <h3 className="playground-title">Temperature Playground</h3>
              <p className="playground-note">Simulated sampling — no live model inference.</p>
            </div>
            <div className="playground-body">
              <p className="explanation">
                Temperature controls randomness in token sampling. Low
                temperature makes output focused and deterministic; high
                temperature makes it more creative and varied.
              </p>
              <div className="slider-row">
                <label className="slider-label" htmlFor="temperature-slider">Temperature</label>
                <input
                  id="temperature-slider"
                  type="range"
                  min="0"
                  max="1.5"
                  step="0.1"
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                />
                <span className="slider-value">{temperature.toFixed(1)}</span>
              </div>
              <p className="playground-prompt">
                Prompt: <span>&ldquo;The capital of France is &hellip;&rdquo;</span>
              </p>
              <div className="prob-list" aria-label="Next-token probabilities">
                {NEXT_TOKEN_CANDIDATES.map((candidate, index) => {
                  const probability = probabilities[index];
                  return (
                    <div key={candidate.token} className="prob-row">
                      <span className="prob-token">{candidate.token}</span>
                      <span className="prob-track">
                        <span
                          className="prob-fill"
                          style={{ width: `${(probability * 100).toFixed(1)}%` }}
                        />
                      </span>
                      <span className="prob-value">{(probability * 100).toFixed(1)}%</span>
                    </div>
                  );
                })}
              </div>
              <div className="temperature-output">
                <div className="temp-sample-line">
                  <span className="temp-sample-label">Sampled next token</span>
                  <strong>{samples[0]}</strong>
                  <button
                    type="button"
                    className="btn btn--outline btn--sm"
                    onClick={() => setSampleNonce((value) => value + 1)}
                  >
                    Resample
                  </button>
                </div>
                <div className="temp-draws" aria-label="Five simulated draws">
                  {samples.map((token, index) => (
                    <span
                      key={`${token}-${index}`}
                      className={`temp-draw${index === 0 ? " temp-draw--active" : ""}`}
                    >
                      {token}
                    </span>
                  ))}
                </div>
              </div>
              <p className="explanation">
                The bars show softmax probabilities after dividing each fixed
                example logit by the chosen temperature. Five tokens are then
                sampled from that distribution. At 0 the top token is chosen
                every time; higher values flatten the distribution and increase
                variety.
              </p>
            </div>
          </div>

          {/* Experiment 003: Embedding Explorer */}
          <div className="playground-card card reveal">
            <div className="playground-header">
              <span className="playground-experiment-id">EXPERIMENT 003</span>
              <h3 className="playground-title">Embedding Explorer</h3>
              <p className="playground-note">Local simulation — deterministic embeddings, no model download.</p>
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
                aria-label="First sentence"
              />
              <input
                className="text-input"
                value={sentenceB}
                onChange={(e) => setSentenceB(e.target.value)}
                placeholder="Second sentence…"
                aria-label="Second sentence"
              />
              <div className="similarity-score">
                {similarity === null ? "—" : similarity.toFixed(2)}
                <span>cosine similarity</span>
              </div>
              {similarity === null && (
                <p className="playground-hint">
                  Enter a sentence in both fields to compare them.
                </p>
              )}
              <p className="explanation">
                Vectors are computed deterministically in your browser from a
                small semantic word lexicon plus hashed vectors for unknown
                words. In production, embeddings come from a trained model such
                as text-embedding-3-small.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
