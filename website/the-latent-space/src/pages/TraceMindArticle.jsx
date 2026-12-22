import ArticleHeader from "../components/ArticleHeader";
import ArticleHighlighter from "../components/ArticleHighlighter";
import ArticleLayout from "../components/ArticleLayout";
import ArticleSection from "../components/ArticleSection";
import KeyTakeaways from "../components/KeyTakeaways";
import NextArticleCard from "../components/NextArticleCard";
import ReferencesList from "../components/ReferencesList";
import SectionReveal from "../components/SectionReveal";
import { ARTICLES } from "../data/articles";
import "../styles/article.css";

const article = ARTICLES.find((item) => item.id === "tls-008");

const sections = [
  { id: "why-tracing", title: "Why agent failures are hard to debug" },
  { id: "what-is-forensics", title: "Observability vs. forensics" },
  { id: "anatomy-of-a-trace", title: "Anatomy of an execution trace" },
  { id: "execution-graph", title: "Reconstructing the execution graph" },
  { id: "detectors", title: "Deterministic detectors" },
  { id: "findings", title: "Findings must carry evidence" },
  { id: "redaction", title: "Redact before you store" },
  { id: "analytics", title: "From one trace to a trend" },
  { id: "comparison", title: "Comparing releases without fooling yourself" },
  { id: "benchmark", title: "Measure the analyzer itself" },
  { id: "try-it", title: "Try TraceMind locally" },
  { id: "key-takeaways", title: "Key takeaways" },
  { id: "references", title: "References and further reading" },
];

const takeaways = [
  {
    label: "Debug the trajectory, not just the answer.",
    text: "A fluent final response can hide a wrong tool call, an empty retrieval, or a retry loop. The execution path is the evidence.",
  },
  {
    label: "Reconstruct the graph before judging the cause.",
    text: "Parent-child edges, roots, orphans, cycles, and the critical path explain where time went and where failure propagated.",
  },
  {
    label: "Start deterministic, add AI later.",
    text: "Rule-based detectors are explainable, repeatable, and testable. They are a strong baseline before any model is involved.",
  },
  {
    label: "Every finding should point to evidence.",
    text: "Severity, confidence, span IDs, limitations, and recommended actions turn a hunch into something reviewable.",
  },
  {
    label: "Redact secrets at ingestion.",
    text: "Traces carry prompts, credentials, and personal data. Redaction belongs before persistence, not after an incident.",
  },
];

const references = [
  {
    text: "OpenTelemetry — Traces. Concepts for traces, spans, and the parent-child relationships that form an execution tree.",
    url: "https://opentelemetry.io/docs/concepts/signals/traces/",
    linkText: "Read the concepts",
  },
  {
    text: "OpenTelemetry — Semantic conventions. Shared naming and attribute conventions that make telemetry comparable across systems.",
    url: "https://opentelemetry.io/docs/concepts/semantic-conventions/",
    linkText: "Read the conventions",
  },
  {
    text: "OpenTelemetry — GenAI semantic conventions. A developing vocabulary for instrumenting model, tool, and agent operations.",
    url: "https://github.com/open-telemetry/semantic-conventions-genai",
    linkText: "Explore the repository",
  },
  {
    text: "W3C — Trace Context. The specification for propagating trace identifiers across service boundaries.",
    url: "https://www.w3.org/TR/trace-context/",
    linkText: "Read the specification",
  },
  {
    text: "OpenTelemetry — OTLP specification. The protocol used to export traces between instrumented applications and collectors.",
    url: "https://opentelemetry.io/docs/specs/otlp/",
    linkText: "Read the specification",
  },
  {
    text: "Google Site Reliability Engineering — Monitoring Distributed Systems. A practical discussion of monitoring, alerting, and long-term trends.",
    url: "https://sre.google/sre-book/monitoring-distributed-systems/",
    linkText: "Read the chapter",
  },
  {
    text: "Sigelman et al. — Dapper, a Large-Scale Distributed Systems Tracing Infrastructure. The foundational paper on distributed tracing.",
    url: "https://research.google/pubs/pub36356/",
    linkText: "Read the paper",
  },
];

export default function TraceMindArticle() {
  if (!article) return null;

  const nextArticle = {
    title: "Try TraceMind on your own traces",
    description:
      "Run the local API, ingest an OpenTelemetry trace, and compare release behavior with deterministic detectors.",
    route: "/products/tracemind",
  };

  return (
    <ArticleLayout sections={sections}>
      <ArticleHighlighter articleSlug="debugging-ai-agents-with-execution-forensics">
        <ArticleHeader article={article} startId="why-tracing" />

        <SectionReveal delay={100}>
          <ArticleSection
            index="01"
            title="Why agent failures are hard to debug"
            id="why-tracing"
            description="An AI agent is not a single request. It is a sequence of model calls, tool calls, retrievals, retries, and state updates. When the outcome is wrong, the last message rarely tells you why."
          >
            <p>
              Consider an assistant that answers a billing question by calling a search tool,
              reading a knowledge-base article, and summarizing the result. The final reply looks
              confident. But which step produced it? Was the retrieval empty? Did the search tool
              fail once and return a cached result on retry? Did the model call the same tool three
              times in a row?
            </p>
            <p>
              Traditional application logs record isolated events. They do not naturally express
              causality — which step spawned which, how long each took, or where a failure
              propagated. Debugging an agent from logs alone is like reading a list of ingredients
              instead of watching the meal get cooked.
            </p>
            <p>
              <strong>Execution tracing</strong> fixes this by recording the run as a tree of
              timed spans. Each span has an identity, a parent, a kind, a status, and attributes.
              Once you have that tree, you can ask precise questions about the run instead of
              guessing from the output.
            </p>
            <div className="technical-callout">
              <span className="technical-callout-title">The debugging shift</span>
              <p>
                Move from “why did the model say that?” to “what sequence of operations led to that
                output, and which operation is supported by evidence as the failure point?”
              </p>
            </div>
          </ArticleSection>
        </SectionReveal>

        <SectionReveal delay={150}>
          <ArticleSection
            index="02"
            title="Observability vs. forensics"
            id="what-is-forensics"
            description="Observability collects signals. Forensics reconstructs what happened and explains it with evidence."
          >
            <p>
              Observability answers “is the system healthy?” It relies on traces, metrics, and
              logs to tell you whether latency is rising or error rates are changing. That is
              essential for operations, but it is not the same as explaining a single failed run.
            </p>
            <p>
              <strong>AI execution forensics</strong> takes the next step. It reconstructs the
              execution graph, examines the spans involved, and produces structured findings that
              state what likely happened, how confident the system is, what evidence supports it,
              and what the analysis cannot prove.
            </p>
            <div className="harness-article-table-wrap">
              <table className="harness-article-table">
                <thead>
                  <tr>
                    <th>Question</th>
                    <th>Observability</th>
                    <th>Forensics</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>What happened in one run?</td>
                    <td>Shows raw spans and timings.</td>
                    <td>Rebuilds the causal graph and highlights the failure path.</td>
                  </tr>
                  <tr>
                    <td>Why did it fail?</td>
                    <td>Surfaces error counts and latency spikes.</td>
                    <td>Attributes a likely cause with span-level evidence and limitations.</td>
                  </tr>
                  <tr>
                    <td>What should I do next?</td>
                    <td>Alerts you to investigate.</td>
                    <td>Suggests concrete actions and keeps the reasoning reviewable.</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              The point is not to replace observability. Forensics depends on good traces. The
              point is to turn those traces into an explanation a developer can act on.
            </p>
          </ArticleSection>
        </SectionReveal>

        <SectionReveal delay={200}>
          <ArticleSection
            index="03"
            title="Anatomy of an execution trace"
            id="anatomy-of-a-trace"
            description="A trace is a collection of spans that share a trace ID. Each span describes one operation and points to its parent."
          >
            <p>
              Most modern AI systems already emit, or can emit, OpenTelemetry-compatible traces.
              Each span typically records:
            </p>
            <ul>
              <li><strong>Identity:</strong> a span ID, its trace ID, and its parent span ID.</li>
              <li><strong>Operation:</strong> a name and a kind such as LLM, tool, retrieval, or agent.</li>
              <li><strong>Timing:</strong> a start and end timestamp.</li>
              <li><strong>Outcome:</strong> a status such as OK or ERROR.</li>
              <li><strong>Context:</strong> attributes and events carrying model names, token counts, inputs, and outputs.</li>
            </ul>
            <pre className="article-code">
              <code>{`{
  "trace_id": "trace_7f3a",
  "service_name": "support-agent",
  "spans": [
    {
      "span_id": "s1",
      "parent_span_id": null,
      "name": "handle_question",
      "kind": "AGENT",
      "status": "OK"
    },
    {
      "span_id": "s2",
      "parent_span_id": "s1",
      "name": "search_kb",
      "kind": "TOOL",
      "status": "ERROR",
      "attributes": { "tool_name": "search_kb" }
    }
  ]
}`}</code>
            </pre>
            <p>
              Ingesting a trace means normalizing it into a consistent internal model, validating
              that identifiers and timestamps are present, and rejecting payloads that are
              structurally unsafe. Only then should the trace be stored.
            </p>
          </ArticleSection>
        </SectionReveal>

        <SectionReveal delay={250}>
          <ArticleSection
            index="04"
            title="Reconstructing the execution graph"
            id="execution-graph"
            description="Raw spans are a list. The execution graph turns them into a structure you can reason about."
          >
            <p>
              Given a list of spans, the engine links each child to its parent. The result is a
              directed graph with a set of root spans, optional orphans whose parent is missing,
              and — in malformed or concurrent traces — possible cycles. It also identifies a
              <strong> critical path</strong>: the chain of spans that accounts for most of the
              run's duration.
            </p>
            <div className="harness-component-list">
              <div>
                <span>01</span>
                <h3>Roots</h3>
                <p>Spans with no parent. They mark the entry points of the run.</p>
              </div>
              <div>
                <span>02</span>
                <h3>Orphans</h3>
                <p>Spans whose parent is absent from the trace. They reveal incomplete instrumentation.</p>
              </div>
              <div>
                <span>03</span>
                <h3>Cycles</h3>
                <p>Loops in parent links. They must be detected so downstream analysis does not hang.</p>
              </div>
              <div>
                <span>04</span>
                <h3>Critical path</h3>
                <p>The slowest dependency chain. It shows where latency is actually coming from.</p>
              </div>
            </div>
            <p>
              This structure matters because most real failures are relational. A slow model call is
              only a problem when it sits on the critical path. A tool error matters most when it
              sits directly beneath the agent span that produced the final answer.
            </p>
          </ArticleSection>
        </SectionReveal>

        <SectionReveal delay={300}>
          <ArticleSection
            index="05"
            title="Deterministic detectors"
            id="detectors"
            description="A detector is a small, repeatable rule that examines the graph and emits structured findings. No language model is required to get started."
          >
            <p>
              TraceMind ships with five detectors. Each one is independent, deterministic, and
              tested in isolation, so a bug in one detector cannot silently corrupt the others.
            </p>
            <div className="harness-article-table-wrap">
              <table className="harness-article-table">
                <thead>
                  <tr>
                    <th>Detector</th>
                    <th>Looks for</th>
                    <th>Why it matters</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>LLM error</td>
                    <td>A model span with an error status.</td>
                    <td>Often the first sign of a provider, prompt, or rate-limit problem.</td>
                  </tr>
                  <tr>
                    <td>Tool error</td>
                    <td>A tool span that failed.</td>
                    <td>Distinguishes a broken integration from a model reasoning mistake.</td>
                  </tr>
                  <tr>
                    <td>Repeated tool call</td>
                    <td>The same tool invoked repeatedly in one run.</td>
                    <td>Points to a retry loop or an agent that is not making progress.</td>
                  </tr>
                  <tr>
                    <td>Empty retrieval</td>
                    <td>A retrieval span that returned no documents.</td>
                    <td>Explains confident answers built on missing context.</td>
                  </tr>
                  <tr>
                    <td>Slow span</td>
                    <td>A span far above a reasonable duration threshold.</td>
                    <td>Finds latency hot spots on the critical path.</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              Deterministic detectors are not a limitation to apologize for. They are a baseline:
              explainable, reproducible, and fast. A model-based analyst can be added later, but it
              should be judged against this baseline rather than replacing it blindly.
            </p>
          </ArticleSection>
        </SectionReveal>

        <SectionReveal delay={350}>
          <ArticleSection
            index="06"
            title="Findings must carry evidence"
            id="findings"
            description="A verdict without evidence is just a guess with better formatting."
          >
            <p>
              Every finding in TraceMind is a structured object, not a sentence. It records what
              was found, how serious it is, how confident the detector is, which spans support it,
              and what the finding cannot claim.
            </p>
            <pre className="article-code">
              <code>{`{
  "title": "Tool search_kb failed",
  "severity": "HIGH",
  "confidence": "HIGH",
  "category": "tool_failure",
  "span_ids": ["s2"],
  "evidence": { "tool_name": "search_kb", "error": "timeout" },
  "limitations": "Based on span status only; does not inspect retry policy.",
  "recommended_actions": [
    "Check the search service health and timeout settings."
  ]
}`}</code>
            </pre>
            <p>
              The limitations field is not decoration. It keeps the analysis honest. A detector can
              see that a tool span failed; it cannot always know whether the failure was transient,
              misconfigured, or caused by bad arguments. Saying so explicitly helps a developer
              trust the parts that are solid.
            </p>
            <div className="technical-callout">
              <span className="technical-callout-title">Evidence chain</span>
              <p>
                Each finding links back to span IDs, and each span can be inspected in the trace
                detail view. The path from conclusion to raw data stays open.
              </p>
            </div>
          </ArticleSection>
        </SectionReveal>

        <SectionReveal delay={400}>
          <ArticleSection
            index="07"
            title="Redact before you store"
            id="redaction"
            description="Traces are rich because they capture context. That same richness makes them sensitive."
          >
            <p>
              Prompts, tool arguments, retrieved documents, and model responses can contain API
              keys, passwords, personal data, and internal URLs. A forensic tool that stores all of
              that unredacted becomes a liability.
            </p>
            <ul>
              <li><strong>Sensitive key names:</strong> values under keys like <code>api_key</code>, <code>password</code>, or <code>token</code> are replaced, including prefixed names such as <code>openai_api_key</code>.</li>
              <li><strong>Secret patterns:</strong> common credential shapes such as API keys, bearer headers, and provider tokens are detected in free text.</li>
              <li><strong>Nested structures:</strong> redaction walks dictionaries, lists, and span events recursively.</li>
              <li><strong>Bounds:</strong> payload size and nesting depth are limited so a single trace cannot exhaust memory.</li>
            </ul>
            <p>
              Redaction happens at ingestion, before persistence. The default deployment is
              local-first: a SQLite database, no telemetry, and no external network calls. That
              makes TraceMind suitable for debugging sensitive workloads on a developer machine.
            </p>
          </ArticleSection>
        </SectionReveal>

        <SectionReveal delay={450}>
          <ArticleSection
            index="08"
            title="From one trace to a trend"
            id="analytics"
            description="A single trace explains one run. Aggregates reveal whether the problem is systemic."
          >
            <p>
              After traces are stored and diagnosed, the analytics layer summarizes them:
              counts, failure rates, latency percentiles, model and tool statistics, and failure
              categories over a time window.
            </p>
            <p>
              Percentiles deserve emphasis. An average latency can look healthy while the slowest
              five percent of requests are unusable. Reporting P50, P95, and P99 separately shows
              the tail where real users feel the pain. TraceMind uses nearest-rank percentiles so
              the numbers are easy to reproduce by hand.
            </p>
            <ul>
              <li><strong>P50:</strong> the typical experience.</li>
              <li><strong>P95:</strong> a common “slow” threshold worth watching.</li>
              <li><strong>P99:</strong> the worst tail, where incidents usually surface first.</li>
            </ul>
            <p>
              Grouping failures by category — model errors, tool failures, retrieval misses — turns
              a pile of findings into a priority list.
            </p>
          </ArticleSection>
        </SectionReveal>

        <SectionReveal delay={500}>
          <ArticleSection
            index="09"
            title="Comparing releases without fooling yourself"
            id="comparison"
            description="A regression is a change that is both real and large enough to matter. Two groups of traces let you test both ideas."
          >
            <p>
              TraceMind can compare two groups of traces, two releases, or two time periods. For
              each metric it reports the value in both groups, the absolute and percentage change,
              and a direction such as improved or degraded.
            </p>
            <p>
              It also reports statistical limitations. If a group has fewer than a minimum number
              of samples, the comparison is flagged as not significant. A twenty percent jump based
              on three traces is noise, not a regression. Treating it as signal leads teams to chase
              ghosts.
            </p>
            <div className="harness-compatibility-cards">
              <div>
                <span className="compat-chip control">SIGNIFICANT</span>
                <h3>Enough data, clear change</h3>
                <p>Sample sizes meet the threshold and the change is large enough to act on.</p>
              </div>
              <div>
                <span className="compat-chip observe">INCONCLUSIVE</span>
                <h3>Too few samples</h3>
                <p>The difference may be real, but the evidence is too thin to claim it.</p>
              </div>
              <div>
                <span className="compat-chip unsupported">UNCHANGED</span>
                <h3>Within noise</h3>
                <p>The metric moved, but not by a meaningful amount.</p>
              </div>
            </div>
            <p>
              The goal is not to automate the release decision. It is to give a reviewer the
              numbers, the caveats, and the traces behind them in one place.
            </p>
          </ArticleSection>
        </SectionReveal>

        <SectionReveal delay={550}>
          <ArticleSection
            index="10"
            title="Measure the analyzer itself"
            id="benchmark"
            description="If the diagnostic engine is going to make claims, it should be tested like any other component."
          >
            <p>
              TraceMind includes a benchmark suite of synthetic scenarios with known ground truth.
              Each scenario describes a trace and the findings a correct detector should produce.
              The runner compares expected findings to detected findings and reports precision,
              recall, and F1.
            </p>
            <ul>
              <li><strong>Precision:</strong> of the findings reported, how many were expected?</li>
              <li><strong>Recall:</strong> of the expected findings, how many were detected?</li>
              <li><strong>F1:</strong> the harmonic mean of the two.</li>
            </ul>
            <p>
              Because the detectors are deterministic, the benchmark is reproducible. A change that
              silently lowers recall shows up immediately. The current suite passes all twelve
              scenarios at full precision and recall — a baseline to protect, not a finish line.
            </p>
          </ArticleSection>
        </SectionReveal>

        <SectionReveal delay={600}>
          <ArticleSection
            index="11"
            title="Try TraceMind locally"
            id="try-it"
            description="TraceMind is open source and runs on your machine. The whole loop — ingest, diagnose, analyze, compare — works without an external service."
          >
            <p>
              The architecture is a set of small packages: ingestion normalizes and redacts
              traces, storage persists them in SQLite, the graph engine reconstructs execution,
              diagnostics produce findings, and analytics and comparison summarize behavior. A
              FastAPI service exposes the results, with a Python SDK and framework integrations for
              instrumentation.
            </p>
            <pre className="article-code">
              <code>{`cd products/tracemind
uv sync --all-extras
uv run apps/api/src/tracemind_api/main.py
uv run python scripts/benchmark.py`}</code>
            </pre>
            <p>
              Then point the Python SDK or any OpenTelemetry exporter at the local API and ingest a
              trace. The <a href="/products/tracemind">TraceMind product page</a> lists the
              capabilities and links to the source, quickstart, and API reference.
            </p>
            <p>
              A useful habit: before reaching for a more powerful model to explain a failure, check
              whether the trace already contains enough evidence to explain it. Often it does.
            </p>
          </ArticleSection>
        </SectionReveal>

        <SectionReveal delay={650}>
          <ArticleSection index="12" title="Key takeaways" id="key-takeaways">
            <KeyTakeaways takeaways={takeaways} />
          </ArticleSection>
        </SectionReveal>

        <SectionReveal delay={700}>
          <ArticleSection index="13" title="References and further reading" id="references">
            <ReferencesList references={references} />
          </ArticleSection>
        </SectionReveal>

        <SectionReveal delay={750}>
          <NextArticleCard nextArticle={nextArticle} />
        </SectionReveal>
      </ArticleHighlighter>
    </ArticleLayout>
  );
}
