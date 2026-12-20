import { Link } from "react-router-dom";
import SectionReveal from "../components/SectionReveal";
import "../styles/products.css";

const FEATURES = [
  ["01", "Bring an existing agent", "Connect through a small Python adapter contract. Framework integrations can use native hooks where available."],
  ["02", "Compose the run", "Choose a starter profile, then switch retries, context limits, memory, verification, trace capture, and write approval on or off."],
  ["03", "Replay and compare", "Run the same task against a minimal baseline and your selected setup. Inspect calls, retries, approvals, blocked actions, and output."],
  ["04", "Know the boundary", "See whether an integration can control, observe, or cannot support each module. No false promise that a black box can be governed from the outside."],
];

export default function HarnessLab() {
  return <div className="page inspector-page harnesslab-page"><div className="container">
    <div className="inspector-breadcrumb"><Link to="/products">Products</Link><span>/</span><span>HarnessLab</span></div>
    <SectionReveal className="inspector-heading reveal-stagger">
      <span className="section-label">PRODUCT 004 · OPEN-SOURCE AGENT WORKBENCH</span>
      <h1 className="section-heading">Build the system around your agent.</h1>
      <p className="section-description">HarnessLab gives you a portable YAML config, a Python runtime, a CLI, and a friendly Streamlit workbench for composing and comparing agent controls.</p>
      <div className="inspector-privacy"><span className="product-live-dot" /> Local demo · no API key · simulated tools · MIT licensed</div>
    </SectionReveal>

    <section className="harnesslab-hero card">
      <div className="harnesslab-hero-copy"><span className="card-tag">OPEN SOURCE · DEVELOPER PREVIEW</span><h2>One task.<br/><em>Two harness setups.</em></h2><p>Toggle modules, replay the same deterministic task, and inspect where your selected setup changes retries, approvals, and outcomes. Start without a model key or external API.</p><div className="harnesslab-hero-actions"><a className="btn btn--primary" href="#install">Run the workbench locally <span aria-hidden="true">↓</span></a><Link className="btn btn--outline" to="/articles/harness-engineering-for-agents">Read the harness engineering guide ↗</Link></div></div>
      <div className="harnesslab-visual" aria-hidden="true"><span className="harnesslab-model">MODEL</span><span className="harnesslab-arrow">↕</span><span className="harnesslab-layer">HARNESS</span><span className="harnesslab-tools"><i>TOOLS</i><i>STATE</i><i>POLICY</i><i>TRACE</i></span></div>
    </section>

    <section className="harnesslab-features"><div className="harnesslab-section-heading"><span className="card-tag">HOW IT WORKS</span><h2>From config to evidence.</h2></div><div className="harnesslab-step-grid">{FEATURES.map(([n,title,description])=><article className="card harnesslab-step" key={n}><small>{n}</small><h3>{title}</h3><p>{description}</p></article>)}</div></section>

    <section className="harnesslab-capabilities card"><div><span className="card-tag">COMPATIBILITY, MADE VISIBLE</span><h2>Does this module really work with my agent?</h2><p>HarnessLab distinguishes three integration levels: controls enforced through native tool hooks, behaviors the adapter can only observe, and capabilities the framework does not expose. A checkbox is only useful when the runtime can enforce what it promises.</p><Link to="/articles/harness-engineering-for-agents#plug-and-play">See why adapters matter →</Link></div><div className="harnesslab-levels"><div><span className="level-dot control"/><strong>Control</strong><small>Enforced through the adapter</small></div><div><span className="level-dot observe"/><strong>Observe</strong><small>Visible in traces, not interceptable</small></div><div><span className="level-dot unsupported"/><strong>Unsupported</strong><small>Framework does not expose a hook</small></div></div></section>

    <section className="harnesslab-demo-note card" id="install"><div><span className="card-tag">RUN IT ON YOUR MACHINE</span><h2>Start with the offline workbench</h2><p>Requires Python 3.10+. The demo uses local fake tools; it does not contact a model, search the web, or send email.</p><pre className="harnesslab-install"><code>cd products/harnesslab<br/>python -m venv .venv<br/>source .venv/bin/activate<br/>python -m pip install .<br/>python -m streamlit run harnesslab/streamlit_app.py</code></pre><p>On Windows PowerShell, activate with <code>.venv\Scripts\Activate.ps1</code>. Choose a behavior, toggle modules in the sidebar, and run a side-by-side replay. Export the config as <code>harness.yaml</code> to use from Python or the CLI.</p></div><div className="harnesslab-links"><a href="/products/harnesslab.zip" download>Download source bundle ↗</a><a href="https://github.com/thelatentspace-ailab/the-latent-space/tree/main/products/harnesslab" target="_blank" rel="noreferrer">Browse source on GitHub ↗</a><Link to="/articles/harness-engineering-for-agents">Read the beginner-friendly guide ↗</Link></div></section>

    <p className="harnesslab-limit">Current release: demo adapter and runtime contract only. Framework-specific LangGraph, CrewAI, OpenAI Agents, ADK, and MCP adapters are roadmap items. A wrapper cannot govern hidden tool calls inside a black-box agent.</p>
  </div></div>;
}
