import { createRequire } from "node:module"; import { pathToFileURL } from "node:url";
const T="/Users/mint/Code_Repository/mintprin-os/tools/web-shots/"; const require=createRequire(T); const {chromium}=require("playwright-core"); const {chromePath}=await import(pathToFileURL(T+"chrome.mjs").href);
const b=await chromium.launch({executablePath:chromePath()}); const p=await b.newPage({viewport:{width:360,height:740}});
const base="file:///Users/mint/Code_Repository/mintprin-os/tinker-studio/PhuketBusRoutes/design-directions/a-next-bus/";
for (const u of ["home.html?now=14:10","home.html?now=14:10&lang=th","home.html?now=14:10&lang=ru","home.html?now=23:50&lang=ru","home.html?static=1&lang=ru","home.html?now=14:10&fs=200","home.html?now=14:10&from=patong&lang=ru","route.html?now=14:10","route.html?now=14:10&lang=ru&dir=in","route.html?now=14:10&fs=200&lang=th","route.html?r=P2&now=22:10","route.html?r=P3&now=14:10&lang=ru","route.html?r=P4&now=14:10&dir=in","route.html?r=P5&now=14:10&lang=th"]) {
  const errs=[]; p.removeAllListeners("pageerror"); p.on("pageerror",e=>errs.push(String(e)));
  await p.goto(base+u); await p.waitForTimeout(400);
  const r=await p.evaluate(()=>{const small=[...document.querySelectorAll("a,button,summary")].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.height<43.5||r.width<43.5)&&!e.closest(".foot,.facts,.warn,p.note")&&!e.classList.contains("stretch")&&!e.classList.contains("skip")}).map(e=>e.textContent.trim().slice(0,20)+" "+Math.round(e.getBoundingClientRect().width)+"x"+Math.round(e.getBoundingClientRect().height));
    const tiny=[...document.querySelectorAll("body *")].filter(e=>e.children.length===0&&e.textContent.trim()&&parseFloat(getComputedStyle(e).fontSize)<14*parseFloat(getComputedStyle(document.documentElement).fontSize)/16-0.01&&!e.classList.contains("sr")).length;
    return {sw:document.documentElement.scrollWidth,small,tiny,braces:/[{}]/.test(document.body.innerText)}});
  console.log(u, JSON.stringify(r), errs.join("|"));
}
await b.close();
