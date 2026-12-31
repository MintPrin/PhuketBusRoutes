// "Report a mistake": passes one message to the owner's Telegram. The only server code on the site.
// Needs TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID (Vercel settings, never in this public repo).
// Stores nothing and logs no message, address or token.
const WINDOW_MS = 10 * 60_000;
const PER_VISITOR = 3;
const PER_WINDOW = 20; // everyone together, so a crowd of bots cannot flood the chat
const MAX_BODY = 6000;
const LANGS = ["en", "th", "ru", "zh", "ko", "ja", "de", "fr"];
const LINK = /https?:|www\.|t\.me\/|<\s*a\b|\b[\w-]+\.(com|net|org|ru|cn|io|xyz|top|shop|info|online|site)\b/i;

// shortcut: counted in memory per running copy of this function, move to a Vercel firewall rule if junk gets through.
let hits = [];
function allowed(ip, now) {
  hits = hits.filter((h) => now - h.at < WINDOW_MS);
  if (hits.length >= PER_WINDOW || hits.filter((h) => h.ip === ip).length >= PER_VISITOR) return false;
  hits = [...hits, { ip, at: now }];
  return true;
}

const reply = (status, error) => Response.json(error ? { error } : { ok: true }, { status, headers: { "cache-control": "no-store" } });

export async function POST(request) {
  const from = request.headers.get("origin");
  if (!from || !URL.canParse(from) || new URL(from).host !== request.headers.get("host")) return reply(403, "origin");
  if (!request.headers.get("content-type")?.startsWith("application/json")) return reply(415, "type");

  let body;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY) return reply(413, "size");
    body = JSON.parse(raw);
  } catch {
    return reply(400, "body");
  }
  if (body?.botcheck) return reply(200); // a bot ticked the hidden box: let it think it worked

  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (message.length < 5 || message.length > 1000) return reply(400, "message");
  if (LINK.test(message)) return reply(422, "links");
  const page = typeof body.page === "string" && /^\/[a-z0-9/-]{0,100}$/.test(body.page) ? body.page : "?";
  const language = LANGS.includes(body.language) ? body.language : "?";

  const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: chat } = process.env;
  if (!token || !chat) return reply(503, "setup");
  if (!allowed(request.headers.get("x-real-ip") ?? "?", Date.now())) return reply(429, "busy");

  try {
    // Plain text (no parse_mode), so nothing in the message can become a link or formatting.
    const sent = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      signal: AbortSignal.timeout(8000),
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text: `Mistake report\nPage: ${page} (${language})\n\n${message}`, link_preview_options: { is_disabled: true } }),
    });
    if (sent.ok) return reply(200);
    console.error("telegram answered", sent.status);
  } catch (e) {
    console.error("telegram failed", e.name); // the name only: the full error can hold the address with the token
  }
  return reply(502, "send");
}
