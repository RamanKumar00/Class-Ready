import { describe, it } from "node:test";
import assert from "node:assert/strict";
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
    assert.equal(result.state, "ready");
    assert.equal(result.heading, "Ready for class!");
    assert.deepEqual(result.details, [
      "Camera: Working",
      "Microphone: Working",
      "Speakers: Working",
    ]);
    assert.deepEqual(result.issues, []);
    assert.deepEqual(result.remaining, []);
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
      assert.equal(result.state, "issues");
      assert.equal(result.heading, "Issues found");
      assert.ok(result.issues.length > 0);
      assert.notEqual(result.primaryProblem, null);
    }
  });

  it("returns Checks incomplete when some checks pass and others remain not-tested", () => {
    const oneLeft = calculateReadiness({
      ...baseInput,
      camera: { status: "passed" },
      microphone: { status: "passed" },
      speaker: { status: "not-tested" },
    });
    assert.equal(oneLeft.state, "incomplete");
    assert.equal(oneLeft.heading, "Checks incomplete");
    assert.deepEqual(oneLeft.remaining, ["Speakers"]);

    const twoLeft = calculateReadiness({
      ...baseInput,
      camera: { status: "passed" },
      microphone: { status: "not-tested" },
      speaker: { status: "not-tested" },
    });
    assert.equal(twoLeft.state, "incomplete");
    assert.equal(twoLeft.heading, "Checks incomplete");
    assert.deepEqual(twoLeft.remaining, ["Microphone", "Speakers"]);
  });

  it("returns Not checked yet when all checks are not-tested on a secure origin", () => {
    const result = calculateReadiness(baseInput);
    assert.equal(result.state, "not-checked");
    assert.equal(result.heading, "Not checked yet");
    assert.equal(result.description, "Check your camera, microphone and speakers before joining your class.");
  });

  it("returns Checking your devices while checks are in progress without failures", () => {
    const result = calculateReadiness({
      ...baseInput,
      camera: { status: "checking" },
      microphone: { status: "passed" },
      speaker: { status: "passed" },
    });
    assert.equal(result.state, "checking");
    assert.equal(result.heading, "Checking your devices");
    assert.equal(result.description, "Please follow the instructions below to complete your device checks.");
  });

  it("prioritizes confirmed failures over checking or incomplete states", () => {
    const result = calculateReadiness({
      ...baseInput,
      camera: { status: "failed", error: "NotReadableError" },
      microphone: { status: "checking", awaitingSpeech: true },
      speaker: { status: "passed" },
    });
    assert.equal(result.state, "issues");
    assert.equal(result.heading, "Issues found");
    assert.deepEqual(result.issues, ["Camera could not start (it may be in use by another app)."]);
  });
});

describe("calculateReadiness accuracy and edge cases", () => {
  it("flags insecure HTTP contexts even if devices were not tested yet", () => {
    const result = calculateReadiness({
      ...baseInput,
      secureContext: false,
    });
    assert.equal(result.state, "issues");
    assert.ok(result.issues.includes("This page is not using a secure (HTTPS) connection."));
  });

  it("treats a user-reported black camera preview as a failure and routes to black-screen troubleshooting", () => {
    const result = calculateReadiness({
      ...baseInput,
      camera: { status: "failed", error: "BlackPreview" },
      microphone: { status: "passed" },
      speaker: { status: "passed" },
    });
    assert.equal(result.state, "issues");
    assert.ok(result.issues.includes("Camera shows a black screen."));
    assert.equal(result.primaryProblem, "black-screen");
  });

  it("distinguishes browser permission block, dismissed prompt, and OS privacy restriction", () => {
    const blocked = calculateReadiness({
      ...baseInput,
      cameraPermission: "denied",
      camera: { status: "failed", error: "NotAllowedError" },
    });
    assert.ok(blocked.issues.includes("Camera access is blocked in your browser."));

    const dismissed = calculateReadiness({
      ...baseInput,
      cameraPermission: "prompt",
      camera: { status: "failed", error: "NotAllowedError" },
    });
    assert.ok(dismissed.issues.includes("Camera permission prompt was dismissed."));

    const osBlocked = calculateReadiness({
      ...baseInput,
      cameraPermission: "granted",
      camera: { status: "failed", error: "NotAllowedError" },
    });
    assert.ok(osBlocked.issues.includes("Camera access may be blocked by your device settings."));
  });

  it("keeps microphone in checking state while awaiting speech instead of passing prematurely", () => {
    const result = calculateReadiness({
      ...baseInput,
      camera: { status: "passed" },
      microphone: { status: "checking", awaitingSpeech: true },
      speaker: { status: "passed" },
    });
    assert.equal(result.state, "checking");
    assert.ok(result.details.includes("Microphone: Speak a few words to verify sound"));
  });
});
