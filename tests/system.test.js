import { describe, expect, it } from "vitest";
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
    expect(result.browser).toBe("Microsoft Edge");
    expect(result.operatingSystem).toBe("Windows");
    expect(result.operatingSystemVersion).toBe("10 or 11");
  });

  it("recognizes iPhone Safari and reports its available version", () => {
    const result = detectSystem({
      ...defaults,
      platform: "iPhone",
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Version/17.4 Mobile/15E148 Safari/604.1",
    });
    expect(result.browser).toBe("Safari");
    expect(result.operatingSystem).toBe("iOS");
    expect(result.operatingSystemVersion).toBe("17.4");
  });

  it("uses user-agent client hints where supplied", () => {
    const result = detectSystem({
      ...defaults,
      userAgent: "Mozilla/5.0 Chrome/124.0.0.0 Safari/537.36",
      brands: [{ brand: "Microsoft Edge", version: "125" }],
    });
    expect(result.browser).toBe("Microsoft Edge");
    expect(result.browserVersion).toBe("125");
  });

  it("recognizes Firefox on macOS and handles ChromeOS and Android", () => {
    const macFirefox = detectSystem({
      ...defaults,
      platform: "MacIntel",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:126.0) Gecko/20100101 Firefox/126.0",
    });
    expect(macFirefox.browser).toBe("Mozilla Firefox");
    expect(macFirefox.browserVersion).toBe("126.0");
    expect(macFirefox.operatingSystem).toBe("macOS");
    expect(macFirefox.operatingSystemVersion).toBe("10.15");

    const cros = detectSystem({
      ...defaults,
      userAgent: "Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36",
    });
    expect(cros.operatingSystem).toBe("ChromeOS");
    expect(cros.browser).toBe("Google Chrome");

    const android = detectSystem({
      ...defaults,
      userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/124.0.0.0 Mobile Safari/537.36",
    });
    expect(android.operatingSystem).toBe("Android");
    expect(android.operatingSystemVersion).toBe("14");
  });

  it("handles unknown browsers, unknown OS, and insecure contexts safely", () => {
    const unknown = detectSystem({
      platform: "",
      userAgent: "CustomAgent/1.0",
      secureContext: false,
      mediaDevicesAvailable: false,
    });
    expect(unknown.browser).toBe("Other / unknown");
    expect(unknown.operatingSystem).toBe("Unknown operating system");
    expect(unknown.secureContext).toBe(false);
    expect(unknown.mediaDevicesAvailable).toBe(false);
  });
});

describe("permissionLabel", () => {
  it("maps permission states to parent-friendly labels without misclassifying prompt", () => {
    expect(permissionLabel("granted")).toBe("Allowed");
    expect(permissionLabel("denied")).toBe("Blocked");
    expect(permissionLabel("prompt")).toBe("Not granted yet");
    expect(permissionLabel("unsupported")).toBe("Not reported by browser");
  });
});
