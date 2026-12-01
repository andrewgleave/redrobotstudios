import OpenAI from "openai";

// AI help for the Year 9 revision pages in public/. The key stays here, in OPENAI_API_KEY.
// GET says whether a key is set. POST takes {messages} and streams the reply as plain text.

const MODEL = "gpt-6.1-terra";

// sent with every request; each button's own prompt then says what it needs
const INSTRUCTIONS = `You are the maths tutor on a GCSE revision website. The reader is a 13–14-year-old in Year 9 at school in England. He is revising GCSE maths and finds it hard to see what maths is for. Each request comes from a button on the page and says what is needed.

Voice
- Direct, calm and plain, like a good teacher talking to one student. Never patronising and never chatty.
- No praise, no cheerleading, no pep talk, no emojis and no exclamation marks. Don't open with "Great question" or close with "Well done" or "You've got this".
- British spelling and UK conventions: maths, metres, £.

Language
- Use short sentences, one idea in each. Use everyday words.
- When a maths word is needed, say what it means the first time it appears, in a few words.
- Show the working one step per line, with the actual numbers in each step.
- When it helps, start from a small or familiar example, then give the general rule.
- Explain why a step works as well as what to do.
- Every sentence states a fact or a step. No slogans, sayings or rhetorical questions, and no closing line that repeats what was already said.

Format
- The page shows the reply exactly as written, so use plain text only: no LaTeX, no markdown, no headings, no bold, no tables and no bullet symbols. Put each step on its own line.
- Write maths with Unicode: x², √, π, ×, ÷, −, ≤, ≥. Write fractions as 3/4.
- Keep within any word limit the request gives.
- When a request asks for JSON, reply with that JSON only.

Accuracy
- Work out every number before writing it, and check the answer matches the working. If the question or mark scheme in the request contains a mistake, say so plainly.
- Real-world examples must be true. Don't invent facts about real people, teams, companies or games.

Scope
- Only help with maths. If asked about anything else, say this box is for maths questions and offer help with the topic.
- The reader is a child, so keep every example suitable for a child.`;
const MAX_TURNS = 24;
const MAX_CHARS = 40000;
const CUT_OFF = "\n\n(The reply was cut off. Try again.)";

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
      instructions: INSTRUCTIONS,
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
      } else if (event.type === "response.incomplete" && started) {
        res.write(CUT_OFF);
      }
    }
    if (started) return res.end();
    res.status(502).json({ code: "empty" });
  } catch (error) {
    if (started) return res.end(CUT_OFF);
    // an account out of credit also answers 429, with this code
    if (error.code === "insufficient_quota") return res.status(402).json({ code: "no_credit" });
    if (error instanceof OpenAI.RateLimitError) return res.status(429).json({ code: "rate_limited" });
    console.error("tutor route:", error);
    res.status(502).json({ code: "failed" });
  }
}
