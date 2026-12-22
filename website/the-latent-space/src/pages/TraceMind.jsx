import { Link } from "react-router-dom";
import SectionReveal from "../components/SectionReveal";
import "../styles/products.css";

const FEATURES = [
  ["01", "Ingest OTLP traces", "Normalize OpenTelemetry spans, validate payloads, and redact secrets before anything is stored."],
  ["02", "Reconstruct the graph", "Rebuild parent-child execution paths, roots, orphans, cycles, and the critical path for each trace."],
  ["03", "Run deterministic detectors", "Surface LLM errors, tool failures, repeated tool calls, empty retrieval, and slow spans as structured findings."],
  ["04", "Compare and regress", "Measure latency percentiles, failure rates, and release-over-release regressions with clear statistical limits."],
];

export default function TraceMind() {
  return (
    <div className="page inspector-page harnesslab-page">
      <div className="container">
        <div className="inspector-breadcrumb">
          <Link to="/products">Products</Link>
          <span>/</span>
          <span>TraceMind</span>
        </div>
        <SectionReveal className="inspector-heading reveal-stagger">
          <span className="section-label">PRODUCT 005 · AI EXECUTION FORENSICS</span>
          <h1 className="section-heading">See why your AI agent failed.</h1>
          <p className="section-description">
            TraceMind turns raw execution traces into evidence. It reconstructs the run, applies deterministic detectors, and explains each finding with the spans that support it.
          </p>
          <div className="inspector-privacy">
            <span className="product-live-dot" /> Local-first · SQLite · no telemetry · Apache 2.0
          </div>
        </SectionReveal>

        <section className="harnesslab-hero card">
          <div className="harnesslab-hero-copy">
            <span className="card-tag">OPEN SOURCE · DEVELOPER PREVIEW</span>
            <h2>From trace.<br /><em>To root cause.</em></h2>
            <p>
              Ingest an OpenTelemetry-compatible trace, rebuild the execution graph, and run a set of deterministic detectors. Every finding carries severity, confidence, evidence, limitations, and recommended next steps.
            </p>
            <div className="harnesslab-hero-actions">
              <a className="btn btn--primary" href="#install">Run it locally <span aria-hidden="true">↓</span></a>
              <a className="btn btn--outline" href="https://github.com/thelatentspace-ailab/the-latent-space/tree/main/products/tracemind" target="_blank" rel="noreferrer">
                Browse source on GitHub ↗
              </a>
            </div>
          </div>
          <div className="harnesslab-visual" aria-hidden="true">
            <span className="harnesslab-model">TRACE</span>
            <span className="harnesslab-arrow">↓</span>
            <span className="harnesslab-layer">GRAPH + FINDINGS</span>
            <span className="harnesslab-tools">
              <i>LLM ERROR</i>
              <i>TOOL ERROR</i>
              <i>RETRY</i>
              <i>RETRIEVAL</i>
            </span>
          </div>
        </section>

        <section className="harnesslab-features">
          <div className="harnesslab-section-heading">
            <span className="card-tag">HOW IT WORKS</span>
            <h2>From raw spans to evidence.</h2>
          </div>
          <div className="harnesslab-step-grid">
            {FEATURES.map(([n, title, description]) => (
              <article className="card harnesslab-step" key={n}>
                <small>{n}</small>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="harnesslab-capabilities card">
          <div>
            <span className="card-tag">DETERMINISTIC BY DESIGN</span>
            <h2>Explainable findings, not a black box.</h2>
            <p>
              Detectors are deterministic and independently testable. A 12-scenario benchmark suite with ground truth checks precision, recall, and F1, so a release only ships when the findings hold up.
            </p>
          </div>
          <div className="harnesslab-levels">
            <div>
              <span className="level-dot control" />
              <strong>12 / 12 scenarios</strong>
              <small>Benchmark suite passes on every release</small>
            </div>
            <div>
              <span className="level-dot observe" />
              <strong>100% precision · recall · F1</strong>
              <small>Measured against labeled ground truth</small>
            </div>
            <div>
              <span className="level-dot unsupported" />
              <strong>No telemetry</strong>
              <small>Runs locally against SQLite by default</small>
            </div>
          </div>
        </section>

        <section className="harnesslab-demo-note card" id="install">
          <div>
            <span className="card-tag">RUN IT ON YOUR MACHINE</span>
            <h2>Start with the local API and benchmark</h2>
            <p>Requires Python 3.12+ and uv. The server binds locally and stores data in SQLite; no external services are contacted by default.</p>
            <pre className="harnesslab-install">
              <code>
                cd products/tracemind<br />
                uv sync --all-extras<br />
                uv run apps/api/src/tracemind_api/main.py<br />
                uv run python scripts/benchmark.py
              </code>
            </pre>
            <p>
              The benchmark prints pass rate, precision, recall, and F1. Point the Python SDK or any OTLP exporter at the local API to ingest your own traces.
            </p>
          </div>
          <div className="harnesslab-links">
            <a href="https://github.com/thelatentspace-ailab/the-latent-space/tree/main/products/tracemind" target="_blank" rel="noreferrer">
              Browse source on GitHub ↗
            </a>
            <a href="https://github.com/thelatentspace-ailab/the-latent-space/blob/main/products/tracemind/docs/guides/QUICKSTART.md" target="_blank" rel="noreferrer">
              Read the quickstart ↗
            </a>
            <a href="https://github.com/thelatentspace-ailab/the-latent-space/blob/main/products/tracemind/docs/api/API_REFERENCE.md" target="_blank" rel="noreferrer">
              Read the API reference ↗
            </a>
          </div>
        </section>

        <p className="harnesslab-limit">
          Current release: ingestion, storage, graph reconstruction, five diagnostic detectors, analytics, comparison, SDK, and integrations. Optional local AI analysis and framework-specific adapters are roadmap items.
        </p>
      </div>
    </div>
  );
}
