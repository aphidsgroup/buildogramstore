import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.E2E_BASE_URL || "http://localhost:3000";
const OUT_DIR = path.resolve(process.cwd(), "docs/qa");
fs.mkdirSync(OUT_DIR, { recursive: true });

// Use already-cached Chromium binary if default revision differs
function findChromiumExecutable() {
  const cacheDir = path.join(process.env.LOCALAPPDATA || "", "ms-playwright");
  if (!fs.existsSync(cacheDir)) return undefined;
  const dirs = fs
    .readdirSync(cacheDir)
    .filter((d) => d.startsWith("chromium-"))
    .sort()
    .reverse();
  for (const d of dirs) {
    const exe = path.join(cacheDir, d, "chrome-win", "chrome.exe");
    if (fs.existsSync(exe)) return exe;
  }
  return undefined;
}

async function run() {
  const execPath = findChromiumExecutable();
  const browser = await chromium.launch({
    ...(execPath ? { executablePath: execPath } : {}),
    headless: true,
  });

  const report = {
    timestamp: new Date().toISOString(),
    baseUrl: BASE,
    executable: execPath || "default",
    checks: {},
    axeViolations: {},
    transferBytes: {},
  };

  try {
    // --- MOBILE 390 x 844 ---
    const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await mCtx.newPage();

    let totalBytes = 0;
    let jsBytes = 0;
    page.on("response", async (res) => {
      try {
        const headers = res.headers();
        const len = parseInt(headers["content-length"] || "0", 10);
        const type = headers["content-type"] || "";
        totalBytes += Number.isFinite(len) ? len : 0;
        if (type.includes("javascript")) {
          jsBytes += Number.isFinite(len) ? len : 0;
        }
      } catch {}
    });

    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    report.transferBytes.homeMobile = { totalBytes, jsBytes };
    const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    report.checks.mobileHomeNoHorizontalOverflow = !mobileOverflow;
    await page.screenshot({ path: path.join(OUT_DIR, "mobile-home-390.png"), fullPage: true });

    const axeHome = await new AxeBuilder({ page }).analyze();
    report.axeViolations.mobileHome = axeHome.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.length,
    }));

    // Test B01: Search "12mm Fe500D"
    await page.goto(`${BASE}/search?q=12mm%20Fe500D`, { waitUntil: "networkidle" });
    const searchText = await page.textContent("body");
    report.checks.search12mmFoundS12 = Boolean(searchText?.includes("DEMO-S12"));
    await page.screenshot({ path: path.join(OUT_DIR, "mobile-search-12mm-390.png"), fullPage: true });

    // PDP: TMT Steel + TMT estimator + Add to quote list
    await page.goto(`${BASE}/p/sample-tmt-fe500d-steel`, { waitUntil: "networkidle" });
    await page.click('button:has-text("Add to quote list")');
    await page.screenshot({ path: path.join(OUT_DIR, "mobile-pdp-tmt-390.png"), fullPage: true });

    // Add cement (direct) & inspect mixed cart separation (B04)
    await page.goto(`${BASE}/p/sample-ppc-cement-50kg`, { waitUntil: "networkidle" });
    await page.fill("#pdp-qty", "250"); // B03: type large quantity directly!
    await page.click('button:has-text("Add to cart")');
    await page.goto(`${BASE}/cart`, { waitUntil: "networkidle" });
    const cartText = await page.textContent("body");
    report.checks.mixedCartSeparated = Boolean(
      cartText?.includes("Direct Order") && cartText?.includes("Quote Request"),
    );
    report.checks.largeQty250Accepted = Boolean(
      await page.locator('input[value="250"]').count(),
    );
    await page.screenshot({ path: path.join(OUT_DIR, "mobile-cart-390.png"), fullPage: true });

    // Tamil language toggle check (B16)
    await page.request.post(`${BASE}/api/v1/locale`, { data: { locale: "ta" } });
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    const taOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    report.checks.tamilMobileNoOverflow = !taOverflow;
    await page.screenshot({ path: path.join(OUT_DIR, "mobile-home-tamil-390.png"), fullPage: false });
    await page.request.post(`${BASE}/api/v1/locale`, { data: { locale: "en" } });

    await mCtx.close();

    // --- DESKTOP 1440 x 900 ---
    const dCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const dPage = await dCtx.newPage();
    await dPage.goto(`${BASE}/`, { waitUntil: "networkidle" });
    const deskOverflow = await dPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    report.checks.desktopHomeNoHorizontalOverflow = !deskOverflow;
    await dPage.screenshot({ path: path.join(OUT_DIR, "desktop-home-1440.png"), fullPage: true });

    const axeDesk = await new AxeBuilder({ page: dPage }).analyze();
    report.axeViolations.desktopHome = axeDesk.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.length,
    }));
    await dCtx.close();

    fs.writeFileSync(path.join(OUT_DIR, "report.json"), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await browser.close();
  }
}

run().catch((e) => {
  console.error("QA script failed:", e);
  process.exit(1);
});
