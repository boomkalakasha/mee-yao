"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { assert, playwright, url } = require("./harness.cjs");

async function launchWebglBrowser() {
  const cfg = {
    headless: true,
    args: [
      "--autoplay-policy=no-user-gesture-required",
      "--enable-webgl",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--ignore-gpu-blocklist"
    ]
  };
  const localChrome = path.join(process.env.ProgramFiles || "", "Google/Chrome/Application/chrome.exe");
  if (process.env.CHROME_PATH) cfg.executablePath = process.env.CHROME_PATH;
  else if (fs.existsSync(localChrome)) cfg.executablePath = localChrome;
  return playwright().chromium.launch(cfg);
}

async function run() {
  const b = await launchWebglBrowser();
  const errors = [];
  const extReqs = [];
  try {
    const base = url();
    const origin = /^https?:/i.test(base) ? new URL(base).origin : null;

    // 1. Desktop WebGL2 3D lit-mesh & canonical Christmas crew taglines
    const desk = await b.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "no-preference" });
    const p = await desk.newPage();
    p.setDefaultTimeout(10000);
    p.on("pageerror", e => errors.push(e.message));
    p.on("console", m => { if (m.type() === "error") errors.push("console:" + m.text()); });
    p.on("request", req => {
      const u = req.url();
      if (/^https?:/i.test(u) && (!origin || !u.startsWith(origin))) extReqs.push(u);
    });
    await p.goto(base, { waitUntil: "load" });
    await p.waitForFunction(() => window.__heroFxMode === "webgl2" || window.__heroFxMode === "webgl");
    const info = await p.evaluate(() => ({
      mode: window.__heroFxMode,
      stats: window.__hero3dStats,
      hasGl: document.querySelector("#home .cover").classList.contains("has-gl"),
      tag0: document.getElementById("crew-tagline").textContent
    }));
    assert.ok(info.mode === "webgl2" || info.mode === "webgl", "Expected WebGL hero, got " + info.mode);
    assert.equal(info.hasGl, true);
    assert.ok(info.stats && info.stats.triangles > 500, "Expected >500 3D triangles");
    assert.equal(info.stats.particles, 600);
    assert.match(info.tag0, /Goldie · 金铃围巾/);

    await p.locator('[data-hero-cat="1"]').click();
    assert.match(await p.locator("#crew-tagline").textContent(), /Bailey · 圣诞毛线帽/);
    await p.locator('[data-hero-cat="2"]').click();
    assert.match(await p.locator("#crew-tagline").textContent(), /Boss · 驯鹿耳机/);

    // Dynamic reduced-motion fallback
    await p.evaluate(() => { document.documentElement.dataset.motion = "reduce"; });
    await p.waitForFunction(() => window.__heroFxMode === "2d");
    assert.equal(await p.evaluate(() => document.querySelector("#home .cover").classList.contains("has-gl")), false);
    assert.equal(await p.evaluate(() => window.__hero3dStats.triangles), 0);
    await desk.close();

    // 2. Mobile portrait & landscape overflow & WebGL health
    for (const vp of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
      const mCtx = await b.newContext({ viewport: vp, isMobile: true, hasTouch: true, reducedMotion: "no-preference" });
      const mp = await mCtx.newPage();
      mp.on("pageerror", e => errors.push(vp.width + ":" + e.message));
      await mp.goto(base, { waitUntil: "load" });
      await mp.waitForFunction(() => window.__heroFxMode === "webgl2" || window.__heroFxMode === "webgl");
      const mob = await mp.evaluate(() => ({
        hasGl: document.querySelector("#home .cover").classList.contains("has-gl"),
        ovX: document.documentElement.scrollWidth > innerWidth
      }));
      assert.equal(mob.hasGl, true);
      assert.equal(mob.ovX, false, "Horizontal overflow at " + JSON.stringify(vp));
      await mCtx.close();
    }

    assert.deepEqual(extReqs, [], "Unexpected external requests: " + extReqs.join(", "));
    assert.deepEqual(errors, [], "WebGL smoke errors: " + errors.join(" | "));
    console.log("PASS webgl-smoke: " + info.mode + ", " + info.stats.triangles + " tris, " + info.stats.particles + " particles, crew taglines, reduced fallback, mobile viewports");
  } finally {
    await b.close();
  }
}

if (require.main === module) {
  run().catch(err => { console.error(err); process.exit(1); });
}
module.exports = { run };
