import { Link } from "react-router-dom";
import SectionReveal from "../components/SectionReveal";
import "../styles/products.css";

const STEPS = [
  ["01", "Choose a gentle interval", "Set a reminder interval in TabSift Settings. At each interval, a small launcher appears on your active webpage."],
  ["02", "Hold to speak", "Tap the launcher and hold the microphone button. Speech recognition turns your words into an editable task draft."],
  ["03", "Review before saving", "Correct the transcript if needed, then choose Add to Google Tasks. No task is created automatically."],
  ["04", "Connect Google once", "Use your own Chrome Extension OAuth client. This voice flow does not need a Gemini API key or model download."],
];

export default function TabSift() {
  return <div className="page inspector-page tabsift-page"><div className="container">
    <div className="inspector-breadcrumb"><Link to="/products">Products</Link><span>/</span><span>TabSift</span></div>
    <SectionReveal className="inspector-heading reveal-stagger">
      <span className="section-label">PRODUCT 003 · INTENT-AWARE BROWSER AGENT</span>
      <h1 className="section-heading">A browser agent that knows when to stay quiet.</h1>
      <p className="section-description">A small voice-first task assistant that nudges you at the interval you choose. Tap the floating launcher, hold to speak, review the transcript, and save it to Google Tasks.</p>
      <div className="inspector-privacy"><span className="product-live-dot" /> No model key · editable voice transcript · nothing added without your click</div>
    </SectionReveal>
    <section className="tabsift-hero card"><div><span className="card-tag">TRY THE EXTENSION</span><h2>Useful when it matters.<br/><em>Quiet the rest of the time.</em></h2><p>Set a reminder interval and get a small launcher on the active page. Hold to speak, review what TabSift heard, and send the task to Google Tasks. No Gemini API key or model download is needed.</p><div className="tabsift-hero-actions"><a className="btn btn--primary" href="/tabsift-extension.zip" download>Download extension <span aria-hidden="true">↓</span></a><a className="btn btn--outline" href="https://developers.google.com/workspace/tasks" target="_blank" rel="noreferrer">About Google Tasks ↗</a></div><small>The extension is also in the repository at <code>products/tabsift-extension</code>. Chrome Web Store publishing is not configured yet.</small></div><div className="tabsift-orbit" aria-hidden="true"><span>↗</span><i/><i/><i/></div></section>
    <section className="tabsift-steps"><div className="tabsift-section-heading"><span className="card-tag">FOUR SMALL STEPS</span><h2>Keep you in control.</h2></div><div className="tabsift-step-grid">{STEPS.map(([n,title,description])=><article className="card tabsift-step" key={n}><small>{n}</small><h3>{title}</h3><p>{description}</p></article>)}</div></section>
    <section className="tabsift-demo-note card"><div><span className="card-tag">GET STARTED</span><h2>Load it in Chrome</h2><p>Download and unzip the extension. Open <code>chrome://extensions</code>, enable Developer mode, choose Load unpacked, and select the unzipped folder. Open TabSift Settings and choose an interval. Chrome will ask to let the extension show its launcher on websites. When the launcher appears, hold to speak and review your draft before saving.</p><p>To send tasks to Google, configure your own Chrome Extension OAuth client and connect Google Tasks in Settings. The voice assistant does not require a Gemini API key.</p></div><div className="tabsift-links"><Link to="/products">← All products</Link><a href="https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions" target="_blank" rel="noreferrer">Chrome extension permissions ↗</a><a href="https://developers.google.com/workspace/tasks/reference/rest/v1/tasks/insert" target="_blank" rel="noreferrer">Google Tasks API ↗</a></div></section>
  </div></div>;
}
