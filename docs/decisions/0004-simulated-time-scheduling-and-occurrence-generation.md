# ADR-0004: Simulated-Time Scheduling and Occurrence Generation

- **Status:** Accepted
- **Date:** 2026-12-21
- **Decision scope:** Milestone 5 — Environmental Simulation and Clock Refinement
- **Related requirements:** SIM-009, SIM-010, CLK-001 through CLK-010

## Context

Environmental Instances maintain independent simulated clocks. Their simulated time advances according to persisted time-rate and pause configuration, including recovery across server downtime.

The simulation already distinguishes discrete environmental occurrences from ongoing environmental processes. An occurrence records that something happened at a particular point on an instance's simulated timeline; it does not own the evolving behavior of the associated phenomenon.

Future environmental behavior requires mechanisms for time-based scheduling and probabilistic occurrence generation. These mechanisms must respect instance clock semantics, support recovery, preserve reproducibility where required, and remain independent of rendering and presentation.

Iteration 5.8 evaluated the architectural requirements and responsibilities for these mechanisms. It did not implement a scheduler or probabilistic simulation engine.

## Decisions

### 1. Simulated time is the authoritative scheduling domain

Scheduled environmental behavior is evaluated against the simulated-time coordinate of its owning Environmental Instance.

Real-world time determines how quickly simulated time advances. It does not independently determine when an instance-owned schedule becomes due.

Consequences:

- Pausing an instance pauses the progression of its schedules.
- Accelerating an instance causes its schedules to become due sooner in real time.
- Changing an instance's time rate does not change existing simulated-time due coordinates.
- Server downtime does not change the meaning of a schedule.
- Each Environmental Instance has independent scheduling progression.
- Retired instances do not continue normal schedule execution.

### 2. Schedule definitions and occurrences are distinct

A schedule defines when or under what time-based rule an environmental behavior may occur.

An occurrence records an individual event produced by that schedule.

A one-time schedule produces at most one occurrence. A future recurring schedule may produce multiple occurrences.

Each occurrence must have an independent identity, a simulated-time coordinate, and a reference to its originating schedule.

The architecture must not assume that every occurrence of a recurring schedule can be predicted in advance. Recurrence may be deterministic or may permit variable occurrence times.

The initial scheduling implementation should support one-time schedules as a proof of concept. Its contracts should preserve a path toward recurrence without implementing recurrence prematurely.

### 3. Scheduling evaluation uses explicit advancement intervals

For an advancement from simulated time `t0` to `t1`, scheduled occurrences are evaluated over:

`(t0, t1]`

The starting coordinate is excluded and the ending coordinate is included.

When multiple occurrences become due during an advancement:

1. Identify all eligible occurrences within the interval.
2. Order them by scheduled simulated-time coordinate.
3. Resolve equal-time ordering using stable identity-based ordering.
4. Prevent duplicate occurrence processing, with the specific execution and persistence mechanisms established during implementation.

Evaluation results must not depend on database retrieval order or incidental application iteration order.

### 4. Missed occurrences require behavior-specific policies

Missed-occurrence handling must be selected according to the semantics of the behavior.

The architecture recognizes three policy categories:

- **Replay:** Process every missed occurrence.
- **Coalesce:** Combine missed occurrences into an appropriate consolidated update.
- **Skip:** Discard occurrences that are no longer relevant.

No universal catch-up policy is appropriate for every environmental behavior.

The policy belongs to the behavior rather than the instance clock.

The architecture must distinguish an occurrence becoming due from its effects being successfully applied. Execution and persistence must support safe recovery and duplicate prevention.

The exact transactional and idempotency mechanisms remain implementation decisions.

### 5. Probabilistic simulation is separate from scheduling

Probabilistic environmental behavior is a distinct simulation mechanism, not a type of recurring schedule.

Scheduling and probabilistic simulation may both produce environmental occurrences and may share appropriate occurrence contracts and downstream processing semantics.

Probabilistic processes evaluate eligible behavior using probability-based mechanisms rather than relying on scheduled due-time rules.

### 6. Future probabilistic simulation must preserve flexibility

Future probabilistic simulation design should evaluate support for both:

- Individual occurrence probabilities or rates.
- Relative weighted selection among eligible behaviors, with optional activity budgets to influence occurrence density.

Selection weights and activity costs represent different concepts and should not be assumed to be interchangeable.

The architecture should permit environmental conditions to influence behavior eligibility and likelihood.

Deterministic random derivation should be considered where reproducibility is required for testing, recovery, or continuity. Candidate approaches include hash-based derivation and canonical simulation windows.

Randomness must not depend unintentionally on incidental evaluation frequency or arbitrary advancement interval boundaries.

These are future design considerations, not implementation commitments. Their algorithms, contracts, and policies must be evaluated and decided when probabilistic simulation is scheduled for implementation.

### 7. Architectural responsibilities remain separated

The following responsibilities should remain distinct:

- Environment Definitions describe reusable environmental configuration and rules.
- Environmental Instances own runtime environmental state, simulated clocks, and instance-specific schedule state.
- Scheduling evaluation identifies scheduled occurrences that become due.
- Probabilistic simulation independently evaluates chance-based environmental behavior.
- Simulation core provides deterministic domain calculations and contracts without persistence, server timer, or presentation dependencies.
- Application orchestration coordinates advancement, evaluation, execution, and persistence.

The InstanceManager must not become a general-purpose simulation engine.

Neither scheduling nor probabilistic simulation owns rendering or presentation behavior.

## Consequences

### Positive

- Scheduling follows established instance clock semantics.
- Pausing, acceleration, and downtime recovery have coherent scheduling meaning.
- One-time scheduling can be implemented without preventing future recurrence.
- Occurrence identity and history remain separate from schedule definitions.
- Different environmental behaviors can use appropriate recovery policies.
- Probabilistic behavior can evolve independently without overloading the scheduling model.
- Simulation responsibilities remain modular and testable.

### Trade-offs and unresolved implementation details

The decisions do not establish:

- A scheduler implementation or execution loop.
- A recurring-rule schema or recurrence algorithm.
- A schedule persistence schema or migration.
- A universal execution transaction model.
- Exact replay, coalescing, or skip algorithms for individual behaviors.
- A probabilistic random-number algorithm.
- A universal activity-budget model.
- A canonical probabilistic evaluation-window size.
- A general simulation orchestration framework.

These decisions require further evaluation when their respective implementation work is scheduled.

## Verification implications

Future scheduling implementation should test:

- Inclusive ending and exclusive starting time boundaries.
- Chronological ordering and stable equal-time ordering.
- Independence from database retrieval order.
- Pause, acceleration, and rate-change semantics.
- Downtime recovery and missed-occurrence policies.
- Duplicate-execution prevention.
- Persistence and execution-state consistency.
- One-time schedule identity and occurrence relationships.
- Architectural compatibility with future recurring schedules.

Probabilistic simulation should separately verify its probability model, weighted selection, optional activity budgets, and reproducibility properties when that work is undertaken.

Tests must verify implemented behavior and real contract properties; they must not imply that deferred capabilities already exist.

## Scope and implementation status

This ADR records approved architectural direction from Iteration 5.8.

It does not claim that scheduling, recurrence, probabilistic simulation, or their persistence and orchestration mechanisms have been implemented.
