# Development Progress

Append-only record of completed and attempted development iterations.

---

## Milestone 4 — Persistent Environmental Instances and Zone Assignments

**Status:** Completed

**Commit:** `c616163 feat: complete persistent environmental instances and zone assignments`

Established persistent environmental instances and zone assignments.

---

## Milestone 5 — Iteration 5.1: Canonical Simulated Time

**Status:** Completed

**Commit:** `f5a4f2a feat: establish canonical simulated time`

### Implemented

- Established canonical simulated-time advancement.
- Separated pure simulation calculations from real-time clock ownership.
- Established simulated seconds as the duration unit consumed by simulation-core advancement.
- Established instance time-rate behavior.
- Preserved pause and retirement behavior.
- Ensured time-rate changes account for elapsed time under the previous rate.

### Verification reported

- `npm test` — 78 passing.
- `npm run typecheck` — passed.
- `npm run typecheck:tests` — passed.
- `npm run lint` — passed.
- `npm run format:check` — passed.
- `npm run spellcheck` — 52 files, 0 issues.
- `npm run build` — passed.
- `git diff --check` and `git diff --cached --check` — passed.

---

## Milestone 5 — Iteration 5.2: Deterministic Temperature Evolution

**Status:** Completed

**Commit:** `3ea0a96 feat: add deterministic temperature evolution`

### Implemented

- Added `TemperatureProcessInput`.
- Added `advanceTemperature()`.
- Implemented first-order exponential relaxation toward a caller-supplied equilibrium temperature.
- Preserved deterministic, pure-function behavior.
- Added validation for temperatures, elapsed simulated seconds, and time constant.
- Added numerical-stability handling for extreme finite values.
- Added behavioral and regression tests.
- Updated product requirements, implementation roadmap, and technical reference.

### Verification reported

- `npm test` — 105 passing.
- `npm run typecheck` — passed.
- `npm run typecheck:tests` — passed.
- `npm run lint` — passed.
- `npm run format:check` — passed.
- `npm run spellcheck` — 53 files, 0 issues.
- `git diff --check` — passed.
- `npm run build` — passed, including TypeScript workspaces and Vite production build.

### Architectural direction recorded

External observations, interpreted environmental context, simulated environmental state, and presentation are separate concerns.

External weather observations must not automatically overwrite simulated conditions. Temperature may gradually track an external equilibrium target, while precipitation and other variables remain independently configurable.

Provider acquisition and outside-weather presentation remain outside Milestone 5's implementation scope.

---

## Milestone 5 — Iteration 5.3: Deterministic Wind Evolution

**Status:** Completed

**Commit recorded:** `6dc6685 feat: add deterministic wind evolution`

### Implemented

- Established `EnvironmentalConditions.wind` as wind speed in meters per second (m/s).
- Applied the same unit to coordination snapshots without changing their serialized shape.
- Added `WindProcessInput` and `advanceWind()` to `@sanctuary/simulation-core`.
- Implemented deterministic first-order exponential relaxation toward a caller-supplied equilibrium wind speed.
- Added behavioral and regression tests covering normal behavior, invalid inputs, partition consistency, and numerical edge cases.
- Updated the technical reference to document the canonical wind representation.

### Verification reported

- `npm test` — 135 passing.
- `npm run typecheck` — passed.
- `npm run typecheck:tests` — passed.
- `npm run lint` — passed.
- `npm run format:check` — passed after formatting.
- `npm run spellcheck` — 57 files, 0 issues.
- `npm run build` — passed.
- `git diff --check` — passed.

---

## Milestone 5 — Iteration 5.4: Reusable Environmental Process Abstraction

**Status:** Completed

**Commit:** `2d427fc refactor: extract shared environmental relaxation helper`

### Architectural evaluation

- Compared temperature and wind evolution implementations.
- Identified duplicated first-order exponential-relaxation calculations and shared duration/time-constant validation.
- Confirmed that domain-specific validation must remain separate:
  - Temperature accepts any finite Celsius value.
  - Wind speed must be finite and non-negative.
- Reviewed upcoming simulation requirements, including discrete events, scheduling, probabilistic behavior, history, workload/LOD, and time-stepped/event-driven coexistence.
- Determined that a private numerical helper does not constrain a future simulation framework.
- Obtained approval for the minimal helper approach.

### Implemented

- Added private `advanceExponentialRelaxation()` to `@sanctuary/simulation-core`.
- Centralized elapsed simulated-time validation.
- Centralized time-constant validation.
- Centralized exact-equilibrium and zero-duration handling.
- Centralized the numerically stable weighted exponential-relaxation calculation.
- Updated `advanceTemperature()` and `advanceWind()` to delegate to the helper.
- Preserved both public interfaces and domain-specific validation.
- Preserved existing behavioral and numerical regression tests.

### Explicitly excluded

- General-purpose simulation process framework.
- Process registration, lifecycle management, scheduling, or orchestration.
- Changes to public APIs.
- Changes to persistence, external context, or presentation.

### Verification reported

- `npm test` — 135 passing.
- `npm run typecheck` — passed.
- `npm run typecheck:tests` — passed.
- `npm run lint` — passed.
- `npm run format:check` — passed.
- `npm run spellcheck` — 57 files, 0 issues.
- `npm run build` — passed, including TypeScript workspaces and Vite production build.
- `git diff --check` — passed.

---

## Milestone 5 — Iteration 5.5: Simulated Time and Event Occurrence Contracts

**Status:** Completed

**Commit:** `19f84b3 feat: establish simulated time and event occurrence contracts`

### Implemented

- Added an absolute simulated-time counter to each Environmental Instance.
- Established simulated seconds since the instance's timeline epoch as the canonical absolute time coordinate.
- Added SQLite schema version 3 and persisted simulated time.
- Updated instance creation, advancement, and recovery to maintain the counter.
- Exposed absolute simulated time through the instance snapshot contract.
- Added the renderer-independent `EnvironmentalEventOccurrence` domain contract.
- Added shared validation for occurrence identity, type, simulated timestamp, optional phenomenon identity, and event data.
- Documented occurrence and process separation in the technical reference.
- Established that discrete occurrences record events while evolving behavior belongs to appropriate simulation processes.
- Established meaningful variation and reproducibility as cross-domain simulation design principles.

### Explicitly excluded

- Event scheduling or generation.
- Event-history persistence.
- Phenomenon lifecycle management.
- Weather or wildlife behavior simulation.
- Presentation and audiovisual event handling.

### Verification reported

- `npm test` — 165 passing.
- `npm run typecheck` — passed.
- `npm run typecheck:tests` — passed.
- `npm run lint` — passed.
- `npm run format:check` — passed.
- `npm run build` — passed.
- `git diff --cached --check` — passed.

**Commit:** `19f84b3 feat: establish simulated time and event occurrence contracts`

**Push:** Verified on `origin/milestone-5/canonical-simulated-time`.

---

## Milestone 5 — Iteration 5.6: Server-Downtime Recovery Verification

**Status:** Completed

### Verified behavior

- Verified downtime recovery using a persisted non-default simulation time rate.
- Verified absolute simulated-time continuity across successive restarts without double-counting elapsed time.
- Verified SQLite-backed recovery across successive database reopenings.
- Verified paused instances retain their persisted state during downtime.
- Verified retired instances retain their lifecycle state and do not advance during downtime.
- Verified initialization failure when recovery persistence fails.
- Verified failed initialization does not expose partially restored state.
- Verified safe initialization retry using persisted recovery boundaries.
- Verified partial recovery persistence behavior across multiple instances.

### Implementation findings

- Existing startup restoration and downtime-recovery behavior satisfied the investigated requirements.
- No production-code changes were necessary.
- Focused automated tests were added to the instance manager and SQLite repository test suites.

### Verification reported

- `npm test` — 170 passing.
- `npm run typecheck` — passed.
- `npm run typecheck:tests` — passed.
- `npm run lint` — passed.
- `npm run format:check` — passed.
- `npm run spellcheck` — 58 files, 0 issues.
- `npm run build` — passed.
- `git diff --check` — passed.

### Documentation

- Updated the README to reflect implemented Milestone 4 and Milestone 5 capabilities, current recovery verification, and implementation boundaries.
- Excluded an unrelated household-technology vision document from this repository's spellcheck scope.

### Explicitly excluded

- New clock architecture.
- Timer or scheduler implementation.
- Event generation or persistence.
- Environmental phenomenon simulation.
- Presentation or coordination protocol changes.
- General persistence-framework redesign.

**Delivery status:** Locally verified. Git commit and integration status to be recorded separately.

## Iteration 5.7 — Deterministic Weather-Transition Events

Implemented `createWeatherTransitionOccurrence` in `@sanctuary/simulation-core`.

The operation records an already-determined transition between valid weather conditions using the existing `EnvironmentalEventOccurrence` contract. Occurrences preserve the caller-supplied ID, previous and resulting weather conditions, and canonical absolute simulated-time coordinate. Unchanged weather returns `null`. Invalid IDs, weather conditions, and simulated-time coordinates are rejected.

The operation is deterministic and does not mutate its input. Scheduling, probabilistic generation, persistence, orchestration, and ongoing weather simulation remain outside its scope.

Verification:

- Focused weather-transition tests passed.
- Full test suite: 186 passing.
- Workspace typecheck passed.
- Test typecheck passed.
- ESLint passed.
- Prettier format check passed.
- Spellcheck passed with zero issues.
- `git diff --check` passed.
- Full workspace production build passed, including the presentation-client Vite build.

**Delivery status:** Merged through PR #20. Merge commit: `41a7139e9d3a2dd5743cac1a5a8b37ce6b5efd76`.

---

## Milestone 5 — Iteration 5.8: Scheduled Environmental Behavior Evaluation

**Status:** Completed — architectural evaluation and documentation.

### Architectural evaluation

Evaluated scheduled environmental behavior against the established Environmental Instance clock, absolute simulated-time coordinates, occurrence contracts, and downtime-recovery behavior.

### Decisions established

- Simulated time is the authoritative scheduling domain.
- Schedules are associated with individual Environmental Instances.
- The initial scheduling implementation will support one-time schedules as a proof of concept.
- The architecture must accommodate future recurrence.
- Schedule definitions and individual occurrences are distinct.
- A recurring schedule may eventually produce multiple independently identified occurrences.
- Occurrences retain their originating schedule identity and simulated-time coordinate.
- Scheduling evaluation uses the interval `(t0, t1]`.
- Due occurrences are evaluated chronologically, with stable identity-based ordering for equal-time occurrences.
- Duplicate occurrence processing must be prevented.
- Missed-occurrence handling is behavior-specific, with Replay, Coalesce, and Skip policy categories.
- Occurrence due state is distinct from successful application of its effects.
- Probabilistic simulation is a separate mechanism from scheduling.
- Future probabilistic design should consider individual probabilities or rates, weighted selection, optional activity budgets, and deterministic random derivation.

### Explicitly deferred

- Scheduler implementation.
- Recurrence implementation.
- Probabilistic simulation implementation.
- Random-number and hash-based generation algorithms.
- Activity-budget semantics and implementation.
- Schedule and occurrence persistence schemas.
- Execution orchestration and transaction implementation.
- General-purpose simulation framework.

### Documentation

- Added ADR-0004, Simulated-Time Scheduling and Occurrence Generation.
- Expanded Technical Reference §7.4 with scheduling and occurrence-generation architecture.
- Added decision DEC-026 to the Technical Reference decision register.
- Updated the Technical Reference revision history.
- Updated CURRENT.md to identify Iteration 5.8 as complete.
- Updated TASK_BOARD.md to distinguish completed evaluation from future implementation.
- Reconciled Iteration 5.7 delivery status with merged PR #20.

### Verification

- ADR-0004 and Technical Reference §7.4 reviewed for architectural consistency.
- CURRENT.md and TASK_BOARD.md reviewed for iteration-status consistency.
- Deferred implementation work remains explicitly unimplemented.
- Product requirement SIM-010 remains Planned.
- Iteration 5.7 delivery status reconciled with merged PR #20.

No production-code changes or simulation implementation were part of this iteration.

**Delivery status:** Merged through PR #21. Merge commit: `6f42180000b24dd6c73ac4e9488b86c22903e067`.

---

## Milestone 5 — Iteration 5.9: Probabilistic Environmental Behavior and External Influence Evaluation

**Status:** Architectural evaluation completed; documentation prepared for review.

### Architectural evaluation

Evaluated probabilistic environmental behavior, external stimuli, context-sensitive occurrence selection, external influence lifecycles, and Environmental Instance branching and convergence.

### Decisions established

- Distinguished autonomous simulation, scheduled behavior, external stimuli, and external environmental context.
- Established support for both direct external occurrence requests and probabilistic influence.
- Distinguished environmental eligibility constraints from relative selection weights.
- Established context-sensitive occurrence pools and configurable Reject, Defer, Fallback, and Override policies when no candidate is eligible.
- Distinguished accepted external triggers from successfully generated occurrences.
- Established immediate, temporary, and persistent external influence lifetimes.
- Established architectural support for stacking, combining, refreshing, replacing, threshold accumulation, and explicit conflict handling.
- Established gradual influence decay according to simulated time, with strength and duration treated as independent dimensions.
- Clarified that Zone-specific presentation preferences may differ without changing shared instance simulation state.
- Established explicit Environmental Instance branching when independently evolving authoritative state is required.
- Established explicit convergence into a new Environmental Instance without overwriting source branches.
- Established preservation of source, branch, convergence, and restoration history.

### Explicitly deferred

- Probabilistic algorithms and deterministic random derivation.
- Probabilistic evaluation intervals and activity budgets.
- External stimulus ingestion, authorization, validation, and idempotency implementation.
- Occurrence-pool schemas and selection algorithms.
- Deferred-trigger expiration and execution.
- Influence schemas, persistence, conflict resolution, and decay algorithms.
- Branch snapshot semantics and clock initialization.
- Convergence reconciliation algorithms.
- Instance lineage persistence and lifecycle implementation.
- Restoration and historical retention policies.
- Provider integration and presentation changes.

### Documentation

- Added ADR-0005, Probabilistic Environmental Behavior and External Influence.
- Added ADR-0006, Environmental Instance Branching and State Convergence.
- Expanded Technical Reference §7.4 with external stimuli, context-sensitive occurrence pools, influence lifecycle, and branching/convergence architecture.
- Clarified Zone Assignment and instance simulation ownership in §6.4.
- Added DEC-027 and DEC-028 to the Technical Reference decision register.
- Updated the Technical Reference revision history to v1.9.
- Updated CURRENT.md and TASK_BOARD.md to reflect Iteration 5.9 and its deferred implementation work.

### Product requirement status

No product requirement is marked implemented by this architectural evaluation. SIM-009, SIM-010, and CTX-006 through CTX-009 retain their existing statuses.

No production-code changes or simulation implementation are part of this iteration.

## Milestone 5 — Iteration 5.10: Environmental Simulation History and Reconstruction Evaluation

**Status:** Architectural evaluation completed; documentation prepared for review.

### Architectural evaluation

Evaluated historical-state preservation, recorded-outcome reconstruction, provenance, snapshots, consistency, uncertainty, and retention requirements for Environmental Instances.

### Decisions established

- Each Environmental Instance owns an independent chronological history.
- Branching records the source instance and exact source-state coordinate. Converged instances begin independent histories linked to both contributing histories.
- Historical reconstruction uses complete snapshots and recorded authoritative outcomes. It does not rerun historical simulation decisions or require deterministic replay.
- External observations, simulation decisions, generated occurrences, authoritative state changes, and lifecycle operations remain distinct historical record categories.
- Historical provenance preserves material inputs, decision context, configuration versions, and explicit causal relationships.
- Authoritative state changes and their required historical outcome records must be persisted as one logically atomic operation.
- Committed historical records are immutable. Corrections and administrative interventions are represented by additional records referencing the affected history.
- Historical records preserve stable identity, simulated-time coordinates, and deterministic equal-time ordering independent of database retrieval order.
- Behavior-affecting Environment Definition and configuration versions remain historically identifiable.
- Gradual processes record meaningful transitions and milestones rather than every internal numerical update.
- Snapshot creation uses a hybrid strategy: periodic snapshots, lifecycle-triggered snapshots, and additional operational checkpoints.
- Historical records and snapshots have distinct retention requirements. Pruning must preserve active-instance recovery and reconstruction dependencies.
- Reconstruction explicitly reports completeness and uncertainty. Guaranteed reconstruction applies within configured retention coverage; best-effort reconstruction outside that coverage requires confirmation and must never be represented as authoritative.
- Historical information is exposed through read-oriented query boundaries. Historical consumers cannot mutate committed records.

### Explicitly deferred

- Historical record, provenance, state-transition, snapshot, and lineage schemas.
- Database migrations and exact transaction boundaries.
- Identifier formats and equal-time ordering algorithms.
- Snapshot intervals, triggers, and operational thresholds.
- Retention periods, storage quotas, archival, and cleanup automation.
- Environment Definition artifact and version-storage strategy.
- Reconstruction algorithms and historical query APIs.
- Process-specific historical-significance policies.
- Branch and convergence lineage representation and reconciliation.
- Best-effort reconstruction interaction and confirmation details.

Deterministic replay, preservation of old simulation algorithms, random seeds, and identical historical re-execution are not requirements established by this evaluation.

### Documentation

- Added ADR-0007, Environmental Simulation History and Reconstruction.
- Expanded Technical Reference §7.6 with the approved history, provenance, reconstruction, snapshot, consistency, and retention architecture.
- Added DEC-029 to the Technical Reference decision register.
- Updated the Technical Reference revision history to v1.10.
- Updated CURRENT.md, TASK_BOARD.md, and the implementation roadmap to reflect the completed evaluation and remaining implementation work.

### Product requirement status

No product requirement is marked implemented by this architectural evaluation. SIM-011 and all other related requirements retain their existing statuses.

No production-code changes, persistence implementation, database migrations, or simulation-history tests are part of this iteration.

**Delivery status:** Architectural decisions documented and reviewed. Implementation and verification remain future work.

## Milestone 5 — Iteration 5.11: Simulation Workload and Adaptive Level-of-Detail Evaluation

**Status:** Architectural evaluation and documentation review completed; quality gates passed.

### Architectural evaluation

Evaluated hierarchical simulation workload allocation, adaptive process-level fidelity, responsiveness, scheduling, fairness, resource budgets, admission control, batching, subdivision, failure containment, backlog management, backpressure, cross-process consistency, overload behavior, recovery, observability, policy evolution, determinism, and performance validation.

### Decisions established

- Simulation workload and presentation rendering remain independent. Presentation activity alone does not determine authoritative simulation priority or fidelity.
- Fidelity is adaptive at the process/workload level and independently adjusts evaluation frequency, model complexity, and spatial granularity.
- Fidelity changes preserve authoritative continuity and meaningful outcomes. Approximation permissions are determined by process semantics.
- Workload allocation is hierarchical and dynamically shared across global, instance, and process levels.
- Computational demand, environmental priority, and processing progress remain distinct measurements.
- Logical reserved, flexible, and emergency capacity budgets operate within bounded resource commitments.
- Normal, constrained, and overloaded operating conditions have explicit meanings and observable behavior.
- Admission control is separate from runtime workload management and uses predictive estimates and provisional reservations.
- Responsiveness is adaptive across correctness-sensitive, time-sensitive, relevance-driven, and background work.
- Hard temporal constraints, maximum acceptable delays, and relative priority are distinct scheduling mechanisms.
- Scheduling uses deterministic tie-breaking, consequence-aware escalation, bounded priority aging, and dynamic weighted fairness.
- Eligible instances receive logical minimum-service opportunities without permanently reserved capacity.
- Compatible work may be batched opportunistically and large work subdivided where process semantics permit.
- Independent work units have separate failure and atomic authoritative commit boundaries, including required historical outcome records.
- Cancellation, supersession, and backpressure follow process semantics.
- Backpressure operates globally, per instance, and per process, with bounded dependency-aware propagation.
- Backlogs distinguish ready, dependency-blocked, deferred, and recovery-required work. Limits and escalation are multidimensional and consequence-aware.
- Cross-process consistency supports strict synchronization, bounded staleness, eventual convergence, and deferred execution.
- Overload response protects mandatory authoritative work and makes unmet guarantees explicit. Recovery is staged and interruptible.
- Workload observability and explainable allocation decisions are required at global, instance, and process levels.
- Workload policies are versioned and apply prospectively through explicit controlled transitions.
- Authoritative outcomes should remain equivalent across incidental scheduling and batching order where process semantics permit order-independent execution.
- Performance regression testing and dedicated capacity/scalability testing are continuous inputs to implementation and architectural decisions.

### Documentation

- Added ADR-0008, Simulation Workload and Adaptive Level of Detail.
- Expanded Technical Reference §7.5 with workload allocation, adaptive fidelity, scheduling, resource management, consistency, recovery, observability, and performance-validation architecture.
- Added DEC-030 to the Technical Reference decision register.
- Updated the Technical Reference revision history to v1.11.
- Updated the implementation roadmap to record the completed evaluation and future administrator/parent access-control work.
- Updated CURRENT.md and TASK_BOARD.md to reflect Iteration 5.11 and its deferred implementation work.

### Product requirement status

SIM-012 remains Planned. This architectural evaluation does not implement or verify simulation workload management or adaptive fidelity.

No production-code changes, workload-management implementation, benchmark infrastructure, or simulation workload tests are part of this iteration.

### Explicitly deferred

- Workload manager, scheduler, and fidelity-controller implementation.
- Process-specific fidelity policies and numerical thresholds.
- Scheduling algorithms, priority weights, and timing guarantees.
- Admission, resource reservation, batching, subdivision, and backpressure implementation.
- Workload telemetry and operational interfaces.
- Performance benchmark suites, hardware targets, and capacity thresholds.
- Administrator/parent profiles, authentication, authorization, and protected operational controls.

**Delivery status:** Architectural decisions documented and reviewed; documentation quality gates passed. Iteration 5.11 is complete. Implementation and verification remain future work.

## Milestone 5 — Iteration 5.12: Establish Foundational Simulation History Persistence

**Status:** Implementation and verification completed; all reported quality gates passed.

### Delivered implementation

Established the foundational historical-record and snapshot contracts and persistence capabilities required for future snapshot-assisted reconstruction according to ADR-0007.

Implemented:

- Immutable historical record input and committed record contracts.
- Environmental instance snapshot contracts.
- JSON-compatible historical payload types and runtime validation.
- Validation of historical identities, timestamps, causal references, record categories, committed sequences, and snapshot consistency.
- Extended repository contracts while preserving the existing instance-only repository boundary.
- In-memory historical record and snapshot persistence with defensive copying, idempotency, and conflict detection.
- SQLite schema migration version 4.
- Durable per-instance history sequence counters.
- SQLite historical record persistence with stable identity and deterministic sequence ordering.
- SQLite snapshot persistence and committed-history boundary validation.
- Atomic SQLite persistence of authoritative instance updates and required historical records.
- Deterministic tests for validation, ordering, idempotency, defensive copying, persistence, transaction atomicity, and rollback.
- Database-enforced immutability of committed SQLite historical records.

### Persistence guarantees verified

- Historical record sequences begin at one and increase independently per instance.
- Sequence ordering remains deterministic when records share a simulated-time coordinate or arrive at decreasing simulated-time coordinates.
- Identical retries return the original committed record without allocating another sequence.
- Conflicting identity reuse is rejected without consuming a sequence.
- Sequence counters and records survive database reopening.
- Failed record insertion does not consume a sequence.
- Snapshot history boundaries may reference zero or an earlier committed sequence but cannot exceed the committed high-water mark.
- Snapshot identity and defensive-copy behavior are preserved.
- Authoritative instance updates and multiple required historical records commit atomically.
- A conflict during a later historical record insertion rolls back the authoritative update and earlier inserts.
- A failed authoritative instance update leaves no historical records or sequence counter behind.
- Identical atomic-update retries do not allocate additional sequences.
- SQLite rejects direct SQL updates and deletions of committed historical records through database triggers.

### Verification

The following commands completed successfully:

```powershell
npm test
npm run lint
npm run format:check
npm run spellcheck
```

Results:

- Workspace build and test TypeScript type checks, executed through the test lifecycle: passed.
- Full test suite: 285 passing.
- ESLint: passed.
- Prettier formatting check: passed.
- Spellcheck: 70 files checked; zero issues.
- Presentation-client production Vite build: passed.

### Explicitly deferred

- Historical query APIs.
- Snapshot-assisted reconstruction algorithms.
- Reconstruction completeness and uncertainty reporting.
- Snapshot scheduling and operational checkpoint policies.
- Retention, pruning, and archival automation.
- Process-specific historical-significance policies.
- Branching and convergence implementation.
- Deterministic historical replay.

These remain separate planned capabilities. The persistence foundation does not imply that historical reconstruction or branching and convergence are implemented.

### Documentation and architectural alignment

- Implementation follows ADR-0007's immutable historical-record and snapshot-assisted reconstruction direction.
- Historical records and snapshots remain distinct from ordinary environmental event occurrences.
- Authoritative changes and their required historical records use an atomic persistence boundary.
- Historical query and reconstruction responsibilities remain future work.
- Branching and convergence remain dependent on the history foundation and reconstruction capabilities.

**Delivery status:** Iteration 5.12 implementation and verification completed locally. Git commit, merge, and release status remain separate delivery decisions.

---

## Progress-recording rules

- Append entries rather than rewriting historical records.
- Record actual changes, test results, and commit identifiers.
- Distinguish completed work from planned or partially completed work.
- Never record a quality gate as passed without its actual result.
- Record failed or incomplete iterations so subsequent work can resume accurately.
