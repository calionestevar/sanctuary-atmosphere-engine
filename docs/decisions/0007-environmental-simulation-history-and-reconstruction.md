# ADR-0007: Environmental Simulation History and Reconstruction

**Status:** Accepted
**Date:** 2026-12-22
**Decision scope:** Milestone 5 — Environmental Simulation and Clock Refinement

## Context

The Sanctuary's Environmental Instances maintain authoritative environmental state over independent simulated timelines. The architecture also supports time-stepped processes, discrete occurrences, simulated-time scheduling, probabilistic behavior, external stimuli and observations, and explicit Environmental Instance branching and convergence.

These capabilities create a need to preserve historical information beyond the current state of an instance.

Historical information must support:

- Operational continuity and recovery.
- Inspection of past environmental conditions and outcomes.
- Reconstruction of recorded authoritative state at historical coordinates.
- Causal provenance and explanation of environmental changes.
- Debugging, audit, and investigation of unexpected outcomes.
- Historical relationships between original, branched, restored, and converged instances.

The existing architecture establishes instance persistence and clock recovery, but does not define a complete history model, snapshot strategy, reconstruction guarantee, or retention policy.

A distinction is required between preserving historical outcomes and guaranteeing that the simulation can be re-executed identically. Deterministic replay would impose additional requirements on random derivation, configuration versioning, historical inputs, execution ordering, and preservation of old simulation logic. No current requirement justifies making those constraints foundational.

## Decision

The Sanctuary will use an **immutable, provenance-aware, snapshot-assisted historical record model**. It will preserve enough information to inspect and reconstruct recorded authoritative outcomes without requiring deterministic replay or identical re-execution of historical simulation logic.

### 1. Historical reconstruction, not deterministic replay

Historical reconstruction will apply recorded authoritative outcomes to a complete, consistent snapshot.

It will not rerun the original simulation decisions, probabilistic evaluations, random selection, or historical simulation algorithms.

Decision provenance will explain why an outcome occurred, but reconstruction will not reevaluate that decision.

Each reconstruction will identify its source snapshot and the historical records used to reach the requested coordinate.

The architecture will not guarantee that a historical simulation can be rerun identically. Reconstruction must not depend on retaining old simulation code.

### 2. Independent instance histories and lineage

Each Environmental Instance owns an independent chronological history.

Branching will establish an explicit relationship between the new instance and its source. The branch will record:

- The source Environmental Instance.
- The exact source-state coordinate from which branching occurred.
- A complete snapshot or equivalent recoverable representation of the inherited state.

Subsequent changes will belong to the branch's own history and will not mutate the source instance's state or history.

Convergence will create a new Environmental Instance with its own history. Its provenance will identify both contributing instances and the reconciliation operation. The converged history will not be treated as a simple continuation of either source history.

Restoration will not erase branches, convergence records, or historical identities. Historical lineage will remain inspectable independently of an instance's active lifecycle.

The exact lineage representation, state-copying semantics, clock initialization, and reconciliation algorithm remain open implementation decisions.

### 3. Distinct historical record categories

Historical information will distinguish:

1. External observations received from outside the simulation.
2. Simulation decisions and evaluations.
3. Generated environmental occurrences.
4. Authoritative environmental state changes.
5. Lifecycle operations, including branching, convergence, restoration, and retirement.

These categories may reference one another causally, but they are not interchangeable.

For example, an external weather observation may influence a simulation process, which evaluates a decision, generates an occurrence, and applies an environmental transition. Each stage remains separately identifiable.

External observations do not automatically become occurrences or overwrite authoritative simulated state.

External observation provenance must preserve the observation time separately from receipt and processing timestamps. Missing or unavailable timestamps remain explicitly unknown rather than being inferred.

The history model will distinguish:

- A decision being evaluated.
- A decision being accepted.
- An occurrence being generated.
- The resulting effects being successfully applied.

An accepted external trigger does not establish that an occurrence was generated. An occurrence being generated does not establish that its effects were successfully applied.

Rejected, deferred, and failed operations must remain distinguishable from successful environmental outcomes.

### 4. Decision provenance

Historical provenance will preserve material inputs and factors needed to explain an outcome, rather than every intermediate calculation.

Depending on the process, relevant provenance may include:

- The process, schedule, or occurrence pool involved.
- Eligible candidates.
- Environmental constraints affecting eligibility.
- Relevant external observations and active influences.
- The selection mechanism and applicable configuration version.
- The selected candidate and resulting decision.
- Relationships to generated occurrences and applied effects.

Causal relationships must be explicit. Chronological proximity alone does not establish causation.

### 5. Authoritative outcome records

A committed historical outcome record must preserve enough information to establish:

1. **What changed:** The affected environmental state or domain concept.
2. **Previous value:** The authoritative value before the change, where applicable.
3. **Resulting value:** The authoritative value after the change.
4. **When:** The simulated-time coordinate and relevant real-world timestamps.
5. **Why:** References to the decision and causal provenance associated with the outcome.
6. **Context:** Relevant Environment Definition and behavior-affecting configuration versions.
7. **Identity:** The Environmental Instance and stable identity of the historical record.

Complex transitions may use structured state-transition representations.

Complete instance state need not be duplicated in every outcome record. Complete snapshots provide reconstruction starting points.

### 6. Logical atomicity and commit consistency

Authoritative state changes and their required historical outcome records must be persisted as one logically atomic operation.

The following consistency requirements apply:

- A committed environmental change must not exist without its corresponding historical outcome record.
- A historical outcome must not claim that a change committed when authoritative state does not reflect it.
- Snapshots must represent complete, consistent committed states.
- Snapshots must not capture partially applied transitions.
- Failed or rejected operations must not be represented as committed environmental outcomes.

Attempts and failures may be recorded separately for operational audit.

Exact transaction boundaries and persistence mechanisms remain implementation decisions.

### 7. Historical immutability and correction

Committed historical records are immutable and must not be silently modified or overwritten.

Corrections, superseding information, and administrative interventions will be represented by additional records that explicitly reference the original records.

Historical inspection must be able to distinguish original information, corrections or successors, and the interventions that produced them.

Exceptional redaction, if ever required, must be explicit and auditable rather than treated as ordinary record editing.

Snapshots are not subject to the same immutability requirement as committed historical records. They may be replaced or pruned under the approved consistency and retention policies.

### 8. Identity, chronology, and causality

Historical records require stable unique identities.

Simulated-time coordinates establish chronological position on an instance timeline. Explicit causal relationships establish why records are related.

Chronological ordering and causal ordering are distinct.

Records sharing a simulated-time coordinate require deterministic ordering that does not depend on database insertion order or retrieval order.

For example, an external trigger may be accepted, an occurrence pool may select a candidate, and an occurrence may be generated at the same simulated-time coordinate. Their logical causal relationship must remain explicit.

The exact identifier format and ordering algorithm remain implementation decisions.

### 9. Configuration and definition version history

An Environmental Instance retains its association with the specific Environment Definition version governing its behavior.

Historical records preserve relevant Environment Definition and behavior-affecting configuration versions used when an outcome was generated or applied.

Configuration changes must be historically identifiable and must not retroactively alter historical records or reconstructed state.

Complete configuration need not be duplicated into every historical record. Immutable configuration artifacts and version references may provide the required historical context.

The exact versioning and artifact-storage strategy remain open implementation decisions.

### 10. Historical recording for gradual processes

Gradual environmental processes must preserve meaningful historical transitions without recording every internal numerical update or time-step calculation.

Each process determines which changes are historically meaningful according to its domain behavior. There is no universal threshold applicable to every environmental variable or process.

Historical records preserve authoritative values and relevant causal context for recorded transitions or milestones. Snapshots preserve complete state at reconstruction checkpoints.

For example, a temperature process need not create a historical record for every simulated minute. It may record significant transitions or milestones according to its own historical-significance policy.

### 11. Snapshot strategy

Snapshot creation is an orchestration and persistence responsibility. It must not depend on renderer activity, display connections, or presentation update frequency.

The snapshot strategy will be hybrid:

- **Periodic snapshots** limit reconstruction and recovery costs during normal operation.
- **Lifecycle-triggered snapshots** preserve complete state around branching, convergence, and restoration.
- **Operational checkpoints** may be created when recovery, consistency, or workload conditions justify them.

Exact intervals, triggers, thresholds, and scheduling mechanisms remain implementation decisions.

### 12. Retention policy

Historical records and snapshots have different retention requirements.

The retention model will preserve meaningful committed outcomes, causal provenance, instance lineage, and the information needed for active-instance recovery.

Redundant snapshots and supporting data may be pruned under an explicit retention policy.

Pruning must satisfy these constraints:

- It must not compromise active-instance recovery.
- It must account for snapshot and historical-record dependencies.
- A required checkpoint must not be removed while retained history still relies on it.
- Historical identity and lineage must outlive an instance's active simulation lifecycle.
- Retiring an instance must not erase its historical identity.

A snapshot may become redundant and eligible for pruning while a meaningful causal record remains important indefinitely.

Exact retention periods, storage quotas, archival policies, and automated cleanup remain implementation decisions.

### 13. Historical completeness and reconstruction guarantees

Historical information must distinguish known, unknown, unavailable, incomplete, and pruned information.

Missing timestamps remain unknown rather than being inferred. Unavailable provenance must be distinguishable from known provenance. Missing or pruned dependencies must be identifiable.

A reconstruction must report its completeness and identify missing dependencies. It must never silently present incomplete information as authoritative.

Two reconstruction coverage levels apply.

**Guaranteed reconstruction**

Within configured retention coverage, required snapshots, records, and dependencies are retained and consistent. Reconstruction is expected to produce a complete authoritative state for the requested historical coordinate.

A reconstruction failure within this coverage is an integrity or operational failure, not an ordinary retention limitation.

**Best-effort reconstruction**

Outside guaranteed coverage, reconstruction may proceed only after identifying available information, missing records, unavailable dependencies, and uncertainty.

Best-effort reconstruction requires explicit user confirmation before proceeding. Its result must be marked partial and best-effort and must never be represented as authoritative.

User confirmation does not make incomplete information authoritative. A best-effort result is derived historical information and must not modify the original instance history.

Historical uncertainty must remain visible. The system must not manufacture causal certainty from missing or incomplete records.

### 14. Historical query boundary

Other systems may inspect historical information through read-oriented query interfaces.

Expected capabilities include:

- Retrieving an instance's history over a simulated-time interval.
- Inspecting occurrences and their decision and causal provenance.
- Reconstructing state at a historical simulated-time coordinate.
- Inspecting instance lineage and lifecycle relationships.
- Looking up historical encounters or outcomes by stable identity.

Historical consumers must not mutate committed records.

Authoritative writes remain within simulation and lifecycle operations. Persistence remains the responsibility of orchestration and repository boundaries.

The simulation core remains independent of persistence technology.

## Architectural consequences

### Positive consequences

- Historical state can be inspected and reconstructed without requiring deterministic re-execution.
- Authoritative state changes and their historical records have an explicit consistency requirement.
- Branching, convergence, and restoration retain inspectable historical lineage.
- Causal provenance distinguishes external observations, simulation decisions, generated occurrences, and applied effects.
- Immutable records provide a reliable historical basis for debugging and audit.
- Snapshot-assisted reconstruction can limit recovery and query costs without requiring full historical replay.
- Explicit completeness and retention guarantees prevent incomplete information from being silently presented as authoritative.
- Historical consumers can inspect records without gaining authority to mutate simulation state.

### Trade-offs

- Historical records, provenance, snapshots, and lineage introduce additional persistence and storage requirements.
- Logical atomicity requires coordinated persistence of authoritative changes and their historical outcomes.
- Snapshot creation and pruning require dependency-aware orchestration.
- Process-specific historical-significance policies require additional domain design.
- Reconstruction must track completeness and dependencies rather than assuming every historical coordinate is fully recoverable.
- Best-effort reconstruction requires explicit handling of uncertainty and user confirmation.

## Implementation boundaries and deferred decisions

This ADR establishes architecture only. It does not introduce a history subsystem or change product requirement implementation status.

The following details remain open for the implementation work:

- Database schemas and migrations for historical records, snapshots, and lineage.
- Exact transaction boundaries and persistence implementation.
- Historical record, provenance, and state-transition schemas.
- Stable identifier formats and equal-time ordering algorithms.
- Snapshot intervals, lifecycle triggers, operational thresholds, and scheduling.
- Retention periods, storage quotas, archival, and cleanup automation.
- Environment Definition artifact and version storage.
- Reconstruction algorithms and historical query APIs.
- Process-specific historical-significance policies.
- Branch and convergence lineage representation and reconciliation.
- Best-effort reconstruction interaction and confirmation details.

Deterministic replay, random seeds, preservation of old simulation algorithms, and identical historical re-execution are not requirements established by this ADR.

## Verification implications

Future implementation must demonstrate, at minimum:

- Authoritative state changes and required outcome records commit or fail consistently.
- Snapshots represent complete, consistent committed states.
- Committed historical records cannot be silently modified.
- Corrections and administrative interventions preserve references to affected records.
- Historical records preserve stable identity, simulated-time coordinates, and explicit causal relationships.
- Equal-time records have deterministic ordering independent of database retrieval order.
- Reconstruction from a snapshot applies recorded outcomes without rerunning simulation decisions.
- Reconstruction identifies its source snapshot and applied records.
- Branching preserves the exact source-state relationship and creates independent subsequent history.
- Convergence creates a new history linked to both contributing instances.
- Restoration does not erase historical lineage.
- Configuration changes do not retroactively alter historical outcomes.
- Gradual processes record meaningful transitions without requiring a record for every internal update.
- Snapshot pruning respects reconstruction dependencies and active-instance recovery.
- Guaranteed reconstruction produces complete authoritative results within configured coverage.
- Best-effort reconstruction exposes missing information and uncertainty, requires confirmation, and never claims authoritative completeness.
- Historical queries do not mutate committed records.

These are future verification expectations, not claims that the capabilities are currently implemented or tested.

## Related requirements and decisions

**Product requirements:**

- SIM-011 — Preserve relevant historical state.
- SIM-014 — Rejected environmental updates must not corrupt existing state.
- CLK-001 through CLK-010 — Simulated-time and instance-clock behavior.
- CTX-007 — Retain provenance for external context observations and distinguish observation, receipt, and processing time.
- CTX-008 — External weather observations remain distinct from simulated weather and must not automatically overwrite simulated state.
- CTX-009 — External weather influence is configurable by environmental variable.

**Related architectural decisions:**

- ADR-0004 — Simulated-Time Scheduling and Occurrence Generation.
- ADR-0005 — Probabilistic Environmental Behavior and External Influence.
- ADR-0006 — Environmental Instance Branching and State Convergence.

**Technical Reference:** §7.4, §7.5, and §7.6.

## Status

Accepted. This ADR establishes the architectural direction for Environmental Instance history and reconstruction. Implementation, persistence changes, migrations, and verification remain future work.
