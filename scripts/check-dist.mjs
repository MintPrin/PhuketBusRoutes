// Checks the built site: every internal link resolves, and each page keeps its canonical, hreflang set
// and JSON-LD. With a second folder (an older build), also reports URLs or structured data that went missing.
// Usage: node scripts/check-dist.mjs [dist] [baseline-dist]
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const [dist = "dist", base] = process.argv.slice(2);
const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
const pages = (root) => walk(root).filter((f) => f.endsWith(".html")).map((f) => relative(root, f));
const all = (re, s) => [...s.matchAll(re)].map((m) => m[1]);

function read(root, file) {
  const html = readFileSync(join(root, file), "utf8");
  const ld = all(/<script type="application\/ld\+json">(.*?)<\/script>/gs, html).map((j) => JSON.parse(j));
  return {
    html,
    canonical: all(/<link rel="canonical" href="([^"]+)"/g, html)[0],
    hreflang: all(/<link rel="alternate" hreflang="([^"]+)"/g, html).sort().join(","),
    ld: ld.map((j) => j["@type"]).sort().join(","),
    title: all(/<title>(.*?)<\/title>/gs, html)[0],
  };
}

const errors = [];
const files = pages(dist);
const exists = (path) => {
  const p = decodeURI(path.split(/[?#]/)[0]).replace(/\/$/, "");
  return ["", ".html", "/index.html"].some((x) => existsSync(join(dist, p + x)) && statSync(join(dist, p + x)).isFile()) || p === "";
};
for (const f of files) {
  const p = read(dist, f);
  if (f !== "404.html") {
    if (!p.canonical) errors.push(`${f}: no canonical`);
    if (p.hreflang.split(",").length !== 9) errors.push(`${f}: hreflang set is ${p.hreflang}`);
    if (!p.ld) errors.push(`${f}: no JSON-LD`);
    const self = "/" + f.replace(/(^|\/)index\.html$/, "").replace(/\.html$/, "");
    if (p.canonical && new URL(p.canonical).pathname.replace(/\/$/, "") !== self.replace(/\/$/, "")) errors.push(`${f}: canonical ${p.canonical}`);
  }
  if (!p.title) errors.push(`${f}: no title`);
  if (/\{\w+\}/.test(p.html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/data-s-in="[^"]*"/, ""))) errors.push(`${f}: unfilled {placeholder}`);
  for (const href of new Set(all(/href="(\/[^"]*)"/g, p.html))) if (!exists(href)) errors.push(`${f}: broken link ${href}`);
  for (const id of all(/href="#([^"]+)"/g, p.html)) if (!p.html.includes(`id="${id}"`)) errors.push(`${f}: missing anchor #${id}`);
}
if (base) {
  for (const f of pages(base)) {
    if (!files.includes(f)) { errors.push(`${f}: page removed`); continue; }
    const a = read(base, f), b = read(dist, f);
    for (const k of ["canonical", "hreflang", "ld"]) if (a[k] !== b[k]) errors.push(`${f}: ${k} changed: ${a[k]} -> ${b[k]}`);
  }
}
for (const f of ["sw.js", "llms.txt", "sitemap.xml", "robots.txt"]) if (!existsSync(join(dist, f))) errors.push(`${f}: missing`);
console.log(`${files.length} pages checked${base ? ` against ${base}` : ""}`);
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log("links, canonicals, hreflang and JSON-LD ok");
