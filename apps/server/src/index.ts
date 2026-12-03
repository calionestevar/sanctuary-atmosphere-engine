import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { WebSocketServer, type WebSocket } from "ws";
import type {
  InstanceSnapshot,
  MessageEnvelope,
  MessageKind,
  ServerMessage,
} from "@sanctuary/coordination-contracts";
import type { EnvironmentalInstance } from "@sanctuary/environment-models";
import { InstanceManager } from "@sanctuary/instance-manager";

const port = Number(process.env.PORT ?? 4310);
const instanceManager = new InstanceManager();

const woodlandDefinition = {
  id: "ancient-woodland",
  name: "Ancient Woodland",
  description: "A temperate, water-rich woodland environment.",
  schemaVersion: 1 as const,
};

instanceManager.registerEnvironment(woodlandDefinition);

const now = Date.now();
instanceManager.createInstance(
  "woodland-office",
  woodlandDefinition.id,
  {
    timeOfDayMinutes: 17 * 60 + 45,
    weather: "clear",
    wind: 0.18,
    temperatureCelsius: 18,
  },
  now,
);
instanceManager.createInstance(
  "woodland-living-room",
  woodlandDefinition.id,
  {
    timeOfDayMinutes: 19 * 60 + 10,
    weather: "rain",
    wind: 0.42,
    temperatureCelsius: 14,
  },
  now,
);

interface ConnectedClient {
  socket: WebSocket;
  zoneId: string;
  instanceId: string;
}

const clients = new Set<ConnectedClient>();

function createEnvelope<TKind extends MessageKind, TPayload>(
  kind: TKind,
  type: string,
  payload: TPayload,
): MessageEnvelope<TKind, TPayload> {
  return {
    protocolVersion: 1,
    messageId: randomUUID(),
    kind,
    type,
    occurredAt: new Date().toISOString(),
    source: "atmosphere-server",
    payload,
  };
}

function toSnapshot(instance: EnvironmentalInstance): InstanceSnapshot {
  return {
    instanceId: instance.id,
    environmentId: instance.environmentId,
    revision: instance.revision,
    simulatedAt: instance.simulatedAt,
    conditions: { ...instance.conditions },
  };
}

function send(socket: WebSocket, message: ServerMessage): void {
  if (socket.readyState === socket.OPEN) {
    socket.send(JSON.stringify(message));
  }
}

function sendSnapshot(client: ConnectedClient, timestamp = Date.now()): void {
  const instance = instanceManager.getInstance(client.instanceId, timestamp);
  if (!instance) return;

  send(
    client.socket,
    createEnvelope("state", "instance.snapshot", toSnapshot(instance)),
  );
}

const server = createServer((request, response) => {
  if (request.url === "/health") {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({
      status: "ok",
      service: "sanctuary-atmosphere-server",
    }));
    return;
  }

  if (request.url === "/instances") {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify(instanceManager.listInstances()));
    return;
  }

  response.writeHead(404, { "content-type": "application/json" });
  response.end(JSON.stringify({ error: "not_found" }));
});

const webSocketServer = new WebSocketServer({ server, path: "/ws" });

webSocketServer.on("connection", (socket, request) => {
  const requestUrl = new URL(request.url ?? "/ws", "http://localhost");
  const zoneId = requestUrl.searchParams.get("zoneId") ?? "office";
  const instanceId =
    requestUrl.searchParams.get("instanceId") ?? "woodland-office";

  let instance = instanceManager.getInstance(instanceId);
  if (!instance) {
    // For this prototype, the first zone to request an instance creates it.
    // Later zones requesting the same ID join the existing authoritative state.
    instance = instanceManager.createInstance(
      instanceId,
      woodlandDefinition.id,
      {
        timeOfDayMinutes: 18 * 60,
        weather: "clear",
        wind: 0.2,
        temperatureCelsius: 17,
      },
    );
    console.log(`Created environmental instance: ${instanceId}`);
  }

  const client: ConnectedClient = { socket, zoneId, instanceId };
  clients.add(client);

  send(socket, createEnvelope("event", "connection.accepted", {
    event: "connected" as const,
    zoneId,
    instanceId,
  }));
  sendSnapshot(client);

  socket.on("close", () => clients.delete(client));
  socket.on("error", () => clients.delete(client));
});

/**
 * The simulation clock belongs to the server, not to connected displays.
 * Every instance advances on this loop, even when no client is subscribed.
 */
setInterval(() => {
  const timestamp = Date.now();
  instanceManager.listInstances(timestamp);

  for (const client of clients) {
    sendSnapshot(client, timestamp);
  }
}, 1000);

server.listen(port, () => {
  console.log(`Sanctuary Atmosphere Engine listening on http://localhost:${port}`);
  console.log("Environmental instances: woodland-office, woodland-living-room");
});
