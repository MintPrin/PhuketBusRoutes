import test from "node:test";
import assert from "node:assert/strict";

process.env.TELEGRAM_BOT_TOKEN = "1:TEST";
process.env.TELEGRAM_CHAT_ID = "42";
let sent = [], answer = () => new Response("{}");
globalThis.fetch = async (url, o) => { sent.push(JSON.parse(o.body)); return answer(); };
const { POST } = await import("../api/report.js");

let visitor = 0;
const post = async (body, headers = {}) => {
  sent = [];
  const r = await POST(new Request("https://phuketbusroutes.com/api/report", {
    method: "POST",
    headers: { origin: "https://phuketbusroutes.com", host: "phuketbusroutes.com", "content-type": "application/json", "x-real-ip": `10.0.0.${++visitor}`, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  }));
  return r.status;
};
const good = { message: "The 08:15 bus left at 08:30. Fare was 100.50", page: "/th/phuket-smart-bus", language: "th", botcheck: false };

test("a report reaches Telegram as plain text, with the page", async () => {
  assert.equal(await post(good), 200);
  assert.equal(sent.length, 1);
  assert.match(sent[0].text, /\/th\/phuket-smart-bus \(th\)\n\nThe 08:15/);
  assert.equal(sent[0].chat_id, "42");
  assert.equal(sent[0].parse_mode, undefined);
  assert.doesNotMatch(JSON.stringify(sent), /10\.0\.0/);
});

test("junk never reaches Telegram", async () => {
  for (const [body, headers, want] of [
    [good, { origin: "https://evil.example" }, 403],
    [good, { origin: "null" }, 403],
    [good, { "content-type": "text/plain" }, 415],
    ["not json", {}, 400],
    ["null", {}, 400],
    ["x".repeat(6001), {}, 413],
    [{ ...good, message: "hey" }, {}, 400],
    [{ ...good, message: ["a", "b"] }, {}, 400],
    [{ ...good, message: "a".repeat(1001) }, {}, 400],
    [{ ...good, message: "cheap pills www.spam.example" }, {}, 422],
    [{ ...good, message: "visit spam.xyz today" }, {}, 422],
    [{ ...good, botcheck: true }, {}, 200],
  ]) {
    assert.equal(await post(body, headers), want, JSON.stringify([body, headers]).slice(0, 90));
    assert.equal(sent.length, 0);
  }
});

test("a made-up page or language is not passed on", async () => {
  assert.equal(await post({ ...good, page: "https://evil.example", language: "<b>" }), 200);
  assert.match(sent[0].text, /^Mistake report\nPage: \? \(\?\)/);
});

test("a Telegram problem is reported as not sent", async () => {
  answer = () => new Response("{}", { status: 401 });
  assert.equal(await post(good), 502);
  answer = () => { throw new Error("offline"); };
  assert.equal(await post(good), 502);
  answer = () => new Response("{}");
});

test("one visitor gets three tries, everyone together twenty", async () => {
  const me = { "x-real-ip": "10.9.9.9" };
  for (const want of [200, 200, 200, 429]) assert.equal(await post(good, me), want);
  let ok = 0;
  while ((await post(good)) === 200) ok++;
  assert.ok(ok > 0 && ok < 20);
});
