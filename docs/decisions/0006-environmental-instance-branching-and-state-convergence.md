# ADR-0006: Environmental Instance Branching and State Convergence

- **Status:** Accepted
- **Date:** 2026-12-21
- **Decision scope:** Milestone 5 — Environmental Simulation and Clock Refinement
- **Related requirements:** SIM-009, SIM-010, CTX-006, CTX-008, CTX-009

## Context

An Environmental Instance owns one authoritative evolving environmental state and an independent simulated clock. Multiple Zones may share that instance and therefore share its environmental state.

Zone Presentation and Zone Assignment are separate from instance simulation ownership. A Zone may choose how to present external observations and simulated conditions, but it must not silently modify shared instance state or create a conflicting simulation policy for other Zones using the same instance.

Some configurations may nevertheless require independently evolving environmental conditions. For example, two Zones sharing an instance may later require different environmental simulation policies or different responses to external context.

The architecture therefore needs an explicit way to create independent environmental histories from a common state and, when desired, derive a new shared state from multiple branches without overwriting their histories.

Iteration 5.9 established environmental state branching and convergence as explicit architectural capabilities. This ADR records that direction without defining the complete state-copying, reconciliation, clock, or persistence implementation.

## Decisions

### 1. Environmental state divergence requires an explicit branch

When a requested configuration requires independently evolving authoritative environmental state, the system must create a separate Environmental Instance through an explicit branching operation.

Branching must never occur silently as a side effect of a Zone configuration change.

Before branching, the system must explain the consequences and obtain explicit user confirmation.

The operation creates a new Environmental Instance from the current state of the source instance. The new instance then evolves independently.

### 2. A branch is a distinct Environmental Instance

Each branch is a separate Environmental Instance with:

- Its own authoritative environmental state.
- Its own simulated clock.
- Its own schedules and schedule state.
- Its own evolving simulation processes and influences.
- Its own lifecycle.

The branch retains a relationship to the instance from which it originated.

The exact initialization of the new clock and the semantics of copying time-dependent state remain implementation decisions.

### 3. The source instance is retained

Branching must not overwrite or destroy the source instance.

The original instance remains historically identifiable and recoverable. It does not necessarily continue active simulation while the new branch is in use.

Whether the original instance is paused, retained in another inactive lifecycle state, or otherwise managed is an implementation and lifecycle-policy decision. The architectural requirement is that its state and identity remain available for restoration subject to the configured retention policy.

### 4. Branch lineage is preserved

The system must retain sufficient lineage to identify:

- The source instance.
- The resulting branch instance.
- The branching operation and its simulated or recorded operation time.
- The reason or initiating configuration where available.
- The configuration or policy that caused divergence.
- Subsequent convergence, restoration, and retirement relationships.

The exact lineage data model and persistence representation remain open.

### 5. Convergence creates a new Environmental Instance

Convergence is an explicit operation and requires confirmation.

Convergence must not overwrite either source branch.

Instead, it creates a third, new Environmental Instance whose initial state is derived by reconciling the selected source branches.

The resulting instance has its own identity, clock, lifecycle, and subsequent simulation history.

Both source branches remain historically identifiable after convergence and are not silently erased or rewritten.

### 6. Reconciliation is explicit and domain-aware

Convergence requires a reconciliation operation that derives the new instance's initial state from the selected branches.

The system must not assume that all environmental state can be merged by selecting one branch, averaging values, or applying a universal field-level rule.

The reconciliation algorithm must account for the semantics of the state being reconciled. Conflicting or incompatible state may require explicit policy or user intervention.

The exact reconciliation algorithm, conflict policies, supported state categories, and user-facing explanation remain future design work.

### 7. Restoration preserves history

The original instance may be restored as a recoverable environmental state.

Restoration must not erase branch or convergence history, delete the branch instances, or silently rewrite historical records.

Restoring an Environmental Instance is not a whole-application rewind. It restores or reactivates the selected environmental state according to explicit lifecycle and assignment operations; it does not implicitly roll back unrelated application state.

The exact restoration operation, clock behavior, assignment effects, and retention policy remain implementation decisions.

### 8. Branching and convergence are coordinated lifecycle operations

Branching, convergence, and restoration must be coordinated through authoritative instance lifecycle and orchestration responsibilities.

They must not be implemented as implicit behavior inside Zone Assignment or Zone Presentation.

A Zone configuration request may initiate a proposed branch operation when independent simulation state is required, but the branch itself requires explicit confirmation and an authoritative lifecycle operation.

The resulting instance may then be assigned to the requesting Zone through the normal Zone Assignment mechanism.

## Consequences

### Positive

- Zones sharing an instance continue to share one authoritative environmental state unless an explicit branch is created.
- Different simulation policies can produce independent environmental histories without silently changing other Zones.
- Branching preserves the source instance and establishes clear lineage.
- Convergence can create a new shared future without destroying either source history.
- Restoration remains possible without treating the system as a global application rewind.
- The architecture supports future history, replay, and continuity features without requiring branch operations to be hidden inside assignment logic.

### Trade-offs and unresolved implementation details

This ADR does not establish:

- The exact state snapshot or copy semantics used when branching.
- Which state categories are copied, shared, or reinitialized.
- Initial clock coordinates or time-rate behavior for a branch.
- Whether and how the source instance continues to advance while inactive.
- The reconciliation algorithm for convergence.
- Conflict handling for incompatible branch state.
- Whether convergence supports more than two source branches.
- Exact lifecycle states and transitions for source, branch, converged, and restored instances.
- Assignment behavior during branching, convergence, and restoration.
- Lineage schema, persistence migrations, and transaction boundaries.
- Historical retention and cleanup policy.
- User-interface details for explaining and confirming operations.

These details require focused evaluation before implementation.

## Verification implications

Future implementation should verify:

- Branching requires explicit authorization and confirmation.
- Branching does not mutate the source instance.
- A branch receives a distinct identity and evolves independently.
- Branch clocks and time-dependent state follow the defined initialization policy.
- Source and branch lineage remains durable.
- Convergence creates a new instance rather than overwriting either source.
- Both source branches remain historically identifiable after convergence.
- Reconciliation is deterministic where required and rejects or explicitly handles incompatible state.
- Restoration preserves branch and convergence history.
- Zone Assignment does not silently branch, merge, or mutate instance state.
- Persistence failures do not expose partially created or reconciled authoritative instances.

Tests must reflect the eventual approved state and lifecycle contracts; this ADR does not imply that branch, convergence, or restoration operations exist today.

## Scope and implementation status

This ADR records approved architectural direction from Iteration 5.9.

It does not claim that Environmental Instance branching, state convergence, restoration, lineage persistence, or associated lifecycle operations have been implemented.
