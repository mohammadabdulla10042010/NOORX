const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const ALLOWED_ORIGIN = "https://mohammadabdulla10042010.github.io";

function json(data, status = 200, origin = "") {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };
  if (origin === ALLOWED_ORIGIN) {
    headers["Access-Control-Allow-Origin"] = ALLOWED_ORIGIN;
    headers["Vary"] = "Origin";
  }
  return new Response(JSON.stringify(data), { status, headers });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      if (origin !== ALLOWED_ORIGIN) return json({ error: "Origin not allowed." }, 403);
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "86400",
          "Vary": "Origin"
        }
      });
    }

    if (origin && origin !== ALLOWED_ORIGIN) {
      return json({ error: "Origin not allowed." }, 403, origin);
    }

    if (request.method === "GET") {
      return json({ ok: true, service: "NOORIX AI", status: "Worker online", model: MODEL }, 200, origin);
    }

    if (request.method !== "POST") {
      return json({ error: "Use GET for health check or POST to chat." }, 405, origin);
    }

    if (!env.AI || typeof env.AI.run !== "function") {
      return json({
        error: "Workers AI binding is missing. Add a Workers AI binding with Variable name exactly AI, then redeploy."
      }, 503, origin);
    }

    let body;
    try {
      const raw = await request.text();
      if (raw.length > 20000) return json({ error: "Message is too large." }, 413, origin);
      body = JSON.parse(raw);
    } catch {
      return json({ error: "Request body must be valid JSON." }, 400, origin);
    }

    const language = ["ta", "en", "both"].includes(body.language) ? body.language : "both";
    const incoming = Array.isArray(body.messages) ? body.messages : [];
    const safeMessages = incoming
      .filter(m => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
      .slice(-8)
      .map(m => ({ role: m.role, content: m.content.slice(0, 4000) }));

    if (!safeMessages.length || !safeMessages.some(m => m.role === "user")) {
      return json({ error: "Please send a message first." }, 400, origin);
    }

    const languageRule = language === "ta"
      ? "Reply in simple, natural Tamil."
      : language === "en"
        ? "Reply in clear, simple English."
        : "Reply naturally in the language the user uses. Understand both Tamil and English, including Tanglish. If useful, mix Tamil and English naturally.";

    const system = [
      "You are NOORIX, a helpful personal AI assistant.",
      languageRule,
      "Be friendly, concise, accurate, and explain technical steps simply.",
      "Never claim you have opened apps, changed phone settings, sent messages, or performed actions unless a real authorized tool actually confirms it. This Worker has no phone-control tools.",
      "Do not ask for passwords, one-time codes, or secret API keys. Do not request private information unnecessarily.",
      "For dangerous or high-stakes topics, give safe, age-appropriate guidance."
    ].join(" ");

    try {
      const result = await env.AI.run(MODEL, {
        messages: [{ role: "system", content: system }, ...safeMessages],
        max_tokens: 700,
        temperature: 0.6
      });

      const reply =
        (typeof result === "string" && result) ||
        result?.response ||
        result?.result ||
        result?.choices?.[0]?.message?.content ||
        result?.output;

      if (typeof reply !== "string" || !reply.trim()) {
        console.error("Unexpected Workers AI response shape");
        return json({ error: "The AI model returned an empty response. Please try again." }, 502, origin);
      }

      return json({ reply: reply.trim(), model: MODEL }, 200, origin);
    } catch (error) {
      console.error("Workers AI request failed:", error?.message || error);
      return json({
        error: "AI request failed. Check Workers AI billing/credits, model availability, and the AI binding."
      }, 502, origin);
    }
  }
};
