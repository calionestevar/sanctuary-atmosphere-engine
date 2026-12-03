import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import type {
  InstanceSnapshot,
  ServerMessage,
} from "@sanctuary/coordination-contracts";

type ConnectionStatus = "connecting" | "connected" | "reconnecting" | "error";

function formatTime(minutes: number): string {
  const normalized = Math.floor(minutes) % 1440;
  const hours = Math.floor(normalized / 60);
  const mins = normalized % 60;
  return new Date(2000, 0, 1, hours, mins).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

function App() {
  const params = new URLSearchParams(window.location.search);
  const zoneId = params.get("zoneId") ?? "office";
  const instanceId = params.get("instanceId") ?? "woodland-office";

  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [snapshot, setSnapshot] = useState<InstanceSnapshot | null>(null);

  useEffect(() => {
    let disposed = false;
    let retryTimer: number | undefined;
    let socket: WebSocket | undefined;

    const connect = () => {
      if (disposed) return;
      setStatus("connecting");

      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const url = new URL(`${protocol}//${window.location.hostname}:4310/ws`);
      url.searchParams.set("zoneId", zoneId);
      url.searchParams.set("instanceId", instanceId);

      socket = new WebSocket(url);
      socket.onopen = () => setStatus("connected");
      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(String(event.data)) as ServerMessage;
          if (message.kind === "state" && message.type === "instance.snapshot") {
            setSnapshot(message.payload);
          }
        } catch {
          console.error("Received an invalid Atmosphere Engine message.");
        }
      };
      socket.onerror = () => setStatus("error");
      socket.onclose = () => {
        if (disposed) return;
        setStatus("reconnecting");
        retryTimer = window.setTimeout(connect, 1500);
      };
    };

    connect();

    return () => {
      disposed = true;
      if (retryTimer !== undefined) window.clearTimeout(retryTimer);
      socket?.close();
    };
  }, [zoneId, instanceId]);

  const weather = snapshot?.conditions.weather ?? "waiting";
  const statusColor = status === "connected" ? "#8bd3a8" : "#f2c879";

  return (
    <main style={{
      minHeight: "100vh",
      boxSizing: "border-box",
      padding: "clamp(1.5rem, 5vw, 4rem)",
      color: "#edf4ed",
      background: "linear-gradient(145deg, #10251d 0%, #1d382b 52%, #304b38 100%)",
      fontFamily: "Georgia, 'Times New Roman', serif",
    }}>
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <p style={{
          letterSpacing: ".2em",
          textTransform: "uppercase",
          color: "#b6cdb9",
          fontFamily: "system-ui",
          fontSize: ".75rem",
        }}>The Sanctuary · Atmosphere Engine</p>

        <h1 style={{ fontSize: "clamp(2.5rem, 7vw, 4.5rem)", marginBottom: ".3rem" }}>
          Ancient Woodland
        </h1>
        <p style={{ color: "#c3d4c5", fontFamily: "system-ui" }}>
          A live environmental instance, delivered by the server.
        </p>

        <section style={{
          marginTop: "2.5rem",
          padding: "1.5rem",
          border: "1px solid #66816b",
          borderRadius: 18,
          background: "rgba(8, 24, 17, .45)",
        }}>
          <div style={{
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "1rem",
            fontFamily: "system-ui",
          }}>
            <div>
              <div style={{ color: "#b6cdb9", fontSize: ".8rem" }}>PRESENTATION ZONE</div>
              <strong style={{ fontSize: "1.2rem" }}>{zoneId}</strong>
            </div>
            <div>
              <div style={{ color: "#b6cdb9", fontSize: ".8rem" }}>CONNECTION</div>
              <strong style={{ color: statusColor }}>{status}</strong>
            </div>
          </div>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
            gap: "1rem",
            marginTop: "2rem",
          }}>
            <Metric label="ENVIRONMENTAL TIME" value={snapshot ? formatTime(snapshot.conditions.timeOfDayMinutes) : "—"} />
            <Metric label="WEATHER" value={snapshot?.conditions.weather ?? "—"} />
            <Metric label="TEMPERATURE" value={snapshot ? `${snapshot.conditions.temperatureCelsius.toFixed(1)} °C` : "—"} />
            <Metric label="WIND" value={snapshot ? `${Math.round(snapshot.conditions.wind * 100)}%` : "—"} />
          </div>

          <div style={{
            marginTop: "1.5rem",
            paddingTop: "1rem",
            borderTop: "1px solid #49644f",
            color: "#b6cdb9",
            fontFamily: "system-ui",
            fontSize: ".8rem",
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: ".5rem",
          }}>
            <span>Instance: {snapshot?.instanceId ?? instanceId}</span>
            <span>Revision: {snapshot?.revision ?? "—"}</span>
          </div>
        </section>

        <section style={{ marginTop: "2rem", fontFamily: "system-ui" }}>
          <h2 style={{ fontFamily: "Georgia, serif", fontWeight: 400 }}>Open another zone</h2>
          <p style={{ color: "#c3d4c5", lineHeight: 1.6 }}>
            Open the second link in another browser tab or window to observe a separate
            instance of the same environment, with its own time and weather.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: ".8rem" }}>
            <ZoneLink href="?zoneId=office&instanceId=woodland-office" label="Office · Clear evening" />
            <ZoneLink href="?zoneId=living-room&instanceId=woodland-living-room" label="Living room · Rainy evening" />
          </div>
        </section>

        <p style={{ marginTop: "3rem", color: "#a9c0ac", fontFamily: "system-ui", fontSize: ".8rem" }}>
          Server-authoritative prototype · State updates every second · Renderer-independent simulation
        </p>
      </div>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div style={{ color: "#b6cdb9", fontFamily: "system-ui", fontSize: ".7rem", letterSpacing: ".08em" }}>
        {label}
      </div>
      <div style={{ marginTop: ".4rem", fontSize: "1.65rem", textTransform: "capitalize" }}>
        {value}
      </div>
    </div>
  );
}

function ZoneLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} style={{
      display: "inline-block",
      padding: ".75rem 1rem",
      border: "1px solid #77927b",
      borderRadius: 999,
      color: "#edf4ed",
      textDecoration: "none",
      background: "rgba(8, 24, 17, .3)",
    }}>{label}</a>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode><App /></React.StrictMode>,
);
