// Server-side proxy for "Save to Notion". Keeps ANTHROPIC_API_KEY off the client.
// Frontend POSTs { messages, courseName, notionDbId }. We (1) summarize the
// tutoring session and (2) create a Notion page via the Notion MCP connector.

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

  const { messages, courseName, notionDbId } = body;
  if (!Array.isArray(messages) || messages.length < 2) {
    return json(400, { error: "Not enough conversation to summarize" });
  }
  if (!notionDbId) {
    return json(400, { error: "notionDbId is required" });
  }

  const transcript = messages
    .slice(-10)
    .map((m) => `${m.role}: ${m.content}`)
    .join("\n\n");

  try {
    // 1) Summarize into structured JSON
    const summaryRes = await anthropic(apiKey, {
      model: "claude-sonnet-4-6",
      max_tokens: 1000,
      system:
        'You are a study assistant. Given a tutoring conversation, extract a structured summary. Respond ONLY with valid JSON, no markdown: {"title": "short topic title", "keyConcepts": "bullet points of key concepts", "connections": "connections to other subjects or real-world applications", "confidence": "Needs Review or Getting There or Solid"}',
      messages: [
        { role: "user", content: `Summarize this study session for ${courseName || "a course"}:\n\n${transcript}` },
      ],
    });
    const summaryData = await summaryRes.json();
    if (!summaryRes.ok) {
      return json(summaryRes.status, { error: summaryData?.error?.message || "Summarize step failed" });
    }
    const raw = summaryData.content?.find((b) => b.type === "text")?.text || "{}";
    let summary;
    try {
      summary = JSON.parse(raw.replace(/```json|```/g, "").trim());
    } catch {
      summary = { title: `Study Session — ${courseName || ""}`, keyConcepts: raw, connections: "", confidence: "Getting There" };
    }

    // 2) Create the Notion page via the MCP connector
    const saveRes = await anthropic(
      apiKey,
      {
        model: "claude-sonnet-4-6",
        max_tokens: 1000,
        system: "You save study notes to Notion. Use the notion tool to create a page in the given database.",
        messages: [
          {
            role: "user",
            content: `Create a page in the Notion database with data_source_id "${notionDbId}" with these properties:
- Title: "${summary.title || "Study Session"}"
- Course: "${courseName || ""}"
- Topic: "${summary.title || ""}"
- Key Concepts: "${summary.keyConcepts || ""}"
- Connections: "${summary.connections || ""}"
- Confidence: "${summary.confidence || "Getting There"}"
- Source: "AI Tutor Session"
- Date: "${new Date().toISOString().split("T")[0]}"
Content: ${summary.keyConcepts || ""}`,
          },
        ],
        mcp_servers: [{ type: "url", url: "https://mcp.notion.com/mcp", name: "notion-mcp" }],
      },
      { "anthropic-beta": "mcp-client-2025-04-04" }
    );
    const saveData = await saveRes.json();
    if (!saveRes.ok) {
      return json(saveRes.status, { error: saveData?.error?.message || "Notion save step failed" });
    }

    return json(200, { ok: true, title: summary.title });
  } catch (err) {
    return json(502, { error: "Could not reach the AI service: " + err.message });
  }
};

function anthropic(apiKey, payload, extraHeaders = {}) {
  return fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      ...extraHeaders,
    },
    body: JSON.stringify(payload),
  });
}

function json(statusCode, payload) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  };
}
