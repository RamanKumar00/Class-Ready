import { describe, expect, it } from "vitest";
import { calculateReadiness } from "../src/readiness.js";

const baseInput = {
  secureContext: true,
  mediaDevicesAvailable: true,
  camera: { status: "not-tested" },
  microphone: { status: "not-tested" },
  speaker: { status: "not-tested" },
  cameraPermission: "prompt",
  microphonePermission: "prompt",
};

describe("calculateReadiness truth table", () => {
  it("returns Ready for class only when camera, microphone, and speaker all pass", () => {
    const result = calculateReadiness({
      ...baseInput,
      camera: { status: "passed" },
      microphone: { status: "passed" },
      speaker: { status: "passed" },
    });
    expect(result.state).toBe("ready");
    expect(result.heading).toBe("Ready for class!");
    expect(result.details).toEqual([
      "Camera: Working",
      "Microphone: Working",
      "Speakers: Working",
    ]);
    expect(result.issues).toEqual([]);
    expect(result.remaining).toEqual([]);
  });

  it("returns Issues found whenever any single or multiple devices fail", () => {
    const cases = [
      [{ status: "failed", error: "NotAllowedError" }, { status: "passed" }, { status: "passed" }],
      [{ status: "passed" }, { status: "failed", error: "NotReadableError" }, { status: "passed" }],
      [{ status: "passed" }, { status: "passed" }, { status: "failed" }],
      [{ status: "failed", error: "NotFoundError" }, { status: "failed", error: "NotFoundError" }, { status: "passed" }],
      [{ status: "failed", error: "NotAllowedError" }, { status: "failed", error: "NotAllowedError" }, { status: "failed" }],
    ];

    for (const [camera, microphone, speaker] of cases) {
      const result = calculateReadiness({
        ...baseInput,
        cameraPermission: "denied",
        microphonePermission: "denied",
        camera,
        microphone,
        speaker,
      });
      expect(result.state).toBe("issues");
      expect(result.heading).toBe("Issues found");
      expect(result.issues.length).toBeGreaterThan(0);
      expect(result.primaryProblem).not.toBeNull();
    }
  });

  it("returns Checks incomplete when some checks pass and others remain not-tested", () => {
    const oneLeft = calculateReadiness({
      ...baseInput,
      camera: { status: "passed" },
      microphone: { status: "passed" },
      speaker: { status: "not-tested" },
    });
    expect(oneLeft.state).toBe("incomplete");
    expect(oneLeft.heading).toBe("Checks incomplete");
    expect(oneLeft.remaining).toEqual(["Speakers"]);

    const twoLeft = calculateReadiness({
      ...baseInput,
      camera: { status: "passed" },
      microphone: { status: "not-tested" },
      speaker: { status: "not-tested" },
    });
    expect(twoLeft.state).toBe("incomplete");
    expect(twoLeft.heading).toBe("Checks incomplete");
    expect(twoLeft.remaining).toEqual(["Microphone", "Speakers"]);
  });

  it("returns Not checked yet when all checks are not-tested on a secure origin", () => {
    const result = calculateReadiness(baseInput);
    expect(result.state).toBe("not-checked");
    expect(result.heading).toBe("Not checked yet");
    expect(result.description).toBe("Check your camera, microphone and speakers before joining your class.");
  });

  it("returns Checking your devices while checks are in progress without failures", () => {
    const result = calculateReadiness({
      ...baseInput,
      camera: { status: "checking" },
      microphone: { status: "passed" },
      speaker: { status: "passed" },
    });
    expect(result.state).toBe("checking");
    expect(result.heading).toBe("Checking your devices");
    expect(result.description).toBe("Please follow the instructions below to complete your device checks.");
  });

  it("prioritizes confirmed failures over checking or incomplete states", () => {
    const result = calculateReadiness({
      ...baseInput,
      camera: { status: "failed", error: "NotReadableError" },
      microphone: { status: "checking", awaitingSpeech: true },
      speaker: { status: "passed" },
    });
    expect(result.state).toBe("issues");
    expect(result.heading).toBe("Issues found");
    expect(result.issues).toEqual(["Camera could not start (it may be in use by another app)."]);
  });
});

describe("calculateReadiness accuracy and edge cases", () => {
  it("flags insecure HTTP contexts even if devices were not tested yet", () => {
    const result = calculateReadiness({
      ...baseInput,
      secureContext: false,
    });
    expect(result.state).toBe("issues");
    expect(result.issues).toContain("This page is not using a secure (HTTPS) connection.");
  });

  it("treats a user-reported black camera preview as a failure and routes to black-screen troubleshooting", () => {
    const result = calculateReadiness({
      ...baseInput,
      camera: { status: "failed", error: "BlackPreview" },
      microphone: { status: "passed" },
      speaker: { status: "passed" },
    });
    expect(result.state).toBe("issues");
    expect(result.issues).toContain("Camera shows a black screen.");
    expect(result.primaryProblem).toBe("black-screen");
  });

  it("distinguishes browser permission block, dismissed prompt, and OS privacy restriction", () => {
    const blocked = calculateReadiness({
      ...baseInput,
      cameraPermission: "denied",
      camera: { status: "failed", error: "NotAllowedError" },
    });
    expect(blocked.issues).toContain("Camera access is blocked in your browser.");

    const dismissed = calculateReadiness({
      ...baseInput,
      cameraPermission: "prompt",
      camera: { status: "failed", error: "NotAllowedError" },
    });
    expect(dismissed.issues).toContain("Camera permission prompt was dismissed.");

    const osBlocked = calculateReadiness({
      ...baseInput,
      cameraPermission: "granted",
      camera: { status: "failed", error: "NotAllowedError" },
    });
    expect(osBlocked.issues).toContain("Camera access may be blocked by your device settings.");
  });

  it("keeps microphone in checking state while awaiting speech instead of passing prematurely", () => {
    const result = calculateReadiness({
      ...baseInput,
      camera: { status: "passed" },
      microphone: { status: "checking", awaitingSpeech: true },
      speaker: { status: "passed" },
    });
    expect(result.state).toBe("checking");
    expect(result.details).toContain("Microphone: Speak a few words to verify sound");
  });
});
