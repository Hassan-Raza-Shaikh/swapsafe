// Records the "Play it for me" autopilot run as a video, for the submission.
// Usage: node scripts/record-demo.cjs <url> [out.mp4] [--phone] [--funny]
//   e.g. node scripts/record-demo.cjs https://swapsafe.vercel.app demo.mp4
// Needs Playwright (Chromium) and ffmpeg on PATH. Fresh browser profile each run,
// so the video shows a new test wallet being created and funded.
const { chromium, devices } = require("playwright");
const { execFileSync } = require("node:child_process");
const { mkdtempSync, readdirSync, renameSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");

(async () => {

const [url = "http://localhost:3000", out = "swapsafe-demo.mp4"] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const phone = process.argv.includes("--phone");
const funny = process.argv.includes("--funny");
const dir = mkdtempSync(join(tmpdir(), "swapsafe-rec-"));
const size = phone ? { width: 390, height: 844 } : { width: 1280, height: 800 };

const browser = await chromium.launch();
const ctx = await browser.newContext({
  ...(phone ? devices["iPhone 13"] : { viewport: size }),
  deviceScaleFactor: 1,
  recordVideo: { dir, size },
});
const page = await ctx.newPage();
const u = new URL(url);
if (funny) u.searchParams.set("theme", "funny");
await page.goto(u.toString());
await page.waitForTimeout(3500); // let the hero breathe for the first shot
await page.getByRole("button", { name: /Play it for me/ }).first().click();

const t0 = Date.now();
let seen = false;
while (Date.now() - t0 < 240_000) {
  const on = await page.locator("[role=status]").filter({ hasText: /Autopilot/i }).count();
  if (on) seen = true;
  if (seen && !on) break; // autopilot finished and switched itself off
  await page.waitForTimeout(500);
}
await page.waitForTimeout(5000); // hold on the recap
await ctx.close();
await browser.close();

const webm = readdirSync(dir).find((f) => f.endsWith(".webm"));
if (!webm) throw new Error("no video recorded");
try {
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", join(dir, webm), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-movflags", "+faststart", out]);
  console.log("saved", out, `(${Math.round((Date.now() - t0) / 1000)}s run)`);
} catch {
  renameSync(join(dir, webm), out.replace(/\.mp4$/, ".webm"));
  console.log("ffmpeg missing: saved", out.replace(/\.mp4$/, ".webm"));
}
})();
