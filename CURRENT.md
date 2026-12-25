# Current Iteration

## Project

The Sanctuary — Atmosphere & Immersion Engine Studio

## Current milestone

Milestone 5 — Environmental Simulation and Clock Refinement

Authoritative scope: `docs/IMPLEMENTATION_ROADMAP.md`

## Current iteration

**Iteration 5.11 — Evaluate Simulation Workload and Level-of-Detail Policies**

**Status:** Architectural evaluation and documentation review completed; quality gates passed

### Objective

Establish the architectural direction for allocating computational resources across Environmental Instances and simulation processes, adapting simulation fidelity according to environmental relevance and demand, and preserving authoritative simulation correctness under changing workload and capacity conditions.

### Architectural context

Environmental Instances own authoritative environmental state and independent simulated clocks. Simulation remains independent of presentation clients and rendering activity.

The architecture includes time-stepped processes, discrete occurrences, simulated-time scheduling, probabilistic behavior, external stimuli, process dependencies, historical outcome preservation, and explicit instance branching and convergence.

Workload management must coordinate these capabilities without changing the meaning of authoritative simulated time, weakening process correctness, or silently discarding meaningful environmental outcomes.

### Decisions established

- Simulation workload and presentation rendering are independent responsibilities. Display activity alone does not determine authoritative simulation priority or fidelity.
- Simulation fidelity is adaptive at the process/workload level and may independently adjust evaluation frequency, model complexity, and spatial granularity.
- Fidelity transitions preserve continuity and meaningful authoritative outcomes. Process semantics determine which approximations and deferrals are safe.
- Computational demand, environmental priority, and processing progress are distinct measurements.
- Workload allocation is hierarchical: global, Environmental Instance, and process/work-item levels.
- Capacity is dynamically shared with bounded instance commitments and logical reserved, flexible, and emergency budgets.
- Operating conditions distinguish normal, constrained, and overloaded operation. Overload is explicit and observable.
- Admission control is separate from runtime workload management and uses predictive estimates and provisional resource reservations.
- Responsiveness is adaptive across immediate/correctness-sensitive, urgent/time-sensitive, adaptive/relevance-driven, and background/refinement classes.
- Process semantics establish hard temporal constraints, maximum acceptable delays, and permitted approximation behavior.
- Scheduling uses deterministic tie-breaking, consequence-aware escalation, bounded priority aging, and dynamic weighted fairness across eligible instances.
- Logical minimum-service opportunities protect eligible lower-priority instances without permanently reserving unused capacity.
- Compatible work may be batched opportunistically and large work may be subdivided when process semantics permit.
- Independent work units retain independent failure boundaries and atomic authoritative commit boundaries, including required historical outcome records.
- Cancellation, supersession, and backpressure are governed by process semantics.
- Backpressure operates globally, per instance, and per process, with bounded dependency-aware propagation.
- Backlog states distinguish ready, dependency-blocked, deferred, and recovery-required work. Backlog pressure is multidimensional and consequence-aware.
- Cross-process consistency supports strict synchronization, bounded staleness, eventual convergence, and deferred execution according to consumer requirements.
- Recovery distinguishes mandatory authoritative continuity from optional fidelity restoration.
- Workload health and allocation decisions are observable and explainable globally, per instance, and per process.
- Workload policies are versioned and apply prospectively. Existing instances retain their assigned policy version until an explicit controlled transition.
- Equivalent authoritative conditions and meaningful inputs should produce equivalent authoritative outcomes where process semantics permit order-independent execution.
- Performance regression testing and dedicated capacity/scalability testing inform ongoing implementation and architectural decisions.

### Explicit non-goals

- Workload manager, scheduler, process-manager, or fidelity-controller implementation.
- Exact process registration, execution, and lifecycle contracts.
- Exact fidelity thresholds, evaluation intervals, scheduling algorithms, numerical priority weights, and resource-budget values.
- Admission prediction and provisional reservation implementation.
- Queue, batch, subdivision, and transaction implementation.
- Backpressure propagation implementation.
- Workload telemetry and operational interfaces.
- Performance benchmark suites, hardware targets, and numerical acceptance thresholds.
- Administrator/parent profiles, authentication, authorization, PIN protection, and user-facing operational permissions.
- Changes to product requirement statuses.

### Definition of done

- ADR-0008 records the approved simulation workload and adaptive fidelity architecture.
- Technical Reference §7.5 describes the approved workload, fidelity, scheduling, resource, dependency, recovery, and performance-validation policies.
- Technical Reference decision register includes DEC-030.
- The implementation roadmap records the future administrator/parent authorization work without expanding Iteration 5.11 scope.
- The Task Board records Iteration 5.11 as evaluated and preserves simulation-history implementation as the next task.
- Progress records the evaluation and its deferred implementation work.
- SIM-012 remains Planned because this iteration evaluates architecture rather than implementing or verifying workload management.

### Working rule

This iteration establishes architectural direction only. Do not introduce a workload manager, scheduler, process framework, fidelity controller, admission system, telemetry implementation, or performance benchmark infrastructure while recording these decisions.

Simulation-history implementation remains a separate task and must not be folded into Iteration 5.11.
