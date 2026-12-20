import { useEffect, useState } from "react";
import type {
  InstanceSnapshot,
  ServerMessage,
} from "@sanctuary/coordination-contracts";
import { Metric } from "./components/Metric.js";
import { ZoneLink } from "./components/ZoneLink.js";

type ConnectionStatus = "connecting" | "connected" | "reconnecting" | "error";

type AssignmentAvailability = "available" | "unavailable" | "unassigned";
type TemperatureUnit = "fahrenheit" | "celsius";

interface AssignmentState {
  availability: AssignmentAvailability;
  instanceId: string | null;
  assignmentKind: "persistent" | "temporary" | null;
}

function formatTime(minutes: number): string {
  const normalized = Math.floor(minutes) % 1440;
  const hours = Math.floor(normalized / 60);
  const mins = normalized % 60;
  return new Date(2000, 0, 1, hours, mins).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatTemperature(celsius: number, unit: TemperatureUnit): string {
  if (unit === "fahrenheit") {
    const fahrenheit = (celsius * 9) / 5 + 32;
    return `${fahrenheit.toFixed(1)} °F`;
  }

  return `${celsius.toFixed(1)} °C`;
}

export default function App() {
  const params = new URLSearchParams(window.location.search);
  const zoneId = params.get("zoneId") ?? "office";

  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [assignment, setAssignment] = useState<AssignmentState | null>(null);
  const [snapshot, setSnapshot] = useState<InstanceSnapshot | null>(null);
  const [temperatureUnit, setTemperatureUnit] =
    useState<TemperatureUnit>("fahrenheit");

  useEffect(() => {
    let disposed = false;
    let permanentlyRejected = false;
    let retryTimer: number | undefined;
    let socket: WebSocket | undefined;

    const connect = () => {
      if (disposed || permanentlyRejected) return;

      setStatus("connecting");
      setAssignment(null);
      setSnapshot(null);

      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const url = new URL(`${protocol}//${window.location.hostname}:4310/ws`);
      url.searchParams.set("zoneId", zoneId);

      socket = new WebSocket(url);

      socket.onopen = () => setStatus("connected");

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(String(event.data)) as ServerMessage;

          if (
            message.kind === "state" &&
            message.type === "instance.snapshot"
          ) {
            setSnapshot(message.payload);
            return;
          }

          if (
            message.kind === "event" &&
            (message.type === "assignment.status" ||
              message.type === "assignment.changed")
          ) {
            const payload = message.payload;

            if (
              payload.event === "assignment-status" ||
              payload.event === "assignment-changed"
            ) {
              setAssignment({
                availability: payload.availability,
                instanceId: payload.instanceId ?? null,
                assignmentKind: payload.assignmentKind ?? null,
              });

              // A snapshot from the previous assignment must never remain visible.
              setSnapshot(null);
            }

            return;
          }

          if (
            message.kind === "event" &&
            message.type === "connection.rejected"
          ) {
            permanentlyRejected = true;
            setStatus("error");
            setAssignment(null);
            setSnapshot(null);

            // Close the rejected socket. Its close handler will not reconnect.
            socket?.close();
          }
        } catch {
          console.error("Received an invalid Atmosphere Engine message.");
        }
      };

      socket.onerror = () => setStatus("error");

      socket.onclose = () => {
        if (disposed || permanentlyRejected) return;

        setStatus("reconnecting");
        setAssignment(null);
        setSnapshot(null);
        retryTimer = window.setTimeout(connect, 1500);
      };
    };

    connect();

    return () => {
      disposed = true;
      if (retryTimer !== undefined) window.clearTimeout(retryTimer);
      socket?.close();
    };
  }, [zoneId]);

  const statusColor = status === "connected" ? "#8bd3a8" : "#f2c879";

  const availabilityLabel = assignment
    ? assignment.availability
    : "awaiting assignment";

  return (
    <main
      style={{
        minHeight: "100vh",
        boxSizing: "border-box",
        padding: "clamp(1.5rem, 5vw, 4rem)",
        color: "#edf4ed",
        background:
          "linear-gradient(145deg, #10251d 0%, #1d382b 52%, #304b38 100%)",
        fontFamily: "Georgia, 'Times New Roman', serif",
      }}
    >
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <p
          style={{
            letterSpacing: ".2em",
            textTransform: "uppercase",
            color: "#b6cdb9",
            fontFamily: "system-ui",
            fontSize: ".75rem",
          }}
        >
          The Sanctuary · Atmosphere Engine
        </p>

        <h1
          style={{
            fontSize: "clamp(2.5rem, 7vw, 4.5rem)",
            marginBottom: ".3rem",
          }}
        >
          Ancient Woodland
        </h1>
        <p style={{ color: "#c3d4c5", fontFamily: "system-ui" }}>
          A live environmental instance, delivered by the server.
        </p>

        <section
          style={{
            marginTop: "2.5rem",
            padding: "1.5rem",
            border: "1px solid #66816b",
            borderRadius: 18,
            background: "rgba(8, 24, 17, .45)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "1rem",
              fontFamily: "system-ui",
            }}
          >
            <div>
              <div style={{ color: "#b6cdb9", fontSize: ".8rem" }}>
                PRESENTATION ZONE
              </div>
              <strong style={{ fontSize: "1.2rem" }}>{zoneId}</strong>
            </div>
            <div>
              <div style={{ color: "#b6cdb9", fontSize: ".8rem" }}>
                CONNECTION
              </div>
              <strong style={{ color: statusColor }}>{status}</strong>
            </div>
            <div>
              <div style={{ color: "#b6cdb9", fontSize: ".8rem" }}>
                ASSIGNMENT
              </div>
              <strong>{availabilityLabel}</strong>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
              gap: "1rem",
              marginTop: "2rem",
            }}
          >
            <Metric
              label="ENVIRONMENTAL TIME"
              value={
                snapshot
                  ? formatTime(snapshot.conditions.timeOfDayMinutes)
                  : "—"
              }
            />
            <Metric
              label="WEATHER"
              value={snapshot?.conditions.weather ?? "—"}
            />
            <Metric
              label="TEMPERATURE"
              value={
                snapshot
                  ? formatTemperature(
                      snapshot.conditions.temperatureCelsius,
                      temperatureUnit,
                    )
                  : "—"
              }
            />
            <Metric
              label="WIND"
              value={
                snapshot
                  ? `${Math.round(snapshot.conditions.wind * 100)}%`
                  : "—"
              }
            />
          </div>

          <div
            style={{
              marginTop: "1.5rem",
              paddingTop: "1rem",
              borderTop: "1px solid #49644f",
              color: "#b6cdb9",
              fontFamily: "system-ui",
              fontSize: ".8rem",
              display: "flex",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: ".75rem",
            }}
          >
            <span>
              Instance: {assignment?.instanceId ?? "—"}
              {assignment?.assignmentKind
                ? ` (${assignment.assignmentKind})`
                : ""}
            </span>
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: ".5rem",
              }}
            >
              Temperature
              <select
                value={temperatureUnit}
                onChange={(event) =>
                  setTemperatureUnit(event.target.value as TemperatureUnit)
                }
                style={{
                  color: "#edf4ed",
                  background: "#1d382b",
                  border: "1px solid #66816b",
                  borderRadius: 6,
                  padding: ".35rem .5rem",
                }}
              >
                <option value="fahrenheit">Fahrenheit (°F)</option>
                <option value="celsius">Celsius (°C)</option>
              </select>
            </label>
            <span>Revision: {snapshot?.revision ?? "—"}</span>
          </div>
        </section>

        <section style={{ marginTop: "2rem", fontFamily: "system-ui" }}>
          <h2 style={{ fontFamily: "Georgia, serif", fontWeight: 400 }}>
            Open another zone
          </h2>
          <p style={{ color: "#c3d4c5", lineHeight: 1.6 }}>
            Each display subscribes to a zone. The server determines which
            environmental instance that zone currently presents. Zones can
            therefore be reassigned without reconnecting their displays.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: ".8rem" }}>
            <ZoneLink href="?zoneId=office" label="Office" />
            <ZoneLink href="?zoneId=living-room" label="Living room" />
          </div>
        </section>

        <p
          style={{
            marginTop: "3rem",
            color: "#a9c0ac",
            fontFamily: "system-ui",
            fontSize: ".8rem",
          }}
        >
          Server-authoritative prototype · State updates every second ·
          Renderer-independent simulation
        </p>
      </div>
    </main>
  );
}
