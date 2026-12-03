# Milestone 3 — Live Environmental Instances

**Status:** Initial in-memory distributed prototype  
**Scope:** Two independent instances of one environment definition

## Runtime behavior

The Node.js server registers the reusable `ancient-woodland` definition and creates two independent instances:

- `woodland-office`: clear evening conditions.
- `woodland-living-room`: rainy evening conditions.

Each instance owns its own simulation time, weather, wind, temperature, and revision.

## Server authority

The server advances all registered instances on a one-second simulation loop. This loop runs independently of connected clients. WebSocket clients receive an initial snapshot on connection and updated snapshots on each tick.

The presentation client reads state; it does not calculate or mutate environmental conditions.

## Zone assignment

A client selects its zone and instance through WebSocket query parameters:

- `zoneId`
- `instanceId`

For example:

`ws://localhost:4310/ws?zoneId=office&instanceId=woodland-office`

Unknown instance IDs are rejected. Multiple clients may subscribe to the same instance ID and receive the same authoritative state.

## HTTP inspection

- `GET /health` — server health.
- `GET /instances` — current in-memory instance snapshots.

## Known limitations

- State is in memory and is lost when the server process restarts.
- Zone assignments are connection-scoped and not yet persisted.
- Snapshot broadcasting is intentionally simple and sends a full snapshot every second.
- There is no authentication or authorization; this is a trusted local development prototype only.
- Dynamic reassignment commands, weather controls, durable persistence, and integration tests remain future work.
