# Current Iteration

## Project

The Sanctuary — Atmosphere & Immersion Engine Studio

## Current milestone

Milestone 5 — Environmental Simulation and Clock Refinement

Authoritative scope: `docs/IMPLEMENTATION_ROADMAP.md`

## Current iteration

**Iteration 5.8 — Evaluate Scheduled Environmental Behavior**

**Status:** Complete

### Objective

Evaluate and establish the architectural direction for scheduled environmental behavior within the hybrid simulation model and canonical simulated-time system.

### Architectural context

Environmental Instances own independent simulated clocks. Scheduling must respect instance time rates, pause state, downtime recovery, and lifecycle.

Discrete occurrences record events on an instance's simulated timeline. Schedule definitions and individual occurrences are distinct concepts.

Probabilistic environmental behavior is a separate simulation mechanism and must not be conflated with scheduling.

### Decisions established

- Simulated time is the authoritative scheduling domain.
- Schedules belong to individual Environmental Instances.
- Initial scheduling implementation will support one-time schedules as a proof of concept.
- The architecture must accommodate future recurrence.
- Schedule definitions and occurrences have separate identities and responsibilities.
- Recurring schedules may eventually produce multiple independently identified occurrences.
- Scheduling evaluation uses `(t0, t1]`.
- Due occurrences are processed chronologically with stable identity-based tie-breaking.
- Missed occurrences use behavior-specific Replay, Coalesce, or Skip policies.
- Occurrence due state is distinct from successful application of occurrence effects.
- Probabilistic simulation is independent of scheduling but may produce environmental occurrences using shared appropriate contracts.
- Future probabilistic design should consider individual probabilities or rates, weighted selection, optional activity budgets, and reproducible random derivation.

The detailed decisions are recorded in `docs/decisions/0004-simulated-time-scheduling-and-occurrence-generation.md` and `docs/TECHNICAL_REFERENCE.md`.

### Explicit non-goals

- Scheduler implementation.
- Recurrence implementation.
- Probabilistic simulation implementation.
- Random-number or hash-based generation algorithms.
- Activity-budget implementation.
- Schedule or occurrence persistence schema.
- Persistence migrations.
- General-purpose simulation orchestration framework.
- Renderer or presentation integration.

### Definition of done

- Scheduling architecture and simulated-time semantics are documented.
- Schedule and occurrence responsibilities are distinguished.
- Recurrence compatibility is recorded without implementing recurrence.
- Missed-occurrence policies are established.
- Probabilistic simulation is explicitly separated from scheduling.
- Deferred probabilistic design considerations are documented.
- The ADR and Technical Reference agree with the approved decisions.
- Project task and progress records reflect the completed evaluation.

### Working rule

This iteration establishes architectural direction only. Do not introduce scheduling or probabilistic simulation implementation while recording these decisions.
