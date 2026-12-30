// Draws the app icons. Needs Playwright; only for changing the design.
const { chromium } = require("playwright");
const path = require("node:path");
(async () => {
  const b = await chromium.launch();
  const font = "file://" + path.resolve("node_modules/@fontsource/spectral/files/spectral-latin-500-normal.woff2");
  const fs = require("node:fs");
  const data = fs.readFileSync(font.slice(7)).toString("base64");
  for (const [name, size] of [["icon-192", 192], ["icon-512", 512], ["apple-touch-icon", 180]]) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<style>@font-face{font-family:S;src:url(data:font/woff2;base64,${data})}body{margin:0;width:${size}px;height:${size}px;background:#1f4a35;color:#f8f5ec;display:grid;place-items:center;font:500 ${size * 0.62}px/1 S}span{border-bottom:${size * 0.02}px solid #c07a2c;padding:0 ${size * 0.05}px ${size * 0.01}px;line-height:.86}</style><span>A</span>`);
    await p.evaluate(() => document.fonts.load("500 20px S"));
    await p.screenshot({ path: `public/${name}.png` });
  }
  await b.close();
})();
