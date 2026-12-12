const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const root = __dirname;
const port = Number(process.env.PORT) || 3000;
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
};

function sendJson(response, status, payload) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  response.end(JSON.stringify(payload));
}

async function readJson(request) {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 10_000) throw new Error("Request body is too large");
  }
  return JSON.parse(body);
}

async function handleMentor(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return sendJson(response, 405, { error: "Method not allowed" });
  }

  let payload;
  try {
    payload = await readJson(request);
  } catch {
    return sendJson(response, 400, { error: "Invalid request body" });
  }
  if (!payload || !["study", "trade"].includes(payload.workspace) || typeof payload.message !== "string" || !payload.message.trim() || payload.message.length > 4_000) {
    return sendJson(response, 400, { error: "A workspace and message of up to 4,000 characters are required" });
  }
  if (!process.env.AI_API_KEY) return sendJson(response, 503, { error: "AI mentor is not configured" });

  const isTrade = payload.workspace === "trade";
  const systemPrompt = isTrade
    ? "You are an educational market-literacy mentor. Explain concepts clearly for beginners. Never give personalized financial advice, trading instructions, or promises of returns. Emphasize uncertainty and risk."
    : "You are a supportive study mentor. Explain ideas step by step, encourage learning, and do not simply do a student's work for them.";

  try {
    const upstream = await fetch(process.env.AI_API_URL || "https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + process.env.AI_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || "gpt-4o-mini",
        messages: [{ role: "system", content: systemPrompt }, { role: "user", content: payload.message }],
        max_tokens: 500,
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!upstream.ok) return sendJson(response, 502, { error: "The mentor service could not complete this request" });
    const result = await upstream.json();
    const reply = result.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) return sendJson(response, 502, { error: "The mentor service returned an empty reply" });
    return sendJson(response, 200, { reply });
  } catch {
    return sendJson(response, 502, { error: "The mentor service is temporarily unavailable" });
  }
}

const server = http.createServer(async (request, response) => {
  const pathname = new URL(request.url, "http://localhost").pathname;
  if (pathname === "/api/mentor") return handleMentor(request, response);
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" });
    return response.end();
  }

  let relativePath;
  try {
    relativePath = pathname === "/" ? "index.html" : decodeURIComponent(pathname).replace(/^\/+/, "");
  } catch {
    response.writeHead(400);
    return response.end();
  }
  if (!["index.html", "styles.css", "app.js", "favicon.svg"].includes(relativePath)) {
    response.writeHead(404);
    return response.end("Not found");
  }
  const filePath = path.join(root, relativePath);
  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(404);
      return response.end("Not found");
    }
    response.writeHead(200, {
      "Content-Type": contentTypes[path.extname(filePath)] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    });
    response.end(request.method === "HEAD" ? undefined : content);
  });
});

server.listen(port, () => {
  console.log(`Trady is running at http://localhost:${port}`);
});
