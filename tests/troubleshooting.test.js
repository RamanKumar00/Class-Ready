import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildTroubleshootingSteps, describeSuspectedCause } from "../src/troubleshooting.js";

const system = {
  browser: "Google Chrome",
  browserVersion: "125",
  operatingSystem: "Windows",
  operatingSystemVersion: "11",
  secureContext: true,
  mediaDevicesAvailable: true,
};

describe("buildTroubleshootingSteps", () => {
  it("starts with HTTPS guidance when browser media access is insecure", () => {
    const steps = buildTroubleshootingSteps({
      problem: "camera",
      system: { ...system, secureContext: false },
      cameraPermission: "prompt",
      microphonePermission: "prompt",
    });
    assert.equal(steps[0].title, "Open the secure class page");
    assert.equal(steps.length, 1);
  });

  it("gives browser-specific permission guidance for blocked Firefox, Safari, Chrome, and Edge", () => {
    const firefox = buildTroubleshootingSteps({
      problem: "camera",
      system: { ...system, browser: "Mozilla Firefox" },
      cameraPermission: "denied",
      microphonePermission: "prompt",
    });
    assert.ok(firefox[0].detail.includes("Firefox"));
    assert.ok(firefox[0].detail.includes("address bar"));

    const safari = buildTroubleshootingSteps({
      problem: "microphone",
      system: { ...system, browser: "Safari", operatingSystem: "macOS" },
      cameraPermission: "granted",
      microphonePermission: "denied",
    });
    assert.ok(safari[0].detail.includes("Safari > Settings > Websites"));

    const edge = buildTroubleshootingSteps({
      problem: "camera",
      system: { ...system, browser: "Microsoft Edge" },
      cameraPermission: "denied",
      microphonePermission: "granted",
    });
    assert.ok(edge[0].detail.includes("Site permissions"));
  });

  it("distinguishes missing, busy/hardware-fault, and invalid selected devices", () => {
    const missing = buildTroubleshootingSteps({
      problem: "camera",
      system,
      cameraPermission: "granted",
      microphonePermission: "granted",
      error: "NotFoundError",
    });
    const busy = buildTroubleshootingSteps({
      problem: "camera",
      system,
      cameraPermission: "granted",
      microphonePermission: "granted",
      error: "NotReadableError",
    });
    const invalidSelection = buildTroubleshootingSteps({
      problem: "microphone",
      system,
      cameraPermission: "granted",
      microphonePermission: "granted",
      error: "OverconstrainedError",
    });
    assert.ok(missing[0].title.includes("Connect"));
    assert.ok(busy[0].detail.includes("another app"));
    assert.ok(busy[0].detail.includes("hardware or driver"));
    assert.ok(invalidSelection[0].title.includes("Choose another microphone"));
  });

  it("checks operating-system privacy controls once without duplicate steps when browser permission is allowed", () => {
    const steps = buildTroubleshootingSteps({
      problem: "camera",
      system,
      cameraPermission: "granted",
      microphonePermission: "granted",
      error: "NotAllowedError",
    });
    const osSteps = steps.filter((step) => step.detail.includes("Privacy & security > Camera"));
    assert.equal(osSteps.length, 1);
  });

  it("handles unsupported MediaDevices API gracefully", () => {
    const steps = buildTroubleshootingSteps({
      problem: "camera",
      system: { ...system, mediaDevicesAvailable: false },
      cameraPermission: "unsupported",
      microphonePermission: "unsupported",
      error: "NotSupportedError",
    });
    assert.ok(steps[0].title.includes("Use a browser that supports"));
  });

  it("tells the user to retry after an unanswered browser permission prompt", () => {
    const steps = buildTroubleshootingSteps({
      problem: "microphone",
      system,
      cameraPermission: "granted",
      microphonePermission: "prompt",
    });
    assert.ok(steps[0].detail.includes("prompt was closed"));
    assert.ok(steps[0].detail.includes("Check my devices"));
  });

  it("suggests switching back to a previously working device when an external selection fails", () => {
    const steps = buildTroubleshootingSteps({
      problem: "camera",
      system,
      cameraPermission: "granted",
      microphonePermission: "granted",
      error: "NotReadableError",
      fallbackDeviceLabel: "Integrated Webcam",
    });
    assert.ok(steps[0].title.includes("Switch back to your working camera"));
    assert.ok(steps[0].detail.includes("Integrated Webcam"));
  });
});

describe("describeSuspectedCause", () => {
  it("distinguishes dismissed prompts, browser blocks, OS privacy blocks, and busy devices", () => {
    assert.ok(describeSuspectedCause("camera", "NotAllowedError", "prompt", system).includes("dismissed or left unanswered"));
    assert.ok(describeSuspectedCause("camera", "NotAllowedError", "denied", system).includes("Browser site permission is blocked"));
    assert.ok(describeSuspectedCause("camera", "NotAllowedError", "granted", system).includes("OS privacy setting"));
    assert.ok(describeSuspectedCause("microphone", "NotReadableError", "granted", system).includes("hardware/driver fault"));
    assert.ok(describeSuspectedCause("camera", "SecurityError", "prompt", { ...system, secureContext: false }).includes("Insecure context"));
  });
});
