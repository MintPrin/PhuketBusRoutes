import test from "node:test";
import assert from "node:assert/strict";

process.env.TELEGRAM_BOT_TOKEN = "1:TEST";
process.env.TELEGRAM_CHAT_ID = "42";
let sent = [], answer = () => new Response("{}");
globalThis.fetch = async (url, o) => { sent.push(JSON.parse(o.body)); return answer(); };
const { POST } = await import("../api/report.js");

let visitor = 0, n = 0;
const post = async (body, headers = {}) => {
  sent = [];
  const r = await POST(new Request("https://phuketbusroutes.com/api/report", {
    method: "POST",
    headers: { origin: "https://phuketbusroutes.com", host: "phuketbusroutes.com", "content-type": "application/json", "x-real-ip": `10.0.0.${++visitor}`, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  }));
  return r.status;
};
const make = (o = {}) => ({ kind: "time", message: `The 08:15 bus left at 08:30. Fare was 100.50 (${++n})`, email: "", page: "/th/phuket-smart-bus", view: "#to-patong", language: "th", botcheck: false, took: 9000, ...o });

test("a report reaches Telegram with page, time, language, device and email, but no IP address", async () => {
  assert.equal(await post(make({ email: "a.b+c@mail.example" }), { "user-agent": "iPhone Mobile" }), 200);
  const { text, chat_id } = sent[0];
  assert.equal(chat_id, "42");
  assert.match(text, /^<b>🕐 Wrong time<\/b>\n/);
  assert.match(text, /The 08:15 bus/);
  assert.match(text, /https:\/\/phuketbusroutes\.com\/th\/phuket-smart-bus#to-patong\n/);
  assert.match(text, /Sent:<\/b> \w{3}, \d+ \w+ \d{4}, \d\d:\d\d \(Phuket time\)/);
  assert.match(text, /Thai/);
  assert.match(text, /phone or tablet/);
  assert.match(text, /a\.b\+c@mail\.example/);
  assert.doesNotMatch(JSON.stringify(sent), /10\.0\.0/);
});

test("a visitor cannot add formatting or hidden characters", async () => {
  assert.equal(await post(make({ kind: undefined, message: "<b>bold</b> & \u202Eevil\u200B\u0000 text</blockquote>" })), 200);
  assert.ok(sent[0].text.includes("<blockquote>&lt;b&gt;bold&lt;/b&gt; &amp; evil text&lt;/blockquote&gt;</blockquote>"));
});

test("junk never reaches Telegram", async () => {
  for (const [body, headers, want] of [
    [make(), { origin: "https://evil.example" }, 403],
    [make(), { origin: "null" }, 403],
    [make(), { "sec-fetch-site": "cross-site" }, 403],
    [make(), { "content-type": "text/plain" }, 415],
    ["not json", {}, 400],
    ["null", {}, 400],
    ["x".repeat(6001), {}, 413],
    [make({ message: "hey" }), {}, 400],
    [make({ message: "\u200B\u200B\u200B\u200B\u200B\u200B" }), {}, 400],
    [make({ message: ["a", "b"] }), {}, 400],
    [make({ message: "a".repeat(1001) }), {}, 400],
    [make({ message: "cheap pills www.spam.example" }), {}, 422],
    [make({ message: "visit spam.xyz today" }), {}, 422],
    [make({ email: "not an email" }), {}, 400],
    [make({ email: "a@b.example\nBcc: x@y.example" }), {}, 400],
    [make({ email: `${"a".repeat(60)}@${"b".repeat(70)}.example` }), {}, 400],
    [make({ botcheck: true }), {}, 200],
    [make({ took: 300 }), {}, 200],
  ]) {
    assert.equal(await post(body, headers), want, JSON.stringify([body, headers]).slice(0, 140));
    assert.equal(sent.length, 0);
  }
});

test("a made-up topic, page or language is not passed on", async () => {
  assert.equal(await post(make({ kind: "toString", page: "//evil.example", view: "#<a>", language: "__proto__" })), 200);
  assert.match(sent[0].text, /^<b>🚌 New message/);
  assert.match(sent[0].text, /Page:<\/b> unknown\n/);
  assert.doesNotMatch(sent[0].text, /evil|<a>|proto/);
});

test("a Telegram problem is reported as not sent", async () => {
  answer = () => new Response("{}", { status: 401 });
  const same = make();
  assert.equal(await post(same), 502);
  answer = () => { throw new Error("offline"); };
  assert.equal(await post(same), 502); // trying again after a failure is not a repeat
  answer = () => new Response("{}");
  assert.equal(await post(same), 200);
  assert.equal(await post(same), 429); // but the same text twice is
});

test("one visitor gets three tries, everyone together twenty", async () => {
  const me = { "x-real-ip": "10.9.9.9" };
  for (const want of [200, 200, 200, 429]) assert.equal(await post(make(), me), want);
  let ok = 0;
  while ((await post(make())) === 200) ok++;
  assert.ok(ok > 0 && ok < 20);
});

test("sixty a day at most, then it opens again", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  let ok = 0;
  for (let i = 0; i < 100; i++) {
    if (i % 10 === 0) t.mock.timers.tick(11 * 60_000);
    if ((await post(make())) === 200) ok++;
  }
  assert.ok(ok > 30 && ok < 60);
  t.mock.timers.tick(25 * 60 * 60_000);
  assert.equal(await post(make()), 200);
});
