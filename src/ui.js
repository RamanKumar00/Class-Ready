import { calculateReadiness } from "./readiness.js";
import {
  getAudioContextConstructor,
  getSystemInfo,
  permissionLabel,
  readPermission,
  watchPermission,
} from "./system.js";
import { buildTroubleshootingSteps, describeSuspectedCause } from "./troubleshooting.js";

const initialTest = () => ({ status: "not-tested" });
const displayStatus = {
  "not-tested": "Not tested",
  checking: "Checking…",
  passed: "Working",
  failed: "Needs attention",
};

const markup = `
  <header class="site-header">
    <a class="brand" href="#" aria-label="ClassReady home">
      <span class="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none"><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5h7A2.5 2.5 0 0 1 16 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 4 16.5v-9Z" stroke="currentColor" stroke-width="1.8"/><path d="m16 10 4-2v8l-4-2M7.5 12l2.5 2.5 5-5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </span>
      <span>ClassReady</span>
    </a>
    <button class="button button-quiet" id="reset-checks" type="button">
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3.3 7A7 7 0 1 1 3 11M3.3 3.8V7h3.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
      Reset checks
    </button>
  </header>

  <main class="page-shell">
    <section class="welcome" aria-labelledby="welcome-title">
      <div>
        <p class="eyebrow">BEFORE YOUR CLASS</p>
        <h1 id="welcome-title">Get ready for your next class</h1>
        <p class="welcome-copy">Check your camera, microphone and speakers before joining your live class.</p>
        <p class="privacy-inline"><span aria-hidden="true">▣</span> Your camera and microphone stay on this device. Nothing is recorded or sent.</p>
      </div>
      <div class="welcome-icon" aria-hidden="true">
        <svg viewBox="0 0 120 100" fill="none"><rect x="14" y="13" width="72" height="58" rx="8" fill="#EFF6FF" stroke="#BFDBFE" stroke-width="2"/><path d="M26 27h47M26 38h32" stroke="#93C5FD" stroke-width="3" stroke-linecap="round"/><circle cx="48" cy="57" r="13" fill="#DBEAFE"/><path d="m42 57 4 4 8-9" stroke="#2563EB" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><rect x="72" y="48" width="35" height="35" rx="10" fill="#2563EB"/><path d="M82 61a7.5 7.5 0 0 1 15 0v5a7.5 7.5 0 0 1-15 0v-5ZM89.5 73v5m-6 0h12" stroke="white" stroke-width="2.5" stroke-linecap="round"/></svg>
      </div>
    </section>

    <section class="overview-grid" aria-label="System information and readiness">
      <article class="panel system-panel">
        <div class="section-heading">
          <div><p class="eyebrow">YOUR DEVICE</p><h2>System information</h2></div>
          <span class="info-symbol" aria-hidden="true" title="Browser and device details are read locally">i</span>
        </div>
        <div class="system-grid">
          <div class="info-item"><span>Browser</span><strong id="browser-info">Checking…</strong></div>
          <div class="info-item"><span>Operating system</span><strong id="os-info">Checking…</strong></div>
          <div class="info-item"><span>Secure connection</span><strong id="secure-info">Checking…</strong></div>
          <div class="info-item"><span>Device access</span><strong id="api-info">Checking…</strong></div>
        </div>
      </article>
      <article class="panel readiness-panel" aria-live="polite">
        <p class="eyebrow">CLASS READINESS</p>
        <div class="readiness-line"><span class="readiness-dot" id="readiness-dot"></span><h2 id="readiness-title">Not checked yet</h2></div>
        <p id="readiness-copy">Check your camera, microphone and speakers before joining your class.</p>
        <ul class="readiness-summary" id="readiness-summary" hidden></ul>
        <div class="readiness-actions">
          <button class="button button-primary" id="run-check" type="button">
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3.5 10.5 8 15l8.5-10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
            Check my devices
          </button>
          <button class="button button-success" id="ready-to-join" type="button" hidden>
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3.5 10.5 8 15l8.5-10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
            Ready for class
          </button>
          <button class="button button-outline" id="readiness-troubleshoot" type="button" hidden>Fix issues below</button>
        </div>
      </article>
    </section>

    <section class="section-block" aria-labelledby="devices-heading">
      <div class="section-heading devices-heading">
        <div><p class="eyebrow">DEVICE CHECK</p><h2 id="devices-heading">Your audio and video</h2></div>
        <p class="section-hint">Choose Allow if your browser asks for access.</p>
      </div>
      <div class="device-grid">
        <article class="panel device-card" id="camera-card">
          <div class="card-title-row">
            <span class="device-icon camera-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><rect x="3" y="6" width="13" height="12" rx="2.5" stroke="currentColor" stroke-width="1.8"/><path d="m16 10 5-3v10l-5-3" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></span>
            <div class="card-title"><h3>Camera</h3><span class="permission-line">Permission: <strong id="camera-permission">Checking…</strong></span></div>
            <span class="status-pill status-neutral" id="camera-status">Not tested</span>
          </div>
          <div class="camera-preview">
            <video id="camera-preview" autoplay muted playsinline aria-label="Live camera preview"></video>
            <div class="preview-placeholder" id="camera-placeholder"><span class="preview-camera-icon">◉</span><span>Your camera preview appears here</span></div>
          </div>
          <label class="field-label" for="camera-select">Camera</label>
          <select class="device-select" id="camera-select" disabled><option value="">Run the check to find cameras</option></select>
          <p class="card-message" id="camera-message" aria-live="polite">Your camera is not active until you choose to run the check.</p>
          <button class="button button-secondary fallback-button" id="camera-fallback" type="button" hidden></button>
          <button class="text-button trouble-shortcut" data-problem="black-screen" type="button">Camera looks black?</button>
        </article>

        <article class="panel device-card" id="microphone-card">
          <div class="card-title-row">
            <span class="device-icon mic-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><rect x="9" y="3" width="6" height="12" rx="3" stroke="currentColor" stroke-width="1.8"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3m-4 0h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span>
            <div class="card-title"><h3>Microphone</h3><span class="permission-line">Permission: <strong id="microphone-permission">Checking…</strong></span></div>
            <span class="status-pill status-neutral" id="microphone-status">Not tested</span>
          </div>
          <div class="mic-meter-wrap">
            <div class="meter-label"><span>Speak to test your microphone</span><span id="meter-label">Waiting for check</span></div>
            <div class="mic-meter" id="mic-meter" role="meter" aria-label="Microphone input level" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span id="mic-meter-fill"></span></div>
            <p class="meter-hint">The level responds to sound picked up by your microphone.</p>
          </div>
          <label class="field-label" for="microphone-select">Microphone</label>
          <select class="device-select" id="microphone-select" disabled><option value="">Run the check to find microphones</option></select>
          <p class="card-message" id="microphone-message" aria-live="polite">Your microphone is not active until you choose to run the check.</p>
          <button class="button button-secondary fallback-button" id="microphone-fallback" type="button" hidden></button>
          <button class="text-button trouble-shortcut" data-problem="microphone" type="button">Others can’t hear me?</button>
        </article>

        <article class="panel device-card" id="speaker-card">
          <div class="card-title-row">
            <span class="device-icon speaker-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M4 10v4h4l5 4V6l-5 4H4Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M17 9a5 5 0 0 1 0 6m2.5-8a8.5 8.5 0 0 1 0 10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span>
            <div class="card-title"><h3>Speakers</h3><span class="permission-line">A short sound plays on this device</span></div>
            <span class="status-pill status-neutral" id="speaker-status">Not tested</span>
          </div>
          <div class="speaker-test-box">
            <span class="sound-waves" aria-hidden="true">)))</span>
            <div><strong>Play a test sound</strong><span>Make sure your volume is turned up.</span></div>
            <button class="button button-secondary" id="play-sound" type="button">Play sound</button>
          </div>
          <div class="speaker-question" id="speaker-question" hidden>
            <p>Did you hear the sound?</p>
            <div class="speaker-answers"><button class="button button-success" id="heard-yes" type="button">Yes, I heard it</button><button class="button button-outline" id="heard-no" type="button">No</button></div>
          </div>
          <p class="card-message" id="speaker-message" aria-live="polite">This plays a brief tone; it cannot measure speaker volume.</p>
          <button class="text-button trouble-shortcut" data-problem="speaker" type="button">I can’t hear anyone?</button>
        </article>
      </div>
    </section>

    <section class="support-grid" aria-label="Troubleshooting and support">
      <article class="panel troubleshooting-panel">
        <div class="section-heading">
          <div><p class="eyebrow">LET’S FIX IT</p><h2>Troubleshooting assistant</h2></div>
          <span class="assistant-mark" aria-hidden="true">✦</span>
        </div>
        <p class="support-intro">Choose what’s going wrong. We’ll guide you through one step at a time.</p>
        <div class="trouble-controls">
          <label class="field-label" for="problem-select">What do you need help with?</label>
          <select class="device-select" id="problem-select">
            <option value="camera">My camera isn’t working</option>
            <option value="black-screen">My camera shows a black screen</option>
            <option value="microphone">Others can’t hear me</option>
            <option value="speaker">I can’t hear anyone</option>
            <option value="permission">The browser didn’t ask for permission</option>
            <option value="connection">My class connection is unstable</option>
          </select>
          <button class="button button-secondary" id="start-troubleshooting" type="button">Show me how to fix it</button>
        </div>
        <div class="trouble-step" id="trouble-step" aria-live="polite">
          <span class="step-number">STEP <strong id="step-count">—</strong></span>
          <h3 id="step-title">Your next step will appear here</h3>
          <p id="step-detail">Select a problem above to get help.</p>
          <div class="step-actions" id="step-actions" hidden>
            <span>Did this fix it?</span>
            <button class="button button-success" id="step-yes" type="button">Yes, it worked</button>
            <button class="button button-outline" id="step-no" type="button">No, next step</button>
          </div>
          <p class="trouble-complete" id="trouble-complete" hidden></p>
        </div>
      </article>

      <article class="panel history-panel">
        <div class="section-heading">
          <div><p class="eyebrow">THIS SESSION</p><h2>Troubleshooting history</h2></div>
          <span class="history-count" id="history-count">0</span>
        </div>
        <p class="support-intro">Checks and steps you’ve tried are listed here.</p>
        <ul class="history-list" id="history-list"><li class="history-empty">Your activity will appear here.</li></ul>
      </article>
    </section>

    <section class="panel diagnostics-panel" id="diagnostics-panel" aria-labelledby="diagnostics-heading">
      <div class="diagnostics-copy">
        <span class="diagnostics-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        <div><p class="eyebrow">NEED A HAND?</p><h2 id="diagnostics-heading">Share a helpful support summary</h2><p>Copy your check results and steps tried to send to your class support team.</p></div>
      </div>
      <div class="diagnostics-actions"><button class="button button-primary" id="copy-diagnostics" type="button">Copy diagnostics for support</button><p class="copy-feedback" id="copy-feedback" role="status" aria-live="polite"></p></div>
      <textarea class="diagnostics-fallback" id="diagnostics-fallback" aria-label="Diagnostics text to copy manually" readonly hidden></textarea>
    </section>

    <aside class="privacy-note"><span aria-hidden="true"><svg viewBox="0 0 20 20" fill="none"><rect x="4" y="8" width="12" height="9" rx="2" stroke="currentColor" stroke-width="1.6"/><path d="M7 8V5.8a3 3 0 0 1 6 0V8" stroke="currentColor" stroke-width="1.6"/></svg></span><p><strong>Your privacy matters.</strong> Camera and microphone access starts only when you choose the device check. Audio and video are processed locally, never recorded, uploaded or stored by ClassReady.</p></aside>
  </main>
  <footer class="site-footer"><span>ClassReady <span class="footer-divider">·</span> A quick check before class</span><span>Need help? Share your diagnostics with your tutor or support team.</span></footer>
`;

const SESSION_HISTORY_KEY = "classready.session.history.v1";
const MAX_HISTORY_ENTRIES = 50;

function loadSessionHistory() {
  try {
    const raw = window.sessionStorage?.getItem(SESSION_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item) =>
          typeof item === "object" &&
          item !== null &&
          typeof item.time === "string" &&
          typeof item.message === "string",
      )
      .slice(0, MAX_HISTORY_ENTRIES);
  } catch {
    return [];
  }
}

function saveSessionHistory(entries) {
  try {
    window.sessionStorage?.setItem(
      SESSION_HISTORY_KEY,
      JSON.stringify(entries.slice(0, MAX_HISTORY_ENTRIES)),
    );
  } catch {
    // Session storage may be blocked in private contexts or full; keep history in memory.
  }
}

function clearSessionHistory() {
  try {
    window.sessionStorage?.removeItem(SESSION_HISTORY_KEY);
  } catch {
    // Ignore storage access errors on reset.
  }
}

export function startApp(root) {
  root.innerHTML = markup;

  let system = {
    browser: "Checking…",
    browserVersion: "",
    operatingSystem: "Checking…",
    operatingSystemVersion: "",
    secureContext: window.isSecureContext,
    mediaDevicesAvailable: Boolean(navigator.mediaDevices?.getUserMedia),
  };
  let cameraPermission = "unsupported";
  let microphonePermission = "unsupported";
  let cameraTest = initialTest();
  let microphoneTest = initialTest();
  let speakerTest = "not-tested";
  let speakerError;
  let speakerResponse;
  let speakerPending = false;
  let microphoneMeterError;
  let microphoneSignalDetected = false;
  let checkGeneration = 0;
  const deviceRequestIds = { camera: 0, microphone: 0 };
  const inFlightRequests = { camera: 0, microphone: 0 };
  const promptTimers = { camera: 0, microphone: 0 };
  let cameraStream = null;
  let microphoneStream = null;
  const trackCleanups = { camera: () => {}, microphone: () => {} };
  let audioContext = null;
  let audioSourceNode = null;
  let analyserNode = null;
  let resumeClickCleanup = null;
  let animationFrame = 0;
  let silentMicTimer = 0;
  let speakerAudioContext = null;
  let speakerTimer = 0;
  let cameraDevices = [];
  let microphoneDevices = [];
  const hasEnumeratedDevices = { camera: false, microphone: false };
  const lastWorkingDevice = { camera: null, microphone: null };
  let history = loadSessionHistory();
  const retestOutcomes = [];
  let hadFailure = { camera: false, microphone: false, speaker: false };
  let troubleshootingSolved = false;
  let troubleshootingSteps = [];
  let stepIndex = 0;
  let permissionCleanups = [];
  let deviceChangeCleanup = null;

  const byId = (id) => {
    const element = root.querySelector(`#${id}`);
    if (!element) throw new Error(`Missing interface element: ${id}`);
    return element;
  };
  const setText = (id, value) => {
    byId(id).textContent = value;
  };
  const addHistory = (message) => {
    history.unshift({
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      message,
    });
    if (history.length > MAX_HISTORY_ENTRIES) history = history.slice(0, MAX_HISTORY_ENTRIES);
    saveSessionHistory(history);
    renderHistory();
  };
  const renderHistory = () => {
    setText("history-count", String(history.length));
    const list = byId("history-list");
    list.replaceChildren();
    if (history.length === 0) {
      const empty = document.createElement("li");
      empty.className = "history-empty";
      empty.textContent = "Your activity will appear here.";
      list.append(empty);
      return;
    }
    for (const entry of history) {
      const item = document.createElement("li");
      const time = document.createElement("time");
      time.textContent = entry.time;
      const message = document.createElement("span");
      message.textContent = entry.message;
      item.append(time, message);
      list.append(item);
    }
  };
  const setCardStatus = (id, status) => {
    const pill = byId(id);
    pill.textContent = displayStatus[status];
    pill.className = `status-pill status-${status}`;
  };
  const getReadiness = () =>
    calculateReadiness({
      secureContext: system.secureContext,
      mediaDevicesAvailable: system.mediaDevicesAvailable,
      camera: cameraTest,
      microphone: {
        ...microphoneTest,
        awaitingSpeech: Boolean(microphoneStream && microphoneTest.status === "checking" && !microphoneSignalDetected),
      },
      speaker: { status: speakerTest, error: speakerError },
      cameraPermission,
      microphonePermission,
    });
  const updateReadiness = () => {
    const readiness = getReadiness();
    const title = byId("readiness-title");
    const copy = byId("readiness-copy");
    const dot = byId("readiness-dot");
    const summary = byId("readiness-summary");
    const readyButton = byId("ready-to-join");
    const fixButton = byId("readiness-troubleshoot");
    title.className = "readiness-title";
    dot.className = "readiness-dot";
    title.textContent = readiness.heading;
    copy.textContent = readiness.description;
    if (readiness.state === "ready") {
      title.classList.add("text-success");
      dot.classList.add("dot-success");
    } else if (readiness.state === "issues") {
      title.classList.add("text-error");
      dot.classList.add("dot-error");
    } else if (readiness.state === "checking") {
      dot.classList.add("dot-checking");
    }
    summary.replaceChildren();
    if (readiness.details.length > 0) {
      for (const detail of readiness.details) {
        const item = document.createElement("li");
        item.textContent = detail;
        if (readiness.state === "ready") item.className = "is-ok";
        else if (readiness.state === "issues") item.className = "is-issue";
        else item.className = "is-pending";
        summary.append(item);
      }
      summary.hidden = false;
    } else {
      summary.hidden = true;
    }
    readyButton.hidden = readiness.state !== "ready";
    fixButton.hidden = readiness.state !== "issues";
  };
  const renderSystemInfo = () => {
    setText("browser-info", system.browserVersion ? `${system.browser} ${system.browserVersion}` : system.browser);
    setText(
      "os-info",
      system.operatingSystemVersion && !system.operatingSystemVersion.startsWith("Not")
        ? `${system.operatingSystem} ${system.operatingSystemVersion}`
        : system.operatingSystem,
    );
    const secureLabel = !system.secureContext
      ? "Not secure (HTTP)"
      : window.location.protocol === "https:"
        ? "Secure (HTTPS)"
        : "Secure (local test)";
    setText("secure-info", secureLabel);
    byId("secure-info").className = system.secureContext ? "system-good" : "system-bad";
    setText("api-info", system.mediaDevicesAvailable ? "Supported by browser" : "Not supported in this browser");
    byId("api-info").className = system.mediaDevicesAvailable ? "system-good" : "system-bad";
    updateReadiness();
  };
  const renderPermissions = () => {
    setText("camera-permission", permissionLabel(cameraPermission));
    setText("microphone-permission", permissionLabel(microphonePermission));
  };
  const refreshPermissions = async () => {
    [cameraPermission, microphonePermission] = await Promise.all([
      readPermission("camera"),
      readPermission("microphone"),
    ]);
    renderPermissions();
  };
  const errorName = (error) => {
    if (error instanceof DOMException) return error.name;
    if (error instanceof Error) return error.name || "Error";
    return "UnknownError";
  };
  const permissionFor = (kind) => (kind === "camera" ? cameraPermission : microphonePermission);

  const errorMessage = (kind, name) => {
    if (!system.secureContext) {
      return "This page is not secure. Open the class link over HTTPS to use your devices.";
    }
    if (name === "BlackPreview") {
      return "You reported a black camera screen. Check for a lens cover or switch cameras, then run the check again.";
    }
    if (name === "NotSupportedError") {
      return `This browser does not support ${kind} access on this page. Try the latest Chrome, Edge, Firefox, or Safari.`;
    }
    if (name === "NotFoundError" || name === "DevicesNotFoundError") {
      return `No ${kind} was found. Connect a device and try again.`;
    }
    if (name === "OverconstrainedError") {
      return `The selected ${kind} is unavailable or disconnected. Choose another ${kind} or run the check again.`;
    }
    if (name === "NotReadableError" || name === "TrackStartError" || name === "AbortError") {
      return `The ${kind} could not be opened. Another app may be using it, or a hardware, driver, or privacy setting may be blocking it.`;
    }
    if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError") {
      const permission = permissionFor(kind);
      if (permission === "prompt") {
        return `The permission prompt for your ${kind} was dismissed or unanswered. Click “Check my devices” and choose Allow.`;
      }
      if (permission === "granted") {
        return `Your browser allows ${kind} access, so your device’s privacy settings or a system policy may be blocking it.`;
      }
      if (permission === "denied") {
        return `Access to the ${kind} is blocked in your browser. Allow it in site settings, then try again.`;
      }
      return `Access to the ${kind} was not allowed. Check this website’s permission and your device privacy settings.`;
    }
    return `The ${kind} could not be started. Try choosing another ${kind} or copy your diagnostics below for support.`;
  };
  const selectedDeviceId = (kind) => byId(kind === "camera" ? "camera-select" : "microphone-select").value;
  const selectedDeviceLabel = (kind) => {
    const select = byId(kind === "camera" ? "camera-select" : "microphone-select");
    const option = select.selectedOptions[0];
    if (!option || !option.value) return "Default / none selected";
    return option.textContent?.trim() || "Selected device";
  };
  const constraintsFor = (kind) => {
    const deviceId = selectedDeviceId(kind);
    return kind === "camera"
      ? { video: deviceId ? { deviceId: { exact: deviceId } } : true, audio: false }
      : { video: false, audio: deviceId ? { deviceId: { exact: deviceId } } : true };
  };
  const stopStream = (kind) => {
    trackCleanups[kind]();
    trackCleanups[kind] = () => {};
    if (kind === "camera") {
      cameraStream?.getTracks().forEach((track) => track.stop());
      cameraStream = null;
    } else {
      microphoneStream?.getTracks().forEach((track) => track.stop());
      microphoneStream = null;
    }
  };
  const clearPromptTimer = (kind) => {
    if (promptTimers[kind]) {
      window.clearTimeout(promptTimers[kind]);
      promptTimers[kind] = 0;
    }
  };
  const stopMicrophoneMeter = () => {
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    if (silentMicTimer) window.clearTimeout(silentMicTimer);
    silentMicTimer = 0;
    if (resumeClickCleanup) {
      resumeClickCleanup();
      resumeClickCleanup = null;
    }
    try {
      audioSourceNode?.disconnect();
      analyserNode?.disconnect();
    } catch {
      // Ignore disconnect errors on already-closed nodes.
    }
    audioSourceNode = null;
    analyserNode = null;
    if (audioContext && audioContext.state !== "closed") void audioContext.close().catch(() => undefined);
    audioContext = null;
    microphoneSignalDetected = false;
    byId("mic-meter-fill").style.width = "0%";
    byId("mic-meter").setAttribute("aria-valuenow", "0");
    setText("meter-label", "Waiting for check");
  };
  const resumeWithTimeout = async (context, timeoutMs = 400) => {
    if (context.state !== "suspended") return;
    await Promise.race([
      context.resume().catch(() => undefined),
      new Promise((resolve) => window.setTimeout(resolve, timeoutMs)),
    ]);
  };
  const startMicrophoneMeter = async (stream, generation, requestId) => {
    stopMicrophoneMeter();
    const AudioContextConstructor = getAudioContextConstructor();
    if (!AudioContextConstructor) {
      microphoneMeterError = "NotSupportedError";
      setText("meter-label", "Audio meter not supported");
      return;
    }
    try {
      microphoneMeterError = undefined;
      audioContext = new AudioContextConstructor();
      await resumeWithTimeout(audioContext);
      if (generation !== checkGeneration || requestId !== deviceRequestIds.microphone) {
        stopMicrophoneMeter();
        return;
      }
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 512;
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      audioSourceNode = source;
      analyserNode = analyser;
      const samples = new Uint8Array(analyser.fftSize);

      if (audioContext.state === "suspended") {
        setText("meter-label", "Meter paused — click here to resume");
        const meterWrap = byId("mic-meter").parentElement;
        const resumeHandler = () => {
          if (!audioContext || audioContext.state === "closed") return;
          void audioContext
            .resume()
            .then(() => {
              if (audioContext?.state === "running") {
                setText("meter-label", "Listening…");
              }
            })
            .catch(() => undefined);
        };
        if (meterWrap) {
          meterWrap.addEventListener("click", resumeHandler, { once: true });
          resumeClickCleanup = () => meterWrap.removeEventListener("click", resumeHandler);
        }
      }

      silentMicTimer = window.setTimeout(() => {
        if (generation !== checkGeneration || requestId !== deviceRequestIds.microphone) return;
        if (!microphoneSignalDetected && microphoneStream && audioContext?.state === "running") {
          setText("meter-label", "No sound detected yet");
          setText(
            "microphone-message",
            "No sound detected yet — speak into your microphone, check if it’s muted, or switch microphones.",
          );
          updateFallbackButton("microphone");
        }
      }, 4000);

      const paint = () => {
        if (!analyserNode || !audioContext || generation !== checkGeneration || requestId !== deviceRequestIds.microphone) {
          return;
        }
        analyserNode.getByteTimeDomainData(samples);
        let sum = 0;
        for (const sample of samples) {
          const amplitude = (sample - 128) / 128;
          sum += amplitude * amplitude;
        }
        const level = Math.min(100, Math.round(Math.sqrt(sum / samples.length) * 350));
        byId("mic-meter-fill").style.width = `${level}%`;
        byId("mic-meter").setAttribute("aria-valuenow", String(level));
        if (audioContext.state === "running") {
          if (level > 3) {
            if (!microphoneSignalDetected) {
              microphoneSignalDetected = true;
              if (microphoneTest.status !== "passed") {
                setTest("microphone", { status: "passed" });
                recordWorkingDevice("microphone", stream);
                addHistory(
                  `Microphone check passed — sound detected (${lastWorkingDevice.microphone?.label ?? selectedDeviceLabel("microphone")}).`,
                );
              } else {
                setText("microphone-message", "Microphone is active. Sound is being detected.");
              }
            }
            setText("meter-label", "Sound detected");
          } else if (microphoneSignalDetected || silentMicTimer !== 0) {
            setText("meter-label", microphoneSignalDetected ? "Listening…" : "Speak to test");
          }
        }
        animationFrame = window.requestAnimationFrame(paint);
      };
      paint();
    } catch (error) {
      if (generation !== checkGeneration || requestId !== deviceRequestIds.microphone) return;
      const name = errorName(error);
      microphoneMeterError = name;
      stopMicrophoneMeter();
      setText("meter-label", "Input level unavailable");
      addHistory(`Microphone opened, but its level meter could not start (${name}).`);
    }
  };
  const updatePreview = () => {
    const video = byId("camera-preview");
    const stream = cameraStream;
    if (!stream) video.pause();
    video.srcObject = stream;
    byId("camera-placeholder").classList.toggle("is-hidden", Boolean(stream));
    if (stream) {
      void video.play().catch((error) => {
        if (cameraStream !== stream) return;
        const name = errorName(error);
        setTest("camera", { status: "failed", error: name });
        addHistory(`Camera preview could not start (${name}).`);
        beginTroubleshooting("black-screen");
      });
    }
  };
  const availableFallbackFor = (kind) => {
    const baseline = lastWorkingDevice[kind];
    if (!baseline) return null;
    const devices = kind === "camera" ? cameraDevices : microphoneDevices;
    if (devices.length > 0 && !devices.some((device) => device.deviceId === baseline.deviceId)) {
      return null;
    }
    const status = kind === "camera" ? cameraTest.status : microphoneTest.status;
    const isSilentOtherMic =
      kind === "microphone" &&
      status === "passed" &&
      !microphoneSignalDetected &&
      selectedDeviceId("microphone") !== baseline.deviceId;
    if (status === "failed" || isSilentOtherMic) return baseline;
    return null;
  };
  const updateFallbackButton = (kind) => {
    const button = byId(`${kind}-fallback`);
    const fallback = availableFallbackFor(kind);
    if (!fallback) {
      button.hidden = true;
      button.textContent = "";
      return;
    }
    button.textContent = `Switch back to working ${kind}: ${fallback.label}`;
    button.hidden = false;
  };
  const syncSelectToStream = (kind, stream) => {
    const track = kind === "camera" ? stream.getVideoTracks()[0] : stream.getAudioTracks()[0];
    const trackDeviceId = track?.getSettings?.().deviceId;
    if (!trackDeviceId) return;
    const select = byId(kind === "camera" ? "camera-select" : "microphone-select");
    if (Array.from(select.options).some((opt) => opt.value === trackDeviceId)) {
      select.value = trackDeviceId;
    }
  };
  const recordWorkingDevice = (kind, stream) => {
    const track = kind === "camera" ? stream.getVideoTracks()[0] : stream.getAudioTracks()[0];
    const devices = kind === "camera" ? cameraDevices : microphoneDevices;
    const trackDeviceId = track?.getSettings?.().deviceId || "";
    const selectId = selectedDeviceId(kind);
    const resolvedId = trackDeviceId || selectId || (devices[0]?.deviceId ?? "");
    const matched = devices.find((device) => device.deviceId === resolvedId);
    const label = matched?.label || track?.label || selectedDeviceLabel(kind);
    if (resolvedId || (label && !label.startsWith("Default"))) {
      lastWorkingDevice[kind] = { deviceId: resolvedId, label };
    }
    updateFallbackButton(kind);
  };
  const syncDeviceChanges = (kind, previousDevices, nextDevices) => {
    const prevIds = new Set(previousDevices.map((device) => device.deviceId).filter(Boolean));
    const nextIds = new Set(nextDevices.map((device) => device.deviceId).filter(Boolean));
    if (hasEnumeratedDevices[kind]) {
      const added = nextDevices.filter((device) => device.deviceId && !prevIds.has(device.deviceId));
      if (added.length > 0) {
        const addedNames = added
          .map((device, idx) => device.label || `${kind === "camera" ? "Camera" : "Microphone"} ${idx + 1}`)
          .join(", ");
        addHistory(`New ${kind} detected (${addedNames}). Select it in the ${kind} menu to test it.`);
        const status = kind === "camera" ? cameraTest.status : microphoneTest.status;
        if (status === "passed") {
          setText(`${kind}-message`, `New ${kind} detected (${addedNames}). Choose it from the menu above to test it.`);
        }
      }
      const baseline = lastWorkingDevice[kind];
      if (baseline && baseline.deviceId && nextDevices.length > 0 && !nextIds.has(baseline.deviceId)) {
        lastWorkingDevice[kind] = null;
      }
    }
    if (nextDevices.some((device) => Boolean(device.deviceId))) {
      hasEnumeratedDevices[kind] = true;
    }
    updateFallbackButton(kind);
  };
  const refreshDeviceLists = async (generation) => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      if (generation !== checkGeneration) return;
      const prevCameras = cameraDevices;
      const prevMics = microphoneDevices;
      cameraDevices = devices.filter((device) => device.kind === "videoinput");
      microphoneDevices = devices.filter((device) => device.kind === "audioinput");
      populateDeviceSelect("camera", cameraDevices);
      populateDeviceSelect("microphone", microphoneDevices);
      syncDeviceChanges("camera", prevCameras, cameraDevices);
      syncDeviceChanges("microphone", prevMics, microphoneDevices);
    } catch (error) {
      if (generation !== checkGeneration) return;
      const name = errorName(error);
      addHistory(`Could not list devices (${name}).`);
      setText("copy-feedback", `The browser could not list devices (${name}).`);
    }
  };
  const populateDeviceSelect = (kind, devices) => {
    const select = byId(kind === "camera" ? "camera-select" : "microphone-select");
    const previous = select.value;
    select.replaceChildren();
    if (devices.length === 0) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "No devices listed yet";
      select.append(option);
      select.disabled = true;
      return;
    }
    devices.forEach((device, index) => {
      const option = document.createElement("option");
      option.value = device.deviceId;
      option.textContent = device.label || `${kind === "camera" ? "Camera" : "Microphone"} ${index + 1}`;
      select.append(option);
    });
    if (previous && devices.some((device) => device.deviceId === previous)) select.value = previous;
    select.disabled = false;
  };
  const setTest = (kind, test) => {
    if (test.status === "failed") hadFailure[kind] = true;
    else if (test.status === "passed" && hadFailure[kind]) {
      retestOutcomes.push(`${kind === "camera" ? "Camera" : "Microphone"} retest passed`);
      hadFailure[kind] = false;
    }
    if (kind === "camera") cameraTest = test;
    else microphoneTest = test;
    setCardStatus(kind === "camera" ? "camera-status" : "microphone-status", test.status);
    let message;
    const fallback = availableFallbackFor(kind);
    if (test.error) {
      message = errorMessage(kind, test.error);
      if (fallback && test.status === "failed") {
        message += ` Your previously tested ${kind} (${fallback.label}) worked earlier — you can switch back below.`;
      }
    } else if (test.status === "passed") {
      message =
        kind === "camera"
          ? "Camera preview is active."
          : "Microphone is active. Speak to see the input level.";
    } else if (test.status === "checking") {
      message =
        kind === "microphone" && microphoneStream
          ? audioContext?.state === "suspended"
            ? "Microphone connected, but audio detection is paused. Click the microphone meter above, then speak."
            : "Microphone connected. Speak a few words to confirm sound is picked up."
          : "Waiting for browser access…";
    } else {
      message =
        kind === "camera"
          ? "Your camera is not active until you choose to run the check."
          : "Your microphone is not active until you choose to run the check.";
    }
    setText(`${kind}-message`, message);
    updateFallbackButton(kind);
    updateReadiness();
  };
  const attachTrackListeners = (kind, stream, generation, requestId) => {
    trackCleanups[kind]();
    const track = kind === "camera" ? stream.getVideoTracks()[0] : stream.getAudioTracks()[0];
    if (!track) {
      trackCleanups[kind] = () => {};
      return;
    }
    const onEnded = () => {
      const activeStream = kind === "camera" ? cameraStream : microphoneStream;
      if (activeStream !== stream || generation !== checkGeneration || requestId !== deviceRequestIds[kind]) return;
      stopStream(kind);
      if (kind === "camera") updatePreview();
      else stopMicrophoneMeter();
      void refreshDeviceLists(generation).then(() => {
        if (generation !== checkGeneration) return;
        const list = kind === "camera" ? cameraDevices : microphoneDevices;
        const err = list.length === 0 ? "NotFoundError" : "NotReadableError";
        setTest(kind, { status: "failed", error: err });
        addHistory(`${kind === "camera" ? "Camera" : "Microphone"} disconnected or stopped unexpectedly.`);
        beginTroubleshooting(kind);
      });
    };
    const onMute = () => {
      const activeStream = kind === "camera" ? cameraStream : microphoneStream;
      if (activeStream !== stream) return;
      if (kind === "camera") {
        setText(
          "camera-message",
          "Camera connected, but the video feed appears muted or covered. Check a privacy shutter or try another camera.",
        );
      } else {
        setText(
          "microphone-message",
          "Microphone appears muted by your device or headset. Unmute it and speak to test.",
        );
      }
    };
    const onUnmute = () => {
      const activeStream = kind === "camera" ? cameraStream : microphoneStream;
      if (activeStream !== stream) return;
      if (kind === "camera" && cameraTest.status === "passed") {
        setText("camera-message", "Camera preview is active.");
      } else if (kind === "microphone" && microphoneTest.status === "passed") {
        setText("microphone-message", "Microphone is active. Speak to see the input level.");
      }
    };
    track.addEventListener("ended", onEnded);
    track.addEventListener("mute", onMute);
    track.addEventListener("unmute", onUnmute);
    if (track.muted) onMute();
    trackCleanups[kind] = () => {
      track.removeEventListener("ended", onEnded);
      track.removeEventListener("mute", onMute);
      track.removeEventListener("unmute", onUnmute);
    };
  };
  const beginTroubleshooting = (problem) => {
    troubleshootingSolved = false;
    stepIndex = 0;
    byId("problem-select").value = problem;
    if (problem === "black-screen" && cameraTest.status !== "failed") {
      setTest("camera", { status: "failed", error: "BlackPreview" });
      addHistory("Reported black camera preview — camera marked as needs attention.");
    }
    const latestError =
      problem === "microphone" ? microphoneTest.error : problem === "speaker" ? speakerError : cameraTest.error ?? microphoneTest.error;
    const targetKind =
      problem === "microphone" ? "microphone" : problem === "camera" || problem === "black-screen" ? "camera" : null;
    const fallbackDeviceLabel = targetKind ? availableFallbackFor(targetKind)?.label : undefined;
    troubleshootingSteps = buildTroubleshootingSteps({
      problem,
      system,
      cameraPermission,
      microphonePermission,
      error: latestError,
      fallbackDeviceLabel,
    });
    renderTroubleshootingStep();
    addHistory(`Started help for “${problemLabel(problem)}”.`);
  };
  const renderTroubleshootingStep = () => {
    const step = troubleshootingSteps[stepIndex];
    const actions = byId("step-actions");
    const complete = byId("trouble-complete");
    if (!step) {
      setText("step-count", "—");
      setText("step-title", troubleshootingSolved ? "Glad that fixed it!" : "You’ve reached the end of these steps");
      setText(
        "step-detail",
        troubleshootingSolved
          ? "You can run the device check again to confirm everything is ready."
          : "If the issue continues, copy your diagnostics and share them with your class support team.",
      );
      actions.hidden = true;
      complete.hidden = false;
      complete.textContent = troubleshootingSolved
        ? "Your step is marked as resolved."
        : "You can copy your diagnostics below for more help.";
      return;
    }
    complete.hidden = true;
    actions.hidden = false;
    setText("step-count", `${stepIndex + 1} of ${troubleshootingSteps.length}`);
    setText("step-title", step.title);
    setText("step-detail", step.detail);
  };
  const recordStep = (worked) => {
    const step = troubleshootingSteps[stepIndex];
    if (!step) return;
    addHistory(`${worked ? "Worked" : "Did not work"}: ${step.title}`);
    if (worked) {
      troubleshootingSolved = true;
      troubleshootingSteps = [];
    } else {
      stepIndex += 1;
    }
    renderTroubleshootingStep();
  };
  const runDeviceTest = async (kind, generation) => {
    if (inFlightRequests[kind] > 0) {
      setTest(kind, { status: "not-tested" });
      setText(
        `${kind}-message`,
        "A previous browser permission prompt is still open. Answer it (or reload the page), then click “Check my devices”.",
      );
      addHistory(`${kind === "camera" ? "Camera" : "Microphone"} check skipped while an earlier permission prompt is still open.`);
      return false;
    }
    const requestId = ++deviceRequestIds[kind];
    setTest(kind, { status: "checking" });
    if (!system.secureContext) {
      setTest(kind, { status: "failed", error: "SecurityError" });
      addHistory(`${kind === "camera" ? "Camera" : "Microphone"} check blocked: this page is not secure.`);
      return false;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setTest(kind, { status: "failed", error: "NotSupportedError" });
      addHistory(`${kind === "camera" ? "Camera" : "Microphone"} check unavailable in this browser.`);
      return false;
    }

    inFlightRequests[kind] += 1;
    clearPromptTimer(kind);
    promptTimers[kind] = window.setTimeout(() => {
      if (generation !== checkGeneration || requestId !== deviceRequestIds[kind]) return;
      if ((kind === "camera" ? cameraTest.status : microphoneTest.status) === "checking") {
        setText(
          `${kind}-message`,
          "Still waiting for the browser permission prompt. Choose Allow in the browser dialog to continue.",
        );
      }
    }, 6000);

    try {
      const nextStream = await navigator.mediaDevices.getUserMedia(constraintsFor(kind));
      if (generation !== checkGeneration || requestId !== deviceRequestIds[kind]) {
        nextStream.getTracks().forEach((track) => track.stop());
        return false;
      }
      stopStream(kind);
      if (kind === "camera") {
        cameraStream = nextStream;
        attachTrackListeners("camera", nextStream, generation, requestId);
        updatePreview();
        if (generation !== checkGeneration || requestId !== deviceRequestIds[kind]) return false;
        await refreshPermissions();
        if (generation !== checkGeneration || requestId !== deviceRequestIds[kind]) return false;
        setTest(kind, { status: "passed" });
        await refreshDeviceLists(generation);
        if (generation !== checkGeneration || requestId !== deviceRequestIds[kind]) return false;
        syncSelectToStream(kind, nextStream);
        recordWorkingDevice(kind, nextStream);
        addHistory(`Camera check passed (${lastWorkingDevice.camera?.label ?? selectedDeviceLabel("camera")}).`);
        return true;
      }
      microphoneStream = nextStream;
      attachTrackListeners("microphone", nextStream, generation, requestId);
      await startMicrophoneMeter(microphoneStream, generation, requestId);
      if (generation !== checkGeneration || requestId !== deviceRequestIds[kind]) return false;
      await refreshPermissions();
      if (generation !== checkGeneration || requestId !== deviceRequestIds[kind]) return false;
      if (microphoneMeterError) {
        setTest("microphone", { status: "failed", error: microphoneMeterError });
        return false;
      }
      setTest("microphone", { status: microphoneSignalDetected ? "passed" : "checking" });
      await refreshDeviceLists(generation);
      if (generation !== checkGeneration || requestId !== deviceRequestIds[kind]) return false;
      syncSelectToStream("microphone", nextStream);
      addHistory("Microphone connected — listening for audio input.");
      return microphoneSignalDetected;
    } catch (error) {
      if (generation !== checkGeneration || requestId !== deviceRequestIds[kind]) return false;
      const name = errorName(error);
      await refreshPermissions();
      if (generation !== checkGeneration || requestId !== deviceRequestIds[kind]) return false;
      setTest(kind, { status: "failed", error: name });
      addHistory(`${kind === "camera" ? "Camera" : "Microphone"} check needs attention (${name}).`);
      return false;
    } finally {
      clearPromptTimer(kind);
      inFlightRequests[kind] = Math.max(0, inFlightRequests[kind] - 1);
      if (generation !== checkGeneration && inFlightRequests[kind] === 0) {
        const msgEl = byId(`${kind}-message`);
        if (msgEl.textContent?.includes("earlier") || msgEl.textContent?.includes("previous browser permission prompt")) {
          setText(`${kind}-message`, "Previous permission prompt closed. Click “Check my devices” to test.");
        }
      }
    }
  };
  const runChecks = async () => {
    const generation = ++checkGeneration;
    const button = byId("run-check");
    button.disabled = true;
    button.textContent = "Checking devices…";
    stopStream("camera");
    stopStream("microphone");
    stopMicrophoneMeter();
    updatePreview();
    speakerPending = false;
    speakerError = undefined;
    speakerResponse = undefined;
    byId("speaker-question").hidden = true;
    speakerTest = "not-tested";
    setCardStatus("speaker-status", speakerTest);
    updateReadiness();
    try {
      const [cameraOk, micOk] = await Promise.all([
        runDeviceTest("camera", generation),
        runDeviceTest("microphone", generation),
      ]);
      if (generation !== checkGeneration) return;
      const cameraFailed = !cameraOk && cameraTest.status === "failed";
      const micFailed = !micOk && microphoneTest.status === "failed";
      if (cameraFailed && micFailed) {
        const permErr = (err) => Boolean(err && /(NotAllowedError|PermissionDeniedError|SecurityError)/i.test(err));
        if (system.secureContext && permErr(cameraTest.error) && permErr(microphoneTest.error)) {
          beginTroubleshooting("permission");
        } else {
          beginTroubleshooting("camera");
        }
      } else if (cameraFailed) {
        beginTroubleshooting("camera");
      } else if (micFailed) {
        beginTroubleshooting("microphone");
      } else if (cameraOk && micOk && retestOutcomes.length > 0) {
        addHistory("Retest completed: camera and microphone are working.");
      }
    } finally {
      if (generation === checkGeneration) {
        button.disabled = false;
        button.innerHTML =
          '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3.5 10.5 8 15l8.5-10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Check my devices';
      }
    }
  };
  const changeDevice = async (kind) => {
    const generation = checkGeneration;
    if (!system.secureContext || !navigator.mediaDevices?.getUserMedia) return;
    if (inFlightRequests[kind] > 0) return;
    const requestId = ++deviceRequestIds[kind];
    const select = byId(kind === "camera" ? "camera-select" : "microphone-select");
    select.disabled = true;
    setTest(kind, { status: "checking" });
    inFlightRequests[kind] += 1;
    try {
      const nextStream = await navigator.mediaDevices.getUserMedia(constraintsFor(kind));
      if (generation !== checkGeneration || requestId !== deviceRequestIds[kind]) {
        nextStream.getTracks().forEach((track) => track.stop());
        return;
      }
      stopStream(kind);
      if (kind === "camera") {
        cameraStream = nextStream;
        attachTrackListeners("camera", nextStream, generation, requestId);
        updatePreview();
        if (generation !== checkGeneration || requestId !== deviceRequestIds[kind]) return;
        await refreshPermissions();
        setTest(kind, { status: "passed" });
        await refreshDeviceLists(generation);
        if (generation !== checkGeneration || requestId !== deviceRequestIds[kind]) return;
        syncSelectToStream(kind, nextStream);
        recordWorkingDevice(kind, nextStream);
        addHistory(`Switched camera to ${lastWorkingDevice.camera?.label ?? selectedDeviceLabel("camera")}.`);
      } else {
        microphoneStream = nextStream;
        attachTrackListeners("microphone", nextStream, generation, requestId);
        await startMicrophoneMeter(nextStream, generation, requestId);
        if (generation !== checkGeneration || requestId !== deviceRequestIds[kind]) return;
        await refreshPermissions();
        if (microphoneMeterError) {
          setTest("microphone", { status: "failed", error: microphoneMeterError });
          beginTroubleshooting("microphone");
          return;
        }
        setTest("microphone", { status: microphoneSignalDetected ? "passed" : "checking" });
        await refreshDeviceLists(generation);
        if (generation !== checkGeneration || requestId !== deviceRequestIds[kind]) return;
        syncSelectToStream("microphone", nextStream);
        addHistory(`Switched microphone to ${selectedDeviceLabel("microphone")} — speak to verify audio.`);
      }
    } catch (error) {
      if (generation !== checkGeneration || requestId !== deviceRequestIds[kind]) return;
      stopStream(kind);
      if (kind === "camera") updatePreview();
      else stopMicrophoneMeter();
      const name = errorName(error);
      await refreshPermissions();
      if (generation !== checkGeneration || requestId !== deviceRequestIds[kind]) return;
      setTest(kind, { status: "failed", error: name });
      addHistory(`Could not switch ${kind} (${name}).`);
      beginTroubleshooting(kind);
    } finally {
      inFlightRequests[kind] = Math.max(0, inFlightRequests[kind] - 1);
      if (generation === checkGeneration && requestId === deviceRequestIds[kind]) {
        select.disabled = (kind === "camera" ? cameraDevices : microphoneDevices).length === 0;
        updateReadiness();
      }
    }
  };
  const stopSpeakerResources = () => {
    if (speakerTimer) {
      window.clearTimeout(speakerTimer);
      speakerTimer = 0;
    }
    if (speakerAudioContext && speakerAudioContext.state !== "closed") {
      void speakerAudioContext.close().catch(() => undefined);
    }
    speakerAudioContext = null;
  };
  const playSpeakerTest = async () => {
    const button = byId("play-sound");
    const generation = checkGeneration;
    button.disabled = true;
    speakerPending = false;
    speakerError = undefined;
    speakerTest = "checking";
    setCardStatus("speaker-status", speakerTest);
    updateReadiness();
    byId("speaker-question").hidden = true;
    stopSpeakerResources();
    const AudioContextConstructor = getAudioContextConstructor();
    try {
      if (!AudioContextConstructor) {
        throw new DOMException("Web Audio API is not supported in this browser.", "NotSupportedError");
      }
      const context = new AudioContextConstructor();
      speakerAudioContext = context;
      await resumeWithTimeout(context, 500);
      if (generation !== checkGeneration) return;
      if (context.state !== "running") {
        throw new DOMException("Audio playback was suspended by the browser.", "InvalidStateError");
      }
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = 440;
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.45);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.46);
      await new Promise((resolve) => {
        speakerTimer = window.setTimeout(() => {
          speakerTimer = 0;
          resolve();
        }, 500);
      });
      if (generation !== checkGeneration) return;
      speakerPending = true;
      byId("speaker-question").hidden = false;
      setText("speaker-message", "A short tone played. Your answer confirms whether you heard it.");
      setText("copy-feedback", "");
    } catch (error) {
      if (generation !== checkGeneration) return;
      const name = errorName(error);
      speakerError = name;
      hadFailure.speaker = true;
      speakerTest = "failed";
      setCardStatus("speaker-status", speakerTest);
      setText(
        "speaker-message",
        "The sound could not be played right now. Check that your browser isn’t muted, then click Play sound again.",
      );
      addHistory(`Speaker test could not play a sound (${name}).`);
      updateReadiness();
      beginTroubleshooting("speaker");
    } finally {
      stopSpeakerResources();
      if (generation === checkGeneration) button.disabled = false;
    }
  };
  const confirmSpeaker = (heard) => {
    if (!speakerPending) return;
    speakerPending = false;
    speakerResponse = heard ? "heard" : "not-heard";
    if (!heard) hadFailure.speaker = true;
    else if (hadFailure.speaker) {
      retestOutcomes.push("Speaker retest passed (sound heard)");
      hadFailure.speaker = false;
    }
    speakerTest = heard ? "passed" : "failed";
    speakerError = undefined;
    setCardStatus("speaker-status", speakerTest);
    byId("speaker-question").hidden = true;
    setText(
      "speaker-message",
      heard
        ? "Great — you confirmed that the sound played."
        : "You didn’t hear the test sound. Try the speaker steps below.",
    );
    addHistory(heard ? "Speaker test passed (you heard the tone)." : "Speaker test failed (you did not hear the tone).");
    updateReadiness();
    if (!heard) beginTroubleshooting("speaker");
  };
  const problemLabel = (problem) => {
    const labels = {
      camera: "camera issue",
      "black-screen": "black camera screen",
      microphone: "microphone issue",
      speaker: "speaker issue",
      permission: "permission issue",
      connection: "connection issue",
    };
    return labels[problem];
  };
  const diagnosticsReport = () => {
    const deviceNames = (devices) =>
      devices.length
        ? devices.map((device, index) => device.label || `Device ${index + 1}`).join(", ")
        : "No devices listed (may require permission)";
    const stepResponses = history
      .filter((entry) => /^(Worked|Did not work|Tried):/.test(entry.message))
      .map((entry) => `- [${entry.time}] ${entry.message}`);
    const errors = [
      cameraTest.error ? `Camera (${cameraTest.error}): ${errorMessage("camera", cameraTest.error)}` : "",
      microphoneTest.error
        ? `Microphone (${microphoneTest.error}): ${errorMessage("microphone", microphoneTest.error)}`
        : "",
      microphoneMeterError ? `Microphone level meter (${microphoneMeterError})` : "",
      speakerError ? `Speakers (${speakerError}): Audio playback failed` : "",
    ].filter(Boolean);
    const causes = [
      cameraTest.status === "failed"
        ? `Camera: ${describeSuspectedCause("camera", cameraTest.error, cameraPermission, system)}`
        : "",
      microphoneTest.status === "failed"
        ? `Microphone: ${describeSuspectedCause("microphone", microphoneTest.error, microphonePermission, system)}`
        : "",
      speakerTest === "failed"
        ? `Speakers: ${speakerError ? `AudioContext error (${speakerError})` : "User reported not hearing test tone (muted, low volume, or wrong output device)"}`
        : "",
    ].filter(Boolean);
    const unresolved = [
      cameraTest.status === "failed" ? `Camera (${cameraTest.error ?? "failed"})` : "",
      microphoneTest.status === "failed" ? `Microphone (${microphoneTest.error ?? "failed"})` : "",
      speakerTest === "failed" ? "Speakers (sound not confirmed)" : "",
      !system.secureContext ? "Insecure HTTP context" : "",
    ].filter(Boolean);

    const browserText =
      system.browserVersion && !system.browserVersion.startsWith("Not")
        ? `${system.browser} ${system.browserVersion}`
        : system.browser;
    const osText =
      system.operatingSystemVersion && !system.operatingSystemVersion.startsWith("Not")
        ? `${system.operatingSystem} ${system.operatingSystemVersion}`
        : system.operatingSystem;

    const readiness = getReadiness();

    return [
      "ClassReady support diagnostics",
      `Overall class readiness: ${readiness.label}`,
      `Browser: ${browserText}`,
      `Operating system: ${osText}`,
      `Secure context: ${system.secureContext ? "Yes" : "No"}`,
      `MediaDevices API: ${system.mediaDevicesAvailable ? "Available" : "Unavailable"}`,
      `Camera permission: ${permissionLabel(cameraPermission)}`,
      `Microphone permission: ${permissionLabel(microphonePermission)}`,
      `Camera devices found: ${deviceNames(cameraDevices)}`,
      `Microphones found: ${deviceNames(microphoneDevices)}`,
      `Selected camera: ${selectedDeviceLabel("camera")}`,
      `Selected microphone: ${selectedDeviceLabel("microphone")}`,
      `Last working baseline: Camera: ${lastWorkingDevice.camera?.label ?? "None yet"}; Microphone: ${lastWorkingDevice.microphone?.label ?? "None yet"}`,
      `Checks: camera ${displayStatus[cameraTest.status]}; microphone ${displayStatus[microphoneTest.status]}; speakers ${displayStatus[speakerTest]}`,
      `Incomplete checks: ${readiness.remaining.length ? readiness.remaining.join(", ") : "None"}`,
      `Speaker response: ${speakerResponse === "heard" ? "User heard sound" : speakerResponse === "not-heard" ? "User did not hear sound" : "Not answered yet"}`,
      `Errors: ${errors.length ? errors.join("; ") : "None reported"}`,
      `Suspected causes: ${causes.length ? causes.join("; ") : "None"}`,
      `Troubleshooting steps & responses: ${stepResponses.length ? `\n${stepResponses.join("\n")}` : "None yet"}`,
      `Retest outcomes: ${retestOutcomes.length ? retestOutcomes.join("; ") : "None yet"}`,
      `Unresolved issues: ${unresolved.length ? unresolved.join("; ") : "None"}`,
      `Generated: ${new Date().toLocaleString()}`,
    ].join("\n");
  };
  const copyDiagnostics = async () => {
    const report = diagnosticsReport();
    const feedback = byId("copy-feedback");
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard access is not available in this browser or connection.");
      }
      await navigator.clipboard.writeText(report);
      feedback.classList.remove("is-error");
      feedback.textContent = "Diagnostics copied. Paste them into a message to your support team.";
      byId("diagnostics-fallback").hidden = true;
      byId("diagnostics-panel").classList.remove("has-fallback");
    } catch (error) {
      const fallback = byId("diagnostics-fallback");
      fallback.value = report;
      fallback.hidden = false;
      byId("diagnostics-panel").classList.add("has-fallback");
      fallback.focus();
      fallback.select();
      feedback.classList.add("is-error");
      feedback.textContent = `${error instanceof Error ? error.message : "Could not copy diagnostics."} The summary is shown below so you can copy it manually.`;
    }
  };
  const cleanupAllMedia = () => {
    checkGeneration += 1;
    clearPromptTimer("camera");
    clearPromptTimer("microphone");
    stopStream("camera");
    stopStream("microphone");
    stopMicrophoneMeter();
    stopSpeakerResources();
  };
  const reset = () => {
    cleanupAllMedia();
    updatePreview();
    cameraTest = initialTest();
    microphoneTest = initialTest();
    speakerTest = "not-tested";
    speakerError = undefined;
    speakerResponse = undefined;
    speakerPending = false;
    microphoneMeterError = undefined;
    hadFailure = { camera: false, microphone: false, speaker: false };
    retestOutcomes.length = 0;
    cameraDevices = [];
    microphoneDevices = [];
    hasEnumeratedDevices.camera = false;
    hasEnumeratedDevices.microphone = false;
    lastWorkingDevice.camera = null;
    lastWorkingDevice.microphone = null;
    history = [];
    clearSessionHistory();
    troubleshootingSolved = false;
    troubleshootingSteps = [];
    stepIndex = 0;
    const resetSelect = (id, label) => {
      const select = byId(id);
      const option = document.createElement("option");
      option.value = "";
      option.textContent = label;
      select.replaceChildren(option);
      select.disabled = true;
    };
    resetSelect("camera-select", "Run the check to find cameras");
    resetSelect("microphone-select", "Run the check to find microphones");
    setCardStatus("speaker-status", speakerTest);
    setTest("camera", cameraTest);
    setTest("microphone", microphoneTest);
    byId("speaker-question").hidden = true;
    byId("play-sound").disabled = false;
    const runButton = byId("run-check");
    runButton.disabled = false;
    runButton.innerHTML =
      '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3.5 10.5 8 15l8.5-10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Check my devices';
    setText("speaker-message", "This plays a brief tone; it cannot measure speaker volume.");
    setText("step-count", "—");
    setText("step-title", "Your next step will appear here");
    setText("step-detail", "Select a problem above to get help.");
    byId("step-actions").hidden = true;
    byId("trouble-complete").hidden = true;
    byId("diagnostics-fallback").hidden = true;
    byId("diagnostics-panel").classList.remove("has-fallback");
    byId("copy-feedback").classList.remove("is-error");
    setText("copy-feedback", "");
    renderHistory();
    updateReadiness();
    void refreshPermissions();
    addHistory("Checks reset. Previous device access has been stopped.");
  };

  const switchToFallbackDevice = (kind) => {
    const baseline = availableFallbackFor(kind);
    if (!baseline) return;
    const select = byId(kind === "camera" ? "camera-select" : "microphone-select");
    if (Array.from(select.options).some((opt) => opt.value === baseline.deviceId)) {
      select.value = baseline.deviceId;
      addHistory(`Switching back to previously working ${kind} (${baseline.label}).`);
      void changeDevice(kind);
    }
  };

  root.querySelector(".brand")?.addEventListener("click", (event) => event.preventDefault());
  byId("run-check").addEventListener("click", () => void runChecks());
  byId("ready-to-join").addEventListener("click", () => {
    if (getReadiness().state !== "ready") return;
    setText("readiness-copy", "Your camera, microphone and speakers are working. You can return to your online class now.");
    addHistory("Confirmed ready for class (camera, microphone, and speakers verified).");
  });
  byId("readiness-troubleshoot").addEventListener("click", () => {
    const readiness = getReadiness();
    if (!readiness.primaryProblem) return;
    beginTroubleshooting(readiness.primaryProblem);
    byId("trouble-step").scrollIntoView?.({ behavior: "smooth", block: "nearest" });
  });
  byId("reset-checks").addEventListener("click", reset);
  byId("camera-select").addEventListener("change", () => void changeDevice("camera"));
  byId("microphone-select").addEventListener("change", () => void changeDevice("microphone"));
  byId("camera-fallback").addEventListener("click", () => switchToFallbackDevice("camera"));
  byId("microphone-fallback").addEventListener("click", () => switchToFallbackDevice("microphone"));
  byId("play-sound").addEventListener("click", () => void playSpeakerTest());
  byId("heard-yes").addEventListener("click", () => confirmSpeaker(true));
  byId("heard-no").addEventListener("click", () => confirmSpeaker(false));
  byId("start-troubleshooting").addEventListener("click", () => {
    const problem = byId("problem-select").value;
    beginTroubleshooting(problem);
  });
  root.querySelectorAll(".trouble-shortcut").forEach((button) => {
    button.addEventListener("click", () => {
      const problem = button.dataset.problem;
      beginTroubleshooting(problem);
      byId("trouble-step").scrollIntoView?.({ behavior: "smooth", block: "nearest" });
    });
  });
  byId("step-yes").addEventListener("click", () => recordStep(true));
  byId("step-no").addEventListener("click", () => recordStep(false));
  byId("copy-diagnostics").addEventListener("click", () => void copyDiagnostics());

  const handlePermissionChange = (kind, nextState) => {
    const previous = kind === "camera" ? cameraPermission : microphonePermission;
    if (previous === nextState) return;
    if (kind === "camera") cameraPermission = nextState;
    else microphonePermission = nextState;
    renderPermissions();
    addHistory(`${kind === "camera" ? "Camera" : "Microphone"} permission changed to ${permissionLabel(nextState)}.`);
    if (nextState === "denied") {
      stopStream(kind);
      if (kind === "camera") updatePreview();
      else stopMicrophoneMeter();
      setTest(kind, { status: "failed", error: "NotAllowedError" });
    } else if (nextState === "granted" && (kind === "camera" ? cameraTest.status : microphoneTest.status) === "failed") {
      setText(
        `${kind}-message`,
        `Permission is now allowed for your ${kind}. Click “Check my devices” to retest.`,
      );
      void refreshDeviceLists(checkGeneration);
    }
  };

  if (navigator.mediaDevices?.addEventListener) {
    const onDeviceChange = () => {
      void refreshDeviceLists(checkGeneration);
    };
    navigator.mediaDevices.addEventListener("devicechange", onDeviceChange);
    deviceChangeCleanup = () => navigator.mediaDevices?.removeEventListener("devicechange", onDeviceChange);
  }

  const onVisibilityChange = () => {
    if (document.visibilityState !== "visible") return;
    void refreshPermissions().then(() => updateReadiness());
    if (hasEnumeratedDevices.camera || hasEnumeratedDevices.microphone) {
      void refreshDeviceLists(checkGeneration);
    }
  };
  document.addEventListener("visibilitychange", onVisibilityChange);

  const onPageHide = () => {
    cleanupAllMedia();
    permissionCleanups.forEach((cleanup) => cleanup());
    permissionCleanups = [];
    deviceChangeCleanup?.();
    deviceChangeCleanup = null;
    document.removeEventListener("visibilitychange", onVisibilityChange);
  };
  window.addEventListener("pagehide", onPageHide, { once: true });

  renderHistory();

  void (async () => {
    try {
      system = await getSystemInfo();
      renderSystemInfo();
    } catch {
      system = {
        ...system,
        browser: "Unknown browser",
        operatingSystem: "Unknown operating system",
      };
      renderSystemInfo();
      setText("copy-feedback", "Some system information could not be read.");
    }
    await refreshPermissions();
    permissionCleanups = await Promise.all([
      watchPermission("camera", (state) => handlePermissionChange("camera", state)),
      watchPermission("microphone", (state) => handlePermissionChange("microphone", state)),
    ]);
    renderPermissions();
  })();
}
