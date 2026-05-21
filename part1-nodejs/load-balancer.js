const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.BALANCER_PORT || 8000);
const SERVERS = [
  { name: "A", url: "http://127.0.0.1:8001" },
  { name: "B", url: "http://127.0.0.1:8002" }
];

const clientHtml = fs.readFileSync(path.join(__dirname, "public", "index.html"));

function json(res, status, body) {
  res.writeHead(status, {
    "content-type": "application/json",
    "access-control-allow-origin": "*"
  });
  res.end(JSON.stringify(body));
}

function numericPart(clientId) {
  const match = String(clientId).match(/\d+/);
  return match ? Number(match[0]) : 0;
}

async function health(server) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 600);

  try {
    const response = await fetch(`${server.url}/health`, { signal: controller.signal });
    if (!response.ok) {
      return { ...server, healthy: false };
    }
    const data = await response.json();
    return { ...server, healthy: true, data };
  } catch {
    return { ...server, healthy: false };
  } finally {
    clearTimeout(timer);
  }
}

async function assign(clientId) {
  const statuses = await Promise.all(SERVERS.map(health));
  const preferredName = numericPart(clientId) % 2 === 0 ? "A" : "B";
  const preferred = statuses.find((server) => server.name === preferredName);
  const fallback = statuses.find((server) => server.name !== preferredName && server.healthy);

  if (preferred?.healthy) {
    return { selected: preferred, preferredName, statuses };
  }
  if (fallback) {
    return { selected: fallback, preferredName, statuses, failover: true };
  }
  return { selected: null, preferredName, statuses };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);

  if (url.pathname === "/") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(clientHtml);
    return;
  }

  if (url.pathname === "/assign") {
    const clientId = url.searchParams.get("clientId") || "";
    if (!clientId.trim()) {
      json(res, 400, { error: "clientId is required" });
      return;
    }

    const result = await assign(clientId);
    if (!result.selected) {
      json(res, 503, {
        error: "no healthy chat servers",
        preferred: result.preferredName,
        servers: result.statuses
      });
      return;
    }

    json(res, 200, {
      clientId,
      selected: {
        name: result.selected.name,
        url: result.selected.url
      },
      preferred: result.preferredName,
      failover: Boolean(result.failover),
      servers: result.statuses.map((item) => ({
        name: item.name,
        url: item.url,
        healthy: item.healthy,
        clientCount: item.data?.clientCount ?? null,
        peerConnected: item.data?.peerConnected ?? false
      }))
    });
    return;
  }

  if (url.pathname === "/health") {
    const statuses = await Promise.all(SERVERS.map(health));
    json(res, 200, { ok: true, servers: statuses });
    return;
  }

  res.writeHead(404, { "content-type": "text/plain" });
  res.end("Not found");
});

server.listen(PORT, () => {
  console.log(`[LB] listening on http://127.0.0.1:${PORT}`);
});
