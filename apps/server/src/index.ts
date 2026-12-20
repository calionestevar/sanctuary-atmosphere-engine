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
import {
  DuplicateInstanceError,
  InstanceManager,
  InstanceNotFoundError,
  InvalidInstanceConfigurationError,
  RetiredInstanceError,
  UnknownEnvironmentError,
} from "@sanctuary/instance-manager";
import { SqliteDatabase } from "./persistence/sqlite-database.js";
import { SqliteInstanceRepository } from "./persistence/sqlite-instance-repository.js";
import { SqliteZoneRepository } from "./persistence/sqlite-zone-repository.js";
import {
  DuplicateZoneError,
  InvalidZoneAssignmentError,
  ZoneManager,
  ZoneNotFoundError,
} from "./zones/zone-manager.js";
import type { ZoneAssignmentResolution } from "./zones/zone-models.js";

const port = Number(process.env.PORT ?? 4310);

const database = new SqliteDatabase();
const repository = new SqliteInstanceRepository(database.database);
const instanceManager = new InstanceManager(repository);
const zoneRepository = new SqliteZoneRepository(database.database);
const zoneManager = new ZoneManager(zoneRepository, instanceManager);

const woodlandDefinition = {
  id: "ancient-woodland",
  name: "Ancient Woodland",
  description: "A temperate, water-rich woodland environment.",
  schemaVersion: 1 as const,
};

interface ConnectedClient {
  socket: WebSocket;
  zoneId: string;
  lastAssignmentId: string | null;
  lastAvailability: "available" | "unavailable" | "unassigned" | null;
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
    simulatedTimeSeconds: instance.simulatedTimeSeconds,
    timeRate: instance.timeRate,
    paused: instance.paused,
    conditions: { ...instance.conditions },
  };
}

function send(socket: WebSocket, message: ServerMessage): void {
  if (socket.readyState === socket.OPEN) {
    socket.send(JSON.stringify(message));
  }
}

async function sendAssignmentStatus(
  client: ConnectedClient,
  resolution: ZoneAssignmentResolution,
  changed: boolean,
): Promise<boolean> {
  const assignment = resolution.effectiveAssignment;
  const assignmentId = assignment?.id ?? null;

  const hasChanged =
    client.lastAssignmentId !== assignmentId ||
    client.lastAvailability !== resolution.availability;

  if (changed && !hasChanged) return false;

  client.lastAssignmentId = assignmentId;
  client.lastAvailability = resolution.availability;

  if (changed) {
    send(
      client.socket,
      createEnvelope("event", "assignment.changed", {
        event: "assignment-changed" as const,
        zoneId: client.zoneId,
        availability: resolution.availability,
        ...(assignment
          ? {
              instanceId: assignment.instanceId,
              assignmentKind: assignment.kind,
            }
          : {}),
      }),
    );
  } else {
    send(
      client.socket,
      createEnvelope("event", "assignment.status", {
        event: "assignment-status" as const,
        zoneId: client.zoneId,
        availability: resolution.availability,
        ...(assignment
          ? {
              instanceId: assignment.instanceId,
              assignmentKind: assignment.kind,
            }
          : {}),
      }),
    );
  }

  return hasChanged;
}

async function sendSnapshot(
  client: ConnectedClient,
  resolution: ZoneAssignmentResolution,
  timestamp = Date.now(),
): Promise<void> {
  const assignment = resolution.effectiveAssignment;

  if (resolution.availability !== "available" || !assignment) return;

  const instance = await instanceManager.getInstance(
    assignment.instanceId,
    timestamp,
  );

  if (!instance || instance.status !== "active") return;

  send(
    client.socket,
    createEnvelope("state", "instance.snapshot", toSnapshot(instance)),
  );
}

async function notifyZoneClients(
  zoneId: string,
  timestamp = Date.now(),
): Promise<void> {
  const zoneClients = [...clients].filter((client) => client.zoneId === zoneId);

  if (zoneClients.length === 0) return;

  const resolution = await zoneManager.resolveAssignment(zoneId);

  for (const client of zoneClients) {
    const changed = await sendAssignmentStatus(client, resolution, true);

    if (changed) {
      await sendSnapshot(client, resolution, timestamp);
    }
  }
}

async function provisionInitialInstances(): Promise<void> {
  const existing = await instanceManager.listInstances();

  const existingIds = new Set(existing.map((instance) => instance.id));

  if (!existingIds.has("woodland-office")) {
    await instanceManager.createInstance(
      "woodland-office",
      woodlandDefinition.id,
      {
        timeOfDayMinutes: 17 * 60 + 45,
        weather: "clear",
        wind: 0.18,
        temperatureCelsius: 18,
      },
    );
  }

  if (!existingIds.has("woodland-living-room")) {
    await instanceManager.createInstance(
      "woodland-living-room",
      woodlandDefinition.id,
      {
        timeOfDayMinutes: 19 * 60 + 10,
        weather: "rain",
        wind: 0.42,
        temperatureCelsius: 14,
      },
    );
  }
}

async function provisionInitialZones(): Promise<void> {
  const initialZones = [
    {
      id: "office",
      name: "Office",
      instanceId: "woodland-office",
    },
    {
      id: "living-room",
      name: "Living Room",
      instanceId: "woodland-living-room",
    },
  ] as const;

  for (const definition of initialZones) {
    const existingZone = await zoneManager.getZone(definition.id);

    if (existingZone) {
      continue;
    }

    await zoneManager.createZone(definition.id, definition.name);

    await zoneManager.setPersistentAssignment(
      definition.id,
      definition.instanceId,
    );
  }
}

const validWeatherConditions = [
  "clear",
  "cloudy",
  "rain",
  "storm",
  "snow",
  "fog",
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isEnvironmentalConditions(
  value: unknown,
): value is EnvironmentalInstance["conditions"] {
  if (!isRecord(value)) return false;

  return (
    typeof value.timeOfDayMinutes === "number" &&
    Number.isFinite(value.timeOfDayMinutes) &&
    value.timeOfDayMinutes >= 0 &&
    value.timeOfDayMinutes < 1440 &&
    typeof value.weather === "string" &&
    validWeatherConditions.includes(
      value.weather as (typeof validWeatherConditions)[number],
    ) &&
    typeof value.wind === "number" &&
    Number.isFinite(value.wind) &&
    value.wind >= 0 &&
    typeof value.temperatureCelsius === "number" &&
    Number.isFinite(value.temperatureCelsius)
  );
}

function sendJson(
  response: import("node:http").ServerResponse,
  status: number,
  payload: unknown,
): void {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
  });
  response.end(JSON.stringify(payload));
}

class HttpError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}
async function readJsonBody(
  request: import("node:http").IncomingMessage,
): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;

  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;

    if (size > 1024 * 1024) {
      throw new HttpError(413, "Request body exceeds the 1 MB limit.");
    }

    chunks.push(buffer);
  }

  if (size === 0) {
    throw new HttpError(400, "Request body is required.");
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } catch {
    throw new HttpError(400, "Request body must contain valid JSON.");
  }
}

function getHttpErrorStatus(error: unknown): number {
  if (error instanceof HttpError) return error.statusCode;

  if (error instanceof ZoneNotFoundError) return 404;
  if (error instanceof DuplicateZoneError) return 409;
  if (error instanceof InvalidZoneAssignmentError) return 409;

  if (error instanceof InstanceNotFoundError) return 404;
  if (error instanceof DuplicateInstanceError) return 409;
  if (error instanceof RetiredInstanceError) return 409;
  if (error instanceof UnknownEnvironmentError) return 422;
  if (error instanceof InvalidInstanceConfigurationError) return 400;

  return 500;
}

async function handleHttpRequest(
  request: import("node:http").IncomingMessage,
  response: import("node:http").ServerResponse,
): Promise<void> {
  try {
    const requestUrl = new URL(request.url ?? "/", "http://localhost");
    const { pathname } = requestUrl;
    const method = request.method ?? "GET";

    if (pathname === "/health" && method === "GET") {
      sendJson(response, 200, {
        status: "ok",
        service: "sanctuary-atmosphere-server",
      });
      return;
    }

    if (pathname === "/zones") {
      if (method !== "GET") {
        sendJson(response, 405, { error: "method_not_allowed" });
        return;
      }

      const zones = await zoneManager.listZones();

      const results = await Promise.all(
        zones.map(async (zone) => ({
          zone,
          assignment: await zoneManager.resolveAssignment(zone.id),
        })),
      );

      sendJson(response, 200, results);
      return;
    }

    const zoneMatch = pathname.match(/^\/zones\/([^/]+)$/);

    if (zoneMatch) {
      if (method !== "GET") {
        sendJson(response, 405, { error: "method_not_allowed" });
        return;
      }

      let zoneId: string;

      try {
        zoneId = decodeURIComponent(zoneMatch[1]!);
      } catch {
        throw new HttpError(400, "Invalid zone ID encoding.");
      }

      const zone = await zoneManager.getZone(zoneId);

      if (!zone) {
        sendJson(response, 404, { error: "zone_not_found" });
        return;
      }

      const assignment = await zoneManager.resolveAssignment(zoneId);

      sendJson(response, 200, { zone, assignment });
      return;
    }

    const persistentAssignmentMatch = pathname.match(
      /^\/zones\/([^/]+)\/assignment$/,
    );

    if (persistentAssignmentMatch) {
      if (method !== "PUT") {
        sendJson(response, 405, { error: "method_not_allowed" });
        return;
      }

      let zoneId: string;

      try {
        zoneId = decodeURIComponent(persistentAssignmentMatch[1]!);
      } catch {
        throw new HttpError(400, "Invalid zone ID encoding.");
      }

      const body = await readJsonBody(request);

      if (!isRecord(body)) {
        throw new HttpError(400, "Request body must be a JSON object.");
      }

      if (
        body.instanceId !== null &&
        (typeof body.instanceId !== "string" || !body.instanceId.trim())
      ) {
        throw new HttpError(
          400,
          "instanceId must be a non-empty string or null.",
        );
      }

      await zoneManager.setPersistentAssignment(
        zoneId,
        typeof body.instanceId === "string" ? body.instanceId.trim() : null,
      );

      await notifyZoneClients(zoneId);

      const zone = await zoneManager.getZone(zoneId);
      const assignment = await zoneManager.resolveAssignment(zoneId);

      sendJson(response, 200, { zone, assignment });
      return;
    }

    const temporaryAssignmentCollectionMatch = pathname.match(
      /^\/zones\/([^/]+)\/temporary-assignments$/,
    );

    if (temporaryAssignmentCollectionMatch) {
      if (method !== "POST") {
        sendJson(response, 405, { error: "method_not_allowed" });
        return;
      }

      let zoneId: string;

      try {
        zoneId = decodeURIComponent(temporaryAssignmentCollectionMatch[1]!);
      } catch {
        throw new HttpError(400, "Invalid zone ID encoding.");
      }

      const body = await readJsonBody(request);

      if (
        !isRecord(body) ||
        typeof body.instanceId !== "string" ||
        !body.instanceId.trim()
      ) {
        throw new HttpError(
          400,
          "Request body must contain a non-empty instanceId.",
        );
      }

      const createdAssignment = await zoneManager.activateTemporaryAssignment(
        zoneId,
        body.instanceId.trim(),
      );

      await notifyZoneClients(zoneId);

      const zone = await zoneManager.getZone(zoneId);
      const assignment = await zoneManager.resolveAssignment(zoneId);

      sendJson(response, 201, {
        zone,
        createdAssignment,
        assignment,
      });
      return;
    }

    const temporaryAssignmentMatch = pathname.match(
      /^\/zones\/([^/]+)\/temporary-assignments\/([^/]+)$/,
    );

    if (temporaryAssignmentMatch) {
      if (method !== "DELETE") {
        sendJson(response, 405, { error: "method_not_allowed" });
        return;
      }

      let zoneId: string;
      let assignmentId: string;

      try {
        zoneId = decodeURIComponent(temporaryAssignmentMatch[1]!);
        assignmentId = decodeURIComponent(temporaryAssignmentMatch[2]!);
      } catch {
        throw new HttpError(400, "Invalid zone or assignment ID encoding.");
      }

      await zoneManager.endTemporaryAssignment(zoneId, assignmentId);

      await notifyZoneClients(zoneId);

      const zone = await zoneManager.getZone(zoneId);
      const assignment = await zoneManager.resolveAssignment(zoneId);

      sendJson(response, 200, { zone, assignment });
      return;
    }

    if (pathname === "/instances") {
      if (method === "GET") {
        const url = new URL(request.url ?? "/", "http://localhost");
        const status = url.searchParams.get("status");

        if (status !== null && status !== "active" && status !== "retired") {
          throw new HttpError(
            400,
            "Invalid status filter. Expected 'active' or 'retired'.",
          );
        }

        const instances = await instanceManager.listInstances();

        const filteredInstances =
          status === null
            ? instances
            : instances.filter((instance) => instance.status === status);

        sendJson(response, 200, filteredInstances);
        return;
      }

      if (method === "POST") {
        const body = await readJsonBody(request);

        if (!isRecord(body)) {
          throw new HttpError(400, "Request body must be a JSON object.");
        }

        const id =
          body.id === undefined
            ? randomUUID()
            : typeof body.id === "string"
              ? body.id.trim()
              : "";

        if (!id) {
          throw new HttpError(400, "Instance ID must be a non-empty string.");
        }

        if (
          typeof body.environmentId !== "string" ||
          !body.environmentId.trim()
        ) {
          throw new HttpError(400, "environmentId must be a non-empty string.");
        }

        if (!isEnvironmentalConditions(body.conditions)) {
          throw new HttpError(400, "Invalid environmental conditions.");
        }

        if (
          body.timeRate !== undefined &&
          (typeof body.timeRate !== "number" ||
            !Number.isFinite(body.timeRate) ||
            body.timeRate <= 0)
        ) {
          throw new HttpError(
            400,
            "timeRate must be a finite number greater than zero.",
          );
        }

        if (body.paused !== undefined && typeof body.paused !== "boolean") {
          throw new HttpError(400, "paused must be a boolean.");
        }

        const clockOptions: {
          timeRate?: number;
          paused?: boolean;
        } = {};

        if (typeof body.timeRate === "number") {
          clockOptions.timeRate = body.timeRate;
        }

        if (typeof body.paused === "boolean") {
          clockOptions.paused = body.paused;
        }

        const instance = await instanceManager.createInstance(
          id,
          body.environmentId.trim(),
          body.conditions,
          Date.now(),
          clockOptions,
        );

        sendJson(response, 201, instance);
        return;
      }

      sendJson(response, 405, { error: "method_not_allowed" });
      return;
    }

    const instanceMatch = pathname.match(/^\/instances\/([^/]+)$/);

    if (instanceMatch) {
      let instanceId: string;

      try {
        instanceId = decodeURIComponent(instanceMatch[1]!);
      } catch {
        throw new HttpError(400, "Invalid instance ID encoding.");
      }

      if (method === "GET") {
        const instance = await instanceManager.getInstance(instanceId);

        if (!instance) {
          sendJson(response, 404, { error: "instance_not_found" });
          return;
        }

        sendJson(response, 200, instance);
        return;
      }

      sendJson(response, 405, { error: "method_not_allowed" });
      return;
    }

    const retireMatch = pathname.match(/^\/instances\/([^/]+)\/retire$/);

    if (retireMatch) {
      let instanceId: string;

      try {
        instanceId = decodeURIComponent(retireMatch[1]!);
      } catch {
        throw new HttpError(400, "Invalid instance ID encoding.");
      }

      if (method !== "POST") {
        sendJson(response, 405, { error: "method_not_allowed" });
        return;
      }

      const instance = await instanceManager.retireInstance(instanceId);

      const affectedZoneIds = new Set(
        [...clients]
          .filter((client) => client.lastAvailability === "available")
          .map((client) => client.zoneId),
      );

      for (const zoneId of affectedZoneIds) {
        await notifyZoneClients(zoneId);
      }

      sendJson(response, 200, instance);
      return;
    }

    sendJson(response, 404, { error: "not_found" });
  } catch (error) {
    const status = getHttpErrorStatus(error);

    if (status === 500) {
      console.error("HTTP request failed:", error);
    }

    if (!response.headersSent) {
      sendJson(response, status, {
        error:
          status === 500
            ? "internal_server_error"
            : error instanceof Error
              ? error.message
              : "request_failed",
      });
    }
  }
}

const server = createServer((request, response) => {
  void handleHttpRequest(request, response);
});

const webSocketServer = new WebSocketServer({ server, path: "/ws" });

webSocketServer.on("connection", (socket, request) => {
  void (async () => {
    const requestUrl = new URL(request.url ?? "/ws", "http://localhost");
    const zoneId = requestUrl.searchParams.get("zoneId") ?? "office";

    try {
      await zoneManager.resolveAssignment(zoneId);
    } catch (error) {
      if (!(error instanceof ZoneNotFoundError)) {
        throw error;
      }

      send(
        socket,
        createEnvelope("event", "connection.rejected", {
          event: "connection-rejected" as const,
          zoneId,
          reason: "zone_not_found",
        }),
      );

      socket.close(1008, "Zone does not exist");
      return;
    }

    const client: ConnectedClient = {
      socket,
      zoneId,
      lastAssignmentId: null,
      lastAvailability: null,
    };

    clients.add(client);

    socket.on("close", () => clients.delete(client));
    socket.on("error", () => clients.delete(client));

    send(
      socket,
      createEnvelope("event", "connection.accepted", {
        event: "connected" as const,
        zoneId,
      }),
    );

    const resolution = await zoneManager.resolveAssignment(client.zoneId);

    await sendAssignmentStatus(client, resolution, false);
    await sendSnapshot(client, resolution);
  })().catch((error: unknown) => {
    console.error("WebSocket connection setup failed:", error);
    socket.close(1011, "Internal server error");
  });
});

/**
 * The simulation clock belongs to the server, not to connected displays.
 * Every active instance advances on this loop, even when no client is
 * subscribed.
 */
let simulationInterval: ReturnType<typeof setInterval> | undefined;
let simulationTick: Promise<void> | undefined;

function runSimulationTick(): void {
  if (simulationTick) return;

  simulationTick = (async () => {
    try {
      const timestamp = Date.now();

      await instanceManager.listActiveInstances(timestamp);

      for (const client of clients) {
        const resolution = await zoneManager.resolveAssignment(client.zoneId);

        await sendAssignmentStatus(client, resolution, true);
        await sendSnapshot(client, resolution, timestamp);
      }
    } catch (error) {
      console.error("Environmental simulation tick failed:", error);
    }
  })().finally(() => {
    simulationTick = undefined;
  });
}

function startSimulationLoop(): void {
  if (simulationInterval) return;

  simulationInterval = setInterval(runSimulationTick, 1000);
}

function listen(): Promise<void> {
  return new Promise((resolve, reject) => {
    const onError = (error: Error): void => {
      server.off("listening", onListening);
      reject(error);
    };

    const onListening = (): void => {
      server.off("error", onError);
      resolve();
    };

    server.once("error", onError);
    server.once("listening", onListening);
    server.listen(port);
  });
}

async function startServer(): Promise<void> {
  instanceManager.registerEnvironment(woodlandDefinition);

  await instanceManager.initialize();
  await zoneManager.initialize();
  await provisionInitialInstances();
  await provisionInitialZones();

  await listen();

  startSimulationLoop();

  console.log(
    `Sanctuary Atmosphere Engine listening on http://localhost:${port}`,
  );
  const instances = await instanceManager.listInstances();

  console.log(
    "Environmental instances:",
    instances
      .map((instance) => `${instance.id} (${instance.status})`)
      .join(", "),
  );
}

let shutdownPromise: Promise<void> | undefined;

function closeHttpServer(): Promise<void> {
  if (!server.listening) return Promise.resolve();

  return new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    });
  });
}

async function shutdown(signal: string): Promise<void> {
  if (shutdownPromise) return shutdownPromise;

  shutdownPromise = (async () => {
    console.log(`Received ${signal}. Shutting down gracefully...`);

    if (simulationInterval) {
      clearInterval(simulationInterval);
      simulationInterval = undefined;
    }

    // Stop accepting HTTP connections.
    const httpClose = closeHttpServer();

    // Close connected displays cleanly.
    for (const client of clients) {
      client.socket.close(1001, "Server shutting down");
    }

    // Wait for any simulation work already in progress.
    if (simulationTick) {
      await simulationTick;
    }

    await new Promise<void>((resolve, reject) => {
      webSocketServer.close((error) => {
        if (error) reject(error);
        else resolve();
      });
    });

    await httpClose;

    database.close();

    console.log("Sanctuary Atmosphere Engine stopped.");
  })();

  return shutdownPromise;
}

process.once("SIGINT", () => {
  console.log("SIGINT received by process.");
  void shutdown("SIGINT").catch((error: unknown) => {
    console.error("Graceful shutdown failed:", error);
    process.exitCode = 1;
  });
});

process.once("SIGTERM", () => {
  console.log("SIGTERM received by process.");
  void shutdown("SIGTERM").catch((error: unknown) => {
    console.error("Graceful shutdown failed:", error);
    process.exitCode = 1;
  });
});

startServer().catch((error: unknown) => {
  console.error("Failed to start Sanctuary Atmosphere Engine:", error);

  if (simulationInterval) {
    clearInterval(simulationInterval);
  }

  database.close();
  process.exitCode = 1;
});
