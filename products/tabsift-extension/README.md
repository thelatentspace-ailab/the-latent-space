# TabSift

A Chrome side panel and optional voice-first task assistant. Configure a recurring interval; a small launcher appears in the active webpage, opens a compact corner chat, and lets you dictate a task. You review the transcript and choose when to send it to Google Tasks. The voice flow does not use Gemini or require an AI API key.

## Load in Chrome

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Choose **Load unpacked** and select this `tabsift-extension` folder.
3. Pin TabSift, open its Settings, choose a reminder interval, and save it.
4. Chrome will ask for optional alarms/notifications and access to HTTP/HTTPS websites. Website access is needed only so the launcher can appear on the active page. You can revoke this in `chrome://extensions` → TabSift → **Site access**.
5. When the launcher appears, click it, hold **Hold to speak**, review or edit the transcript, then press **Add to Google Tasks**.

The extension requests a broad website permission because the reminder launcher is meant to work across sites. It injects the small launcher on the active tab only when the configured alarm fires; it does not scan or scrape page content in the background. The page-reading feature is separate and requires an explicit **Allow and read once** action. Browser-internal and Chrome Web Store pages remain restricted by Chrome.

Speech recognition uses the browser's Web Speech API; Chrome may process audio through its speech service. You can type into the task box instead. The voice assistant uses simple local parsing for “today” and “tomorrow”; other phrases stay in the task title for you to review.

## Connect Google Tasks (optional)

Google Tasks sync needs a client ID you own. The placeholder in this source cannot authenticate.

1. Create a Google Cloud project and enable **Google Tasks API**.
2. Configure the OAuth consent screen for your account.
3. Create an OAuth client with application type **Chrome Extension**, using the extension ID shown at `chrome://extensions`.
4. Put the client ID into `oauth2.client_id` in `manifest.json`, then reload TabSift.
5. Open TabSift Settings and choose **Connect Google Tasks**.

For local unpacked development, Chrome may give a different extension ID unless you set a stable key. Use Google's current Chrome Extension OAuth setup instructions. Once connected, the voice launcher saves tasks to the first existing Google Task list (or creates a TabSift list if none exists). Due dates are date-only; Google Tasks does not preserve times.

## Optional Gemini page analysis

The original page-analysis feature is separate from voice capture. Add your own API key from [Google AI Studio](https://aistudio.google.com/apikey) in Settings. The page excerpt remains local until you explicitly select **Analyze for a reminder**, then it is sent directly to Google's Gemini API. Model availability, free quota, cost and data terms depend on Google's current offering.

## Permissions and data

- No history permission, link following, or automatic task creation.
- Broad HTTP/HTTPS site access is optional and requested when you enable scheduled voice reminders; it supports displaying the launcher across sites. The launcher does not read page text.
- The optional focus timer is independent of page reading.
- Speech text is shown in an editable draft. Google receives the task only after you click **Add to Google Tasks** and authorize the extension.
- Google Tasks OAuth and Gemini API keys are separate. Voice capture needs the former, but not the latter.

This is a developer-loadable prototype and is not published in the Chrome Web Store.
