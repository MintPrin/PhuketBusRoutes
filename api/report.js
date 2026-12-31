// "Report a mistake" and other feedback: passes one message to the owner's Telegram. The only server code on the site.
// Needs TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID (Vercel settings, never in this public repo).
// Stores nothing and logs no message, address or token.
const WINDOW_MS = 10 * 60_000;
const PER_VISITOR = 3;
const PER_WINDOW = 20; // everyone together, so a crowd of bots cannot flood the chat
const DAY_MS = 24 * 60 * 60_000;
const PER_DAY = 60;
const MIN_FILL_MS = 2000; // nobody opens the form, writes and sends in under 2 seconds
const MAX_BODY = 6000;
const LANGS = { en: "English", th: "Thai", ru: "Russian", zh: "Chinese", ko: "Korean", ja: "Japanese", de: "German", fr: "French" };
const KINDS = { time: "🕐 Wrong time", fare: "💵 Wrong fare", stop: "🚏 Wrong stop or place", idea: "💡 Idea or request", other: "💬 Something else" };
const EMAIL = /^[\w.+-]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)+$/i;
const LINK = /https?:|www\.|t\.me\/|<\s*a\b|\b[\w-]+\.(com|net|org|ru|cn|io|xyz|top|shop|info|online|site)\b/i;

// Second line of defence, in memory per running copy. The first is the Vercel firewall rule "report-form".
let hits = [];
function allowed(ip, message, now) {
  hits = hits.filter((h) => now - h.at < DAY_MS);
  const recent = hits.filter((h) => now - h.at < WINDOW_MS);
  if (hits.length >= PER_DAY || recent.length >= PER_WINDOW) return false;
  if (recent.filter((h) => h.ip === ip).length >= PER_VISITOR || hits.some((h) => h.message === message)) return false;
  hits = [...hits, { ip, message, at: now }];
  return true;
}

const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// Invisible and direction-changing characters can disguise text; keep only line breaks.
const clean = (s) => s.replace(/[\p{Cc}\p{Bidi_Control}\u200B\u2060\uFEFF]/gu, (c) => (c === "\n" ? c : "")).replace(/\n{3,}/g, "\n\n").trim();

function format({ kind, message, email, page, view, language, device, now }) {
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Bangkok", weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(now);
  return [
    `<b>${kind}</b>`, "",
    `<blockquote>${escape(message)}</blockquote>`, "",
    `📍 <b>Page:</b> ${page ? `https://phuketbusroutes.com${page}${view}` : "unknown"}`,
    `📅 <b>Sent:</b> ${time} (Phuket time)`,
    `🌐 <b>Language:</b> ${language}`,
    `📱 <b>Device:</b> ${device}`,
    `✉️ <b>Reply to:</b> ${email ? escape(email) : "no email left"}`,
  ].join("\n");
}

const reply = (status, error) => Response.json(error ? { error } : { ok: true }, { status, headers: { "cache-control": "no-store" } });

export async function POST(request) {
  const from = request.headers.get("origin");
  if (!from || !URL.canParse(from) || new URL(from).host !== request.headers.get("host")) return reply(403, "origin");
  if ((request.headers.get("sec-fetch-site") ?? "same-origin") !== "same-origin") return reply(403, "origin");
  if (Number(request.headers.get("content-length")) > MAX_BODY) return reply(413, "size");
  if (!request.headers.get("content-type")?.startsWith("application/json")) return reply(415, "type");

  let body;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY) return reply(413, "size");
    body = JSON.parse(raw);
  } catch {
    return reply(400, "body");
  }
  // A bot ticked the hidden box or was impossibly quick: let it think it worked.
  if (body?.botcheck || (typeof body?.took === "number" && body.took < MIN_FILL_MS)) return reply(200);

  const message = typeof body?.message === "string" ? clean(body.message) : "";
  if (message.length < 5 || message.length > 1000) return reply(400, "message");
  if (LINK.test(message)) return reply(422, "links");
  const email = typeof body.email === "string" ? body.email.trim() : "";
  if (email && (email.length > 120 || !EMAIL.test(email))) return reply(400, "email");
  const page = typeof body.page === "string" && /^\/(?!\/)[a-z0-9/-]{0,100}$/.test(body.page) ? body.page : "";
  const view = typeof body.view === "string" && /^#[a-z0-9-]{1,60}$/.test(body.view) ? body.view : "";
  const language = Object.hasOwn(LANGS, body.language) ? LANGS[body.language] : "unknown";
  const device = /Mobi|Android|iPhone|iPad/i.test(request.headers.get("user-agent") ?? "") ? "phone or tablet" : "computer";
  const kind = Object.hasOwn(KINDS, body.kind) ? KINDS[body.kind] : "🚌 New message (no topic picked)";
  const now = Date.now();

  const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: chat } = process.env;
  if (!token || !chat) return reply(503, "setup");
  if (!allowed(request.headers.get("x-real-ip") ?? "?", message, now)) return reply(429, "busy");

  try {
    // The visitor's words are escaped and links are refused above, so only our own formatting gets through.
    const sent = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      signal: AbortSignal.timeout(8000),
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chat, parse_mode: "HTML", text: format({ kind, message, email, page, view, language, device, now }), link_preview_options: { is_disabled: true } }),
    });
    if (sent.ok) return reply(200);
    console.error("telegram answered", sent.status);
  } catch (e) {
    console.error("telegram failed", e.name); // the name only: the full error can hold the address with the token
  }
  hits = hits.map((h) => (h.message === message ? { ...h, message: "" } : h)); // same text may be tried again
  return reply(502, "send");
}
