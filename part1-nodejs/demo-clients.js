const { io } = require("socket.io-client");

const BALANCER_URL = process.env.BALANCER_URL || "http://127.0.0.1:8000";
const CLIENTS = ["1", "2", "3", "4"];
const sockets = [];

async function assign(clientId) {
  const response = await fetch(`${BALANCER_URL}/assign?clientId=${encodeURIComponent(clientId)}`);
  const body = await response.json();
  if (!response.ok) {
    throw new Error(body.error || `assignment failed for client ${clientId}`);
  }
  return body;
}

async function connectClient(clientId) {
  const assignment = await assign(clientId);
  const socket = io(assignment.selected.url, {
    auth: { clientId },
    timeout: 1500
  });

  socket.on("server-assigned", (payload) => {
    console.log(`client ${clientId} -> Server ${payload.server}:${payload.port}`);
  });

  socket.on("chat-message", (message) => {
    console.log(`client ${clientId} received: [${message.originServer}->${message.deliveredBy}] ${message.from}: ${message.text}`);
  });

  sockets.push(socket);
  return socket;
}

async function main() {
  for (const clientId of CLIENTS) {
    await connectClient(clientId);
  }

  setTimeout(() => {
    sockets[0].emit("chat-message", { text: "Hello from client 1" });
  }, 700);

  setTimeout(() => {
    sockets[1].emit("chat-message", { text: "Hello from client 2" });
  }, 1400);

  setTimeout(() => {
    sockets.forEach((socket) => socket.disconnect());
    process.exit(0);
  }, 3200);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
