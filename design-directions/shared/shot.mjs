// Screenshot a prototype. Uses the playwright-core already installed in mintprin-os/tools/web-shots.
//   node design-directions/shared/shot.mjs <file-or-url> <out.png> [--width 390] [--height 844] [--full] [--reduced] [--wait 1200]
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const TOOLS = "/Users/mint/Code_Repository/mintprin-os/tools/web-shots/";
const require = createRequire(TOOLS);
const { chromium } = require("playwright-core");
const { chromePath } = await import(pathToFileURL(TOOLS + "chrome.mjs").href);
const argv = process.argv.slice(2);
const flag = (n, f) => (argv.indexOf(`--${n}`) === -1 ? f : argv[argv.indexOf(`--${n}`) + 1]);
const has = (n) => argv.includes(`--${n}`);
const [target, out] = argv;
// Split off ?query/#hash before resolving a local path.
const m = target.match(/^([^?#]*)(.*)$/);
const url = /^https?:|^file:/.test(target) ? target : pathToFileURL(resolve(m[1])).href + m[2];
const browser = await chromium.launch({ executablePath: chromePath() });
const page = await browser.newPage({
  viewport: { width: +flag("width", 390), height: +flag("height", 844) },
  deviceScaleFactor: 2,
  reducedMotion: has("reduced") ? "reduce" : "no-preference",
  javaScriptEnabled: !has("nojs"),
});
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.goto(url, { waitUntil: "load" });
await page.waitForTimeout(+flag("wait", 1200));
await page.screenshot({ path: out, fullPage: has("full") });
console.log(JSON.stringify({ url, out, errors }));
await browser.close();
