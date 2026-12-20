const keyInput = document.getElementById("apiKey");
const modelInput = document.getElementById("model");
const status = document.getElementById("status");
const nudgeStatus = document.getElementById("nudgeStatus");
chrome.storage.local.get(["geminiKey", "geminiModel", "tabsiftIntervalMinutes"]).then((data) => {
  keyInput.value = data.geminiKey || "";
  modelInput.value = data.geminiModel || "gemini-3.5-flash-lite";
  document.getElementById("interval").value = String(data.tabsiftIntervalMinutes || 0);
});
document.getElementById("settingsForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const key = keyInput.value.trim();
  if (!key) { status.textContent = "Enter a key, or use Forget key."; return; }
  const granted = await chrome.permissions.request({ origins: ["https://generativelanguage.googleapis.com/*"] });
  if (!granted) { status.textContent = "Permission was not granted. Your key was not saved."; return; }
  await chrome.storage.local.set({ geminiKey: key, geminiModel: modelInput.value.trim() || "gemini-3.5-flash-lite" });
  status.textContent = "Saved on this device.";
});
document.getElementById("nudgeForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const minutes = Number(document.getElementById("interval").value);
  if (!minutes) {
    await chrome.alarms.clear("tabsift-task-nudge");
    await chrome.storage.local.remove("tabsiftIntervalMinutes");
    nudgeStatus.textContent = "Scheduled nudges turned off.";
    return;
  }
  const granted = await chrome.permissions.request({
    permissions: ["alarms", "notifications"],
    origins: ["http://*/*", "https://*/*"],
  });
  if (!granted) { nudgeStatus.textContent = "Permissions declined. No schedule was saved."; return; }
  await chrome.storage.local.set({ tabsiftIntervalMinutes: minutes });
  await chrome.alarms.clear("tabsift-task-nudge");
  chrome.alarms.create("tabsift-task-nudge", { delayInMinutes: minutes, periodInMinutes: minutes });
  nudgeStatus.textContent = `Saved. A task-capture launcher will appear every ${minutes < 60 ? `${minutes} minutes` : `${minutes / 60} hour${minutes > 60 ? "s" : ""}`} on your active webpage.`;
});
document.getElementById("previewAssistant").addEventListener("click", async () => {
  try {
    const permission = await chrome.permissions.contains({ origins: ["https://*/*", "http://*/*"] });
    if (!permission) { nudgeStatus.textContent = "Save a reminder schedule first and approve website access."; return; }
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !/^https?:/.test(tab.url || "")) { nudgeStatus.textContent = "Open a regular website tab first."; return; }
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["voice-widget.js"] });
    nudgeStatus.textContent = "Launcher preview added to your active tab.";
  } catch (error) { nudgeStatus.textContent = `Couldn't preview on this tab: ${error.message}`; }
});
document.getElementById("connectTasks").addEventListener("click", async () => {
  const googleStatus = document.getElementById("googleStatus");
  googleStatus.textContent = "Requesting Google Tasks access…";
  const siteAccessPromise = chrome.permissions.request({ origins: ["https://tasks.googleapis.com/*"] });
  // Start OAuth in the same user gesture so Chrome can show its sign-in flow.
  const tokenPromise = new Promise((resolve, reject) => chrome.identity.getAuthToken({ interactive: true, scopes: ["https://www.googleapis.com/auth/tasks"] }, (result) => {
    const error = chrome.runtime.lastError;
    if (error) { reject(new Error(error.message)); return; }
    const token = typeof result === "string" ? result : result?.token;
    if (!token) { reject(new Error("No Google access token returned.")); return; }
    resolve(token);
  }));
  try {
    const [siteAccess] = await Promise.all([siteAccessPromise, tokenPromise]);
    googleStatus.textContent = siteAccess ? "Google Tasks connected. Voice tasks can now be added." : "Google Tasks access was declined.";
  } catch (error) { googleStatus.textContent = `Google connection failed: ${error.message}. Check the OAuth client ID in manifest.json.`; }
});
document.getElementById("forget").addEventListener("click", async () => { await chrome.storage.local.remove(["geminiKey"]); keyInput.value = ""; status.textContent = "API key removed."; });
document.getElementById("clearData").addEventListener("click", async () => {
  await chrome.storage.local.clear(); keyInput.value = ""; modelInput.value = "gemini-3.5-flash-lite";
  document.getElementById("interval").value = "0"; await chrome.alarms.clear("tabsift-task-nudge");
  status.textContent = "All saved TabSift settings cleared."; nudgeStatus.textContent = "";
});
