import type { SourceRegistryEntry } from "./types";

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(?:all\s+)?(?:previous\s+)?instructions/gi,
  /system\s*prompt/gi,
  /disregard\s+rules/gi,
  /rm\s+-rf/gi,
  /<script[\s\S]*?>[\s\S]*?<\/script>/gi,
];

/**
 * Strips HTML markup, control characters, and neutralises embedded instruction text
 * from any fetched/untrusted web string. Never executes fetched content.
 */
export function stripUntrustedText(raw: string | null | undefined, maxLen = 500): string {
  if (!raw) return "";
  let clean = raw
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  for (const pat of PROMPT_INJECTION_PATTERNS) {
    clean = clean.replace(pat, "[removed]");
  }
  return clean.slice(0, maxLen).trim();
}

function parseIpv4(ip: string): number[] | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  const nums = parts.map((p) => (/^\d{1,3}$/.test(p) ? Number(p) : -1));
  if (nums.some((n) => n < 0 || n > 255)) return null;
  return nums;
}

/**
 * Returns true if an IPv4 or IPv6 literal is loopback, private, link-local,
 * cloud metadata, CGNAT, multicast, unspecified, or IPv4-mapped private.
 */
export function isPrivateOrBlockedIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!ip) return true;

  // IPv4-mapped IPv6 e.g. ::ffff:127.0.0.1
  if (ip.startsWith("::ffff:")) {
    const mapped = ip.slice(7);
    if (mapped.includes(".")) return isPrivateOrBlockedIp(mapped);
    return true;
  }

  const v4 = parseIpv4(ip);
  if (v4) {
    const [a = 0, b = 0] = v4;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // RFC1918
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
    if (a === 127) return true; // Loopback
    if (a === 169 && b === 254) return true; // Link-local & AWS/GCP metadata 169.254.169.254
    if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
    if (a === 192 && b === 168) return true; // RFC1918
    if (a === 198 && (b === 18 || b === 19)) return true; // Benchmarking
    if (a >= 224) return true; // Multicast & reserved
    return false;
  }

  // IPv6 checks
  if (ip === "::" || ip === "::1") return true;
  if (ip.startsWith("fc") || ip.startsWith("fd")) return true; // ULA fc00::/7
  if (ip.startsWith("fe8") || ip.startsWith("fe9") || ip.startsWith("fea") || ip.startsWith("feb")) {
    return true; // link-local fe80::/10
  }
  if (ip.startsWith("ff")) return true; // multicast
  return false;
}

export function isBlockedHostname(hostname: string): boolean {
  const h = hostname.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!h) return true;
  if (
    h === "localhost" ||
    h.endsWith(".localhost") ||
    h.endsWith(".local") ||
    h.endsWith(".internal") ||
    h === "metadata.google.internal" ||
    h === "metadata"
  ) {
    return true;
  }
  if (parseIpv4(h) || h.includes(":")) {
    return isPrivateOrBlockedIp(h);
  }
  return false;
}

export interface UrlValidationResult {
  ok: boolean;
  reason?: string;
  parsed?: URL;
}

/**
 * Validates that a remote URL uses HTTPS, has no embedded credentials,
 * is not a private/metadata host, and matches the source's host/path allowlist.
 */
export function validateAllowlistedHttpsUrl(
  rawUrl: string,
  source: Pick<SourceRegistryEntry, "allowedHosts" | "allowedPathPrefixes">
): UrlValidationResult {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, reason: "INVALID_URL" };
  }
  if (parsed.protocol !== "https:") {
    return { ok: false, reason: "NON_HTTPS_BLOCKED" };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, reason: "EMBEDDED_CREDENTIALS_BLOCKED" };
  }
  if (isBlockedHostname(parsed.hostname)) {
    return { ok: false, reason: "PRIVATE_OR_LOOPBACK_HOST_BLOCKED" };
  }
  const hostLower = parsed.hostname.toLowerCase();
  const hostAllowed = source.allowedHosts.some(
    (h) => hostLower === h.toLowerCase()
  );
  if (!hostAllowed) {
    return { ok: false, reason: `HOST_NOT_ALLOWLISTED:${hostLower}` };
  }
  const pathAllowed = source.allowedPathPrefixes.some((prefix) =>
    parsed.pathname.startsWith(prefix)
  );
  if (!pathAllowed) {
    return { ok: false, reason: `PATH_NOT_ALLOWLISTED:${parsed.pathname}` };
  }
  return { ok: true, parsed };
}

export interface RobotsRules {
  disallow: string[];
  allow: string[];
  crawlDelaySec: number | null;
}

/**
 * Parses robots.txt for the matching user-agent token or `*` fallback.
 */
export function parseRobotsTxt(content: string, userAgentToken = "BuildogramCatalogueImporter"): RobotsRules {
  const token = userAgentToken.toLowerCase();
  const lines = content.split(/\r?\n/);

  let inGlobal = false;
  let inSpecific = false;
  let specificFound = false;

  const globalRules: RobotsRules = { disallow: [], allow: [], crawlDelaySec: null };
  const specificRules: RobotsRules = { disallow: [], allow: [], crawlDelaySec: null };

  for (const rawLine of lines) {
    const line = rawLine.split("#")[0]?.trim() ?? "";
    if (!line) continue;
    const colon = line.indexOf(":");
    if (colon < 0) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim();

    if (key === "user-agent") {
      const ua = val.toLowerCase();
      inGlobal = ua === "*";
      inSpecific = ua === token || (ua.length > 3 && token.includes(ua));
      if (inSpecific) specificFound = true;
      continue;
    }

    const target = inSpecific ? specificRules : inGlobal ? globalRules : null;
    if (!target) continue;

    if (key === "disallow" && val) target.disallow.push(val);
    else if (key === "allow" && val) target.allow.push(val);
    else if (key === "crawl-delay") {
      const n = Number(val);
      if (Number.isFinite(n) && n > 0) target.crawlDelaySec = n;
    }
  }

  return specificFound ? specificRules : globalRules;
}

/**
 * Evaluates longest-prefix match Allow/Disallow per RFC 9309.
 */
export function isPathAllowedByRobots(rules: RobotsRules, pathname: string): boolean {
  let bestAllow = -1;
  let bestDisallow = -1;

  const matches = (pattern: string, path: string): boolean => {
    const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
    const anchored = escaped.endsWith("$") ? `^${escaped}` : `^${escaped}`;
    try {
      return new RegExp(anchored).test(path);
    } catch {
      return path.startsWith(pattern);
    }
  };

  for (const a of rules.allow) {
    if (matches(a, pathname) && a.length > bestAllow) bestAllow = a.length;
  }
  for (const d of rules.disallow) {
    if (matches(d, pathname) && d.length > bestDisallow) bestDisallow = d.length;
  }

  if (bestDisallow < 0) return true;
  if (bestAllow >= bestDisallow) return true;
  return false;
}
