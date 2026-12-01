import Anthropic from "@anthropic-ai/sdk";

// Claude help for the Year 9 revision pages in public/. The API key stays here, in ANTHROPIC_API_KEY.
// GET says whether a key is set. POST takes {messages} and streams the reply as plain text.

const client = new Anthropic();
const MAX_TURNS = 24;
const MAX_CHARS = 40000;

export const config = { maxDuration: 60 };

// the pages call this from the same site; anything else is refused
function sameSite(req) {
  try {
    return new URL(req.headers.origin || req.headers.referer).host === req.headers.host;
  } catch {
    return false;
  }
}

function validMessages(messages) {
  if (!Array.isArray(messages) || !messages.length || messages.length > MAX_TURNS) return false;
  if (!messages.every((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")) return false;
  return messages.reduce((n, m) => n + m.content.length, 0) <= MAX_CHARS;
}

export default async function handler(req, res) {
  if (req.method === "GET") return res.json({ ok: Boolean(process.env.ANTHROPIC_API_KEY) });
  if (req.method !== "POST") return res.status(405).end();
  if (!sameSite(req)) return res.status(403).json({ code: "forbidden" });

  const messages = req.body && req.body.messages;
  if (!validMessages(messages)) return res.status(400).json({ code: "bad_request" });

  const stream = client.beta.messages.stream({
    model: "claude-opus-5-5",
    max_tokens: 8000,
    output_config: { effort: "medium" },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    messages,
  });

  // headers wait for the first text, so an error before it can still send a status
  let started = false;
  stream.on("text", (text) => {
    if (!started) {
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
      started = true;
    }
    res.write(text);
  });

  try {
    const message = await stream.finalMessage();
    if (started) return res.end();
    res.status(502).json({ code: message.stop_reason === "refusal" ? "refused" : "empty" });
  } catch (error) {
    if (started) return res.end();
    if (error instanceof Anthropic.RateLimitError) return res.status(429).json({ code: "rate_limited" });
    console.error("claude route:", error);
    res.status(502).json({ code: "failed" });
  }
}
