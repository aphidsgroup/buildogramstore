import dns from "dns/promises";
import { CheerioCrawler, PlaywrightCrawler, Configuration } from "crawlee";
import {
  isPathAllowedByRobots,
  isPrivateOrBlockedIp,
  parseRobotsTxt,
  validateAllowlistedHttpsUrl,
} from "../../src/modules/importer/domain/safety";
import type { SourceRegistryEntry } from "../../src/modules/importer/domain/types";

export const CRAWLER_USER_AGENT =
  "BuildogramCatalogueImporter/1.0 (+https://www.buildogram.store; contact=buildogram.in@gmail.com)";

const STOP_CHALLENGE_PATTERNS = [
  /captcha/i,
  /cf-turnstile/i,
  /verify you are human/i,
  /access denied/i,
  /sign in to continue/i,
  /login required/i,
];

/**
 * Resolves DNS and confirms EVERY returned IPv4/IPv6 address is public.
 * Prevents DNS rebinding and cloud-metadata / loopback SSRF attacks.
 */
export async function assertSafePublicHost(hostname: string): Promise<void> {
  const results = await dns.lookup(hostname, { all: true });
  if (results.length === 0) throw new Error(`DNS_EMPTY:${hostname}`);
  for (const addr of results) {
    if (isPrivateOrBlockedIp(addr.address)) {
      throw new Error(`SSRF_BLOCKED_IP:${hostname}->${addr.address}`);
    }
  }
}

export interface LiveCrawlPageResult {
  url: string;
  finalUrl: string;
  statusCode: number;
  html: string;
  capturedAt: string;
}

export interface LiveCrawlOutcome {
  sourceId: string;
  stoppedReason: string | null;
  pages: LiveCrawlPageResult[];
  skipped: { url: string; reason: string }[];
}

/**
 * Polite Crawlee runner for ENABLED_LIVE allowlisted public sources ONLY.
 * Uses CheerioCrawler by default and PlaywrightCrawler only if `requiresJs: true`.
 * Enforces maxConcurrency=1, >=3s spacing, robots.txt, DNS/SSRF validation,
 * Retry-After compliance, zero cookies/sessions, and immediate stop on block/CAPTCHA.
 */
export async function crawlLiveSource(params: {
  source: SourceRegistryEntry;
  urls: string[];
  requiresJs?: boolean;
  maxPages?: number;
}): Promise<LiveCrawlOutcome> {
  const { source, urls, requiresJs = false } = params;
  const maxPages = Math.min(params.maxPages ?? source.maxPages, source.maxPages, 25);
  const outcome: LiveCrawlOutcome = {
    sourceId: source.id,
    stoppedReason: null,
    pages: [],
    skipped: [],
  };

  if (!source.enabled || source.status !== "ENABLED_LIVE") {
    outcome.stoppedReason = `SOURCE_NOT_ENABLED_LIVE:${source.status}`;
    return outcome;
  }

  // Validate all seed URLs against allowlist before any network call
  const approvedUrls: string[] = [];
  for (const u of urls) {
    const check = validateAllowlistedHttpsUrl(u, source);
    if (!check.ok || !check.parsed) {
      outcome.skipped.push({ url: u, reason: check.reason ?? "URL_REJECTED" });
      continue;
    }
    try {
      await assertSafePublicHost(check.parsed.hostname);
    } catch (err) {
      outcome.skipped.push({ url: u, reason: (err as Error).message });
      continue;
    }
    approvedUrls.push(u);
  }

  if (approvedUrls.length === 0) {
    outcome.stoppedReason = "NO_ALLOWLISTED_URLS";
    return outcome;
  }

  // Fetch and enforce robots.txt strictly before crawling
  let robotsRules = { disallow: [] as string[], allow: [] as string[], crawlDelaySec: null as number | null };
  if (source.robotsUrl) {
    const rc = validateAllowlistedHttpsUrl(source.robotsUrl, source);
    if (rc.ok && rc.parsed) {
      try {
        await assertSafePublicHost(rc.parsed.hostname);
        const res = await fetch(source.robotsUrl, {
          headers: { "User-Agent": CRAWLER_USER_AGENT },
          redirect: "manual",
          signal: AbortSignal.timeout(10000),
        });
        if (res.ok) {
          robotsRules = parseRobotsTxt(await res.text(), "BuildogramCatalogueImporter");
        }
      } catch {
        outcome.stoppedReason = "ROBOTS_FETCH_FAILED";
        return outcome;
      }
    }
  }

  const queueUrls = approvedUrls
    .filter((u) => {
      const p = new URL(u).pathname;
      if (!isPathAllowedByRobots(robotsRules, p)) {
        outcome.skipped.push({ url: u, reason: "DISALLOWED_BY_ROBOTS_TXT" });
        return false;
      }
      return true;
    })
    .slice(0, maxPages);

  if (queueUrls.length === 0) {
    outcome.stoppedReason = "ALL_URLS_DISALLOWED_BY_ROBOTS";
    return outcome;
  }

  const delayMs = Math.max(
    3000,
    source.rateLimitMs,
    robotsRules.crawlDelaySec ? robotsRules.crawlDelaySec * 1000 : 0
  );
  const config = new Configuration({ persistStorage: false });
  let stopNow = false;
  let throttleHits = 0;

  if (!requiresJs) {
    const crawler = new CheerioCrawler(
      {
        maxConcurrency: 1,
        maxRequestsPerCrawl: maxPages,
        maxRequestRetries: 1,
        requestHandlerTimeoutSecs: 20,
        additionalMimeTypes: [],
        preNavigationHooks: [
          async ({ request }) => {
            if (stopNow) {
              request.noRetry = true;
              throw new Error("SOURCE_STOPPED");
            }
            const vc = validateAllowlistedHttpsUrl(request.url, source);
            if (!vc.ok || !vc.parsed) {
              request.noRetry = true;
              throw new Error(vc.reason ?? "URL_REJECTED");
            }
            await assertSafePublicHost(vc.parsed.hostname);
            await new Promise((r) => setTimeout(r, delayMs));
          },
        ],
        async requestHandler({ request, response, body }) {
          const status = response?.statusCode ?? 0;
          const finalUrl = request.loadedUrl ?? request.url;
          const vc = validateAllowlistedHttpsUrl(finalUrl, source);
          if (!vc.ok) {
            stopNow = true;
            outcome.stoppedReason = `REDIRECT_OUT_OF_ALLOWLIST:${finalUrl}`;
            return;
          }
          if (status === 401 || status === 403) {
            stopNow = true;
            outcome.stoppedReason = `HTTP_${status}_STOP`;
            return;
          }
          if (status === 429) {
            throttleHits++;
            const retryAfter = Number(response?.headers?.["retry-after"] ?? "0");
            if (Number.isFinite(retryAfter) && retryAfter > 0 && retryAfter <= 30 && throttleHits < 2) {
              await new Promise((r) => setTimeout(r, retryAfter * 1000));
            } else {
              stopNow = true;
              outcome.stoppedReason = "HTTP_429_REPEATED_THROTTLE";
            }
            return;
          }
          const html = typeof body === "string" ? body : body.toString("utf8");
          if (STOP_CHALLENGE_PATTERNS.some((p) => p.test(html))) {
            stopNow = true;
            outcome.stoppedReason = "CAPTCHA_OR_LOGIN_DETECTED";
            return;
          }
          outcome.pages.push({
            url: request.url,
            finalUrl,
            statusCode: status,
            html,
            capturedAt: new Date().toISOString(),
          });
        },
        failedRequestHandler({ request, error }) {
          outcome.skipped.push({ url: request.url, reason: error instanceof Error ? error.message : String(error) });
        },
      },
      config
    );
    await crawler.run(queueUrls.map((url) => ({ url, headers: { "User-Agent": CRAWLER_USER_AGENT } })));
  } else {
    const crawler = new PlaywrightCrawler(
      {
        maxConcurrency: 1,
        maxRequestsPerCrawl: maxPages,
        maxRequestRetries: 1,
        requestHandlerTimeoutSecs: 25,
        browserPoolOptions: {
          useFingerprints: false, // Honest identification, zero anti-bot spoofing
        },
        launchContext: {
          launchOptions: { headless: true },
        },
        preNavigationHooks: [
          async ({ request, page }) => {
            if (stopNow) throw new Error("SOURCE_STOPPED");
            const vc = validateAllowlistedHttpsUrl(request.url, source);
            if (!vc.ok || !vc.parsed) throw new Error(vc.reason ?? "URL_REJECTED");
            await assertSafePublicHost(vc.parsed.hostname);
            await page.setExtraHTTPHeaders({ "User-Agent": CRAWLER_USER_AGENT });
            await page.context().clearCookies();
            await new Promise((r) => setTimeout(r, delayMs));
          },
        ],
        async requestHandler({ request, page, response }) {
          const status = response?.status() ?? 0;
          const finalUrl = page.url();
          if (!validateAllowlistedHttpsUrl(finalUrl, source).ok) {
            stopNow = true;
            outcome.stoppedReason = `REDIRECT_OUT_OF_ALLOWLIST:${finalUrl}`;
            return;
          }
          if (status === 401 || status === 403 || status === 429) {
            stopNow = true;
            outcome.stoppedReason = `HTTP_${status}_STOP`;
            return;
          }
          const html = await page.content();
          if (STOP_CHALLENGE_PATTERNS.some((p) => p.test(html))) {
            stopNow = true;
            outcome.stoppedReason = "CAPTCHA_OR_LOGIN_DETECTED";
            return;
          }
          outcome.pages.push({
            url: request.url,
            finalUrl,
            statusCode: status,
            html,
            capturedAt: new Date().toISOString(),
          });
        },
        failedRequestHandler({ request, error }) {
          outcome.skipped.push({ url: request.url, reason: error instanceof Error ? error.message : String(error) });
        },
      },
      config
    );
    await crawler.run(queueUrls);
  }

  return outcome;
}
