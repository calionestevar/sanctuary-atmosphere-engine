# ADR 0002: Monorepo and initial development stack

- **Status:** Accepted for Milestone 2
- **Date:** 2026-12-03

## Context

The distributed prototype needs a server, shared domain contracts, simulation and instance-management packages, and a browser presentation client. These components will evolve together while their boundaries are being validated.

## Decision

Use one private GitHub repository with npm workspaces. The initial development stack is Node.js, TypeScript, and React. Vite provides the browser client development/build workflow. WebSockets are the initial live transport.

These are milestone-level implementation choices, not permanent technology commitments for the full Sanctuary.

## Consequences

- Shared contracts can be changed atomically with their consumers.
- One repository and development workflow are sufficient for the prototype.
- Package boundaries remain explicit to avoid coupling simulation to React or browser rendering.
- Separate repositories may be considered later if independent deployment or release cycles become useful.
