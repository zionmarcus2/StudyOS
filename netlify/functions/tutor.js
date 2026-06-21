// Server-side proxy for the AI Tutor. Keeps ANTHROPIC_API_KEY off the client.
// Frontend POSTs { system, messages }. We add auth headers and call Anthropic.

exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
    return json(405, { error: "Method not allowed" });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return json(500, { error: "Server is missing ANTHROPIC_API_KEY" });
  }

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return json(400, { error: "Invalid JSON body" });
  }

  const { system, messages } = body;
  if (!Array.isArray(messages) || messages.length === 0) {
    return json(400, { error: "messages array is required" });
  }

  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1000,
        system: system || "You are a helpful AI tutor.",
        messages,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      return json(res.status, { error: data?.error?.message || "Anthropic API error" });
    }

    const text = data.content?.find((b) => b.type === "text")?.text || "";
    return json(200, { text });
  } catch (err) {
    return json(502, { error: "Could not reach the AI service: " + err.message });
  }
};

function json(statusCode, payload) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  };
}
