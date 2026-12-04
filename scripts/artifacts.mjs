// Generates screenshots + a screen recording using headless Chrome via Playwright.
// Usage: npm run build && npm run artifacts   (set CHROME_PATH if Chrome isn't at /usr/bin/google-chrome)
import { chromium } from "playwright";
import { spawn, execFileSync } from "node:child_process";
import { mkdirSync, rmSync, readdirSync, renameSync } from "node:fs";

const PORT = 3300;
const BASE = `http://localhost:${PORT}`;
const OUT = new URL("../artifacts/", import.meta.url).pathname;
const TMP = OUT + ".tmp/";
mkdirSync(TMP, { recursive: true });

const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
  env: { ...process.env, XAI_API_KEY: "" }, // demo mode
  stdio: "ignore",
});
for (let i = 0; i < 60; i++) {
  try { await fetch(BASE); break; } catch { await new Promise((r) => setTimeout(r, 500)); }
}

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const pick = async (page, title) => {
  await page.getByRole("button", { name: new RegExp(title) }).click();
  await page.getByTestId("result").waitFor();
  await page.waitForTimeout(500);
};

try {
  // Mobile screenshots (390px)
  const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const mp = await m.newPage();
  await mp.goto(BASE);
  await mp.screenshot({ path: OUT + "mobile-home.png" });
  await pick(mp, "Fake X Money support");
  await mp.screenshot({ path: OUT + "mobile-result-fullpage.png", fullPage: true });
  await mp.getByTestId("result").screenshot({ path: OUT + "mobile-result.png" });
  await m.close();

  // Desktop screenshot
  const d = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const dp = await d.newPage();
  await dp.goto(BASE);
  await pick(dp, "Fake X Money support");
  await dp.screenshot({ path: OUT + "desktop-result-fullpage.png", fullPage: true });
  await dp.evaluate(() => window.scrollTo(0, 0));
  await dp.screenshot({ path: OUT + "desktop-top.png" });
  await d.close();

  // Screen recording (mobile viewport): pick an example, get a verdict, scroll the result
  const r = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, recordVideo: { dir: TMP, size: { width: 390, height: 844 } } });
  const rp = await r.newPage();
  await rp.goto(BASE);
  await rp.waitForTimeout(1200);
  await rp.getByText("Or try an example").scrollIntoViewIfNeeded();
  await rp.waitForTimeout(900);
  await pick(rp, "Wrong number, then investing");
  await rp.waitForTimeout(1500);
  for (let i = 0; i < 6; i++) { await rp.mouse.wheel(0, 380); await rp.waitForTimeout(900); }
  await rp.waitForTimeout(800);
  await r.close();
  const webm = readdirSync(TMP).find((f) => f.endsWith(".webm"));
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", TMP + webm, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-crf", "22", OUT + "demo-recording.mp4"]);
  console.log("artifacts written to", OUT);
} finally {
  await browser.close();
  server.kill();
  rmSync(TMP, { recursive: true, force: true });
}
