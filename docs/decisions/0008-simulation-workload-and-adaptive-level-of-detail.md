# ADR-0008: Simulation Workload and Adaptive Level of Detail

- **Status:** Accepted
- **Date:** 2026-12-24
- **Decision scope:** Milestone 5 — Environmental Simulation and Clock Refinement
- **Related requirements:** SIM-001 through SIM-012, CLK-001 through CLK-010

## Context

Environmental Instances evolve independently of presentation clients and maintain authoritative environmental state on independent simulated timelines. The simulation architecture includes time-stepped processes, discrete occurrences, simulated-time scheduling, probabilistic behavior, external stimuli, environmental dependencies, and historical outcome preservation.

The simulation must support multiple active instances and processes without allowing one workload to monopolize shared resources. It must also preserve environmental continuity and authoritative correctness when available computational capacity is constrained.

The existing architecture establishes that simulation and presentation are separate responsibilities, but does not define how simulation workload is measured, prioritized, bounded, or distributed. It also identifies levels of simulation detail as a requirement without defining how fidelity changes are selected or how continuity is preserved across those changes.

Iteration 5.11 evaluated simulation workload management and adaptive fidelity. The evaluation establishes the architectural policies and boundaries recorded in this decision. It does not implement a workload manager, scheduler, process framework, fidelity controller, or performance-testing infrastructure.

## Decision

The Sanctuary will use a **hierarchical, dynamically allocated simulation workload-management architecture with adaptive process-level fidelity**.

Workload allocation, simulation fidelity, authoritative simulated-time progression, and presentation quality are separate concerns. The architecture must preserve authoritative environmental meaning when workload is deferred, approximated, or processed under constrained resources.

### 1. Simulation workload and presentation are independent

Simulation workload management determines how computational resources are allocated to authoritative environmental processes and their supporting operations.

Presentation systems independently determine rendering quality, visual detail, frame rate, audio quality, and other presentation characteristics.

Merely displaying an Environmental Instance or connecting a presentation client must not independently increase its authoritative simulation priority or fidelity.

Presentation activity may inform simulation relevance only when it represents a genuine environmental interaction, observation, or change in environmental relevance. For example, a user approaching wildlife may make nearby wildlife behavior more relevant. A display merely showing that wildlife does not.

Rendering quality and simulation detail must never be treated as interchangeable levels of detail.

### 2. Adaptive process-level fidelity

Simulation fidelity is assigned at the process or workload level rather than exclusively by Environmental Instance or broad subsystem category.

Individual processes may change their level of detail as environmental conditions, relevance, activity, and resource constraints change. A process is not permanently assigned to one fidelity level.

Fidelity may be adjusted independently across three dimensions:

- **Evaluation frequency:** How often the process evaluates or advances its state.
- **Model complexity:** The complexity and computational detail of the model used.
- **Spatial granularity:** The geographic or environmental resolution at which the process operates.

These dimensions need not change together. A process may retain a detailed model while evaluating it less frequently, or use a broad spatial representation while maintaining a relatively frequent evaluation cadence.

Increasing fidelity refines existing authoritative state rather than restarting the process or creating unrelated state.

Reducing fidelity consolidates or approximates state without silently discarding meaningful environmental outcomes, consequences, or required historical information. Transient internal calculations need not be preserved individually. Historical recording remains process-aware and preserves meaningful transitions and outcomes rather than every numerical update.

The process defines which approximations, aggregation, reduced evaluation frequency, and deferred execution are semantically safe. High computational cost or low scheduling priority does not, by itself, establish permission to approximate a process.

Presentation-level effects are not a simulation fidelity level.

### 3. Workload relevance and allocation hierarchy

Simulation capacity is shared dynamically across active instances and processes. It is not divided into permanently fixed per-instance quotas.

Allocation follows three levels:

1. **Global:** Coordinates available capacity, admission, operating condition, and allocation among active Environmental Instances.
2. **Environmental Instance:** Organizes and bounds its own simulation processes and work items.
3. **Process/work item:** Determines the execution, fidelity, dependency, and timing requirements of individual work.

The global manager enforces resource boundaries and allocates capacity. Instance-level managers organize their own work within those boundaries. Instance autonomy must remain bounded; no instance may claim unbounded resources or compromise global coordination.

Workload priority and resource consumption are distinct measurements.

Allocation may consider:

- Environmental significance and relevance.
- Current process activity.
- Temporal urgency and acceptable processing delay.
- Accumulated waiting time and consequential backlog.
- Dependency relationships and environmental coupling.
- Approximation error and the consequences of further delay.
- Recovery and reconstruction requirements.
- Computational demand and resource cost.
- Resource efficiency and safe batching opportunities.

Computational cost informs allocation but must not automatically diminish environmental importance. Expensive work is not necessarily unimportant, and inexpensive work is not necessarily safe to defer.

The architecture distinguishes computational demand, environmental priority, and processing progress. These measurements must not be collapsed into a single interpretation of workload health.

### 4. Capacity budgets and operating conditions

The global workload manager uses three logical capacity categories:

- **Reserved capacity:** Supports predictable and essential simulation obligations.
- **Flexible capacity:** Supports dynamically prioritized work and changing environmental demand.
- **Emergency capacity:** Supports critical transitions, correctness-sensitive work, and recovery operations that cannot safely wait.

These are logical resource budgets, not dedicated hardware partitions. Unused reserved capacity should be available for other useful work when it can be reclaimed safely. Emergency capacity has explicit eligibility rules and must not become a routine source of capacity for ordinary workloads.

Repeated emergency-capacity use for routine work indicates an underlying capacity, workload-model, or scheduling problem.

The system recognizes three operating conditions:

**Normal**

Available capacity can service required work within its applicable constraints.

**Constrained**

Demand exceeds ordinary available capacity. The system uses permitted fidelity reductions, prioritization, safe deferral, batching, generation control, and resource reallocation.

**Overloaded**

Permitted adaptations cannot maintain required behavior or guarantees. Overload is an explicit, observable operational condition rather than a hidden global slowdown.

Workload health is determined by simulation correctness, outstanding obligations, backlog, missed guarantees, degradation, and recovery state. CPU utilization alone does not define the operating condition.

Overload response must protect mandatory authoritative work, preserve outstanding obligations, restrict discretionary admissions and generation, expose unmet guarantees, and escalate for operational intervention when required behavior cannot be maintained.

Existing instances must not be silently suspended, retired, or deprived of authoritative continuity merely because the system is constrained or overloaded.

Recovery is staged:

1. Restore critical authoritative work and required dependencies.
2. Reduce consequential backlogs.
3. Restore optional simulation detail gradually.
4. Rebalance allocations.
5. Confirm stable operation before normal capacity assumptions resume.

Recovery itself consumes resources and must be interruptible. If pressure returns, optional restoration may slow or pause without losing its progress.

### 5. Admission control and resource commitments

Admission control is distinct from runtime workload management but coordinated with it.

Admission control determines whether a new instance or workload commitment can be accepted safely. Runtime management services existing obligations and reports current demand, availability, backlog, operating condition, and workload projections.

Admission decisions may:

- Accept the requested workload.
- Accept it with explicit constraints.
- Defer acceptance.
- Reject it with an explicit reason.

Admission considers expected resource demand and existing obligations, not utilization alone.

Predictive estimates combine declared resource requirements, historical measurements, and uncertainty margins. Admission must not rely solely on optimistic estimates. Runtime measurements validate estimates and trigger reassessment when actual demand materially differs from projections.

Prediction error is not itself a simulation failure. Estimates should be calibrated to avoid both unsafe overcommitment and excessive rejection of work that could reasonably be supported.

Concurrent admission requests use provisional resource reservations:

1. Evaluate the request against current obligations and other reservations.
2. Establish a provisional reservation visible to concurrent admission decisions.
3. Finalize the reservation as a commitment or release it.
4. Expire or cancel abandoned reservations under explicit rules.

Reservation accounting must be atomic with respect to competing admission decisions, bounded by global and per-instance limits, and protected against leaked or indefinitely held reservations.

Existing instances are not automatically suspended or retired when new admission is restricted.

An active instance may request additional resources as relevance changes or release resources when demand decreases. Changes to commitments are coordinated with global allocation and future admission decisions. A resource commitment defines an allocation boundary; it does not guarantee immediate execution of every eligible work item.

### 6. Responsiveness, deadlines, and scheduling

Scheduling responsiveness is adaptive and consequence-aware. A single universal scheduling interval is not appropriate for all work.

The architecture recognizes four broad responsiveness classes:

1. **Immediate / correctness-sensitive:** Work that must be recognized and serviced according to strict correctness, temporal, or dependency constraints.
2. **Urgent / time-sensitive:** Work that can tolerate limited delay, but whose consequences increase meaningfully if deferred.
3. **Adaptive / relevance-driven:** Work whose urgency changes with environmental relevance, process activity, dependencies, and accumulated delay.
4. **Background / refinement:** Work that can be deferred, batched, or processed opportunistically without compromising authoritative continuity.

These classes describe current responsiveness, not immutable process categories. Work types establish stable semantic constraints and allowable timing or approximation behavior. Runtime conditions determine the current responsiveness class within those constraints.

Responsiveness changes may escalate when environmental consequences or accumulated delay increase. De-escalation is permitted only when correctness and outstanding obligations remain protected.

Timing requirements are process-semantic:

- **Hard temporal constraints** define boundaries that must be respected to preserve correctness. Missing a boundary is an operational failure, not permission to skip the work.
- **Maximum acceptable delays** define the longest permissible deferral. Priority increases as the limit approaches.
- **Relative priority** governs work without a fixed completion deadline.

Not every work item requires an explicit deadline. Work in the same responsiveness class may have different timing requirements.

Recognizing urgent work does not guarantee immediate execution. The scheduler must preserve its precedence, ordering, and obligations while respecting resource availability and dependencies.

Scheduling latency requirements differ by work class and consequence. Exact numerical thresholds remain implementation and operational tuning decisions.

#### Priority and deterministic tie-breaking

Urgency is established using semantic constraints, temporal requirements, environmental consequences, dependency impact, and accumulated delay.

When work has equivalent precedence, scheduling uses deterministic tie-breaking informed by:

1. Stronger correctness or temporal guarantees.
2. Greater consequences of further delay.
3. Greater impact on dependent work.
4. Longer accumulated waiting time.
5. Greater environmental relevance.
6. Safe execution efficiency, including compatible batching opportunities.
7. Stable work identity as the final tie-breaker.

Hard constraints establish precedence and cannot be overridden by ordinary tie-breaking factors.

Priority aging operates within equal-precedence groups. Accumulated waiting time gradually improves a work item's position among equivalent work without allowing it to cross hard correctness or urgency boundaries.

Aging is bounded, survives transitions between backlog states and safe retries, and does not reset merely because work is requeued. Completed, cancelled, or legitimately superseded work stops accumulating priority.

### 7. Hierarchical fairness and scheduling overhead

The global scheduler uses dynamic weighted fairness across eligible Environmental Instances.

Weights reflect current environmental relevance, outstanding obligations, process activity, urgency, and accumulated delay. They are not permanent entitlements or fixed capacity quotas.

Eligible lower-priority instances receive logical minimum-service opportunities to prevent indefinite starvation. Unused opportunities are available to other work; they do not reserve permanently idle hardware capacity.

Fairness applies to work that can make progress. Dependency-blocked instances do not consume service opportunities that cannot help them advance.

Critical correctness-sensitive work may receive disproportionate resources when required.

Under constrained and overloaded conditions, ordinary service guarantees become operationally conditional. Any unmet guarantees must be observable, with their duration and reasons. Correctness and mandatory obligations retain precedence.

Scheduling decisions and execution scheduling may operate at different frequencies. Reassessment is triggered by meaningful workload changes and bounded periodic evaluation rather than continuous fine-grained inspection of every process.

Management overhead is itself a bounded resource. The system should monitor coordination cost, scheduling decision cost, allocation-change frequency, reassessment frequency, allocation efficiency, and reallocation effectiveness. These measurements initially support diagnosis and operational tuning; not all are allocation inputs.

### 8. Batching, subdivision, and independent completion

Compatible work may be grouped into shared execution batches when doing so improves resource efficiency.

Batching is opportunistic, not mandatory. It must not delay urgent work merely to fill a batch.

Batching must preserve:

- Environmental Instance isolation and independent authoritative ownership.
- Simulated-time ordering and required causal relationships.
- Prerequisite and synchronization constraints.
- Per-request failure boundaries.
- Independent authoritative commit boundaries.

A failure affecting one request must not automatically fail unrelated requests in the same batch. Shared infrastructure failures may affect multiple requests only to the extent that their actual failure scope warrants it.

Successful work items retain their committed results when another batch member fails. Failed work remains identifiable and recoverable.

Large workloads may be subdivided into smaller execution units when their process semantics permit independent progress. Subdivision must preserve consistency, causal relationships, and authoritative state transitions. Operations requiring atomic execution remain indivisible.

Each independently completed work unit has its own atomic authoritative commit boundary, including its required historical outcome records. A successful commit remains valid independently of unrelated batch failures. A failed commit must not publish partially persisted authoritative state or an incomplete history record.

Retries must not duplicate authoritative effects. Execution and commit failure are distinct: successful calculations do not constitute successful completion when the required authoritative commit fails.

Batch formation has bounded waiting periods and size limits. Low-volume work must not remain indefinitely unprocessed while waiting for compatible work.

### 9. Cancellation, supersession, and backlog management

Work lifecycle semantics distinguish:

- **Cancellable work:** May be abandoned without losing authoritative state, required history, or an outstanding obligation.
- **Supersedable work:** May be replaced by newer work only when the replacement preserves the older work's required outcomes, dependencies, and guarantees.
- **Non-cancellable work:** Must be completed or explicitly recovered to preserve authoritative continuity, occurrence handling, causal relationships, or persistence obligations.

Cancellation and supersession are governed by process semantics, not generic scheduler discretion.

Cancellation has an explicit reason and observable result. In-progress work reaches a safe cancellation boundary. Supersession preserves traceability between the original and replacement work. Already committed authoritative effects cannot be erased through cancellation.

Outstanding work is represented in distinct backlog states:

1. **Ready:** Eligible for execution but waiting for resources.
2. **Dependency-blocked:** Waiting for prerequisite or synchronization work.
3. **Deferred:** Intentionally postponed by scheduling or capacity policy.
4. **Recovery-required:** Interrupted or failed work requiring retry, reconciliation, or explicit recovery.

Transitions between these states preserve original due coordinates, accumulated waiting time, causal context, and outstanding obligations. Recovery-required work does not automatically become ready merely because resources become available; its recovery conditions must first be satisfied.

Backlog limits are multidimensional. They account for outstanding item count, estimated computational demand, resource consumption, age and accumulated delay, dependency pressure, persistence and recovery obligations, and expected incoming work.

A capacity warning is distinct from a hard acceptance boundary. Reaching a threshold does not automatically discard work. The system first considers safe deferral, generation control, reallocation, batching, and admission restrictions.

Backlog escalation is consequence-aware rather than purely age-based. Work becomes more urgent as acceptable delays approach, environmental consequences increase, critical dependencies are delayed, or starvation risk grows.

Escalation is bounded and stable. Aging must not cause every item to become equally urgent, and de-escalation is allowed when consequences improve.

### 10. Backpressure and dependency coordination

Backpressure operates at three levels:

- **Global:** Regulates aggregate workload generation and new workload admission.
- **Instance:** Prevents one instance from accumulating unbounded work or monopolizing shared capacity.
- **Process:** Regulates work generation by individual processes that cannot be serviced at their incoming rate.

Generation control and acceptance control are separate responsibilities.

Generation control influences how much new optional or deferrable work a process produces. Acceptance control determines whether submitted work is accepted immediately, deferred, or rejected under explicit semantic rules.

Mandatory occurrences and authoritative obligations must remain represented even when execution is delayed. Backpressure must not silently suppress required outcomes.

Backpressure may propagate upstream through known process dependencies when downstream capacity constraints can safely influence upstream work generation. Propagation is bounded, observable, and cycle-aware. It must not create circular waiting or allow lower-priority consumers to indefinitely prevent prerequisite work needed to resolve the pressure.

Backpressure does not remove or rewrite already accepted obligations.

### 11. Dependencies and cross-process consistency

Process dependencies distinguish:

- **Prerequisite:** Upstream work must complete before the dependent work can proceed.
- **Synchronization:** Processes require a consistent state or simulated-time boundary.
- **Informational:** A consumer may proceed using an older representation that remains valid for its purpose.

The consuming process defines the acceptable validity or staleness of information. A broad wildlife population estimate may tolerate an older weather representation; an immediate response to a local storm may require fresher state.

The architecture recognizes four consistency modes:

1. **Strict synchronization:** Processes use a consistent state boundary before proceeding.
2. **Bounded staleness:** Consumers may use older state within explicit age or validity limits.
3. **Eventual convergence:** Temporary differences are permitted when the process semantics define an acceptable convergence path and the resulting state remains valid.
4. **Deferred execution:** Work waits when no permitted consistency mode can safely satisfy its requirements.

Consistency requirements belong to the consuming process. The scheduler may coordinate execution but cannot weaken those requirements to improve throughput.

### 12. Instance lifecycle, isolation, and recovery

Creation, reactivation, restoration, branching, and retirement are distinct workload categories with explicit accounting and prioritization.

Initialization and restoration must not monopolize shared capacity or prevent existing instances from meeting mandatory obligations.

Branching must not duplicate scheduling ownership or allow source and branch work to mutate one another's authoritative state. Retirement releases runtime resources while preserving required persistence and history obligations.

Scheduling state, resource bounds, and failure containment are maintained independently per instance. A large workload or failure in one instance must not unnecessarily compromise unrelated instances or exhaust global coordination resources.

The global manager may redistribute capacity when an instance becomes quieter, constrained, overloaded, or recovery-complete. Redistribution must preserve outstanding commitments and per-instance bounds.

Authoritative simulation recovery is distinct from optional fidelity restoration. Required environmental state, occurrences, continuity, dependencies, and history are protected according to correctness and environmental consequence. Optional detail restoration may be deferred according to current resource demand and relevance.

### 13. Observability and operational intervention

Workload health is observable at three levels:

- **Global:** Capacity, operating condition, admission, allocation balance, aggregate backlogs, and system-wide degradation.
- **Environmental Instance:** Resource commitments, process activity, fidelity, outstanding obligations, dependencies, and instance-specific degradation.
- **Process/work item:** Execution state, urgency, scheduling history, dependencies, deferral, cancellation, failure, and recovery status.

Significant degradation, missed guarantees, persistent backlogs, emergency-capacity use, and recovery conditions must be observable.

Allocation and scheduling decisions must be explainable. Diagnostics should identify why work was prioritized, deferred, approximated, batched, cancelled, superseded, or rejected and which constraints influenced the decision.

Operational intervention may influence permitted workload allocation, optional refinement, and admission behavior. Interventions have explicit scope and effects, and temporary overrides have a reason, defined duration, and expiration behavior. They must not silently become permanent policy changes.

Operational intervention cannot bypass mandatory correctness, authoritative continuity, instance isolation, or persistence and history guarantees.

The user-facing administrator/parent profiles, authentication, authorization, and additional authorization mechanisms for sensitive operations are outside this decision's scope and remain future product and access-control design work.

### 14. Workload policy configuration and evolution

Workload policies use versioned configurations.

Global defaults establish baseline policy for new instances. Instance-specific variations are permitted where justified and remain subject to protected architectural invariants.

Policy changes apply prospectively by default. Existing instances retain their assigned policy version until an explicit, controlled transition occurs.

A policy transition defines its effects on existing instances, outstanding work, resource commitments, and recovery operations. Work already accepted retains its required obligations and receives an explicit transition treatment.

Policy changes must not retroactively alter the meaning of previous simulated events, authoritative outcomes, or historical records. Historical workload decisions remain traceable to the applicable policy version.

### 15. Authoritative determinism and diagnostic reproducibility

Equivalent authoritative initial state, meaningful inputs, applicable policy versions, and simulated-time progression should produce equivalent authoritative outcomes wherever the underlying process semantics permit order-independent execution.

Incidental execution order, batching, and parallel scheduling must not change authoritative meaning when required causal relationships and synchronization boundaries are preserved.

The architecture does not require identical intermediate calculations, hardware execution paths, internal scheduling sequences, or every transient numerical update.

Diagnostic information must be sufficient to investigate divergent outcomes. Relevant information includes meaningful inputs, policy versions, required synchronization boundaries, material scheduling decisions, and committed outcomes.

This is a requirement for reproducible authoritative semantics, not deterministic replay of all internal execution.

### 16. Performance validation

Performance validation is a continuous engineering responsibility and an input to architectural decisions.

Two complementary forms of testing are required:

**Continuous performance regression testing**

Repeatable component and integration benchmarks run throughout development to detect regressions in execution cost, scheduling latency, throughput, persistence, coordination overhead, and resource consumption.

**Dedicated capacity and scalability testing**

Larger experiments at architectural milestones evaluate realistic hardware constraints, supported workload distributions, instance scaling, bottlenecks, overload behavior, and recovery capacity.

Representative scenarios include many quiet instances, fewer highly active instances, mixed process activity, accelerated simulated clocks, large backlogs, dependency blocking, concurrent lifecycle operations, partial batch failures, sustained constrained operation, overload, and staged recovery.

Performance measurements include execution latency and throughput, CPU and memory consumption, persistence and storage costs, backlog age, missed guarantees, fidelity degradation, scheduling and coordination overhead, and scaling behavior.

Benchmarks use reproducible initial states, fixed simulated timestamps, deterministic workload inputs where appropriate, documented hardware specifications, and repeatable execution conditions.

Measured results inform resource budgets, admission control, workload allocation, fidelity policy, and infrastructure decisions. Performance results must not be used to justify silent changes to authoritative simulation semantics.

Performance degradation is distinct from simulation correctness degradation. When hardware cannot sustain a workload, the system must expose constrained or overloaded operation rather than silently produce incorrect environmental outcomes.

Exact hardware targets, benchmark thresholds, performance budgets, scheduling algorithms, scoring weights, and operational tuning values remain future implementation and measurement decisions.

## Consequences

This decision establishes a coherent workload-management architecture while leaving implementation choices open where measurement and process-specific semantics are required.

It provides:

- Adaptive simulation fidelity independent of presentation quality.
- Shared, bounded, hierarchical resource allocation.
- Explicit admission, scheduling, backlog, and backpressure responsibilities.
- Process-semantic timing, consistency, and approximation constraints.
- Opportunistic batching and subdivision with independent failure and commit boundaries.
- Observable constrained and overloaded operation.
- Fairness and starvation protection across instances and work items.
- Versioned workload policies and reproducible authoritative outcomes.
- Continuous performance regression testing and dedicated capacity evaluation.

The architecture does not prescribe a universal numerical priority score, fixed scheduling interval, fixed fidelity threshold, exact hardware capacity, or final scheduling algorithm.

## Explicitly deferred

- Workload manager, scheduler, and process-manager implementation.
- Exact process registration, execution, and lifecycle contracts.
- Exact fidelity levels, thresholds, transition algorithms, and per-process policies.
- Numerical urgency scores, weights, aging rates, and tie-breaking implementation.
- Scheduling intervals, maximum acceptable delays, and hard timing thresholds.
- Resource-budget values, global and per-instance limits, and emergency eligibility details.
- Admission prediction algorithms and provisional reservation implementation.
- Queue data structures, batch execution engine, subdivision algorithms, and transaction implementation.
- Backpressure propagation algorithms and cycle-handling implementation.
- Exact consistency metadata and synchronization implementation.
- Workload telemetry, diagnostics, and operational interface implementation.
- Performance benchmark suites, hardware targets, regression thresholds, and capacity limits.
- Administrator/parent profiles, authentication, authorization, PIN protection, and user-facing operational permissions.

This iteration establishes architectural direction only. It does not implement or verify SIM-012 or any other simulation workload capability.
