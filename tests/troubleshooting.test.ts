import { describe, expect, it } from "vitest";
import { buildTroubleshootingSteps, describeSuspectedCause } from "../src/troubleshooting";
import type { SystemInfo } from "../src/system";

const system: SystemInfo = {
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
    expect(steps[0].title).toBe("Open the secure class page");
    expect(steps).toHaveLength(1);
  });

  it("gives browser-specific permission guidance for blocked Firefox, Safari, Chrome, and Edge", () => {
    const firefox = buildTroubleshootingSteps({
      problem: "camera",
      system: { ...system, browser: "Mozilla Firefox" },
      cameraPermission: "denied",
      microphonePermission: "prompt",
    });
    expect(firefox[0].detail).toContain("Firefox");
    expect(firefox[0].detail).toContain("address bar");

    const safari = buildTroubleshootingSteps({
      problem: "microphone",
      system: { ...system, browser: "Safari", operatingSystem: "macOS" },
      cameraPermission: "granted",
      microphonePermission: "denied",
    });
    expect(safari[0].detail).toContain("Safari > Settings > Websites");

    const edge = buildTroubleshootingSteps({
      problem: "camera",
      system: { ...system, browser: "Microsoft Edge" },
      cameraPermission: "denied",
      microphonePermission: "granted",
    });
    expect(edge[0].detail).toContain("Site permissions");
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
    expect(missing[0].title).toContain("Connect");
    expect(busy[0].detail).toContain("another app");
    expect(busy[0].detail).toContain("hardware or driver");
    expect(invalidSelection[0].title).toContain("Choose another microphone");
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
    expect(osSteps).toHaveLength(1);
  });

  it("handles unsupported MediaDevices API gracefully", () => {
    const steps = buildTroubleshootingSteps({
      problem: "camera",
      system: { ...system, mediaDevicesAvailable: false },
      cameraPermission: "unsupported",
      microphonePermission: "unsupported",
      error: "NotSupportedError",
    });
    expect(steps[0].title).toContain("Use a browser that supports");
  });

  it("tells the user to retry after an unanswered browser permission prompt", () => {
    const steps = buildTroubleshootingSteps({
      problem: "microphone",
      system,
      cameraPermission: "granted",
      microphonePermission: "prompt",
    });
    expect(steps[0].detail).toContain("prompt was closed");
    expect(steps[0].detail).toContain("Check my devices");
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
    expect(steps[0].title).toContain("Switch back to your working camera");
    expect(steps[0].detail).toContain("Integrated Webcam");
  });
});

describe("describeSuspectedCause", () => {
  it("distinguishes dismissed prompts, browser blocks, OS privacy blocks, and busy devices", () => {
    expect(describeSuspectedCause("camera", "NotAllowedError", "prompt", system)).toContain(
      "dismissed or left unanswered",
    );
    expect(describeSuspectedCause("camera", "NotAllowedError", "denied", system)).toContain(
      "Browser site permission is blocked",
    );
    expect(describeSuspectedCause("camera", "NotAllowedError", "granted", system)).toContain(
      "OS privacy setting",
    );
    expect(describeSuspectedCause("microphone", "NotReadableError", "granted", system)).toContain(
      "hardware/driver fault",
    );
    expect(
      describeSuspectedCause("camera", "SecurityError", "prompt", { ...system, secureContext: false }),
    ).toContain("Insecure context");
  });
});
