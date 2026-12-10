export type PermissionState = "granted" | "denied" | "prompt" | "unsupported";
export type PermissionKind = "camera" | "microphone";

export interface SystemInfo {
  browser: string;
  browserVersion: string;
  operatingSystem: string;
  operatingSystemVersion: string;
  secureContext: boolean;
  mediaDevicesAvailable: boolean;
}

interface UserAgentDataLike {
  brands: Array<{ brand: string; version: string }>;
  platform: string;
  getHighEntropyValues?: (
    hints: string[],
  ) => Promise<{ platformVersion?: string; fullVersionList?: Array<{ brand: string; version: string }> }>;
}

interface DetectionInput {
  userAgent: string;
  platform: string;
  brands?: Array<{ brand: string; version: string }>;
  secureContext: boolean;
  mediaDevicesAvailable: boolean;
}

const windowsVersions: Record<string, string> = {
  "6.1": "7",
  "6.2": "8",
  "6.3": "8.1",
  "10.0": "10 or 11",
};

function detectBrowser(
  userAgent: string,
  brands: Array<{ brand: string; version: string }> = [],
): { name: string; version: string } {
  const edgeBrand = brands.find((item) => item.brand.includes("Microsoft Edge"));
  const chromeBrand = brands.find((item) => item.brand.includes("Google Chrome"));
  const chromiumBrand = brands.find((item) => item.brand === "Chromium");
  if (edgeBrand) return { name: "Microsoft Edge", version: edgeBrand.version };
  if (chromeBrand) return { name: "Google Chrome", version: chromeBrand.version };

  const patterns: Array<[string, RegExp]> = [
    ["Microsoft Edge", /Edg(?:e|A|iOS)?\/([\d.]+)/],
    ["Opera", /(?:OPR|Opera)\/([\d.]+)/],
    ["Mozilla Firefox", /(?:Firefox|FxiOS)\/([\d.]+)/],
    ["Google Chrome", /(?:Chrome|CriOS)\/([\d.]+)/],
    ["Safari", /Version\/([\d.]+).*Safari/],
  ];
  for (const [name, pattern] of patterns) {
    const match = userAgent.match(pattern);
    if (match) return { name, version: match[1] };
  }
  if (chromiumBrand) return { name: "Chromium", version: chromiumBrand.version };
  return { name: "Other / unknown", version: "Not reported" };
}

function detectOperatingSystem(userAgent: string, platform: string): { name: string; version: string } {
  if (/CrOS/i.test(userAgent)) return { name: "ChromeOS", version: "Not reliably reported" };
  if (/Android/i.test(userAgent)) {
    const version = userAgent.match(/Android[\s/-]([\d.]+)/i)?.[1];
    return { name: "Android", version: version ?? "Not reliably reported" };
  }
  if (/(iPhone|iPad|iPod)/i.test(userAgent) || /iPhone|iPad|iPod/i.test(platform)) {
    const version = userAgent.match(/OS ([\d_]+)/i)?.[1]?.replace(/_/g, ".");
    return { name: "iOS", version: version ?? "Not reliably reported" };
  }
  if (/Windows/i.test(userAgent) || /Win/i.test(platform)) {
    const ntVersion = userAgent.match(/Windows NT ([\d.]+)/)?.[1];
    const version = ntVersion ? (windowsVersions[ntVersion] ?? ntVersion) : "Not reliably reported";
    return { name: "Windows", version };
  }
  if (/Mac OS X|Macintosh/i.test(userAgent) || /Mac/i.test(platform)) {
    const version = userAgent.match(/Mac OS X ([\d_\.]+)/)?.[1]?.replace(/_/g, ".");
    return { name: "macOS", version: version ?? "Not reliably reported" };
  }
  if (/Linux/i.test(userAgent) || /Linux/i.test(platform)) {
    return { name: "Linux", version: "Not reliably reported" };
  }
  return { name: "Unknown operating system", version: "Not reported" };
}

export function detectSystem(input: DetectionInput): SystemInfo {
  const browser = detectBrowser(input.userAgent, input.brands);
  const operatingSystem = detectOperatingSystem(input.userAgent, input.platform);
  return {
    browser: browser.name,
    browserVersion: browser.version,
    operatingSystem: operatingSystem.name,
    operatingSystemVersion: operatingSystem.version,
    secureContext: input.secureContext,
    mediaDevicesAvailable: input.mediaDevicesAvailable,
  };
}

export async function getSystemInfo(): Promise<SystemInfo> {
  const uaData = (navigator as Navigator & { userAgentData?: UserAgentDataLike }).userAgentData;
  const info = detectSystem({
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    brands: uaData?.brands,
    secureContext: window.isSecureContext,
    mediaDevicesAvailable: Boolean(navigator.mediaDevices?.getUserMedia),
  });

  if (uaData?.getHighEntropyValues) {
    try {
      const details = await uaData.getHighEntropyValues(["platformVersion", "fullVersionList"]);
      const brandQuery =
        info.browser === "Microsoft Edge"
          ? "Microsoft Edge"
          : info.browser === "Google Chrome"
            ? "Google Chrome"
            : info.browser === "Chromium"
              ? "Chromium"
              : info.browser;
      const fullVersion = details.fullVersionList?.find((item) => item.brand.includes(brandQuery))?.version;
      if (fullVersion) info.browserVersion = fullVersion;

      if (info.operatingSystem === "Windows" && details.platformVersion) {
        const major = Number(details.platformVersion.split(".")[0]);
        if (Number.isFinite(major)) info.operatingSystemVersion = major >= 13 ? "11" : "10";
      }
    } catch {
      // Low-entropy user-agent details remain available when Client Hints are restricted.
    }
  }
  if (info.operatingSystemVersion === "10 or 11") {
    info.operatingSystemVersion = "10 or 11 (not distinguished by this browser)";
  }
  return info;
}

export async function readPermission(kind: PermissionKind): Promise<PermissionState> {
  if (!navigator.permissions?.query) return "unsupported";
  try {
    const status = await navigator.permissions.query({ name: kind as PermissionName });
    return status.state;
  } catch {
    return "unsupported";
  }
}

export async function watchPermission(
  kind: PermissionKind,
  onChange: (state: PermissionState) => void,
): Promise<() => void> {
  if (!navigator.permissions?.query) return () => {};
  try {
    const status = await navigator.permissions.query({ name: kind as PermissionName });
    const handler = (): void => {
      onChange(status.state);
    };
    if (typeof status.addEventListener === "function") {
      status.addEventListener("change", handler);
      return () => status.removeEventListener("change", handler);
    }
    status.onchange = handler;
    return () => {
      if (status.onchange === handler) status.onchange = null;
    };
  } catch {
    return () => {};
  }
}

export function getAudioContextConstructor(): typeof AudioContext | null {
  const win = window as Window & { webkitAudioContext?: typeof AudioContext };
  return window.AudioContext ?? win.webkitAudioContext ?? null;
}

export function permissionLabel(state: PermissionState): string {
  switch (state) {
    case "granted":
      return "Allowed";
    case "denied":
      return "Blocked";
    case "prompt":
      return "Not granted yet";
    case "unsupported":
      return "Not reported by browser";
  }
}
