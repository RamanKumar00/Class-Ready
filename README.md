# ClassReady — Device Check & Troubleshooting Assistant

A browser-only pre-class readiness check and troubleshooting assistant for **camera, microphone, and speakers**, built with **HTML5, CSS3, and vanilla JavaScript (ES modules)** using native browser APIs. All audio and video stay strictly on the user's device—nothing is recorded, stored remotely, or uploaded.

## Demo Video

- **Walkthrough & Demo Recording:** [Watch on Google Drive](https://drive.google.com/file/d/13_usPVOHVCBIAcy-zdgsZyH61V1_ZN3o/view?usp=sharing)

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
- **Vanilla JavaScript (ES Modules)** — Pure `.js` modules with no TypeScript, no frontend framework, and no backend.
- **Native Browser APIs** — `MediaDevices` (`getUserMedia`, `enumerateDevices`, `devicechange`), Permissions API, Web Audio API (`AudioContext`, `AnalyserNode`, `OscillatorNode`), Clipboard API, and `sessionStorage`.
- **Vite & Vitest** — Optional local dev server/bundler and unit test runner.

---

## Run Locally (Pure HTML, CSS & JS — No Build Step Required)

Because ClassReady uses standard HTML5, CSS3, and native browser JavaScript ES modules (`./src/main.js` and `./src/styles.css`), **you do not need Node.js, TypeScript, or any build step** to run it:

1. **Clone or download the repository:**
   ```bash
   git clone https://github.com/RamanKumar00/Class-Ready.git
   cd Class-Ready
   ```
2. **Start any local static HTTP server** (choose one):
   - **VS Code Live Server:** Open the folder in VS Code and click **Go Live** on [`index.html`](index.html).
   - **Python (built-in):**
     ```bash
     python -m http.server 5173
     ```
   - **Or static file server / hosting:** Deploy directly to GitHub Pages, Netlify, or Vercel.
3. Open `http://localhost:5173/` in your browser.
4. Click **Check my devices** and choose **Allow** when prompted.

> **Why use a local server instead of opening `index.html` directly (`file://`)?**
> Browsers restrict JavaScript ES module imports (`<script type="module">`) and block camera/microphone `getUserMedia()` permissions on `file://` URLs, whereas `http://localhost` (and `https://`) is treated as a trusted secure context.

### Optional: Vite Dev Server & Automated Tests

`package.json` includes `vite` and `vitest` solely as optional developer utilities (for running the unit test suite or creating a minified bundle):

```bash
npm install
npm test        # Run the 14 Vitest unit tests
npm run dev     # Optional Vite static dev server (http://localhost:5173/)
npm run build   # Optional minified production bundle in dist/
```

---

## Architecture

- [`index.html`](index.html) — Application shell (`#app`), stylesheet link (`./src/styles.css`), and ES module entry script (`./src/main.js`).
- [`src/main.js`](src/main.js) — Application bootstrapper that mounts the UI into `#app`.
- [`src/system.js`](src/system.js) — Browser/OS detection (with User-Agent Client Hints fallback), Permissions API querying & `change` watching, and `AudioContext` constructor resolution.
- [`src/troubleshooting.js`](src/troubleshooting.js) — Context-aware troubleshooting step generator and suspected-cause classifier.
- [`src/ui.js`](src/ui.js) — UI rendering, independent camera/microphone `getUserMedia` lifecycle, live preview, Web Audio microphone meter, speaker tone test, device switching & baseline fallback, resource cleanup, `sessionStorage` history, and support diagnostics.
- [`src/styles.css`](src/styles.css) — Responsive desktop, tablet, and mobile styling.
- [`tests/system.test.js`](tests/system.test.js) & [`tests/troubleshooting.test.js`](tests/troubleshooting.test.js) — Vitest unit tests.

---

## Browser & OS Testing

- **Automated Unit Tests (`npm test`):** 14 Vitest tests across 2 files pass, verifying browser/OS detection, Client Hints, permission label mapping, troubleshooting step generation (blocked, dismissed, busy, missing, invalid device, unsupported API, insecure HTTP, external-device fallback), and suspected-cause classification.
- **Build & Syntax Checks:** `node --check` on all `src/*.js` modules, `npm run build` (`vite build`), `npm run dev`, and `npm run preview` succeeded.
- **Manual Browser Verification:** Verified locally on Windows in **Microsoft Edge** (`localhost`, camera & microphone active). Additional testing across the latest **Google Chrome**, **Firefox**, or **Safari** with multi-device external hardware is recommended before production class use.

---

## Known Limitations

- Browsers do not consistently expose permission status; Safari and some privacy configurations return **Not reported by browser**.
- A `NotReadableError` can indicate another app using the device, a hardware/driver fault, or an OS privacy restriction; web pages cannot reliably tell those apart, so guidance presents them as possibilities.
- Browsers hide device counts and labels until permission is granted; an empty pre-permission device list is never treated as proof of missing hardware.
- User-Agent strings can report both Windows 10 and Windows 11 as `Windows NT 10.0`; the UI notes this ambiguity unless User-Agent Client Hints distinguishes them.
- The page cannot detect visually black camera frames or physically confirm speaker sound without user confirmation.

---

## AI Usage Disclosure

AI assistance was used to scaffold, debug, and review the HTML/CSS/JavaScript implementation, browser API edge cases, troubleshooting wording, unit tests, and documentation. Example prompts used:

- *"Build a vanilla JavaScript browser device check that independently requests camera and microphone access and classifies common media errors without overstating what the browser can detect."*
- *"Audit the existing ClassReady application for media lifecycle race conditions, device-switching bugs, troubleshooting edge cases, diagnostics completeness, and responsive layout issues."*

---

## Optional Developer Scripts

- `npm test` — run Vitest unit tests (`vitest run`).
- `npm run dev` — optional Vite local static server.
- `npm run build` — optional minified production bundle in `dist/`.
- `npm run preview` — preview the bundled `dist/` folder.
