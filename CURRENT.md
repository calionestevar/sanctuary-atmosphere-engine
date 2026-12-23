# Current Iteration

## Project

The Sanctuary — Atmosphere & Immersion Engine Studio

## Current milestone

Milestone 5 — Environmental Simulation and Clock Refinement

Authoritative scope: `docs/IMPLEMENTATION_ROADMAP.md`

## Current iteration

**Iteration 5.10 — Evaluate Environmental Simulation History Requirements**

**Status:** Architectural evaluation completed; documentation prepared for review

### Objective

Establish the architectural direction for preserving, inspecting, and reconstructing historical Environmental Instance state, including authoritative outcomes, provenance, snapshots, lineage, consistency, uncertainty, and retention.

The approved model preserves sufficient historical information to inspect and reconstruct recorded outcomes. It does not guarantee deterministic re-execution of simulation logic.

### Architectural context

Environmental Instances own authoritative environmental state and independent simulated clocks. The architecture includes time-stepped processes, discrete occurrences, simulated-time scheduling, probabilistic behavior, external stimuli and observations, and explicit instance branching and convergence.

Historical information must support operational continuity and recovery, historical inspection, lineage, causal provenance, debugging and audit, and reconstruction of recorded past state. These needs do not require identical re-execution of historical simulation logic.

### Decisions established

- Each Environmental Instance owns an independent chronological history.
- A branch records its source instance and exact source-state coordinate, and begins from a complete snapshot or equivalent recoverable representation.
- Branch changes belong to the branch history and do not mutate the source.
- Convergence creates a new instance and history, with explicit provenance links to both contributing histories.
- Authoritative state changes and their required historical outcome records are persisted as one logically atomic operation.
- Committed historical records are immutable. Corrections and administrative interventions are appended and linked to the records they correct or supersede.
- Reconstruction starts from a complete, consistent snapshot and applies recorded authoritative outcomes. It does not rerun historical decisions or algorithms.
- Deterministic replay is not a foundational requirement.
- Historical categories distinguish external observations, simulation decisions, generated occurrences, authoritative state changes, and lifecycle operations.
- Decision provenance preserves material inputs and factors and distinguishes evaluation, acceptance, occurrence generation, and successful effect application.
- Outcome records preserve what changed, previous and resulting values where applicable, simulated and relevant real timestamps, causal provenance, configuration context, and instance identity.
- History uses stable record identities, simulated-time coordinates, explicit causal relationships, and deterministic ordering for equal-time outcomes.
- Gradual processes record meaningful transitions or milestones rather than every internal numerical or time-step update.
- Snapshots represent complete, consistent committed states. A hybrid strategy uses periodic, lifecycle-triggered, and operationally justified checkpoints.
- Retention preserves meaningful outcomes, lineage, active-instance recovery, and reconstruction dependencies while allowing redundant snapshots to be pruned under policy.
- Reconstruction reports completeness and missing dependencies. Guaranteed reconstruction applies within configured retention coverage.
- Reconstruction outside guaranteed coverage is explicitly best-effort, partial, non-authoritative, and requires user confirmation. Confirmation does not make incomplete information authoritative.
- Unknown, unavailable, incomplete, and pruned information remain distinguishable. Missing facts are never inferred or silently presented as authoritative.
- Historical consumers use read-oriented query interfaces. Authoritative writes remain within simulation and lifecycle operations, with persistence handled by orchestration and repositories.

### Explicit non-goals

- Deterministic replay or re-execution of historical simulation logic.
- History, snapshot, lineage, or provenance persistence implementation.
- Database schema changes, migrations, or transaction implementation.
- Exact snapshot intervals, retention periods, quotas, or archival automation.
- Exact history-record, provenance, transition, and lineage schemas.
- Reconstruction algorithms and query API implementation.
- Environment Definition artifact/version storage strategy.
- Branch/convergence reconciliation and state-copying implementation.
- Renderer or presentation integration.

### Definition of done

- ADR-0007 records the approved historical-state and reconstruction architecture.
- The Technical Reference describes history categories, outcome records, provenance, snapshots, reconstruction, uncertainty, and retention.
- Historical reconstruction is clearly distinguished from deterministic replay.
- History and snapshots preserve the established instance branching and convergence model.
- Transactional consistency and immutable committed records are explicit architectural requirements.
- Product requirement statuses remain accurate and do not imply unimplemented capabilities.
- Project task and progress records reflect the evaluation and deferred implementation work.

### Working rule

This iteration establishes architectural direction only. Do not introduce history persistence, snapshotting, reconstruction, lineage, or query implementation while recording these decisions.
