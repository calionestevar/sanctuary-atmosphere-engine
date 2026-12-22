# ADR-0005: Probabilistic Environmental Behavior and External Influence

- **Status:** Accepted
- **Date:** 2026-12-21
- **Decision scope:** Milestone 5 — Environmental Simulation and Clock Refinement
- **Related requirements:** SIM-009, SIM-010, CTX-006, CTX-007, CTX-008, CTX-009

## Context

The Atmosphere Engine must support environmental behavior that develops autonomously, responds to environmental conditions, and can also react to intentional external stimuli.

Relevant behavior includes wildlife activity, weather transitions, environmental discoveries, and uncommon or rare events. These behaviors may be influenced by simulated environmental conditions, external observations, configured user policies, and events originating outside the simulation.

The architecture already distinguishes:

- Environmental occurrences from ongoing simulation processes.
- Scheduled behavior from probabilistic simulation.
- External observations from interpreted context.
- Interpreted context from authoritative simulated environmental state.
- Environmental simulation from presentation.

The system also supports multiple Zones sharing one Environmental Instance. Consequently, a Zone-specific configuration must not silently produce conflicting modifications to shared authoritative state.

Iteration 5.9 evaluated probabilistic behavior, external influence, context-sensitive occurrence selection, and the relationship between Zone configuration and instance-owned simulation state. This ADR records the resulting architectural direction. It does not implement the mechanisms described.

## Decisions

### 1. Autonomous, scheduled, externally triggered, and context-influenced behavior remain distinct mechanisms

Environmental behavior may arise through several independent mechanisms:

- **Autonomous simulation:** Environmental processes evolve according to their configured rules and current conditions.
- **Scheduled behavior:** Time-based rules determine when behavior becomes due, following ADR-0004.
- **External stimuli:** An input from outside the simulation requests an occurrence or influences future behavior.
- **External environmental context:** Validated observations influence configured simulation processes or environmental variables.

These mechanisms may interact, but they must retain distinct responsibilities.

An external input is not automatically an environmental occurrence. Depending on its configured meaning, it may influence environmental conditions, modify the likelihood of eligible behavior, or request a particular occurrence.

Probabilistic simulation is a distinct mechanism from scheduling. Both may produce occurrences and use suitable shared occurrence contracts, but neither should absorb the responsibilities of the other.

### 2. Probabilistic simulation evaluates eligible environmental behavior

Probabilistic simulation should support environmental behaviors whose occurrence is determined through probability-based evaluation rather than a fixed schedule.

Representative categories include:

- Wildlife calls, movement, and intermittent activity.
- Weather transitions influenced by current environmental conditions.
- Environmental discoveries and uncommon events.

The architecture should accommodate both individual probabilities or rates and relative weighted selection among eligible behaviors.

Environmental conditions may affect whether a behavior is eligible and how likely it is to occur.

Eligibility and selection weight are separate concepts:

- **Eligibility constraints** determine whether a candidate may occur under the current conditions.
- **Selection weights** influence relative selection likelihood among candidates that are eligible.

A high selection weight must not implicitly bypass a hard eligibility constraint.

Ongoing environmental behavior remains the responsibility of the appropriate simulation process. An occurrence records a discrete event; it does not become the container for all subsequent evolving state.

### 3. External stimuli may directly request occurrences or influence probabilistic behavior

The architecture supports both:

- **Direct occurrence requests:** An accepted external stimulus may request a particular occurrence.
- **Probabilistic influence:** An external stimulus may change the likelihood of eligible behavior without guaranteeing that behavior will occur.

These capabilities may be configured independently and may coexist.

For example, an external interaction may directly request a particular rare encounter, while another interaction may temporarily increase the likelihood of wildlife activity.

External stimuli must pass through appropriate validation and authorization boundaries. They must not directly mutate authoritative environmental state or bypass the simulation's ownership and consistency rules.

The exact authentication, authorization, validation, duplicate-handling, priority, and conflict-resolution mechanisms remain implementation decisions.

### 4. External triggers may use context-sensitive occurrence pools

An external stimulus may initiate selection from a configured pool of possible occurrences.

A pool is a selection mechanism, not necessarily a probabilistic simulation process in its own right.

Candidate eligibility and selection may depend on the current environmental conditions, configured rules, and the nature of the initiating stimulus. Pools may contain different categories of occurrences.

A pool's configured behavior may either respect normal environmental constraints or selectively permit designated exceptional behavior. Constraint bypass must be explicit and limited to the configured cases; external triggers do not receive a universal override.

When no candidate is eligible, a pool may use a configured fallback policy:

- **Reject:** Do not generate an occurrence.
- **Defer:** Retain the accepted trigger for later evaluation until it becomes eligible or expires.
- **Fallback:** Select a designated alternative.
- **Override:** Explicitly permit a configured constraint to be bypassed.

The policy belongs to the pool or its configuration rather than being assumed globally.

Acceptance of an external trigger is distinct from successful occurrence generation. A deferred trigger retains its identity and provenance. Retries and repeated delivery must not create duplicate effects.

The exact selection algorithm, pool schema, and deferred-trigger expiration semantics remain open.

### 5. External influences have explicit lifetimes

An external influence may have one of three broad lifetimes:

- **Immediate:** Produces a one-off effect or occurrence request without creating ongoing influence.
- **Temporary:** Remains active for a configured duration measured in simulated time.
- **Persistent:** Remains active until an explicit termination condition or intervention occurs.

Temporary influence duration follows the owning Environmental Instance's simulated-time semantics. Pause and acceleration therefore affect its progression consistently with other instance-owned behavior.

Influences may apply at different scopes, such as an instance, process, or behavior category. Exact scope contracts remain future design work.

### 6. Multiple influences may interact through explicit policies

The architecture should accommodate several interaction policies:

- Independent stacking.
- Combining equivalent or compatible influences.
- Refreshing an existing influence.
- Replacing an existing influence.
- Accumulating input toward a threshold that activates another behavior.
- Explicit conflict handling for incompatible influences.

Influence strength and duration are independent dimensions. A new input may strengthen an influence, extend its duration, do both, or refresh it without changing either dimension.

Configured limits and decay behavior should prevent uncontrolled accumulation.

The exact compatibility rules, caps, thresholds, and conflict-resolution policies remain implementation decisions.

### 7. Ongoing influences decay according to simulated time

Temporary and persistent influences may support gradual decay rather than requiring an abrupt change at expiration.

Decay progresses according to the owning instance's simulated time. Different influence types may use different decay rates or curves.

New inputs may refresh, strengthen, or otherwise modify an influence while it is decaying.

Natural decay is distinct from explicit withdrawal, manual termination, or another configured termination condition. Reaching zero strength is not necessarily equivalent to explicit termination; the influence's lifecycle semantics must define that distinction.

Influence provenance and relevant lifetime state must remain available throughout the influence's lifecycle and survive persistence and restart.

Exact decay curves, algorithms, termination rules, and persistence contracts remain open.

### 8. Environmental context and simulation policy have instance-level ownership

External observations, interpreted environmental context, authoritative simulated state, and presentation remain separate layers.

Validated external context may influence individual simulation variables or processes according to configured policy. It must not automatically overwrite authoritative simulated state.

Zone Presentation may independently choose how to communicate external observations and simulated conditions. Zones may also have presentation-specific context preferences.

However, a Zone cannot independently impose a conflicting simulation policy on an Environmental Instance shared with other Zones.

Instance-affecting simulation policy belongs to the Environmental Instance. A Zone may request a policy change, but the request must be evaluated against the instance's shared ownership and configuration.

If a requested Zone configuration requires independently evolving authoritative environmental state, the system must use explicit Environmental Instance branching as defined by ADR-0006. It must not silently diverge shared state.

External weather-provider acquisition and presentation remain behind integration boundaries and are not implied by this ADR. Provider integration remains deferred to its appropriate milestone.

### 9. Probabilistic and external-influence mechanisms preserve architectural boundaries

The following responsibilities remain distinct:

- Environment Definitions describe reusable environmental rules and configuration.
- Environmental Instances own authoritative runtime state, simulated clocks, and instance-level simulation policy.
- Probabilistic simulation evaluates chance-based environmental behavior.
- Scheduling evaluates scheduled behavior according to ADR-0004.
- External influence handling validates and interprets incoming stimuli and manages their configured influence lifecycle.
- Occurrence selection evaluates candidate eligibility and selection policy.
- Environmental simulation processes own ongoing evolving behavior.
- Application orchestration coordinates evaluation, occurrence handling, persistence, and lifecycle operations.
- Zone Assignment and Zone Presentation do not own shared instance simulation state.

The simulation core must remain independent of provider-specific acquisition, webhooks, external services, and presentation systems.

The InstanceManager must not become a general-purpose simulation engine.

## Consequences

### Positive

- Autonomous behavior, scheduling, external stimuli, and environmental context can interact without being conflated.
- External inputs can support both guaranteed occurrence requests and probabilistic influence.
- Environmental constraints remain meaningful while allowing explicitly configured exceptional behavior.
- Context-sensitive pools support flexible occurrence selection without embedding selection policy into occurrence contracts.
- Influence duration, strength, combination, and decay can be configured independently.
- Shared Environmental Instance state remains authoritative when multiple Zones present it.
- The architecture supports future probabilistic and external-context implementations without requiring external providers to own simulation state.

### Trade-offs and unresolved implementation details

This ADR does not establish:

- A probability or rate algorithm.
- Random-number generation or deterministic random derivation.
- Evaluation-window or interval semantics for probabilistic behavior.
- Activity-budget implementation.
- Pool data structures or selection algorithms.
- External stimulus authentication and authorization contracts.
- Delivery, retry, idempotency, and duplicate-handling mechanisms.
- Influence schemas, scopes, caps, or conflict-resolution algorithms.
- Exact influence decay curves and termination semantics.
- External provider integration.
- Persistence schemas or migrations for influences, triggers, or pools.

These details require focused design and implementation decisions when their respective work is scheduled.

## Verification implications

Future implementation should verify:

- Eligibility constraints remain distinct from selection weights.
- Environmental conditions influence behavior according to configured rules.
- Direct occurrence requests and probabilistic influence have distinct semantics.
- Configured constraint overrides do not become universal bypasses.
- Pool fallback policies behave as configured.
- Deferred triggers preserve identity and provenance and cannot create duplicate effects.
- Influence strength and duration evolve independently where configured.
- Influence decay follows simulated time across pause, acceleration, and restart.
- External observations do not silently overwrite authoritative simulated state.
- Zone-specific presentation choices do not mutate shared instance simulation state.
- External input failures do not corrupt unrelated simulation state.

Tests must verify actual implemented behavior rather than implying that deferred mechanisms already exist.

## Scope and implementation status

This ADR records approved architectural direction from Iteration 5.9.

It does not claim that probabilistic simulation, external stimulus ingestion, occurrence pools, influence lifecycle management, decay, or provider integration have been implemented.
