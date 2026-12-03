# The Sanctuary — Atmosphere Engine

The Sanctuary's distributed environmental simulation and immersive atmosphere engine.

This repository contains the Atmosphere Engine: the server-authoritative simulation and orchestration foundation that allows multiple Sanctuary zones to present independent or coordinated environments.

## Current milestone

**Milestone 2 — Distributed foundation.** Establish the monorepo, architectural boundaries, shared coordination contracts, and the first server/client connection.

## Architectural principles

- Environmental simulation state is authoritative on the server, not in a display client.
- Simulation continues independently of connected presentation clients.
- A reconnecting client receives the current state of its assigned instance.
- Environment definitions, running environmental instances, and zone presentations are distinct concepts.
- Simulation and coordination contracts must not depend on React, browser APIs, or a particular rendering engine.
- Zones may operate independently or join a shared instance.
- Rendering technology remains deliberately undecided.

## Repository layout

- `apps/server` — server process and network adapters.
- `apps/presentation-client` — browser-based zone presentation and controls.
- `packages/coordination-contracts` — versioned message and domain contracts.
- `packages/environment-models` — reusable environment definitions and instance state types.
- `packages/simulation-core` — renderer-independent environmental evolution.
- `packages/instance-manager` — lifecycle and assignment of environmental instances.
- `docs` — architecture and decision records.

## Development status

The initial scaffold is being established. Implementation details and commands will be documented as they become executable.
