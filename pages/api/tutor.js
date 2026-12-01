import OpenAI from "openai";

// AI help for the Year 9 revision pages in public/. The key stays here, in OPENAI_API_KEY.
// GET says whether a key is set. POST takes {messages} and streams the reply as plain text.

const MODEL = "gpt-6.1-sol";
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
  if (req.method === "GET") return res.json({ ok: Boolean(process.env.OPENAI_API_KEY) });
  if (req.method !== "POST") return res.status(405).end();
  if (!sameSite(req)) return res.status(403).json({ code: "forbidden" });

  const messages = req.body && req.body.messages;
  if (!validMessages(messages)) return res.status(400).json({ code: "bad_request" });

  // built per request: the constructor throws when OPENAI_API_KEY is missing
  if (!process.env.OPENAI_API_KEY) return res.status(503).json({ code: "no_key" });
  const client = new OpenAI();

  // headers wait for the first text, so an error before it can still send a status
  let started = false;
  try {
    const stream = await client.responses.create({
      model: MODEL,
      input: messages,
      reasoning: { effort: "medium" },
      max_output_tokens: 8000,
      stream: true,
    });
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") {
        if (!started) {
          res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
          started = true;
        }
        res.write(event.delta);
      } else if (event.type === "error" || event.type === "response.failed") {
        throw new Error(event.message || "response failed");
      }
    }
    if (started) return res.end();
    res.status(502).json({ code: "empty" });
  } catch (error) {
    if (started) return res.end();
    // an account out of credit also answers 429, with this code
    if (error.code === "insufficient_quota") return res.status(402).json({ code: "no_credit" });
    if (error instanceof OpenAI.RateLimitError) return res.status(429).json({ code: "rate_limited" });
    console.error("tutor route:", error);
    res.status(502).json({ code: "failed" });
  }
}
