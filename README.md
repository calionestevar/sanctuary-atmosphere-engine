# The Sanctuary — Atmosphere & Immersion Engine Studio

The Sanctuary is a distributed environmental simulation and immersive atmosphere platform. It provides the server-authoritative foundation for persistent environmental worlds, independently operating presentation zones, and future coordinated experiences.

This repository contains the **Atmosphere Engine**. It is responsible for environmental definitions and simulation, environmental instance lifecycle, zone assignments, and coordination with presentation clients.

The Family & Household Portal and integrations with physical home systems are separate concerns. They may participate in the wider Sanctuary ecosystem without taking ownership of environmental simulation.

## Current implementation status

**Milestone 4 — Persistence, Instance Lifecycle, and Zone Assignment**

The local implementation includes:

- Server-authoritative environmental instances.
- Persistent instance state backed by SQLite.
- Explicit instance creation, inspection, updates, and retirement.
- Configurable simulation time rates, pause and resume.
- Offline time advancement and recovery after server restart.
- Persistent zone identities and assignments.
- Temporary zone assignments, including nested replacements and out-of-order termination.
- Independent zones presenting different environmental instances.
- WebSocket status updates and snapshots for connected presentation clients.
- Presentation-client reconnection and assignment restoration.
- Automated tests and repository quality checks.

Milestone 4 has passed its current automated and runtime verification. Its implementation remains local and uncommitted; this status does not imply that it has been merged or released.

The implementation roadmap records planned capabilities and work that has not yet been delivered.

## Architecture

The Atmosphere Engine separates several responsibilities:

- **Environment Definition** — reusable description and rules for an environment.
- **Environmental Instance** — one evolving occurrence of an environment, with its own state, clock, conditions, and lifecycle.
- **Zone** — a stable presentation location or endpoint.
- **Zone Assignment** — determines which environmental instance a zone currently presents. Persistent assignments and temporary replacements are managed independently of instance lifecycle.
- **Zone Presentation** — the client-side presentation of an assigned instance.
- **Experience** — a future orchestration capability for coordinating environmental and presentation behavior across instances and zones.

Environmental simulation is authoritative on the server. Presentation clients receive state; they do not own or independently advance the environmental world.

A zone can have a persistent assignment and multiple active temporary replacements. The most recently activated temporary replacement takes precedence. Ending a replacement restores the next active replacement or, when none remain, the current persistent assignment. Ending an assignment does not retire or destroy its environmental instance.

## Repository layout

- `apps/server` — server process, HTTP API, WebSocket coordination, persistence, and zone management.
- `apps/presentation-client` — browser-based presentation client.
- `packages/coordination-contracts` — shared, versioned coordination message contracts.
- `packages/environment-models` — environment definitions, instance state, and validation.
- `packages/simulation-core` — renderer-independent environmental simulation.
- `packages/instance-manager` — environmental instance lifecycle and state management.
- `docs` — product requirements, technical reference, implementation roadmap, and architecture decisions.

## Requirements

- Node.js 22 or later.
- npm with workspace support.

Install dependencies from the repository root:

```bash
npm install
```

## Running locally

Run the server and presentation client in separate terminals from the repository root.

Terminal 1 — server:

```bash
npm run dev:server
```

Terminal 2 — presentation client:

```bash
npm run dev:client
```

The server prints its listening address at startup. Vite prints the presentation-client URL in its terminal output. Open that URL in a browser.

The presentation client connects to the `office` zone by default. A different zone can be selected with the `zoneId` query parameter, for example:

```text
?zoneId=living-room
```

The server uses SQLite for persistence. `SANCTUARY_DATABASE_PATH` can be set to select a database file, and `PORT` can be set to override the server port. Keep the same database path when restarting the server if you want to restore the same persisted instances and zone assignments.

## Development commands

Run these commands from the repository root.

| Command                   | Purpose                                   |
| ------------------------- | ----------------------------------------- |
| `npm run build`           | Build all workspaces.                     |
| `npm run typecheck`       | Type-check all workspaces.                |
| `npm run typecheck:tests` | Type-check test projects.                 |
| `npm test`                | Run the automated test suite.             |
| `npm run lint`            | Run ESLint.                               |
| `npm run lint:fix`        | Apply automatic ESLint fixes.             |
| `npm run format`          | Format repository files with Prettier.    |
| `npm run format:check`    | Check formatting without modifying files. |
| `npm run spellcheck`      | Run the repository spell checker.         |

## Architectural principles

- Environmental simulation state is authoritative on the server, not in a presentation client.
- Simulation time and environmental state are independent of client connection and rendering.
- Environmental definitions, running instances, zone assignments, and presentation are distinct concepts.
- Zone assignment changes must not destroy environmental instance state.
- Persistent assignments and temporary replacements have explicit, recoverable semantics.
- External integrations must remain replaceable and must not take ownership of the engine's core simulation responsibilities.
- Simulation and coordination contracts must not depend on React, browser APIs, or a particular rendering engine.
- Rendering technology remains deliberately replaceable.

## Documentation

- `docs/PRODUCT_REQUIREMENTS.md` — product capabilities and requirements.
- `docs/TECHNICAL_REFERENCE.md` — technical architecture and domain behavior.
- `docs/IMPLEMENTATION_ROADMAP.md` — milestone status, planned work, and verification expectations.
- `docs/decisions/` — accepted architectural decision records.

The roadmap is the authority for implementation sequencing. Planned capabilities should not be treated as implemented merely because their architectural direction has been documented.
