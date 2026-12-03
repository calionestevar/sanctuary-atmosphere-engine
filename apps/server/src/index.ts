import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { WebSocketServer } from "ws";

const port = Number(process.env.PORT ?? 4310);
const server = createServer((request, response) => {
  if (request.url === "/health") {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ status: "ok", service: "sanctuary-atmosphere-server" }));
    return;
  }
  response.writeHead(404, { "content-type": "application/json" });
  response.end(JSON.stringify({ error: "not_found" }));
});

const webSocketServer = new WebSocketServer({ server, path: "/ws" });
webSocketServer.on("connection", (socket) => {
  socket.send(JSON.stringify({
    protocolVersion: 1,
    messageId: randomUUID(),
    kind: "event",
    type: "connection.accepted",
    occurredAt: new Date().toISOString(),
    source: "atmosphere-server",
    payload: { status: "connected" },
  }));
});

server.listen(port, () => {
  console.log(`Sanctuary Atmosphere Engine listening on http://localhost:${port}`);
});
