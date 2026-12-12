import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import SectionReveal from "../components/SectionReveal";
import { compareProjectPhotos, generateProjectChecklist, PROJECTLENS_MODEL, runProjectAgent } from "../services/projectLens";
import "../styles/products.css";

const STORAGE_KEY = "tls-projectlens-v1";
const INITIAL_STEPS = [
  { text: "Attach the side panels to the base", done: false },
  { text: "Install the shelves", done: false },
  { text: "Attach the back panel", done: false },
  { text: "Check that the bookshelf stands straight", done: false },
];

function readSaved() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); } catch { return {}; }
}

function makeDemoPhoto(stage) {
  const canvas = document.createElement("canvas");
  canvas.width = 900; canvas.height = 650;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#eee9df"; ctx.fillRect(0, 0, 900, 650);
  ctx.fillStyle = "#d6c6ac"; ctx.fillRect(95, 520, 710, 32);
  ctx.fillStyle = "#98734f"; ctx.fillRect(255, 145, 390, 385);
  ctx.fillStyle = "#b38b61"; ctx.fillRect(277, 164, 346, 345);
  ctx.fillStyle = "#76553a"; ctx.fillRect(277, 164, 22, 345); ctx.fillRect(601, 164, 22, 345);
  ctx.fillStyle = "#ead9bd"; ctx.fillRect(299, 178, 302, 317);
  ctx.fillStyle = "#76553a";
  ctx.fillRect(299, 480, 302, 15);
  if (stage === "after") {
    ctx.fillRect(299, 278, 302, 17); ctx.fillRect(299, 378, 302, 17);
    ctx.fillStyle = "#4c7580"; ctx.fillRect(326, 226, 70, 50);
    ctx.fillStyle = "#bb735d"; ctx.fillRect(412, 211, 58, 67);
    ctx.fillStyle = "#55755b"; ctx.fillRect(490, 239, 74, 38);
    ctx.fillStyle = "#d8bd79"; ctx.fillRect(329, 319, 54, 59);
    ctx.fillStyle = "#65738c"; ctx.fillRect(397, 335, 77, 43);
  }
  ctx.fillStyle = "#41392f"; ctx.font = "600 18px sans-serif"; ctx.textAlign = "center";
  ctx.fillText(stage === "before" ? "START OF BUILD" : "SHELVES INSTALLED", 450, 602);
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(new File([blob], `${stage}-bookshelf.jpg`, { type: "image/jpeg" }), "image/jpeg", .9)));
}

function ImageDrop({ label, file, preview, onFile, onClear }) {
  const inputRef = useRef(null);
  const [drag, setDrag] = useState(false);
  return <div className={`lens-drop ${drag ? "is-dragging" : ""}`} onDragOver={(event) => { event.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(event) => { event.preventDefault(); setDrag(false); onFile(event.dataTransfer.files?.[0]); }}>
    <input ref={inputRef} type="file" accept="image/*" aria-label={`Choose ${label.toLowerCase()} image`} onChange={(event) => onFile(event.target.files?.[0])} />
    <div className="lens-image-top"><span>{label}</span>{file && <button type="button" onClick={onClear} aria-label={`Remove ${label.toLowerCase()} image`}>Remove</button>}</div>
    {preview ? <img className="lens-photo" src={preview} alt={`${label} project photo`} /> : <button type="button" className="lens-placeholder" onClick={() => inputRef.current?.click()}><span className="lens-upload-glyph">＋</span><strong>Drop a photo here</strong><small>or click to choose · JPG, PNG, WEBP</small></button>}
    {file && <div className="lens-file-name">{file.name}</div>}
  </div>;
}

export default function ProjectLens() {
  const saved = useMemo(readSaved, []);
  const [goal, setGoal] = useState(saved.goal || "Build my bookshelf");
  const [checklist, setChecklist] = useState(saved.checklist || INITIAL_STEPS);
  const [beforeFile, setBeforeFile] = useState(null);
  const [currentFile, setCurrentFile] = useState(null);
  const [beforePreview, setBeforePreview] = useState("");
  const [currentPreview, setCurrentPreview] = useState("");
  const [comparison, setComparison] = useState(null);
  const [agents, setAgents] = useState(null);
  const [history, setHistory] = useState(saved.history || []);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [newStep, setNewStep] = useState("");
  const [editingIndex, setEditingIndex] = useState(-1);
  const [editingText, setEditingText] = useState("");
  const [generatingChecklist, setGeneratingChecklist] = useState(false);
  const [confirmed, setConfirmed] = useState([]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ goal, checklist, history }));
  }, [goal, checklist, history]);

  useEffect(() => {
    return () => {
      if (beforePreview.startsWith("blob:")) URL.revokeObjectURL(beforePreview);
      if (currentPreview.startsWith("blob:")) URL.revokeObjectURL(currentPreview);
    };
  }, [beforePreview, currentPreview]);

  const setPhoto = (side, file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("Choose an image file to continue."); return; }
    if (file.size > 15 * 1024 * 1024) { setError("Each photo must be under 15 MB."); return; }
    setError(""); setComparison(null); setAgents(null); setConfirmed([]);
    const setFile = side === "before" ? setBeforeFile : setCurrentFile;
    const setPreview = side === "before" ? setBeforePreview : setCurrentPreview;
    setPreview((previous) => { if (previous.startsWith("blob:")) URL.revokeObjectURL(previous); return URL.createObjectURL(file); });
    setFile(file);
  };

  const loadDemo = async () => {
    setError("");
    const [before, after] = await Promise.all([makeDemoPhoto("before"), makeDemoPhoto("after")]);
    setPhoto("before", before); setPhoto("current", after);
    setChecklist(INITIAL_STEPS.map((item, i) => ({ ...item, done: i === 0 })));
  };

  const generateChecklist = async () => {
    if (!goal.trim()) { setError("Enter a project goal before generating its checklist."); return; }
    setGeneratingChecklist(true); setError(""); setStage("Loading the free browser model…");
    try {
      const generated = await generateProjectChecklist(goal.trim(), (event) => {
        if (Number.isFinite(event?.progress)) setStage(`Downloading the browser model… ${Math.round(event.progress)}%`);
        else if (event?.status === "running") setStage(`${event.role} is building your checklist in the browser…`);
      });
      setChecklist(generated);
      setEditingIndex(-1); setAgents(null); setConfirmed([]);
    } catch (generationError) {
      setError(generationError.message || "The checklist could not be generated.");
    } finally { setGeneratingChecklist(false); setStage(""); }
  };

  const analyze = async () => {
    if (!beforeFile || !currentFile) { setError("Add both the starting photo and the current progress photo."); return; }
    if (!goal.trim()) { setError("Describe the project goal first."); return; }
    setBusy(true); setError(""); setComparison(null); setAgents(null); setConfirmed([]);
    try {
      setStage("OpenCV is aligning the photos and marking changed regions…");
      const result = await compareProjectPhotos(beforeFile, currentFile);
      setComparison(result);
      setStage("Loading the free browser model…");
      const resultAgents = await runProjectAgent({ comparison: result, goal, checklist, onProgress: (event) => {
        if (Number.isFinite(event?.progress)) setStage(`Downloading the browser model… ${Math.round(event.progress)}%`);
        else if (event?.status === "running") setStage(`${event.role} is analyzing locally…`);
      } });
      setAgents(resultAgents);
      setStage("");
      setHistory((items) => [{ id: crypto.randomUUID(), time: new Date().toISOString(), goal, summary: resultAgents.verifier.evidenceSummary || "Progress photos analyzed", changedPercent: result.changedPercent, nextStep: resultAgents.planner.nextStep || "Review the checklist" }, ...items].slice(0, 12));
    } catch (analysisError) {
      setError(analysisError.message || "The analysis could not finish.");
      setStage("");
    } finally { setBusy(false); }
  };

  const confirmSuggestions = () => {
    const indexes = agents?.verifier?.suggestedCompletions || [];
    const accepted = indexes.map((index) => index - 1).filter((index) => Number.isInteger(index) && index >= 0 && index < checklist.length);
    if (!accepted.length) { setConfirmed([]); return; }
    setChecklist((items) => items.map((item, index) => accepted.includes(index) ? { ...item, done: true } : item));
    setConfirmed(accepted);
  };

  const toggleStep = (index) => setChecklist((items) => items.map((item, i) => i === index ? { ...item, done: !item.done } : item));
  const addStep = (event) => { event.preventDefault(); if (!newStep.trim()) return; setChecklist((items) => [...items, { text: newStep.trim(), done: false }]); setNewStep(""); };
  const beginEditStep = (index) => { setEditingIndex(index); setEditingText(checklist[index].text); };
  const saveStepEdit = (index) => {
    if (!editingText.trim()) return;
    setChecklist((items) => items.map((item, i) => i === index ? { ...item, text: editingText.trim() } : item));
    setEditingIndex(-1); setEditingText("");
  };
  const deleteStep = (index) => {
    setChecklist((items) => items.filter((_, i) => i !== index));
    if (editingIndex === index) setEditingIndex(-1);
  };
  const downloadLog = () => {
    const report = { product: "ProjectLens", goal, checklist, history, exportedAt: new Date().toISOString(), model: PROJECTLENS_MODEL, note: "Visual model output is a suggestion; checklist changes require user confirmation." };
    const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "projectlens-progress.json"; anchor.click(); URL.revokeObjectURL(url);
  };

  return <div className="page inspector-page projectlens-page"><div className="container">
    <div className="inspector-breadcrumb"><Link to="/products">Products</Link><span>/</span><span>ProjectLens</span></div>
    <SectionReveal className="inspector-heading reveal-stagger">
      <span className="section-label">PRODUCT 002 · OPEN-CV + LOCAL AGENT TEAM</span>
      <h1 className="section-heading">Make project progress visible.</h1>
      <p className="section-description">Compare progress photos, inspect the changed areas, and get a cautious next-step suggestion from a small team of local AI agents.</p>
      <div className="inspector-privacy"><span className="product-live-dot" /> Photos and inference stay in this browser; model downloads once from Hugging Face.</div>
    </SectionReveal>

    <div className="lens-workspace">
      <section className="lens-main card">
        <div className="lens-section-head"><div><span className="card-tag">YOUR PROJECT</span><h2>What are you working on?</h2></div><div className="lens-project-actions"><button className="inspector-demo-button" type="button" onClick={loadDemo}>Load bookshelf demo</button><button className="inspector-demo-button lens-generate-button" type="button" onClick={generateChecklist} disabled={generatingChecklist}>{generatingChecklist ? "Generating…" : "✦ Generate from goal"}</button></div></div>
        <label className="lens-field"><span>Project goal</span><input value={goal} onChange={(event) => setGoal(event.target.value)} maxLength={120} placeholder="e.g. Build my bookshelf" /></label>
        <div className="lens-checklist-head"><strong>Progress checklist</strong><span>{checklist.filter((item) => item.done).length}/{checklist.length} confirmed</span></div>
        <div className="lens-checklist">{checklist.map((item, index) => <div className={`lens-check-item ${item.done ? "is-done" : ""}`} key={`${index}-${item.text}`}><input type="checkbox" aria-label={`Mark step ${index + 1} complete`} checked={item.done} onChange={() => toggleStep(index)} />{editingIndex === index ? <input className="lens-step-edit" aria-label={`Edit step ${index + 1}`} value={editingText} maxLength={100} onChange={(event) => setEditingText(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") saveStepEdit(index); if (event.key === "Escape") setEditingIndex(-1); }} /> : <span>{item.text}</span>}<small>{String(index + 1).padStart(2, "0")}</small><div className="lens-step-actions">{editingIndex === index ? <><button type="button" onClick={() => saveStepEdit(index)} aria-label={`Save step ${index + 1}`}>Save</button><button type="button" onClick={() => setEditingIndex(-1)} aria-label="Cancel editing step">Cancel</button></> : <><button type="button" onClick={() => beginEditStep(index)} aria-label={`Edit step ${index + 1}`}>Edit</button><button type="button" onClick={() => deleteStep(index)} aria-label={`Delete step ${index + 1}`}>Delete</button></>}</div></div>)}</div>
        <form className="lens-add-step" onSubmit={addStep}><input value={newStep} onChange={(event) => setNewStep(event.target.value)} maxLength={100} placeholder="Add a project step…" aria-label="New project step" /><button type="submit" aria-label="Add checklist step">＋</button></form>
        <div className="lens-photos-heading"><span className="card-tag">PHOTO EVIDENCE</span><small>For best alignment, take photos from a similar angle.</small></div>
        <div className="lens-photo-grid">
          <ImageDrop label="STARTING PHOTO" file={beforeFile} preview={beforePreview} onFile={(file) => setPhoto("before", file)} onClear={() => { setBeforeFile(null); setBeforePreview(""); setComparison(null); setAgents(null); }} />
          <ImageDrop label="CURRENT PROGRESS" file={currentFile} preview={currentPreview} onFile={(file) => setPhoto("current", file)} onClear={() => { setCurrentFile(null); setCurrentPreview(""); setComparison(null); setAgents(null); }} />
        </div>
        <div className="lens-analyze-row"><div><strong>Three local agents, one orchestrated review</strong><small>Visual Observer → Evidence Verifier → Next Step Planner</small></div><button className="btn btn--primary" type="button" disabled={busy || !beforeFile || !currentFile} onClick={analyze}>{busy ? "Analyzing…" : "Analyze progress"}<span aria-hidden="true"> →</span></button></div>
        {stage && <div className="lens-status" role="status"><span className="lens-spinner" />{stage}</div>}
        {error && <div className="inspector-error" role="alert">{error}</div>}
      </section>

      <aside className="lens-side">
        <section className="lens-agent-card card"><span className="card-tag">LOCAL AGENT CREW</span><h2>Specialists with clear jobs.</h2>
          <div className="lens-agent-row"><span className="lens-agent-icon">01</span><div><strong>Visual Observer</strong><small>Reads both photos and changed areas</small></div></div>
          <div className="lens-agent-row"><span className="lens-agent-icon">02</span><div><strong>Evidence Verifier</strong><small>Checks claims against your checklist</small></div></div>
          <div className="lens-agent-row"><span className="lens-agent-icon">03</span><div><strong>Next Step Planner</strong><small>Suggests one checklist-based action</small></div></div>
          <div className="lens-model-chip"><span className="product-live-dot" />SmolVLM 256M<small>· Transformers.js · browser · free</small></div>
        </section>
        <section className="lens-agent-card lens-how-card card"><span className="card-tag">COMPUTER VISION</span><h3>OpenCV does the measuring.</h3><p>ORB feature matching aligns the photos when possible. A pixel-difference mask marks areas that changed; the vision agent interprets the evidence. Camera angle and lighting can affect the overlay.</p><span className="lens-cv-badge">OPENCV.JS · RUNS IN BROWSER</span></section>
      </aside>
    </div>

    {comparison && <section className="lens-results" aria-live="polite">
      <div className="inspector-results-heading"><div><span className="card-tag">VISUAL COMPARISON</span><h2>What changed?</h2><p>{comparison.method} · {comparison.changedPercent.toFixed(1)}% of image pixels changed</p></div></div>
      <div className="lens-comparison-grid"><figure className="lens-result-image card"><figcaption>STARTING PHOTO</figcaption><img src={beforePreview} alt="Starting project state" /></figure><figure className="lens-result-image card"><figcaption>CHANGED AREAS <span className="lens-red-key">■</span></figcaption><img src={comparison.overlayUrl} alt="OpenCV overlay highlights changed areas in red" /></figure></div>
      {agents && <div className="lens-agent-results">
        <article className="lens-result-panel card"><div className="lens-result-title"><span className="lens-agent-icon">01</span><div><small>VISUAL OBSERVER</small><h3>Observed changes</h3></div></div><ul>{(agents.visual.observedChanges || []).map((item, index) => <li key={index}>{item}</li>)}</ul>{agents.visual.uncertainty && <p className="lens-caveat">Uncertainty: {agents.visual.uncertainty}</p>}</article>
        <article className="lens-result-panel card"><div className="lens-result-title"><span className="lens-agent-icon">02</span><div><small>EVIDENCE VERIFIER</small><h3>Review before confirming</h3></div></div><p>{agents.verifier.evidenceSummary || "The agent could not summarize the visual evidence."}</p>{agents.verifier.suggestedCompletions?.length > 0 ? <><div className="lens-suggestion-list">{agents.verifier.suggestedCompletions.map((number) => { const i = number - 1; return checklist[i] ? <span key={number}>Step {number}: {checklist[i].text}</span> : null; })}</div>{confirmed.length ? <p className="lens-confirmed">✓ Your confirmation was saved to this device.</p> : <button className="btn btn--primary lens-confirm-button" type="button" onClick={confirmSuggestions}>Confirm suggested steps</button>}</> : <p className="lens-caveat">No checklist step had enough visual evidence to suggest completion. You can update the checklist yourself.</p>}</article>
        <article className="lens-result-panel lens-plan-panel card"><div className="lens-result-title"><span className="lens-agent-icon">03</span><div><small>NEXT STEP PLANNER</small><h3>Suggested next action</h3></div></div><p>{agents.planner.nextStep || "Review your checklist and add the next project step."}</p>{agents.planner.safetyNote && <p className="lens-caveat">{agents.planner.safetyNote}</p>}</article>
      </div>}
      {!agents && <p className="lens-waiting-note">OpenCV finished. The local browser model is needed for agent observations.</p>}
    </section>}

    <section className="lens-history"><div className="inspector-results-heading"><div><span className="card-tag">ON THIS DEVICE</span><h2>Project journal</h2><p>Checklist and recent analyses are saved locally in this browser.</p></div>{history.length > 0 && <button className="inspector-demo-button" type="button" onClick={downloadLog}>Export project JSON</button>}</div>
      {history.length ? <div className="lens-history-list">{history.map((item) => <article className="lens-history-item card" key={item.id}><time>{new Date(item.time).toLocaleString()}</time><strong>{item.summary}</strong><span>{item.changedPercent.toFixed(1)}% changed</span><p>Next: {item.nextStep}</p></article>)}</div> : <div className="lens-empty-history card">Your confirmed progress and analysis notes will appear here.</div>}
    </section>

    <section className="lens-setup-footer card"><div><span className="card-tag">FREE IN-BROWSER MODEL</span><h2>No local server or API key needed.</h2><p>ProjectLens downloads the quantized SmolVLM model from Hugging Face on first use, then caches it in your browser. Your photos are processed on your device. Initial download and inference speed depend on your connection and hardware.</p></div><div className="lens-commands"><code>{PROJECTLENS_MODEL}</code><span className="lens-cv-badge">TRANSFORMERS.JS · Q4 · WEBGPU / WASM</span><a href="https://huggingface.co/HuggingFaceTB/SmolVLM-256M-Instruct" target="_blank" rel="noreferrer">Model details ↗</a></div></section>
  </div></div>;
}
