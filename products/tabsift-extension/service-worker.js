const NUDGE_ALARM = "tabsift-task-nudge";
const TASK_SCOPE = "https://www.googleapis.com/auth/tasks";

// The toolbar click captures the tab and opens the side panel from a real
// browser action, which is the gesture Chrome associates with activeTab.
let invokedTabId = null;
chrome.action.onClicked.addListener((tab) => {
  invokedTabId = tab.id ?? null;
  if (tab.id != null) chrome.storage.session.set({ tabsiftInvokedTabId: tab.id });
  if (tab.windowId != null) chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {});
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "tabsift:get-invoked-tab") {
    if (invokedTabId != null) { sendResponse({ tabId: invokedTabId }); return; }
    chrome.storage.session.get("tabsiftInvokedTabId").then((saved) => sendResponse({ tabId: saved.tabsiftInvokedTabId ?? null })).catch(() => sendResponse({ tabId: null }));
    return true;
  }
  if (message?.type === "tabsift:add-task") {
    addGoogleTask(message.text).then(sendResponse).catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== NUDGE_ALARM) return;
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (tab?.id && /^https?:/.test(tab.url || "")) {
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["voice-widget.js"] });
      return;
    } catch { /* Use a browser notification when the active page is restricted. */ }
  }
  chrome.notifications.create("tabsift-task-nudge", {
    type: "basic", iconUrl: "icons/icon-128.png", title: "TabSift · quick task capture",
    message: "Need to remember something? Click to open your voice task assistant.", priority: 1,
  });
});
chrome.notifications.onClicked.addListener(async (id) => {
  if (id !== "tabsift-task-nudge") return;
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (tab?.windowId != null) chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {});
});

chrome.runtime.onInstalled.addListener(async () => {
  const { tabsiftIntervalMinutes } = await chrome.storage.local.get("tabsiftIntervalMinutes");
  if (tabsiftIntervalMinutes) scheduleNudge(tabsiftIntervalMinutes);
});
chrome.runtime.onStartup.addListener(async () => {
  const { tabsiftIntervalMinutes } = await chrome.storage.local.get("tabsiftIntervalMinutes");
  if (tabsiftIntervalMinutes) scheduleNudge(tabsiftIntervalMinutes);
});

function scheduleNudge(minutes) {
  chrome.alarms.create(NUDGE_ALARM, { delayInMinutes: minutes, periodInMinutes: minutes });
}

function parseTask(text) {
  let title = String(text || "").replace(/\s+/g, " ").trim();
  title = title.replace(/^(hey\s+)?tabsift[, ]*/i, "").replace(/^(please\s+)?(add|create|make)\s+(a\s+)?(task|todo|to-do|reminder)\s+(to\s+)?/i, "").replace(/^remind me to\s+/i, "").replace(/^do\s+/i, "").trim();
  let dueDate = "";
  const day = new Date();
  const match = title.match(/\b(today|tomorrow)\b/i);
  if (match) {
    if (match[1].toLowerCase() === "tomorrow") day.setDate(day.getDate() + 1);
    dueDate = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    title = title.replace(match[0], "").replace(/\s{2,}/g, " ").trim();
  }
  if (!title || title.length < 2) throw new Error("Say what you need to do, for example: ‘Add a reminder to call the dentist tomorrow.’");
  return { title: title.slice(0, 180), dueDate };
}

async function addGoogleTask(text) {
  const task = parseTask(text);
  const permission = await chrome.permissions.contains({ origins: ["https://tasks.googleapis.com/*"] });
  if (!permission) return { ok: false, error: "Connect Google Tasks in TabSift Settings first." };
  const token = await new Promise((resolve, reject) => chrome.identity.getAuthToken({ interactive: false, scopes: [TASK_SCOPE] }, (result) => {
    const error = chrome.runtime.lastError;
    if (error) return reject(new Error("Connect Google Tasks in TabSift Settings first. " + error.message));
    const value = typeof result === "string" ? result : result?.token;
    if (!value) return reject(new Error("Connect Google Tasks in TabSift Settings first."));
    resolve(value);
  }));
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const listsResponse = await fetch("https://tasks.googleapis.com/tasks/v1/users/@me/lists?maxResults=100", { headers });
  const lists = await listsResponse.json();
  if (!listsResponse.ok) throw new Error(lists.error?.message || "Couldn't load your Google Task lists.");
  let list = lists.items?.find((item) => item.title === "TabSift") || lists.items?.[0];
  if (!list) {
    const response = await fetch("https://tasks.googleapis.com/tasks/v1/users/@me/lists", { method: "POST", headers, body: JSON.stringify({ title: "TabSift" }) });
    list = await response.json(); if (!response.ok) throw new Error(list.error?.message || "Couldn't create a Google Task list.");
  }
  const response = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(list.id)}/tasks`, {
    method: "POST", headers,
    body: JSON.stringify({ title: task.title, notes: "Captured by TabSift voice assistant.", ...(task.dueDate ? { due: `${task.dueDate}T00:00:00.000Z` } : {}) }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || "Google Tasks couldn't save this item.");
  return { ok: true, title: task.title, dueDate: task.dueDate };
}
