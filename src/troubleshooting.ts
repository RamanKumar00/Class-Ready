import type { PermissionState, SystemInfo } from "./system";

export type Problem =
  | "camera"
  | "black-screen"
  | "microphone"
  | "speaker"
  | "permission"
  | "connection";

export interface TroubleshootingContext {
  problem: Problem;
  system: SystemInfo;
  cameraPermission: PermissionState;
  microphonePermission: PermissionState;
  error?: string;
  fallbackDeviceLabel?: string;
}

export interface TroubleshootingStep {
  title: string;
  detail: string;
}

export function buildTroubleshootingSteps(context: TroubleshootingContext): TroubleshootingStep[] {
  const { problem, system, cameraPermission, microphonePermission, error = "", fallbackDeviceLabel } = context;
  const mediaProblem = problem === "camera" || problem === "black-screen" || problem === "microphone";
  const permission = problem === "microphone" ? microphonePermission : cameraPermission;
  const kind = problem === "microphone" ? "microphone" : "camera";
  const steps: TroubleshootingStep[] = [];
  let addedOsStep = false;

  const pushOsStep = (): void => {
    if (addedOsStep) return;
    addedOsStep = true;
    steps.push({
      title: `Check ${kind} access in your device settings`,
      detail: osPermissionInstructions(system.operatingSystem, kind),
    });
  };

  if (!system.secureContext) {
    steps.push({
      title: "Open the secure class page",
      detail:
        "Ask your class host to share the HTTPS class link. Browsers block camera and microphone access on most plain HTTP pages (localhost is the usual exception during local testing).",
    });
    if (mediaProblem) return steps;
  }

  if (mediaProblem && (!system.mediaDevicesAvailable || /NotSupportedError/i.test(error))) {
    steps.push({
      title: "Use a browser that supports camera and microphone checks",
      detail:
        "This browser does not expose camera or microphone access on this page. Open your class link in the latest Chrome, Edge, Firefox, or Safari instead of an embedded in-app browser.",
    });
    return steps;
  }

  if (mediaProblem && fallbackDeviceLabel) {
    steps.push({
      title: `Switch back to your working ${kind} or reconnect the external one`,
      detail:
        `Your previously tested ${kind} (${fallbackDeviceLabel}) worked in this session, while the current selection failed. Check the external cable/Bluetooth connection, or switch back to ${fallbackDeviceLabel} in the ${kind} menu above so you can join class on time.`,
    });
  }

  if (mediaProblem && permission === "denied") {
    if (system.browser === "Safari") {
      steps.push({
        title: `Allow ${kind} for this website`,
        detail:
          "In Safari, open Safari > Settings > Websites, choose Camera or Microphone, then change this website to Allow. Return here and try the check again.",
      });
    } else if (system.browser === "Mozilla Firefox") {
      steps.push({
        title: `Allow ${kind} in Firefox`,
        detail:
          `In Firefox, select the permissions icon beside the address bar. Remove the blocked permission or choose Allow, then reload this page.`,
      });
    } else if (system.browser === "Microsoft Edge") {
      steps.push({
        title: `Allow ${kind} in Microsoft Edge`,
        detail:
          "Select the site controls icon beside the address bar, open Site permissions, set Camera or Microphone to Allow, then reload this page.",
      });
    } else if (system.browser === "Google Chrome") {
      steps.push({
        title: `Allow ${kind} in Google Chrome`,
        detail:
          "Select the site controls icon beside the address bar, open Site settings, set Camera or Microphone to Allow, then reload this page.",
      });
    } else {
      steps.push({
        title: `Allow ${kind} in site settings`,
        detail:
          "Open this website's permissions from the address bar, set Camera or Microphone to Allow, then reload this page.",
      });
    }
  } else if (mediaProblem && permission === "prompt") {
    steps.push({
      title: "Choose Allow in the browser prompt",
      detail:
        "Select Allow when the browser asks for access. If the prompt was closed or ignored, press “Check my devices” to ask again.",
    });
  } else if (mediaProblem && permission === "unsupported") {
    steps.push({
      title: "Check the permission beside the address",
      detail:
        "Open this website's permissions from the address bar and make sure the requested device is allowed. Some browsers do not report permission status to this page.",
    });
  }

  if (mediaProblem && /(NotFoundError|DevicesNotFoundError)/i.test(error)) {
    steps.push({
      title: `Connect a ${kind}`,
      detail:
        `Connect the ${kind} or plug in its USB cable, then press “Check my devices” again. If it is built into your device, check that it is enabled and try once more.`,
    });
  } else if (mediaProblem && /OverconstrainedError/i.test(error)) {
    steps.push({
      title: `Choose another ${kind}`,
      detail:
        `The previously selected ${kind} is unavailable or disconnected. Select another ${kind} from the menu if listed, or press “Check my devices” to use the default device.`,
    });
  } else if (mediaProblem && /(NotReadableError|TrackStartError|AbortError)/i.test(error)) {
    steps.push({
      title: `Close other apps using your ${kind}`,
      detail:
        `Close video-call or recording apps (for example Zoom or Teams), then try again. The browser could not start the ${kind}; another app, a hardware or driver problem, or an operating-system restriction may be the cause.`,
    });
  } else if (mediaProblem && /(NotAllowedError|PermissionDeniedError)/i.test(error) && permission !== "denied") {
    pushOsStep();
  }

  if (
    (problem === "black-screen" || problem === "camera") &&
    !/(NotFoundError|DevicesNotFoundError)/i.test(error) &&
    permission !== "denied"
  ) {
    steps.push({
      title: "Check the camera cover and selected camera",
      detail:
        "Open the camera menu on this page and try another camera if one is listed. Make sure a privacy shutter is open and the lens is not covered.",
    });
  }

  if ((problem === "microphone" || problem === "camera") && !/(NotFoundError|DevicesNotFoundError)/i.test(error)) {
    pushOsStep();
  }

  if (problem === "speaker") {
    steps.push({
      title: "Turn up the right output device",
      detail:
        "Raise your device volume, turn off mute, and choose the headphones or speakers you are using. Then play the test sound again.",
    });
    steps.push({
      title: "Reconnect your headphones or speakers",
      detail:
        "Unplug and reconnect wired headphones, or reconnect your Bluetooth speaker. If you still hear nothing, try another output device and contact your class host.",
    });
  }

  if (problem === "permission") {
    const instructions =
      system.browser === "Safari"
        ? "In Safari, open Safari > Settings > Websites and choose Camera or Microphone. Set this website to Allow, then return here."
        : system.browser === "Mozilla Firefox"
          ? "Select the permissions icon beside the address bar in Firefox. Remove any blocked permission or choose Allow, then reload this page."
          : system.browser === "Microsoft Edge"
            ? "Select the site controls icon beside the address bar, open Site permissions, and set Camera and Microphone to Allow."
            : system.browser === "Google Chrome"
              ? "Select the site controls icon beside the address bar, open Site settings, and set Camera and Microphone to Allow."
              : "Open this website's permissions from the address bar and allow Camera and Microphone.";
    steps.push({
      title: "Check this site's permissions",
      detail: `${instructions} Return and press “Check my devices”.`,
    });
    steps.push({
      title: "Check privacy settings on your device",
      detail: osPermissionInstructions(system.operatingSystem, "camera and microphone"),
    });
  }

  if (problem === "connection") {
    steps.push({
      title: "Reconnect to the internet",
      detail:
        "Check that Wi-Fi is connected, then reload your class page. If other websites also load slowly, move closer to your router or ask someone at home for help.",
    });
  }

  if (steps.length === 0) {
    steps.push({
      title: "Try the device check again",
      detail:
        "Choose the device you want to test, close any video-call apps, and press “Check my devices”. If it still fails, copy the diagnostics for your class support team.",
    });
  }
  return steps;
}

export function describeSuspectedCause(
  kind: "camera" | "microphone",
  error: string | undefined,
  permission: PermissionState,
  system: SystemInfo,
): string {
  if (!system.secureContext) return `Insecure context (HTTPS required for ${kind} access)`;
  if (!system.mediaDevicesAvailable || error === "NotSupportedError") {
    return `Browser does not support MediaDevices API for ${kind}`;
  }
  if (!error) return "None";
  if (error === "NotFoundError" || error === "DevicesNotFoundError") {
    return `No ${kind} hardware detected or device is disconnected`;
  }
  if (error === "OverconstrainedError") {
    return `Selected ${kind} is no longer available or does not match constraints`;
  }
  if (error === "NotReadableError" || error === "TrackStartError" || error === "AbortError") {
    return `${kind} may be in use by another app, encountering a hardware/driver fault, or restricted by OS settings`;
  }
  if (error === "NotAllowedError" || error === "PermissionDeniedError" || error === "SecurityError") {
    if (permission === "denied") return `Browser site permission is blocked for ${kind}`;
    if (permission === "prompt") return `Permission prompt was dismissed or left unanswered for ${kind}`;
    if (permission === "granted") return `Browser allowed ${kind}, so an OS privacy setting or policy may be blocking access`;
    return `Access to ${kind} was denied by browser site permissions or OS privacy settings`;
  }
  return `Unexpected ${kind} failure (${error})`;
}

function osPermissionInstructions(operatingSystem: string, device: string): string {
  const settingName = device === "camera and microphone" ? "Camera and Microphone" : device === "microphone" ? "Microphone" : "Camera";
  if (operatingSystem === "macOS") {
    return `Open System Settings > Privacy & Security > ${settingName} and allow your browser. Quit and reopen the browser, then try again.`;
  }
  if (operatingSystem === "Windows") {
    return `Open Settings > Privacy & security > ${settingName}. Turn on access for your device and desktop apps, then try again.`;
  }
  if (operatingSystem === "Android") {
    return `Open Settings > Apps > your browser > Permissions and allow ${device}. The menu names can vary by device.`;
  }
  if (operatingSystem === "iOS") {
    return `Open Settings, choose your browser, and allow ${device}. If that option is missing, check Settings > Privacy & Security.`;
  }
  if (operatingSystem === "ChromeOS") {
    return `Open your Chromebook settings, choose Privacy and security > Site settings, and allow ${device} for this website.`;
  }
  return `Check your device's privacy settings and allow ${device} for your browser. The exact menu depends on your device.`;
}
