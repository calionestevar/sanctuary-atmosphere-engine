# ADR 0001: Server-authoritative environmental state

- **Status:** Accepted for the distributed prototype
- **Date:** 2026-12-03

## Context

The Sanctuary must support environments that continue evolving when a display is disconnected, powered off, or temporarily unavailable. A zone may reconnect or join an already-running instance and should see its current conditions rather than restart or replay its environment from the beginning.

## Decision

The server owns authoritative Environmental Instance state and simulation time. Presentation clients are consumers of that state and may submit authorized commands, but they do not independently advance or overwrite the authoritative simulation.

On connection or reassignment, a client receives a current state snapshot followed by live updates.

## Consequences

- Simulation lifecycle is independent of browser lifecycle.
- Multiple clients can present the same instance consistently.
- Reconnection is snapshot-based rather than dependent on receiving every missed update.
- Server-side simulation and client rendering can evolve independently.
- The prototype requires explicit instance identifiers, snapshot messages, and update sequencing.
