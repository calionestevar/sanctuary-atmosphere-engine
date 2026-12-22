# The Sanctuary — Atmosphere & Immersion Engine Studio

The Sanctuary is a distributed environmental simulation and immersive atmosphere platform. It provides the server-authoritative foundation for persistent environmental worlds, independently operating presentation zones, and future coordinated experiences.

This repository contains the **Atmosphere Engine**. It is responsible for environmental definitions and simulation, environmental instance lifecycle, zone assignments, and coordination with presentation clients.

The Family & Household Portal and integrations with physical home systems are separate concerns. They may participate in the wider Sanctuary ecosystem without taking ownership of environmental simulation.

## Current implementation status

The Atmosphere Engine has established its server-authoritative environmental instance, persistence, lifecycle, zone assignment, and foundational simulation architecture.

### Milestone 4 — Persistence, Instance Lifecycle, and Zone Assignment

Implemented capabilities include:

- Server-authoritative environmental instances with independent state and lifecycle.
- SQLite persistence with versioned schema migrations.
- Explicit instance creation, inspection, updates, and retirement.
- Persistent zone identities and assignments.
- Temporary zone assignments with activation ordering and restoration behavior.
- Multiple zones sharing an instance or presenting independent instances.
- WebSocket status updates and snapshots for connected presentation clients.
- Presentation-client reconnection and assignment restoration.
- Restoration of persisted instance and zone state after server restart.

### Milestone 5 — Environmental Simulation and Clock Refinement

**Status:** In Progress

Completed implementation iterations have established:

- Canonical simulated time, measured in simulated seconds.
- Independent simulated timelines for environmental instances.
- Configurable per-instance simulation time rates.
- Explicit pause and resume behavior.
- Correct application of time-rate changes after accounting for elapsed time under the previous rate.
- Deterministic temperature evolution toward a supplied equilibrium temperature.
- Deterministic wind evolution toward a supplied equilibrium wind speed.
- A shared numerical relaxation helper for compatible environmental processes.
- Absolute simulated-time persistence across instance restoration.
- A renderer-independent environmental event occurrence contract, including validation and simulated-time coordinates.

Active, unpaused instances recover elapsed simulation time during server startup using their persisted time rate and last advancement timestamp. Paused and retired instances retain their persisted state without advancing during downtime.

### Recent development work

- **Iteration 5.6 — Server-Downtime Recovery Verification:** Verified persisted clock recovery, time-rate behavior, pause states, retired instances, and persistence-failure handling.
- **Iteration 5.7 — Deterministic Weather-Transition Occurrences:** Established a deterministic operation for recording weather transitions using canonical simulated time.
- **Iteration 5.8 — Simulated-Time Scheduling Architecture:** Established simulated-time scheduling semantics, occurrence ordering, missed-occurrence policies, and the separation of probabilistic simulation from scheduling.
- **Iteration 5.9 — Probabilistic Environmental Behavior and External Influence:** Established architectural direction for probabilistic behavior, external stimuli, context-sensitive occurrence selection, influence lifecycles, and Environmental Instance branching and convergence.

Iterations 5.8 and 5.9 were architectural evaluations and documentation work. Their decisions do not imply that the corresponding simulation mechanisms have been implemented.

### Implementation boundaries

The current implementation does not include:

- Event scheduling or event generation.
- Event-history persistence.
- Phenomenon lifecycle management.
- Detailed weather, wildlife, or other phenomenon simulation.
- External weather-provider acquisition or integration.
- Experience orchestration across multiple instances and zones.

These remain separate capabilities in the implementation roadmap. Their architectural contracts or future direction should not be interpreted as completed functionality.

## Architecture

The Atmosphere Engine separates several responsibilities:

- **Environment Definition** — reusable description and rules for an environment.
- **Environmental Instance** — one evolving occurrence of an environment, with its own state, clock, conditions, and lifecycle.
- **Zone** — a stable presentation location or endpoint.
- **Zone Assignment** — determines which environmental instance a zone currently presents. Persistent assignments and temporary replacements are managed independently of instance lifecycle.
- **Zone Presentation** — the client-side presentation of an assigned instance.
- **Experience** — a future orchestration capability for coordinating environmental and presentation behavior across instances and zones.
- **Simulation Process** — a deterministic, renderer-independent process that evolves selected environmental variables using simulated time and supplied process inputs.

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
