(() => {
  if (document.getElementById("tabsift-voice-assistant")) { document.getElementById("tabsift-voice-assistant").shadowRoot?.querySelector(".panel")?.classList.add("open"); return; }
  const host = document.createElement("div"); host.id = "tabsift-voice-assistant";
  const root = host.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = `:host{all:initial;position:fixed;z-index:2147483647;right:22px;bottom:22px;font-family:Inter,system-ui,-apple-system,sans-serif;color:#f1f7f7}*{box-sizing:border-box}.launcher{display:flex;align-items:center;gap:10px;padding:8px 14px 8px 8px;border:1px solid #427879;border-radius:28px;background:#0c1921;color:#eaf6f5;box-shadow:0 8px 35px #0008;cursor:pointer;animation:rise .35s ease both}.orb{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#8ff9e7,#238c90 62%,#18353d);color:#092023;font-size:16px;box-shadow:0 0 18px #5ce0d477}.label{font-size:12px;font-weight:600}.label small{display:block;margin-top:1px;font-size:10px;font-weight:400;color:#a9c2c3}.panel{display:none;position:absolute;right:0;bottom:54px;width:min(350px,calc(100vw - 30px));padding:18px;border:1px solid #35515a;border-radius:20px;background:linear-gradient(145deg,#12212b,#091319);box-shadow:0 18px 65px #000b;animation:rise .22s ease both}.panel.open{display:block}.top{display:flex;align-items:center;justify-content:space-between}.top strong{font-size:14px}.top button{border:0;background:transparent;color:#9cb2b7;font-size:20px;cursor:pointer}.panel p{margin:8px 0 14px;color:#a9b9bf;font-size:11px;line-height:1.5}.mic{width:100%;height:54px;border:1px solid #378280;border-radius:15px;background:#133138;color:#91f3e2;font-size:13px;font-weight:700;cursor:pointer;transition:.18s}.mic.listening{background:#563b48;border-color:#dc7792;color:#ffd9e3;box-shadow:0 0 22px #e0697a44}.mic span{padding-right:6px;font-size:18px;vertical-align:-2px}.transcript{width:100%;min-height:76px;margin-top:11px;padding:10px;border:1px solid #30444e;border-radius:11px;resize:vertical;background:#0b161d;color:#eef7f7;font:12px/1.5 Inter,system-ui,-apple-system,sans-serif}.transcript::placeholder{color:#81969d}.save{width:100%;margin-top:9px;padding:11px;border:0;border-radius:10px;background:#83e7d9;color:#08201e;font-weight:700;cursor:pointer}.save:disabled{opacity:.45;cursor:wait}.status{min-height:16px;margin-top:8px;color:#9eb1b7;font-size:10px;line-height:1.5}.status.ok{color:#8df0c1}.status.error{color:#ffb6a5}.hint{display:flex;justify-content:space-between;margin-top:10px;color:#728990;font-size:9px}@keyframes rise{from{opacity:0;transform:translateY(9px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation-duration:.01ms!important;transition-duration:.01ms!important}}`;
  const panel = document.createElement("section"); panel.className = "panel";
  panel.innerHTML = `<div class="top"><strong>Quick task capture</strong><button class="close" aria-label="Close">×</button></div><p>Hold to speak, or type a task. We’ll show the words before adding anything.</p><button class="mic" type="button"><span>◉</span> Hold to speak</button><textarea class="transcript" maxlength="280" placeholder="e.g. Add a reminder to call the dentist tomorrow"></textarea><button class="save" type="button">Add to Google Tasks</button><div class="status" role="status"></div><div class="hint"><span>Speech recognition may use Chrome’s speech service.</span><span>TabSift</span></div>`;
  const launcher = document.createElement("button"); launcher.className = "launcher"; launcher.innerHTML = `<span class="orb">✦</span><span class="label">Capture a thought<small>Tap to speak a task</small></span>`;
  root.append(style, panel, launcher); (document.body || document.documentElement).append(host);
  const status = panel.querySelector(".status"), transcript = panel.querySelector(".transcript"), mic = panel.querySelector(".mic"), save = panel.querySelector(".save");
  launcher.onclick = () => panel.classList.toggle("open"); panel.querySelector(".close").onclick = () => panel.classList.remove("open");
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  if (!Speech) { mic.disabled = true; mic.textContent = "Voice unavailable · type below"; }
  else {
    recognition = new Speech(); recognition.lang = navigator.language || "en-US"; recognition.interimResults = true; recognition.continuous = false;
    recognition.onstart = () => { mic.classList.add("listening"); mic.innerHTML = "<span>●</span> Listening… release to finish"; status.textContent = "Listening on this device/browser…"; };
    recognition.onresult = (event) => { transcript.value = [...event.results].map((result) => result[0].transcript).join(" "); };
    recognition.onerror = (event) => { status.textContent = event.error === "not-allowed" ? "Microphone access was denied. You can type the task instead." : `Voice capture stopped (${event.error}). You can type instead.`; status.className = "status error"; resetMic(); };
    recognition.onend = () => resetMic();
    const start = (event) => { event.preventDefault(); try { mic.setPointerCapture?.(event.pointerId); recognition.start(); } catch { /* already listening */ } };
    const stop = (event) => { event.preventDefault(); try { recognition.stop(); } catch { /* not started */ } };
    mic.addEventListener("pointerdown", start); mic.addEventListener("pointerup", stop); mic.addEventListener("pointercancel", stop); mic.addEventListener("pointerleave", (event) => { if (event.buttons) stop(event); });
    mic.addEventListener("keydown", (event) => { if ((event.key === " " || event.key === "Enter") && !event.repeat) start(event); });
    mic.addEventListener("keyup", (event) => { if (event.key === " " || event.key === "Enter") stop(event); });
  }
  function resetMic() { mic.classList.remove("listening"); if (Speech) mic.innerHTML = "<span>◉</span> Hold to speak"; }
  save.onclick = async () => {
    const text = transcript.value.trim(); if (!text) { status.textContent = "Say or type what you need to do first."; status.className = "status error"; return; }
    save.disabled = true; save.textContent = "Saving…"; status.textContent = "Sending the task to Google Tasks…"; status.className = "status";
    try {
      const result = await chrome.runtime.sendMessage({ type: "tabsift:add-task", text });
      if (!result?.ok) throw new Error(result?.error || "Could not save the task.");
      status.textContent = `Added “${result.title}” to Google Tasks${result.dueDate ? ` · due ${result.dueDate}` : ""}.`;
      status.className = "status ok"; transcript.value = "";
    } catch (error) { status.textContent = error.message || "Could not reach TabSift. Open the extension panel and try again."; status.className = "status error"; }
    finally { save.disabled = false; save.textContent = "Add to Google Tasks"; }
  };
})();
