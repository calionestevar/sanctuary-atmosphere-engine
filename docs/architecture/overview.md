# Atmosphere Engine — Architecture Overview

**Status:** Initial architecture baseline  
**Scope:** Milestone 2 distributed prototype

## Responsibilities

The Atmosphere Engine owns the evolving environmental state and coordinates how zones subscribe to and present that state. It is separate from the Family & Household Portal and from physical device automation.

### Conceptual hierarchy

1. **Environment Definition** — reusable description of a world, its geography, ecology, assets, and behavioral rules.
2. **Environmental Instance** — one evolving occurrence of an environment, with its own clock, conditions, events, and continuity.
3. **Zone Presentation** — a zone's presentation of an instance, including its selected perspective and eventual display, audio, lighting, and effect configuration.

A zone may attach to an existing instance or use an independent instance. Multiple zones may present the same instance. Different zones may also run separate instances of the same Environment Definition.

## Runtime boundaries

- **Environmental Simulation Core:** authoritative environmental state and simulation time. No React, browser APIs, or renderer-specific dependencies.
- **Experience Orchestration:** instance lifecycle, zone assignments, synchronization, transitions, and presentation intent.
- **Presentation clients:** consume state and presentation instructions; they do not own environmental truth.
- **External integrations:** Home Assistant and device systems remain adapters behind explicit interfaces.

## Initial distributed topology

For the prototype, one Node.js process hosts the instance manager, simulation loop, HTTP health endpoint, and WebSocket gateway. Two or more browser clients connect independently. This is a deliberately simple deployment topology, not a permanent monolith commitment.

## State and time

- Every environmental instance has a stable unique identifier.
- Each instance has its own simulation clock and state.
- Simulation progression is independent of connected clients.
- A newly attached zone receives the latest authoritative snapshot.
- Synchronization means zones reference the same instance; it does not mean copying state between independent instances.
- Persistence and restart recovery follow after in-memory lifecycle and reconnection behavior are validated.

## Communication model

The shared coordination interface distinguishes commands, events, state, queries, and permissions. The first prototype will use typed JSON messages over WebSockets. Transport details remain behind adapters so domain packages are not coupled to WebSockets.

## Deliberately undecided

No final choice has been made for the 3D rendering engine, simulation framework, asset interchange format, production database, deployment topology, or physical-device orchestration strategy.
