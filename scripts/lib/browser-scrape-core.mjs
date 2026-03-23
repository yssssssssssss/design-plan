import fs from "node:fs";
import path from "node:path";

export function readJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

export function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

export function csvEscape(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function encodeQuery(q) {
  return encodeURIComponent(q);
}

export function slugify(q) {
  return q
    .trim()
    .toLowerCase()
    .replace(/['"`]/g, "")
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-+/g, "-");
}

export function pageSignals(text, siteId = "", currentUrl = "") {
  const raw = String(text || "");
  const low = raw.toLowerCase();
  const url = String(currentUrl || "").toLowerCase();

  const hardVerification =
    ["captcha", "verify you are", "unusual traffic", "access denied", "cloudflare", "checking your browser"].some((k) => low.includes(k)) ||
    ["安全验证"].some((k) => raw.includes(k));

  const consentLike = ["before you continue", "consent", "accept all", "i agree"].some((k) => low.includes(k));
  const loginLike =
    ["log in to continue", "sign in to continue", "please log in", "sign up to continue"].some((k) => low.includes(k)) ||
    raw.includes("登录") ||
    raw.includes("注册");

  const looksLikeSearch =
    (siteId === "pinterest" && (url.includes("pinterest.com/search/") || raw.includes("Pinterest") || raw.includes("Pin") || low.includes("/pin/"))) ||
    (siteId === "huaban" && (url.includes("huaban.com/search") || raw.includes("花瓣") || low.includes("/pins/"))) ||
    (siteId === "zcool" && (url.includes("zcool.com.cn/search") || raw.includes("站酷") || low.includes("/work/"))) ||
    siteId === "google_images";

  return {
    hardVerification,
    consentLike,
    loginLike,
    looksLikeSearch,
  };
}

export async function bodyText(page) {
  return page.textContent("body").catch(() => "");
}

export async function humanWait(page, ms) {
  await page.waitForTimeout(ms);
}

export function writeCsvOutputs({ outPath, skippedPath, results, skipped }) {
  fs.writeFileSync(
    outPath,
    "site,name,page_url,image_url\n" + results.map((r) => [r.site, r.name, r.page_url, r.image_url].map(csvEscape).join(",")).join("\n") + (results.length ? "\n" : ""),
    "utf8"
  );
  fs.writeFileSync(
    skippedPath,
    "site,search_url,reason\n" + skipped.map((r) => [r.site, r.search_url, r.reason].map(csvEscape).join(",")).join("\n") + (skipped.length ? "\n" : ""),
    "utf8"
  );
}

export async function scrapeScreenshotSites({
  baseDir,
  query,
  sites,
  out,
  skipped,
  screenshots,
  waitAfterNavigateMs = 5000,
  waitBetweenShotsMs = 3000,
  openPage,
  closeAll,
}) {
  const conf = readJson(path.join(baseDir, "scripts", "sites.json"));
  const q = encodeQuery(query);
  const slug = slugify(query);
  const siteIds = (sites ?? conf.defaultSites).map((s) => String(s).trim()).filter(Boolean);
  const outPath = path.resolve(baseDir, out);
  const skippedPath = path.resolve(baseDir, skipped);
  const screenshotsDir = path.resolve(baseDir, screenshots);
  ensureDir(path.dirname(outPath));
  ensureDir(path.dirname(skippedPath));
  ensureDir(screenshotsDir);

  const results = [];
  const skippedRows = [];

  try {
    for (const siteId of siteIds) {
      const site = conf.sites[siteId];
      if (!site) {
        skippedRows.push({ site: siteId, search_url: "", reason: "unknown site id" });
        continue;
      }

      const searchUrl = site.searchUrl.replaceAll("{{q}}", q).replaceAll("{{slug}}", slug);
      const handle = await openPage({ siteId, site, searchUrl });
      const page = handle?.page;

      if (!page) {
        skippedRows.push({ site: site.name, search_url: searchUrl, reason: handle?.reason || "open failed" });
        continue;
      }

      let navTimedOut = false;
      try {
        await page.goto(searchUrl, { waitUntil: "commit", timeout: 20000 });
        await humanWait(page, waitAfterNavigateMs);
      } catch {
        navTimedOut = true;
        await humanWait(page, waitAfterNavigateMs).catch(() => {});
      }

      const currentUrl = page.url();
      const text = await bodyText(page);
      const pageLooksUsable = !!(text && text.trim()) || (currentUrl && currentUrl !== "about:blank");
      if (!pageLooksUsable) {
        skippedRows.push({ site: site.name, search_url: searchUrl, reason: navTimedOut ? "open timeout" : "open failed" });
        await handle.close?.();
        continue;
      }

      const signals = pageSignals(text, siteId, currentUrl);
      for (let i = 1; i <= 3; i++) {
        const shot = path.join(screenshotsDir, `${siteId}.search-${i}.png`);
        await page.screenshot({ path: shot, fullPage: false }).catch(() => {});
        await page.mouse.wheel(0, 850).catch(() => {});
        await humanWait(page, waitBetweenShotsMs);
      }

      if (signals.hardVerification) {
        skippedRows.push({ site: site.name, search_url: searchUrl, reason: "verification/captcha" });
      } else {
        results.push({ site: site.name, name: `${site.name} search (screenshot)`, page_url: currentUrl || searchUrl, image_url: "" });
        if (!signals.looksLikeSearch && signals.consentLike) {
          skippedRows.push({ site: site.name, search_url: searchUrl, reason: "soft-consent" });
        } else if (!signals.looksLikeSearch && signals.loginLike) {
          skippedRows.push({ site: site.name, search_url: searchUrl, reason: "soft-login" });
        }
      }

      await handle.close?.();
    }
  } finally {
    await closeAll?.();
  }

  writeCsvOutputs({ outPath, skippedPath, results, skipped: skippedRows });
  return { outPath, skippedPath, results, skipped: skippedRows };
}
