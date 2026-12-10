# ClassReady — Device Check & Troubleshooting Assistant

A browser-only pre-class readiness check and troubleshooting assistant for camera, microphone, and speakers built with HTML5, CSS3, vanilla TypeScript, Vite, and native browser APIs. Audio and video are processed locally on the user's device and are never uploaded or recorded.

## Tech stack

- **HTML5 & CSS3** — Semantic markup and responsive layout for desktop, tablet, and mobile viewports.
- **Vanilla TypeScript** — Strict TypeScript (`strict: true`) with no frontend framework or backend.
- **Vite** — Development server and production bundler.
- **Native Browser APIs** — `navigator.mediaDevices` (`getUserMedia`, `enumerateDevices`, `devicechange`), Permissions API (`navigator.permissions`), Web Audio API (`AudioContext`, `AnalyserNode`, `OscillatorNode`), Clipboard API (`navigator.clipboard`), and `sessionStorage`.
- **Vitest** — Unit testing for system detection and troubleshooting logic.

## Installation & local setup

1. Install Node.js 20.19+ or 22.12+.
2. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/RamanKumar00/Class-Ready.git
   cd Class-Ready
   npm install
   ```
   *(Or run `npm ci` for a clean install from `package-lock.json`.)*
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open the local URL shown by Vite (for example `http://localhost:5173/`).
5. Click **Check my devices** to request camera and microphone access, and choose **Allow** when prompted.

To run type-checking, tests, and create/preview a production build:

```bash
npm run typecheck
npm test
npm run build
npm run preview
```

Camera and microphone access requires a secure context: HTTPS, or a browser's trusted `localhost` development origin. The page never requests media access automatically on load.

## Architecture

- [`index.html`](index.html) — Application shell (`#app`) and module entry script.
- [`src/main.ts`](src/main.ts) — Mounts the UI into `#app` and loads global styles.
- [`src/system.ts`](src/system.ts) — Browser/OS detection (with User-Agent Client Hints fallback), Permissions API querying and `change` watching, and `AudioContext` constructor resolution.
- [`src/troubleshooting.ts`](src/troubleshooting.ts) — Context-aware, step-by-step troubleshooting generator and suspected-cause classifier for browser/OS permissions, hardware/busy errors, unsupported APIs, and insecure contexts.
- [`src/ui.ts`](src/ui.ts) — UI rendering, independent camera/microphone `getUserMedia` lifecycle, live video preview, Web Audio API microphone input meter, local speaker tone playback, device switching, resource cleanup, `sessionStorage`-backed history (with in-memory fallback), and sanitized support diagnostics.
- [`src/styles.css`](src/styles.css) — Responsive layout and visual styling for desktop, tablet, and mobile viewports.
- [`tests/system.test.ts`](tests/system.test.ts) & [`tests/troubleshooting.test.ts`](tests/troubleshooting.test.ts) — Vitest unit tests.

## Checks and troubleshooting

- Browser and operating-system names/versions are inferred from the user agent and User-Agent Client Hints where available.
- Camera and microphone permissions are queried and watched for external changes where the browser supports the Permissions API. `prompt` is shown as **Not granted yet** because the browser cannot tell this page whether a prompt was dismissed.
- Camera and microphone are requested independently, so one unavailable device does not hide the other result. The preview and microphone level are driven by live local media streams. Device choices appear after access is granted, and switching one device does not stop the other.
- The speaker test plays a brief local tone via Web Audio API and asks the user whether they heard it; it does not claim to measure speaker health or volume.
- Troubleshooting instructions use the detected browser, operating system, permission state, and media error name (`NotAllowedError`, `NotFoundError`, `NotReadableError`, `OverconstrainedError`, `NotSupportedError`, `SecurityError`). If the browser does not expose a cause, the page says so rather than asserting an OS-level block.
- The diagnostics summary includes system details, secure-context and API status, reported permissions, discovered device labels (without raw `deviceId` values), selected devices, check results, error names/messages, suspected causes, troubleshooting steps and user responses, retest outcomes, and unresolved issues. If clipboard access is unavailable, the summary is shown in a read-only textarea for manual copying.

## Browser and OS testing

Automated Vitest unit tests verify browser/OS detection, permission label mapping, troubleshooting step selection, and suspected-cause classification. In this workspace, Vite dev server startup, TypeScript type-checking (`npm run typecheck`), and production build (`npm run build`) succeeded; however, live Chrome DevTools browser automation was not connected (`DevToolsActivePort` unavailable) and physical camera/microphone/speaker hardware and a second browser (Firefox, Edge, or Safari) were not tested here. Please verify on the latest Chrome and at least one additional browser with physical devices before relying on it in class.

## Known limitations

- Browsers do not consistently expose permission status. Safari and some privacy-focused configurations may return **Not reported by browser**.
- A `NotReadableError` can mean a device is busy, experiencing a hardware/driver fault, or blocked by operating-system privacy settings; web pages cannot reliably distinguish these causes. Guidance presents them as possibilities.
- A browser may hide device counts and names until permission is granted. An empty device list before a successful access request is not treated as proof that no hardware exists.
- User-Agent strings can hide or simplify operating-system versions. In particular, Windows 10 and 11 may both report `Windows NT 10.0`; the UI notes this ambiguity unless Client Hints reliably distinguishes them.
- This page cannot detect whether a camera image is visually black or guarantee that a speaker produced audible sound. The user confirms those observations.
- Device access is released by **Reset checks** or when the page is closed/hidden.

## AI use

AI assistance was used to scaffold, debug, and review the TypeScript implementation, browser API edge cases, troubleshooting wording, tests, and documentation. Example prompts:

- “Build a vanilla TypeScript browser device check that independently requests camera and microphone access and classifies common media errors without overstating what the browser can detect.”
- “Audit the existing ClassReady application for media lifecycle race conditions, device-switching bugs, troubleshooting edge cases, diagnostics completeness, and responsive layout issues.”

## Scripts

- `npm run dev` — start Vite development server.
- `npm run typecheck` — run strict TypeScript type checking (`tsc --noEmit`).
- `npm test` — run Vitest unit tests (`vitest run`).
- `npm run build` — type-check and create a production build in `dist/`.
- `npm run preview` — preview the production build.
