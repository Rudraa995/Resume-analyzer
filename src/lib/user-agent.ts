export interface ParsedUserAgent {
  browser: string;
  os: string;
  device: "desktop" | "mobile" | "tablet";
}

/** Small, dependency-free user-agent summary for the sessions list. */
export function parseUserAgent(userAgent?: string | null): ParsedUserAgent {
  if (!userAgent) {
    return { browser: "Unknown browser", os: "Unknown device", device: "desktop" };
  }

  const tablet = /iPad|Tablet/i.test(userAgent);
  const mobile = !tablet && /Mobi|Android|iPhone|iPod/i.test(userAgent);

  const browser = /Edg\//.test(userAgent)
    ? "Edge"
    : /OPR\//.test(userAgent)
      ? "Opera"
      : /Firefox\//.test(userAgent)
        ? "Firefox"
        : /Chrome\//.test(userAgent)
          ? "Chrome"
          : /Safari\//.test(userAgent)
            ? "Safari"
            : "Browser";

  const os = /Windows NT/.test(userAgent)
    ? "Windows"
    : /Mac OS X/.test(userAgent)
      ? "macOS"
      : /Android/.test(userAgent)
        ? "Android"
        : /iPhone|iPad|iPod/.test(userAgent)
          ? "iOS"
          : /Linux/.test(userAgent)
            ? "Linux"
            : "Unknown OS";

  return {
    browser,
    os,
    device: tablet ? "tablet" : mobile ? "mobile" : "desktop",
  };
}
