const http = require("http");
const { randomUUID } = require("crypto");
const { Server } = require("socket.io");
const { io: Client } = require("socket.io-client");

const SERVER_NAME = process.env.SERVER_NAME || "A";
const PORT = Number(process.env.PORT || (SERVER_NAME === "A" ? 8001 : 8002));
const PEER_URL = process.env.PEER_URL || (SERVER_NAME === "A" ? "http://127.0.0.1:8002" : "http://127.0.0.1:8001");
const PEER_TOKEN = process.env.PEER_TOKEN || "lab04-peer-token";

const clients = new Map();
const seenMessages = new Set();
let peerSocket = null;
let peerConnected = false;

function rememberMessage(id) {
  seenMessages.add(id);
  if (seenMessages.size > 2000) {
    const first = seenMessages.values().next().value;
    seenMessages.delete(first);
  }
}

const httpServer = http.createServer((req, res) => {
  if (req.url === "/health") {
    const payload = {
      ok: true,
      server: SERVER_NAME,
      port: PORT,
      peerUrl: PEER_URL,
      peerConnected,
      clientCount: clients.size
    };
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(payload));
    return;
  }

  res.writeHead(200, { "content-type": "text/plain; charset=utf-8" });
  res.end(`Server ${SERVER_NAME} is running on port ${PORT}\n`);
});

const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

function publicClients() {
  return [...clients.keys()].sort();
}

function broadcastClientList() {
  io.emit("client-list", {
    server: SERVER_NAME,
    clients: publicClients(),
    count: clients.size
  });
}

function emitChatMessage(message) {
  io.emit("chat-message", message);
}

function relayToPeer(message) {
  if (!peerSocket || !peerSocket.connected) {
    console.log(`[${SERVER_NAME}] peer unavailable, kept message local: ${message.id}`);
    return;
  }
  peerSocket.emit("peer-message", message);
}

io.use((socket, next) => {
  if (socket.handshake.auth?.type === "peer") {
    if (socket.handshake.auth?.token !== PEER_TOKEN) {
      next(new Error("invalid peer token"));
      return;
    }
    socket.data.isPeer = true;
    next();
    return;
  }

  const clientId = String(socket.handshake.auth?.clientId || "").trim();
  if (!clientId) {
    next(new Error("clientId is required"));
    return;
  }
  socket.data.clientId = clientId;
  next();
});

io.on("connection", (socket) => {
  if (socket.data.isPeer) {
    console.log(`[${SERVER_NAME}] inbound peer connected from ${socket.handshake.address}`);

    socket.on("peer-message", (message) => {
      if (!message?.id || seenMessages.has(message.id)) {
        return;
      }
      rememberMessage(message.id);
      emitChatMessage({
        ...message,
        deliveredBy: SERVER_NAME
      });
    });

    return;
  }

  const clientId = socket.data.clientId;
  clients.set(clientId, socket.id);
  console.log(`[${SERVER_NAME}] client ${clientId} connected`);

  socket.emit("server-assigned", {
    server: SERVER_NAME,
    port: PORT,
    clientId
  });
  broadcastClientList();

  socket.on("chat-message", (body) => {
    const text = String(body?.text || "").trim();
    if (!text) {
      return;
    }

    const message = {
      id: randomUUID(),
      from: clientId,
      text,
      originServer: SERVER_NAME,
      deliveredBy: SERVER_NAME,
      createdAt: new Date().toISOString()
    };

    rememberMessage(message.id);
    emitChatMessage(message);
    relayToPeer(message);
  });

  socket.on("disconnect", () => {
    if (clients.get(clientId) === socket.id) {
      clients.delete(clientId);
    }
    console.log(`[${SERVER_NAME}] client ${clientId} disconnected`);
    broadcastClientList();
  });
});

function connectToPeer() {
  peerSocket = Client(PEER_URL, {
    auth: {
      type: "peer",
      token: PEER_TOKEN,
      server: SERVER_NAME
    },
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 1500
  });

  peerSocket.on("connect", () => {
    peerConnected = true;
    console.log(`[${SERVER_NAME}] connected to peer ${PEER_URL}`);
  });

  peerSocket.on("disconnect", () => {
    peerConnected = false;
    console.log(`[${SERVER_NAME}] disconnected from peer ${PEER_URL}`);
  });

  peerSocket.on("connect_error", () => {
    peerConnected = false;
  });
}

httpServer.listen(PORT, () => {
  console.log(`[${SERVER_NAME}] listening on http://127.0.0.1:${PORT}`);
  connectToPeer();
});
