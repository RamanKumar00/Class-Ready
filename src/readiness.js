function describeDeviceFailure(kind, error, permission) {
  const label = kind === "camera" ? "Camera" : "Microphone";
  if (error === "BlackPreview") {
    return "Camera shows a black screen.";
  }
  if (error === "NotFoundError" || error === "DevicesNotFoundError") {
    return `No ${kind} was found.`;
  }
  if (error === "OverconstrainedError") {
    return `Selected ${kind} is unavailable.`;
  }
  if (error === "NotSupportedError") {
    return `${label} checks are not supported in this browser.`;
  }
  if (error === "NotReadableError" || error === "TrackStartError" || error === "AbortError") {
    return `${label} could not start (it may be in use by another app).`;
  }
  if (error === "NotAllowedError" || error === "PermissionDeniedError" || error === "SecurityError") {
    if (permission === "denied") return `${label} access is blocked in your browser.`;
    if (permission === "prompt") return `${label} permission prompt was dismissed.`;
    if (permission === "granted") return `${label} access may be blocked by your device settings.`;
    return `${label} access was not allowed.`;
  }
  return `${label} could not start.`;
}

function getPrimaryProblem(input) {
  const { secureContext, camera, microphone, speaker } = input;
  if (!secureContext) return "permission";
  const permErr = (err) => Boolean(err && /(NotAllowedError|PermissionDeniedError|SecurityError)/i.test(err));
  if (camera.status === "failed" && microphone.status === "failed" && permErr(camera.error) && permErr(microphone.error)) {
    return "permission";
  }
  if (camera.status === "failed") {
    return camera.error === "BlackPreview" ? "black-screen" : "camera";
  }
  if (microphone.status === "failed") return "microphone";
  if (speaker.status === "failed") return "speaker";
  return "camera";
}

export function calculateReadiness(input) {
  const {
    secureContext,
    camera,
    microphone,
    speaker,
    cameraPermission = "unsupported",
    microphonePermission = "unsupported",
  } = input;

  const statuses = [camera.status, microphone.status, speaker.status];
  const hasDeviceFailure = statuses.includes("failed");
  const hasFailure = !secureContext || hasDeviceFailure;
  const hasChecking = statuses.includes("checking");
  const allPassed = secureContext && statuses.every((status) => status === "passed");
  const allNotTested = secureContext && statuses.every((status) => status === "not-tested");

  const remaining = [];
  if (camera.status === "not-tested" || camera.status === "checking") remaining.push("Camera");
  if (microphone.status === "not-tested" || microphone.status === "checking") remaining.push("Microphone");
  if (speaker.status === "not-tested" || speaker.status === "checking") remaining.push("Speakers");

  const issues = [];
  if (!secureContext) {
    issues.push("This page is not using a secure (HTTPS) connection.");
  }
  if (camera.status === "failed") {
    issues.push(describeDeviceFailure("camera", camera.error, cameraPermission));
  }
  if (microphone.status === "failed") {
    issues.push(describeDeviceFailure("microphone", microphone.error, microphonePermission));
  }
  if (speaker.status === "failed") {
    issues.push(speaker.error ? "Speaker test sound could not play." : "Speaker test was unsuccessful.");
  }

  if (hasFailure) {
    return {
      state: "issues",
      label: "Issues found",
      heading: "Issues found",
      description:
        "Some of your devices need attention. Follow the troubleshooting instructions below to fix the problems.",
      details: issues,
      issues,
      remaining,
      primaryProblem: getPrimaryProblem(input),
    };
  }

  if (allPassed) {
    const summary = ["Camera: Working", "Microphone: Working", "Speakers: Working"];
    return {
      state: "ready",
      label: "Ready for class",
      heading: "Ready for class!",
      description:
        "Your camera, microphone and speakers are working correctly. You can now return to your online class.",
      details: summary,
      issues: [],
      remaining: [],
      primaryProblem: null,
    };
  }

  if (hasChecking) {
    const activeNotes = [];
    if (camera.status === "checking") activeNotes.push("Camera: Checking…");
    if (microphone.status === "checking") {
      activeNotes.push(
        microphone.awaitingSpeech
          ? "Microphone: Speak a few words to verify sound"
          : "Microphone: Checking…",
      );
    }
    if (speaker.status === "checking") activeNotes.push("Speakers: Confirm whether you heard the sound");
    return {
      state: "checking",
      label: "Checking your devices",
      heading: "Checking your devices",
      description: "Please follow the instructions below to complete your device checks.",
      details: activeNotes,
      issues: [],
      remaining,
      primaryProblem: null,
    };
  }

  if (allNotTested) {
    return {
      state: "not-checked",
      label: "Not checked yet",
      heading: "Not checked yet",
      description: "Check your camera, microphone and speakers before joining your class.",
      details: [],
      issues: [],
      remaining,
      primaryProblem: null,
    };
  }

  const passedSummary = [];
  if (camera.status === "passed") passedSummary.push("Camera: Working");
  if (microphone.status === "passed") passedSummary.push("Microphone: Working");
  if (speaker.status === "passed") passedSummary.push("Speakers: Working");

  return {
    state: "incomplete",
    label: "Checks incomplete",
    heading: "Checks incomplete",
    description: "Complete the remaining device checks to get ready for class.",
    details: [...passedSummary, `Remaining: ${remaining.join(", ")}`],
    issues: [],
    remaining,
    primaryProblem: null,
  };
}
