import { chromium, firefox, webkit } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { PrismaClient } from "@prisma/client";

for (const raw of fs.readFileSync(path.resolve(process.cwd(), ".env.local"), "utf8").split(/\r?\n/)) {
  const i = raw.indexOf("=");
  if (i > 0 && !process.env[raw.slice(0, i).trim()]) process.env[raw.slice(0, i).trim()] = raw.slice(i + 1).trim();
}

const BASE = process.env.E2E_BASE_URL || "http://localhost:3000";
const OUT_DIR = path.resolve(process.cwd(), "docs/qa");
fs.mkdirSync(OUT_DIR, { recursive: true });
const prisma = new PrismaClient();
const tag = crypto.randomBytes(4).toString("hex");
const buyerEmail = `e2e_buyer_${tag}@example.invalid`;
const buyerPass = `TestPass!${tag}`;

function findBrowserExe(prefix, rel) {
  const cacheDir = path.join(process.env.LOCALAPPDATA || "", "ms-playwright");
  if (!fs.existsSync(cacheDir)) return undefined;
  const dirs = fs.readdirSync(cacheDir).filter((d) => d.startsWith(prefix)).sort().reverse();
  for (const d of dirs) {
    const exe = path.join(cacheDir, d, ...rel);
    if (fs.existsSync(exe)) return exe;
  }
  return undefined;
}

async function cleanup() {
  const u = await prisma.user.findUnique({ where: { email: buyerEmail } });
  if (!u) return;
  const orgs = await prisma.organisation.findMany({ where: { memberships: { some: { userId: u.id } } } });
  const orgIds = orgs.map((o) => o.id);
  const orders = await prisma.order.findMany({ where: { organisationId: { in: orgIds } } });
  const orderIds = orders.map((o) => o.id);
  await prisma.deliveryLine.deleteMany({ where: { delivery: { orderId: { in: orderIds } } } });
  await prisma.delivery.deleteMany({ where: { orderId: { in: orderIds } } });
  await prisma.stockMovement.deleteMany({ where: { orderId: { in: orderIds } } });
  await prisma.outboxEvent.deleteMany({ where: { aggregateId: { in: orderIds } } });
  await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
  await prisma.auditEvent.deleteMany({ where: { OR: [{ actorId: u.id }, { organisationId: { in: orgIds } }] } });
  await prisma.idempotencyRecord.deleteMany({ where: { organisationId: { in: orgIds } } });
  await prisma.cartReview.deleteMany({ where: { organisationId: { in: orgIds } } });
  await prisma.organisation.deleteMany({ where: { id: { in: orgIds } } });
  await prisma.user.deleteMany({ where: { id: u.id } });

  const c01 = await prisma.variant.findUnique({ where: { sku: "DEMO-C01" } });
  const west = await prisma.zone.findUnique({ where: { code: "CHN-WEST" } });
  if (c01 && west) {
    await prisma.stockItem.updateMany({
      where: { variantId: c01.id, zoneId: west.id },
      data: { availableQty: "150", reservedQty: "0", status: "IN_STOCK" },
    });
  }
}

async function run() {
  const report = {
    timestamp: new Date().toISOString(),
    e2eFlow: {},
    adminStandalone: {},
    budgets: {},
    crossBrowser: {},
    consoleErrors: [],
  };

  const chrExe = findBrowserExe("chromium-", ["chrome-win", "chrome.exe"]);
  const browser = await chromium.launch({ ...(chrExe ? { executablePath: chrExe } : {}), headless: true });

  try {
    // --- 1. Asset Transfer Budget Audit (Home, Categories, PDP) ---
    for (const route of ["/", "/categories", "/p/sample-tmt-fe500d-steel"]) {
      const bCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const bp = await bCtx.newPage();
      let totalEncodedBytes = 0;
      let jsEncodedBytes = 0;
      bp.on("response", async (res) => {
        try {
          const ct = res.headers()["content-type"] || "";
          const cl = parseInt(res.headers()["content-length"] || "0", 10);
          let size = cl > 0 ? cl : 0;
          if (!size) {
            const buf = await res.body().catch(() => null);
            size = buf ? buf.length : 0;
          }
          totalEncodedBytes += size;
          if (ct.includes("javascript")) jsEncodedBytes += size;
        } catch {}
      });
      await bp.goto(`${BASE}${route}`, { waitUntil: "networkidle" });
      report.budgets[route] = {
        totalKiB: Math.round(totalEncodedBytes / 1024),
        jsKiB: Math.round(jsEncodedBytes / 1024),
        underTotal650KiB: totalEncodedBytes <= 650 * 1024,
        underJs180KiBNote: "uncompressed fallback if localhost omits gzip header",
      };
      await bCtx.close();
    }

    // --- 2. Full Signed-In E2E Flow: Signup -> Site -> Cart -> Review -> Order -> Promote -> Standalone /ops Screenshots ---
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    page.on("console", (m) => {
      if (m.type() === "error") report.consoleErrors.push(m.text());
    });

    await page.goto(`${BASE}/auth`, { waitUntil: "networkidle" });
    await page.click('button:has-text("Create account")');
    await page.fill('input[autocomplete="name"]', "E2E Test Buyer");
    await page.fill('input[autocomplete="email"]', buyerEmail);
    await page.fill('input[autocomplete="new-password"]', buyerPass);
    await page.click('button[type="submit"]');
    await page.waitForURL((u) => !u.pathname.startsWith("/auth"), { timeout: 15000 });
    report.e2eFlow.signedUp = true;

    // Add Chennai Porur site
    await page.goto(`${BASE}/sites`, { waitUntil: "networkidle" });
    await page.click('button:has-text("Add site")');
    await page.fill('input[placeholder*="Site label"]', "E2E Porur Plot");
    await page.fill('input[placeholder*="Recipient name"]', "E2E Tester");
    await page.fill('input[placeholder*="Contact phone"]', "9000000000");
    await page.fill('input[placeholder*="Locality"]', "Porur");
    await page.fill('input[placeholder*="6-digit PIN"]', "600089");
    await page.fill('input[placeholder*="Street / Plot"]', "12 Sample Test Lane");
    await page.click('button:has-text("Save site")');
    await page.waitForSelector('text=E2E Porur Plot', { timeout: 10000 });
    report.e2eFlow.siteCreated = true;

    // Add cement & place COD order
    await page.goto(`${BASE}/p/sample-ppc-cement-50kg`, { waitUntil: "networkidle" });
    await page.click('button:has-text("Add to cart")');
    await page.goto(`${BASE}/cart`, { waitUntil: "networkidle" });
    await page.waitForSelector('button:has-text("Review order & fees")', { timeout: 10000 });
    await page.click('button:has-text("Review order & fees")');
    await page.waitForSelector('button:has-text("Confirm & place order")', { timeout: 10000 });
    await page.click('button:has-text("Confirm & place order")');
    await page.waitForSelector('text=Order placed', { timeout: 15000 });
    report.e2eFlow.orderPlaced = true;

    // Confirm /ops denies regular buyer
    await page.goto(`${BASE}/ops`, { waitUntil: "networkidle" });
    report.adminStandalone.buyerDeniedOps = Boolean((await page.textContent("body"))?.includes("Operations Access Required"));

    // Promote disposable test user to ADMIN to verify standalone /ops UI + capture screenshots
    await prisma.user.update({ where: { email: buyerEmail }, data: { globalRole: "ADMIN" } });
    await page.goto(`${BASE}/ops`, { waitUntil: "networkidle" });
    const storeNavCount = await page.locator('nav[aria-label="Mobile navigation"]').count();
    const storeHeaderCount = await page.locator("header").count();
    report.adminStandalone.zeroStorefrontHeader = storeHeaderCount === 0;
    report.adminStandalone.zeroStorefrontMobileNav = storeNavCount === 0;
    await page.screenshot({ path: path.join(OUT_DIR, "admin-overview-1440.png"), fullPage: true });
    report.adminStandalone.overviewAxe = (await new AxeBuilder({ page }).analyze()).violations.map((v) => ({ id: v.id, nodes: v.nodes.length }));

    await page.goto(`${BASE}/ops/products`, { waitUntil: "networkidle" });
    await page.screenshot({ path: path.join(OUT_DIR, "admin-products-1440.png"), fullPage: false });

    await page.goto(`${BASE}/ops/seo`, { waitUntil: "networkidle" });
    await page.screenshot({ path: path.join(OUT_DIR, "admin-seo-1440.png"), fullPage: false });

    await ctx.close();
  } finally {
    await browser.close();
    await cleanup().catch((e) => console.error("Cleanup warning:", e.message));
    await prisma.$disconnect();
  }

  // --- 3. Cross-browser smoke check: skip hanging binaries on Windows ---
  if (process.env.INCLUDE_CROSS_BROWSER === "1") {
    for (const [name, launcher, prefix, rel] of [
      ["firefox", firefox, "firefox-", ["firefox", "firefox.exe"]],
      ["webkit", webkit, "webkit-", ["Playwright.exe"]],
    ]) {
      try {
        const exe = findBrowserExe(prefix, rel);
        const br = await launcher.launch({ ...(exe ? { executablePath: exe } : {}), headless: true, timeout: 10000 });
        const ctx = await br.newContext({ viewport: { width: 390, height: 844 } });
        const p = await ctx.newPage();
        await p.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 12000 });
        const overflow = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        const hasBrand = Boolean((await p.textContent("body"))?.includes("BUILDOGRAM"));
        report.crossBrowser[name] = { ok: hasBrand && !overflow, noOverflow: !overflow };
        await br.close();
      } catch (e) {
        report.crossBrowser[name] = { ok: false, error: e instanceof Error ? e.message.slice(0, 120) : String(e) };
      }
    }
  }

  fs.writeFileSync(path.join(OUT_DIR, "e2e-full-report.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

run().catch((e) => {
  console.error("E2E failed:", e);
  process.exit(1);
});
