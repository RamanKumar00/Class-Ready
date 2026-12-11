import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { detectSystem, permissionLabel } from "../src/system.js";

const defaults = {
  platform: "",
  secureContext: true,
  mediaDevicesAvailable: true,
};

describe("detectSystem", () => {
  it("recognizes Edge on Windows without misidentifying its Chromium engine as Chrome", () => {
    const result = detectSystem({
      ...defaults,
      userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36 Edg/124.0.0.0",
    });
    assert.equal(result.browser, "Microsoft Edge");
    assert.equal(result.operatingSystem, "Windows");
    assert.equal(result.operatingSystemVersion, "10 or 11");
  });

  it("recognizes iPhone Safari and reports its available version", () => {
    const result = detectSystem({
      ...defaults,
      platform: "iPhone",
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Version/17.4 Mobile/15E148 Safari/604.1",
    });
    assert.equal(result.browser, "Safari");
    assert.equal(result.operatingSystem, "iOS");
    assert.equal(result.operatingSystemVersion, "17.4");
  });

  it("uses user-agent client hints where supplied", () => {
    const result = detectSystem({
      ...defaults,
      userAgent: "Mozilla/5.0 Chrome/124.0.0.0 Safari/537.36",
      brands: [{ brand: "Microsoft Edge", version: "125" }],
    });
    assert.equal(result.browser, "Microsoft Edge");
    assert.equal(result.browserVersion, "125");
  });

  it("recognizes Firefox on macOS and handles ChromeOS and Android", () => {
    const macFirefox = detectSystem({
      ...defaults,
      platform: "MacIntel",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:126.0) Gecko/20100101 Firefox/126.0",
    });
    assert.equal(macFirefox.browser, "Mozilla Firefox");
    assert.equal(macFirefox.browserVersion, "126.0");
    assert.equal(macFirefox.operatingSystem, "macOS");
    assert.equal(macFirefox.operatingSystemVersion, "10.15");

    const cros = detectSystem({
      ...defaults,
      userAgent: "Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36",
    });
    assert.equal(cros.operatingSystem, "ChromeOS");
    assert.equal(cros.browser, "Google Chrome");

    const android = detectSystem({
      ...defaults,
      userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/124.0.0.0 Mobile Safari/537.36",
    });
    assert.equal(android.operatingSystem, "Android");
    assert.equal(android.operatingSystemVersion, "14");
  });

  it("handles unknown browsers, unknown OS, and insecure contexts safely", () => {
    const unknown = detectSystem({
      platform: "",
      userAgent: "CustomAgent/1.0",
      secureContext: false,
      mediaDevicesAvailable: false,
    });
    assert.equal(unknown.browser, "Other / unknown");
    assert.equal(unknown.operatingSystem, "Unknown operating system");
    assert.equal(unknown.secureContext, false);
    assert.equal(unknown.mediaDevicesAvailable, false);
  });
});

describe("permissionLabel", () => {
  it("maps permission states to parent-friendly labels without misclassifying prompt", () => {
    assert.equal(permissionLabel("granted"), "Allowed");
    assert.equal(permissionLabel("denied"), "Blocked");
    assert.equal(permissionLabel("prompt"), "Not granted yet");
    assert.equal(permissionLabel("unsupported"), "Not reported by browser");
  });
});
