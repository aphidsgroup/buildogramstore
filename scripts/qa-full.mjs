import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.E2E_BASE_URL || "http://localhost:3000";
const OUT_DIR = path.resolve(process.cwd(), "docs/qa");
fs.mkdirSync(OUT_DIR, { recursive: true });

function findChromiumExecutable() {
  const cacheDir = path.join(process.env.LOCALAPPDATA || "", "ms-playwright");
  if (!fs.existsSync(cacheDir)) return undefined;
  const dirs = fs.readdirSync(cacheDir).filter((d) => d.startsWith("chromium-")).sort().reverse();
  for (const d of dirs) {
    const exe = path.join(cacheDir, d, "chrome-win", "chrome.exe");
    if (fs.existsSync(exe)) return exe;
  }
  return undefined;
}

const VIEWPORTS = [
  { width: 320, height: 640 },
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];

async function run() {
  const execPath = findChromiumExecutable();
  const browser = await chromium.launch({
    ...(execPath ? { executablePath: execPath } : {}),
    headless: true,
  });

  const report = {
    timestamp: new Date().toISOString(),
    viewports: {},
    routeChecks: {},
    axeViolations: {},
  };

  try {
    // 1. All 7 responsive viewports zero horizontal overflow check (docs/TESTS.md)
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({ viewport: vp });
      const page = await ctx.newPage();
      await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      report.viewports[`${vp.width}x${vp.height}`] = { noHorizontalOverflow: !overflow };
      await ctx.close();
    }

    // 2. Functional & security route checks
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();

    // Service worker & offline fallback reachable
    const swRes = await page.request.get(`${BASE}/sw.js`);
    const offRes = await page.request.get(`${BASE}/offline.html`);
    report.routeChecks.swJsOk = swRes.status() === 200;
    report.routeChecks.offlineHtmlOk = offRes.status() === 200;

    // Ops route denies unauthenticated buyer
    await page.goto(`${BASE}/ops`, { waitUntil: "networkidle" });
    const opsText = await page.textContent("body");
    report.routeChecks.opsDeniedUnauth = Boolean(opsText?.includes("Operations Access Required"));

    // Expanded IS-spec catalogue check: Fe550D distinct from Fe500D, 12mm Jalli, Fly-Ash Brick
    await page.goto(`${BASE}/c/tmt-steel`, { waitUntil: "networkidle" });
    const tmtText = await page.textContent("body");
    report.routeChecks.tmtHasBothFe500DAndFe550D = Boolean(tmtText?.includes("Fe500D") && tmtText?.includes("Fe550D"));

    await page.goto(`${BASE}/c/bricks`, { waitUntil: "networkidle" });
    const brickText = await page.textContent("body");
    report.routeChecks.bricksHasFlyAsh = Boolean(brickText?.includes("Fly-Ash"));

    // Tamil search test ("ஜல்லி")
    await page.goto(`${BASE}/search?q=${encodeURIComponent("ஜல்லி")}`, { waitUntil: "networkidle" });
    const jalliText = await page.textContent("body");
    report.routeChecks.tamilJalliSearchWorks = Boolean(jalliText?.includes("DEMO-A20"));

    // Axe checks across key pages
    for (const route of ["/", "/categories", "/p/sample-tmt-fe500d-steel", "/cart"]) {
      await page.goto(`${BASE}${route}`, { waitUntil: "networkidle" });
      const axe = await new AxeBuilder({ page }).analyze();
      report.axeViolations[route] = axe.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length }));
    }

    await ctx.close();
    fs.writeFileSync(path.join(OUT_DIR, "full-qa-report.json"), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await browser.close();
  }
}

run().catch((e) => {
  console.error("Full QA failed:", e);
  process.exit(1);
});
