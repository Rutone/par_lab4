const { spawn } = require("child_process");

const processes = [
  {
    name: "A",
    command: process.execPath,
    args: ["server.js"],
    env: {
      SERVER_NAME: "A",
      PORT: "8001",
      PEER_URL: "http://127.0.0.1:8002"
    }
  },
  {
    name: "B",
    command: process.execPath,
    args: ["server.js"],
    env: {
      SERVER_NAME: "B",
      PORT: "8002",
      PEER_URL: "http://127.0.0.1:8001"
    }
  },
  {
    name: "LB",
    command: process.execPath,
    args: ["load-balancer.js"],
    env: {}
  }
];

const children = processes.map((item) => {
  const child = spawn(item.command, item.args, {
    cwd: __dirname,
    env: {
      ...process.env,
      ...item.env
    },
    stdio: ["ignore", "pipe", "pipe"]
  });

  child.stdout.on("data", (chunk) => {
    process.stdout.write(`[${item.name}] ${chunk}`);
  });
  child.stderr.on("data", (chunk) => {
    process.stderr.write(`[${item.name}] ${chunk}`);
  });
  child.on("exit", (code) => {
    console.log(`[${item.name}] exited with code ${code}`);
  });

  return child;
});

function shutdown() {
  children.forEach((child) => child.kill());
}

process.on("SIGINT", () => {
  shutdown();
  process.exit(0);
});

process.on("SIGTERM", shutdown);

console.log("Lab 04 Part I is starting.");
console.log("Open http://127.0.0.1:8000 in a browser.");
