# The Sanctuary — Atmosphere & Immersion Engine Studio

![The Sanctuary — Atmosphere & Immersion Engine Studio](docs/assets/sanctuary-banner.png)

The Sanctuary is an environmental simulation and immersive atmosphere platform. It provides the server-authoritative foundation for persistent environmental worlds, independently operating presentation zones, and future coordinated experiences.

This repository contains the **Atmosphere Engine**: the system responsible for environmental definitions, simulation, environmental instance lifecycle, zone assignments, and coordination with presentation clients.

The Family & Household Portal and integrations with physical home systems are separate concerns. They may participate in the wider Sanctuary ecosystem without taking ownership of environmental simulation.

> **Project status:** Active development. Milestone 5 — Environmental Simulation and Clock Refinement — is in progress.

## Current implementation status

The project is being developed incrementally, with implementation, verification, and architectural planning tracked separately.

### Implemented foundations

- Server-authoritative environmental instances with independent state and lifecycle.
- SQLite persistence with versioned schema migrations.
- Environmental instance creation, inspection, updates, and retirement.
- Persistent zone identities and assignments.
- Temporary zone assignments with activation ordering and restoration behavior.
- Multiple zones sharing an instance or presenting independent instances.
- WebSocket status updates and state snapshots for connected presentation clients.
- Presentation-client reconnection and assignment restoration.
- Recovery of persisted instance and zone state after server restart.
- Independent simulated timelines and configurable per-instance time rates.
- Explicit pause and resume behavior.
- Deterministic temperature and wind evolution toward supplied equilibrium values.
- Renderer-independent environmental event occurrence contracts.
- Foundational historical-record and snapshot contracts and persistence.

**Iteration 5.12 — Foundational Simulation History Persistence** is implemented, verified, and merged into `main`. It establishes immutable committed historical records, stable per-instance sequence ordering, SQLite and in-memory persistence, snapshot storage, and atomic persistence of authoritative state changes with their required historical records.

This foundation does not yet provide historical query APIs, snapshot-assisted reconstruction, or deterministic historical replay. Those capabilities remain planned work.

### Current milestone

Milestone 5 is expanding the simulation foundation while preserving clear boundaries between environmental state, simulation behavior, persistence, and presentation.

The next planned implementation iteration is **5.13 — Historical Queries and Snapshot-Assisted Reconstruction**.

### Planned capabilities

The following capabilities are part of the architectural direction or roadmap, but are not yet implemented:

- Historical query APIs and snapshot-assisted reconstruction.
- Environmental instance branching and convergence.
- Advanced environmental process scheduling and occurrence generation.
- Probabilistic environmental behavior and external influence.
- Simulation workload management and adaptive fidelity.
- External weather and environmental observation integrations.
- Experience orchestration across multiple instances and zones.
- Production rendering, audio, lighting, and physical-device integrations.

Architectural documentation does not imply implementation. Refer to the roadmap for current delivery status and dependencies.

## Architecture

The Atmosphere Engine separates environmental simulation, instance lifecycle, zone assignment, coordination, persistence, and presentation.

The current implementation includes:

- **Presentation Client** — browser-based presentation of server-provided environmental state.
- **Application Server** — HTTP and WebSocket interfaces and application composition.
- **Zone Manager** — manages zones and their persistent and temporary instance assignments.
- **Instance Manager** — owns environmental instance lifecycle, state, and simulated clocks.
- **Simulation Core** — provides renderer-independent environmental calculations.
- **Environment Models** — shared domain types and validation.
- **Coordination Contracts** — transport-neutral message and state contracts.
- **SQLite Persistence** — repositories for environmental instances, zones, assignments, historical records, and snapshots.

See [Architecture](docs/ARCHITECTURE.md) for the current component diagram and [Technical Reference](docs/TECHNICAL_REFERENCE.md) for the broader architectural model.

Environmental simulation is authoritative on the server. Presentation clients receive state; they do not own or independently advance the environmental world.

A zone can have a persistent assignment and multiple active temporary replacements. The most recently activated temporary replacement takes precedence. Ending a replacement restores the next active replacement or, when none remain, the current persistent assignment. Ending an assignment does not retire or destroy its environmental instance.

## Technology

The current implementation uses:

- **TypeScript** for application and domain code.
- **Node.js** for the application server.
- **React** for the browser presentation client.
- **Vite** for presentation-client development and builds.
- **WebSockets** for server-to-client coordination.
- **SQLite** through `better-sqlite3` for persistence.
- **npm workspaces** for the monorepo.
- **Mocha and Chai** for automated tests.
- **ESLint, Prettier, and cspell** for code quality and documentation checks.

Rendering technology remains deliberately replaceable. The current browser client is a development presentation surface, not a commitment to a final rendering engine.

## Repository structure

```text
.
├── apps/
│   ├── server/                  # HTTP/WebSocket server and persistence
│   └── presentation-client/     # React browser client
├── packages/
│   ├── coordination-contracts/  # Shared message contracts
│   ├── environment-models/      # Environmental domain types and validation
│   ├── instance-manager/        # Instance lifecycle and simulated clocks
│   └── simulation-core/         # Environmental simulation calculations
├── docs/
│   ├── assets/                  # Documentation images
│   ├── decisions/               # Architectural decision records
│   ├── ARCHITECTURE.md          # Implemented component architecture
│   ├── IMPLEMENTATION_ROADMAP.md
│   ├── PRODUCT_REQUIREMENTS.md
│   ├── QUALITY_VERIFICATION_AND_OPERATIONAL_ASSURANCE_STRATEGY.md
│   └── TECHNICAL_REFERENCE.md
├── package.json
└── package-lock.json
```

## Requirements

- Node.js 22 or later.
- npm with workspace support.

Install dependencies from the repository root:

```bash
npm ci
```

## Running locally

Run the server and presentation client in separate terminals from the repository root.

**Terminal 1 — server:**

```bash
npm run dev:server
```

**Terminal 2 — presentation client:**

```bash
npm run dev:client
```

The server listens on port `4310` by default. Set `PORT` to override the server port. Vite prints the presentation-client URL in its terminal output. Open that URL in a browser.

The presentation client connects to the `office` zone by default. A different zone can be selected with the `zoneId` query parameter:

```text
?zoneId=living-room
```

The server uses SQLite for persistence. The default database is stored under `.data/instances.sqlite` in the repository. Set `SANCTUARY_DATABASE_PATH` to select a different database file.

Keep the same database path when restarting the server if you want to restore the same persisted instances and zone assignments.

## Development and verification

Run commands from the repository root.

| Command                   | Purpose                                                                                  |
| ------------------------- | ---------------------------------------------------------------------------------------- |
| `npm run build`           | Build all workspaces.                                                                    |
| `npm run typecheck`       | Type-check application and package workspaces.                                           |
| `npm run typecheck:tests` | Type-check test projects.                                                                |
| `npm test`                | Build, type-check tests, and run the automated test suite through the pretest lifecycle. |
| `npm run lint`            | Run ESLint.                                                                              |
| `npm run lint:fix`        | Apply automatic ESLint fixes.                                                            |
| `npm run format`          | Format repository files with Prettier.                                                   |
| `npm run format:check`    | Check formatting without modifying files.                                                |
| `npm run spellcheck`      | Run the repository spell checker.                                                        |

The project emphasizes deterministic tests, explicit persistence guarantees, validation at domain and repository boundaries, and verification of failure and recovery behavior.

See [Quality Verification and Operational Assurance Strategy](docs/QUALITY_VERIFICATION_AND_OPERATIONAL_ASSURANCE_STRATEGY.md) for the cross-milestone quality approach.

## Engineering principles

- Environmental simulation state is authoritative on the server, not in a presentation client.
- Simulation time and environmental state are independent of client connection and rendering.
- Environmental definitions, running instances, zone assignments, and presentation are distinct concepts.
- Zone assignment changes must not destroy environmental instance state.
- Persistent assignments and temporary replacements have explicit, recoverable semantics.
- Committed historical records are immutable; corrections are represented through additional history rather than rewriting committed records.
- Historical persistence and authoritative state changes must preserve their required atomicity guarantees.
- External integrations must remain replaceable and must not take ownership of the engine's core simulation responsibilities.
- Simulation and coordination contracts must not depend on React, browser APIs, or a particular rendering engine.
- Rendering technology remains deliberately replaceable.
- Architectural decisions and implementation status are documented separately from future aspirations.

## Roadmap

The immediate development sequence is:

1. Implement historical queries and snapshot-assisted reconstruction.
2. Implement environmental instance branching and convergence while preserving source histories and explicit lineage.
3. Continue expanding deterministic environmental simulation and its supporting process contracts.
4. Implement simulation workload management and adaptive fidelity when its dependencies and scope are ready.

Later milestones address rendering, environmental awareness, audio, lighting, physical effects, household applications, and experience orchestration.

See the [Implementation Roadmap](docs/IMPLEMENTATION_ROADMAP.md) for milestone status, dependencies, acceptance criteria, and delivery sequencing.

## Documentation

| Document                                                                                                                   | Purpose                                                               |
| -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| [Architecture](docs/ARCHITECTURE.md)                                                                                       | Current implemented component architecture.                           |
| [Product Requirements](docs/PRODUCT_REQUIREMENTS.md)                                                                       | Product capabilities, priorities, and acceptance criteria.            |
| [Technical Reference](docs/TECHNICAL_REFERENCE.md)                                                                         | Domain architecture, technical boundaries, and established decisions. |
| [Implementation Roadmap](docs/IMPLEMENTATION_ROADMAP.md)                                                                   | Milestones, implementation sequencing, and verification expectations. |
| [Quality Verification and Operational Assurance Strategy](docs/QUALITY_VERIFICATION_AND_OPERATIONAL_ASSURANCE_STRATEGY.md) | Cross-milestone verification and operational assurance approach.      |
| [Architectural Decision Records](docs/decisions/)                                                                          | Accepted architectural decisions and their rationale.                 |

The Product Requirements document defines product scope. The Technical Reference defines architectural direction. The Implementation Roadmap defines delivery sequencing. These documents should be read together when evaluating planned capabilities.

## License

The Sanctuary is licensed under the **MIT License**. See [`LICENSE`](LICENSE) for the license terms.
