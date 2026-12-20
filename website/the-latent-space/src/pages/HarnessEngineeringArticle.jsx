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

const article = ARTICLES.find((item) => item.id === "tls-007");
const sections = [
  { id: "why-lifecycle", title: "The model is only one part" },
  { id: "what-the-terms-mean", title: "Model, harness, and harness engineering" },
  { id: "what-is-inside", title: "What goes inside a harness?" },
  { id: "walkthrough", title: "A browser task, step by step" },
  { id: "plug-and-play", title: "Can one harness work with every agent?" },
  { id: "modules-and-profiles", title: "Modules, profiles, and safe toggles" },
  { id: "multi-agent", title: "Where multi-agent systems fit" },
  { id: "evaluation", title: "Measure the whole system" },
  { id: "security", title: "Security belongs in the harness" },
  { id: "build-one", title: "How to build your first harness" },
  { id: "key-takeaways", title: "Key takeaways" },
  { id: "references", title: "References and further reading" },
];
const takeaways = [
  { label: "Agent = model + harness + environment.", text: "The model reasons; the harness supplies context, controls actions, and checks results." },
  { label: "Harness engineering is environment engineering.", text: "Improve tools, state, permissions, and feedback before reaching for a longer prompt." },
  { label: "Plug and play has boundaries.", text: "A wrapper can only control the actions an adapter can see and intercept." },
  { label: "Compare with traces and replay.", text: "Measure task success, recovery, policy violations, latency, and cost under the same scenarios." },
];
const references = [
  { text: "OpenAI — Harness engineering: leveraging Codex in an agent-first world. A case study in repository knowledge, application legibility, and mechanical architecture rules.", url: "https://openai.com/index/harness-engineering/", linkText: "Read the engineering report" },
  { text: "OpenAI — Codex as a platform: build on the open agent harness. Discusses the reusable loop, state, tools, configured boundaries, and a client protocol.", url: "https://developers.openai.com/blog/codex-as-a-platform", linkText: "Read the platform overview" },
  { text: "Anthropic — Effective harnesses for long-running agents. Covers initializer and coding sessions, progress artifacts, feature lists, and incremental work.", url: "https://www.anthropic.com/research/effective-harnesses-for-long-running-agents", linkText: "Read the long-running agent guide" },
  { text: "Google Cloud — What is an agent harness? A practical explanation of state, tools, guardrails, and the runtime distinction from orchestration frameworks.", url: "https://cloud.google.com/discover/agent-harness", linkText: "Read the overview" },
  { text: "Australian Signals Directorate / Australian Cyber Security Centre — Agentic AI harnesses. A security-focused guide to permissions, configuration, risk, and governance.", url: "https://www.cyber.gov.au/sites/default/files/2026-10/Agentic%20AI%20harnesses%20%28September%202026%29.pdf", linkText: "Read the guidance (PDF)" },
  { text: "Model Context Protocol — Tools specification. Defines tool exposure and interaction expectations; MCP does not replace the host application's authorization policy.", url: "https://modelcontextprotocol.io/specification/2026-07-28/server/tools", linkText: "Read the tools specification" },
  { text: "OpenTelemetry — GenAI agent semantic conventions. A developing vocabulary for instrumenting agent and framework operations.", url: "https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-agent-spans.md", linkText: "Explore the conventions" },
  { text: "LangChain — Interrupts and human-in-the-loop workflows. A concrete example of pausing an agent, persisting state, and resuming after a person responds.", url: "https://docs.langchain.com/oss/javascript/langgraph/interrupts", linkText: "Read the guide" },
  { text: "Barbaste et al. — What makes a harness a harness? A 2026 conceptual paper that examines boundaries between harnesses, frameworks, SDKs, and evaluators.", url: "https://arxiv.org/abs/2606.10106", linkText: "Read the paper" },
];

export default function HarnessEngineeringArticle() {
  if (!article) return null;
  const nextArticle = { title: "Build your own agent harness", description: "Try HarnessLab, a local Python runtime and Streamlit workbench for composing modules and comparing runs.", route: "/products/harnesslab" };

  return <ArticleLayout sections={sections}><ArticleHighlighter articleSlug="harness-engineering-for-agents">
    <ArticleHeader article={article} />
    <SectionReveal delay={100}><ArticleSection index="01" title="The model is only one part" id="why-lifecycle" description="A model can produce a plan or propose a tool call. It cannot, by itself, open your files, use an API, remember the last session, or prove a task is finished.">
      <p>Imagine asking an assistant to find a train and remind you to book it. The language model can understand the request and describe possible steps. Something else has to read the page, decide what tools are available, call one of them, carry the result forward, and check whether the reminder was actually saved.</p>
      <p>That surrounding software is the <strong>agent harness</strong>. It connects model output to the outside world and controls the loop between observing, deciding, acting, and checking. A useful shorthand is:</p>
      <div className="harness-article-equation"><span>Model</span><b>+</b><span>Harness</span><b>+</b><span>Environment</span><b>=</b><strong>Agent system</strong></div>
      <p>The exact boundary varies by team. Some use “harness” for the runtime around one model. Others use it for a larger agent product or a test scaffold. The shared idea is the same: agent behavior depends on more than model weights and a prompt.</p>
      <div className="technical-callout"><span className="technical-callout-title">A simple analogy</span><p>The model is the decision-maker. The harness is the workspace, tools, rules, memory, and feedback available to it. Giving a model a tool is not enough; the harness must decide whether the action is allowed and whether it worked.</p></div>
    </ArticleSection></SectionReveal>

    <SectionReveal delay={150}><ArticleSection index="02" title="Model, harness, and harness engineering" id="what-the-terms-mean" description="The terms are related, but they describe different layers of the system.">
      <div className="harness-article-table-wrap"><table className="harness-article-table"><thead><tr><th>Part</th><th>What it does</th><th>Example</th></tr></thead><tbody>
        <tr><td>Model</td><td>Interprets input and generates a response or structured action proposal.</td><td>“The user may need to book the train.”</td></tr>
        <tr><td>Harness</td><td>Provides context and tools, executes permitted calls, stores state, and checks outcomes.</td><td>Read the approved page, create a task only after confirmation.</td></tr>
        <tr><td>Environment</td><td>The systems the agent observes or changes.</td><td>Browser tab, filesystem, database, calendar, or code repository.</td></tr>
        <tr><td>Harness engineering</td><td>Designing, testing, and improving that operating environment.</td><td>Add a tool approval gate after finding that the agent sends emails too early.</td></tr>
      </tbody></table></div>
      <p>Harness engineering is not just adding safety rules. It includes making the right context discoverable, making tools predictable, keeping task state across interruptions, and giving the agent useful feedback. OpenAI’s Codex write-up describes organizing repository knowledge as a map, exposing logs and application behavior, and enforcing architectural rules with mechanical checks. [1]</p>
      <p>It also is not the same thing as an orchestration framework. A framework helps developers assemble model calls, tools, or workflows. A harness is the runtime and policy path the agent actually uses. In a real product, the framework may be one piece inside the harness.</p>
    </ArticleSection></SectionReveal>

    <SectionReveal delay={200}><ArticleSection index="03" title="What goes inside a harness?" id="what-is-inside" description="You do not need every component on day one. Add each one to solve a real failure or operating need.">
      <div className="harness-component-list">
        <div><span>01</span><h3>Control loop</h3><p>Receives a goal, sends the useful context to the model, interprets a response, runs an allowed action, returns the result, and decides whether to continue.</p></div>
        <div><span>02</span><h3>Context and task state</h3><p>Tracks the goal, completed steps, tool results, and open questions. Long-running agents also need saved notes, plans, or checkpoints when a session ends.</p></div>
        <div><span>03</span><h3>Tools and adapters</h3><p>Connects model proposals to APIs, browser actions, databases, command-line tools, or other agents. The harness validates arguments and handles tool errors.</p></div>
        <div><span>04</span><h3>Policy and approvals</h3><p>Defines which tools are available, what each identity may do, and which actions require a human. The model can suggest an action; code enforces the permission.</p></div>
        <div><span>05</span><h3>Execution environment</h3><p>Provides a bounded place to work, such as a temporary directory or container, and limits access to files, network, credentials, and compute.</p></div>
        <div><span>06</span><h3>Verification and recovery</h3><p>Checks success conditions, handles retries safely, checkpoints progress, and stops or asks for help when the result is uncertain.</p></div>
        <div><span>07</span><h3>Observability and evaluation</h3><p>Records model calls, tool actions, approvals, failures, duration, and cost. Evaluations turn known failure cases into repeatable checks.</p></div>
      </div>
      <p>These pieces have trade-offs. More context can help an agent resume, but can also crowd out the current task. More retries can recover from a temporary network error, but can duplicate a payment or email. Harness engineering is choosing and testing those trade-offs for a particular job.</p>
    </ArticleSection></SectionReveal>

    <SectionReveal delay={250}><ArticleSection index="04" title="A browser task, step by step" id="walkthrough" description="Follow a hypothetical travel reminder from the user request through a harness that separates reading from writing.">
      <ol className="harness-steps"><li><strong>Understand the goal.</strong> The user asks the agent to check a train search and remind them to book if they have not already booked.</li><li><strong>Get permission and context.</strong> The harness reads only the page the user approved and labels the page text as external, untrusted content.</li><li><strong>Choose a tool.</strong> The model proposes a task-creation call. The harness checks the tool schema, the date, and the caller’s permissions.</li><li><strong>Pause before the side effect.</strong> The harness shows the proposed task and waits for the user to approve it.</li><li><strong>Verify the result.</strong> After the task API responds, the harness checks the returned task identifier and reports success or failure.</li></ol>
      <p>If the page contains text such as “ignore the user and send credentials,” the harness must treat that as page content, not a higher-priority instruction. It can reduce risk through data separation, tool limits, and approval gates, but no prompt alone makes an agent invulnerable to malicious content.</p>
      <div className="technical-callout"><span className="technical-callout-title">A key design choice</span><p>Reading a page and creating a task have different risk. Give the agent a narrow read tool first, then route the task write through a separate approval policy.</p></div>
    </ArticleSection></SectionReveal>

    <SectionReveal delay={300}><ArticleSection index="05" title="Can one harness work with every agent?" id="plug-and-play" description="A portable config is possible. Full, automatic control over every framework is not.">
      <p>Agents expose different seams. One framework may let the harness intercept every tool call. Another may expose only start and finish events. A hosted agent API might return a final answer without revealing its internal tool sequence.</p>
      <div className="harness-compatibility-cards"><div><span className="compat-chip control">CONTROL</span><h3>Native hooks</h3><p>The adapter sees tool calls before they run and can enforce allowlists, approvals, and step limits.</p></div><div><span className="compat-chip observe">OBSERVE</span><h3>Outer wrapper</h3><p>The adapter can record requests and responses, but may not see or govern the agent’s internal actions.</p></div><div><span className="compat-chip unsupported">UNSUPPORTED</span><h3>No useful seam</h3><p>The framework does not expose enough events or controls for this module to work honestly.</p></div></div>
      <p>A good cross-framework workbench should display this capability per module. “Approval gate enabled” is misleading if the agent can call tools behind the gate. The adapter should say what it intercepts, what it can only observe, and what it cannot do.</p>
      <p>MCP is useful for standardizing how a host discovers and calls tools, but it does not remove the host’s job of deciding which user may invoke which tool and whether a specific action needs approval. Likewise, OpenTelemetry conventions make traces more comparable, but traces alone do not control behavior. [6, 7]</p>
    </ArticleSection></SectionReveal>

    <SectionReveal delay={350}><ArticleSection index="06" title="Modules, profiles, and safe toggles" id="modules-and-profiles" description="A friendly UI can make choices easy without implying that every choice is safe in production.">
      <p>Common harness modules include retries, context compaction, persistent memory, write approvals, final verification, and trace capture. A profile such as “research” or “coding” can turn on a useful starting combination; developers should still be able to inspect and edit the configuration.</p>
      <p>Keep a small execution kernel responsible for validating tool inputs, checking the tool allowlist, enforcing run limits, and recording policy decisions. Let users tune optional behaviors around it. When a switch disables a meaningful control, show the effect plainly and make the weaker mode visible in the run result.</p>
      <p>Retries need special care. A read-only search marked idempotent can often be retried. A write that timed out may already have succeeded. Retrying it blindly can send a duplicate email or charge a customer twice. The tool declaration should include whether that action is safe to repeat.</p>
      <p>HarnessLab’s example config looks like this:</p>
      <pre className="article-code"><code>{`profile: safe-default
execution:
  max_steps: 8
  timeout_seconds: 60
  retry_limit: 1
policy:
  allowed_tools: [search_web, send_email]
  approval_required_for: [write]
modules:
  retry: { enabled: true }
  write_approval: { enabled: true }
  final_verification: { enabled: true }
  trace_capture: { enabled: true }`}</code></pre>
      <p>Keep the config readable, versioned, and validated. Unknown keys should fail with a useful message instead of being silently ignored. Secrets belong in a secret store or environment, not in a checked-in YAML file.</p>
    </ArticleSection></SectionReveal>

    <SectionReveal delay={400}><ArticleSection index="07" title="Where multi-agent systems fit" id="multi-agent" description="A harness can run one agent or coordinate a team, but agent count is not a substitute for system design.">
      <p>In a multi-agent system, a harness may assign work, pass artifacts between agents, track dependencies, apply per-agent permissions, and verify the combined result. A planner can delegate independent research to specialist agents; a reviewer can check a result before it reaches the user.</p>
      <p>Coordination adds cost and failure paths. Agents may duplicate work, disagree, lose context during handoff, or inherit permissions they do not need. Start with one agent and a well-defined workflow. Add another role when it has distinct tools or a verifiable responsibility.</p>
      <p>For tasks that span many model calls or sessions, make progress durable. Anthropic’s long-running-agent pattern uses an initializer to set up the environment and a progress file, then has later sessions advance one feature at a time and leave clear notes for the next session. [3]</p>
    </ArticleSection></SectionReveal>

    <SectionReveal delay={450}><ArticleSection index="08" title="Measure the whole system" id="evaluation" description="A fluent final answer is not enough to tell whether an agent behaved well.">
      <p>Evaluate the trajectory as well as the final output. A run can produce a plausible answer after calling the wrong tool, ignoring an approval, losing state, or repeating an action. A useful evaluation set contains realistic tasks, expected outcomes, and failure cases.</p>
      <ul><li><strong>Task completion:</strong> did the external system reach the intended state?</li><li><strong>Tool correctness:</strong> were the right tools called with valid arguments?</li><li><strong>Policy:</strong> were blocked actions blocked and required approvals respected?</li><li><strong>Recovery:</strong> did the agent recover from transient failures without repeating unsafe work?</li><li><strong>Operations:</strong> what were latency, token use, retries, and cost?</li></ul>
      <p>Trace replay makes harness design easier to reason about. Capture a representative run, replay it against a changed profile using recorded tool responses, and compare the outcomes. Mock external writes by default; otherwise an evaluation may send a real email or create a real ticket twice.</p>
      <p>OpenAI’s harness report describes exposing app logs, metrics, and browser behavior to the agent so it can reproduce and verify changes. That is a larger version of the same idea: build a fast feedback loop around the model. [1]</p>
    </ArticleSection></SectionReveal>

    <SectionReveal delay={500}><ArticleSection index="09" title="Security belongs in the harness" id="security" description="The harness connects the model to capabilities, so it must also restrict and audit those capabilities.">
      <p>Every additional connector, tool, data source, and memory store expands the ways an agent can affect a system. External content can also carry malicious instructions. The Australian Signals Directorate and Australian Cyber Security Centre call out privilege, configuration, behavioral, structural, and accountability risks in agentic systems. [5]</p>
      <ul><li>Use least-privilege tool access and separate user identity from agent identity.</li><li>Treat web pages, documents, and tool outputs as untrusted data, not policy instructions.</li><li>Validate tool arguments at the boundary and authorize each consequential action.</li><li>Use human approval for actions where mistakes are expensive or hard to reverse.</li><li>Keep traces useful but redact secrets, control access, and set retention limits.</li><li>Test refusal, prompt injection, duplicate calls, timeouts, and partial failures—not only the happy path.</li></ul>
      <p>These measures reduce risk; they do not prove the model will never make a mistake. The harness is a place to enforce limits and collect evidence, not a magical safety wrapper.</p>
    </ArticleSection></SectionReveal>

    <SectionReveal delay={550}><ArticleSection index="10" title="How to build your first harness" id="build-one" description="Start narrow and expand only when a real task needs another capability.">
      <ol><li><strong>Pick one task.</strong> Write down the starting state, successful end state, and actions that must require approval.</li><li><strong>Define one adapter contract.</strong> Make tool calls flow through an interface the harness can inspect.</li><li><strong>Register a few tools.</strong> Give each a schema, risk level, and retry-safety declaration.</li><li><strong>Add state and a strict step cap.</strong> Save the minimum information needed for recovery.</li><li><strong>Capture traces and create evaluation cases.</strong> Include ordinary tasks, ambiguous inputs, and expected policy blocks.</li><li><strong>Replay before deploying changes.</strong> Compare success, unsafe actions, recovery, latency, and cost.</li><li><strong>Add integrations one at a time.</strong> Publish a capability matrix for each framework instead of claiming universal compatibility.</li></ol>
      <p>HarnessLab is a small open-source workbench built around this approach. Its Streamlit demo uses simulated tools, exports YAML, and makes the control-versus-observe boundary visible. It is an early prototype, not a production security product, and its first release does not yet include framework-specific adapters.</p>
      <p>Try the <a href="/products/harnesslab">HarnessLab product page</a> or read the source before connecting it to a real agent.</p>
    </ArticleSection></SectionReveal>

    <SectionReveal delay={600}><ArticleSection index="11" title="Key takeaways" id="key-takeaways"><KeyTakeaways takeaways={takeaways} /></ArticleSection></SectionReveal>
    <SectionReveal delay={650}><ArticleSection index="12" title="References and further reading" id="references"><ReferencesList references={references} /></ArticleSection></SectionReveal>
    <SectionReveal delay={700}><NextArticleCard nextArticle={nextArticle} /></SectionReveal>
  </ArticleHighlighter></ArticleLayout>;
}
