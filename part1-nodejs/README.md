# Lab 04 Part I - Distributed Socket.IO Chat

This implementation creates:

- Server A on port `8001`
- Server B on port `8002`
- Load balancer on port `8000`
- Browser client at `http://127.0.0.1:8000`

## Install

```powershell
npm install
```

## Run all services

```powershell
npm start
```

Open:

```text
http://127.0.0.1:8000
```

## Run the demo clients

In another terminal:

```powershell
npm run demo
```

The demo creates clients `1`, `2`, `3`, and `4`.

The load balancer uses the client number:

- even client IDs go to Server A
- odd client IDs go to Server B
- if the preferred server is down, the client is sent to the other healthy server

## Fault tolerance test

1. Start all services with `npm start`.
2. Open two browser tabs with different client IDs.
3. Stop Server A, or run Server B and load balancer only.
4. New clients that preferred A are redirected to B.
5. Clients on B can still send messages to each other.

## Message flow

When a client sends a message to Server A:

```text
Client -> Server A -> Server A clients
                 -> Server B -> Server B clients
```

The same works in the opposite direction. Each message has a unique ID so peer-to-peer relaying does not loop forever.
