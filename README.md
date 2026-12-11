# ClassReady — Device Check & Troubleshooting Assistant

A browser-only pre-class readiness check and troubleshooting assistant for **camera, microphone, and speakers**, built with **HTML5, CSS3, and vanilla JavaScript (ES modules)** using native browser APIs. All audio and video stay strictly on the user's device—nothing is recorded, stored remotely, or uploaded.

## Demo Videos

- **Walkthrough & Demo Recordings:** [Watch on Google Drive](https://drive.google.com/drive/folders/1Sx8Q94M5YpD5Uh4AqDdt7QSY4wguwcOd?usp=sharing)

---

## Key Features

- **Local System & Permission Inspection:** Detects browser and operating system (with User-Agent Client Hints fallback), checks `window.isSecureContext` (handling the `localhost` exception), checks `navigator.mediaDevices` availability, and queries/watches camera & microphone permissions without ever requesting media automatically on page load.
- **Independent, Explicit Device Checks:**
  - **Camera:** Live `<video>` preview, track `ended`/`mute`/`unmute` detection, and device switching without interrupting the microphone.
  - **Microphone:** Real-time Web Audio API (`AnalyserNode`) input level meter, suspended `AudioContext` recovery, and a 4-second silent-microphone hint.
  - **Speakers:** Plays a real 440 Hz tone via `AudioContext` and asks the user to confirm audibility (**Yes, I heard it** / **No**).
- **Working-Device Baseline & External-Device Fallback:** Tracks the last working device label in memory (`lastWorkingDevice`), detects newly plugged-in external devices via `devicechange`, and offers a one-click **Switch back to working camera/microphone** button if an external device fails or stays silent.
- **Context-Aware Troubleshooting Assistant:** Guides users one step at a time using their detected browser (Chrome, Edge, Firefox, Safari), OS (Windows, macOS, Android, iOS, ChromeOS), permission state, and exact media error, with **Yes, it worked** / **No, next step** feedback and session history (`sessionStorage` with in-memory fallback).
- **Sanitized Support Diagnostics:** Generates a copyable summary (system info, secure context, permissions, device labels without raw `deviceId` values, selected & baseline devices, test outcomes, sanitized errors, suspected causes, step responses, retest outcomes, and unresolved issues) with a read-only textarea fallback if Clipboard access is unavailable.
- **Full Resource Cleanup:** Stops all `MediaStreamTrack`s, removes event listeners, cancels `requestAnimationFrame`, clears timers, disconnects audio nodes, and closes `AudioContext` instances on **Reset checks** and `pagehide`.

---

## Failure Scenarios & Edge Cases Handled

| Scenario | How ClassReady Handles It |
| :--- | :--- |
| **Browser permission blocked** | Detects `permission === "denied"` + `NotAllowedError` and provides Chrome, Edge, Firefox, or Safari-specific site-settings steps. |
| **OS permission blocked** | When browser permission is `granted` (or `unsupported`) and `NotAllowedError` still occurs, guides the user to OS privacy controls without falsely claiming JS inspected OS settings. |
| **Device already in use (`NotReadableError`)** | Explains that another app (such as Zoom/Teams), a hardware/driver issue, or an OS restriction may be blocking the device. |
| **No device connected / unplugged (`NotFoundError`, `OverconstrainedError`, `ended`)** | Distinguishes missing/disconnected hardware from pre-permission empty device lists and stops frozen video previews cleanly. |
| **Prompt dismissed or pending** | Distinguishes `NotAllowedError` while `permission === "prompt"` as dismissed/unanswered (not blocked), shows a 6-second waiting hint while pending, prevents duplicate `getUserMedia` calls, and stops stale streams if they resolve late. |
| **Insecure HTTP connection** | Uses `window.isSecureContext` (respecting `localhost`), guards missing `navigator.mediaDevices`, and points the user to an HTTPS link. |

---

## Tech Stack

- **HTML5 & CSS3** — Semantic markup and responsive layout for desktop, tablet, and mobile viewports.
- **Vanilla JavaScript (ES Modules)** — Standard browser `.js` modules with no frontend framework, no TypeScript, and no backend.
- **Native Browser APIs** — `MediaDevices` (`getUserMedia`, `enumerateDevices`, `devicechange`), Permissions API, Web Audio API (`AudioContext`, `AnalyserNode`, `OscillatorNode`), Clipboard API, and `sessionStorage`.

---

## How to Run Locally

1. **Clone or download the repository:**
   ```bash
   git clone https://github.com/RamanKumar00/Class-Ready.git
   cd Class-Ready
   ```
2. **Open with a local static server:**
   - Open the folder in VS Code and click **Go Live** (Live Server extension) on [`index.html`](index.html), **or** host the files on any static web server (such as GitHub Pages, Netlify, or Vercel).
   - Open the local `http://localhost` URL shown in your browser.
3. Click **Check my devices** and choose **Allow** when prompted.

> **Why a local `http://localhost` or `https://` URL is required:** Browsers block JavaScript ES module imports (`<script type="module">`) and restrict `getUserMedia()` camera/microphone permissions on `file://` URLs, while `http://localhost` and `https://` are treated as secure contexts.

---

## Architecture

- [`index.html`](index.html) — Application shell (`#app`), stylesheet link (`./src/styles.css`), and ES module entry script (`./src/main.js`).
- [`src/main.js`](src/main.js) — Application bootstrapper that mounts the UI into `#app`.
- [`src/system.js`](src/system.js) — Browser/OS detection (with User-Agent Client Hints fallback), Permissions API querying & `change` watching, and `AudioContext` constructor resolution.
- [`src/readiness.js`](src/readiness.js) — Centralized overall class readiness state machine (`Not checked yet`, `Checking your devices`, `Checks incomplete`, `Ready for class!`, `Issues found`).
- [`src/troubleshooting.js`](src/troubleshooting.js) — Context-aware troubleshooting step generator and suspected-cause classifier.
- [`src/ui.js`](src/ui.js) — UI rendering, independent camera/microphone `getUserMedia` lifecycle, live preview, Web Audio microphone meter, speaker tone test, device switching & baseline fallback, resource cleanup, `sessionStorage` history, and support diagnostics.
- [`src/styles.css`](src/styles.css) — Responsive desktop, tablet, and mobile styling.
- [`tests/readiness.test.js`](tests/readiness.test.js), [`tests/system.test.js`](tests/system.test.js), & [`tests/troubleshooting.test.js`](tests/troubleshooting.test.js) — Zero-dependency unit tests (`node --test`).

---

## Testing & Verification

- **Automated Unit Tests (`node --test`):** 24 zero-dependency tests across 3 files pass, verifying overall readiness states, browser/OS detection, Client Hints, permission label mapping, troubleshooting step generation (blocked, dismissed, busy, missing, invalid device, unsupported API, insecure HTTP, external-device fallback), and suspected-cause classification.
- **Manual Browser Verification:** Verified locally on Windows in **Microsoft Edge** (`localhost`, camera & microphone active). Additional verification across the latest **Google Chrome**, **Firefox**, or **Safari** with multi-device external hardware is recommended before production class use.

---

## Known Limitations

- Browsers do not consistently expose permission status; Safari and some privacy configurations return **Not reported by browser**.
- A `NotReadableError` can indicate another app using the device, a hardware/driver fault, or an OS privacy restriction; web pages cannot reliably tell those apart, so guidance presents them as possibilities.
- Browsers hide device counts and labels until permission is granted; an empty pre-permission device list is never treated as proof of missing hardware.
- User-Agent strings can report both Windows 10 and Windows 11 as `Windows NT 10.0`; the UI notes this ambiguity unless User-Agent Client Hints distinguishes them.
- The page cannot detect visually black camera frames or physically confirm speaker sound without user confirmation.

---

## AI Usage Disclosure

AI assistance was used to scaffold, debug, and review the HTML/CSS/JavaScript implementation, browser API edge cases, troubleshooting wording, unit tests, and documentation. Example prompt used:

- *"Build ClassReady — Device Check & Troubleshooting Assistant, a browser-only pre-class readiness tool for non-technical students, parents, and tutors using HTML5, CSS3, vanilla JavaScript (ES modules), and native browser APIs. Detect browser, OS, secure context, and permission states without requesting media automatically; run independent camera, audio-verified microphone, and speaker confirmation checks with device switching and working-device fallback; calculate overall Class Readiness states without false successes; provide browser/OS-specific troubleshooting across blocked, OS-restricted, busy, missing, dismissed, and insecure HTTP scenarios; and generate a sanitized copyable diagnostics report."*
