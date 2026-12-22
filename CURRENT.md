# Current Iteration

## Project

The Sanctuary — Atmosphere & Immersion Engine Studio

## Current milestone

Milestone 5 — Environmental Simulation and Clock Refinement

Authoritative scope: `docs/IMPLEMENTATION_ROADMAP.md`

## Current iteration

**Iteration 5.9 — Evaluate Probabilistic Environmental Behavior and External Influence**

**Status:** Documentation prepared for review

### Objective

Establish the architectural direction for probabilistic environmental behavior, external stimuli, context-sensitive occurrence selection, external influence lifecycles, and Environmental Instance branching and convergence.

The evaluation must preserve the established separation between environmental processes, discrete occurrences, scheduling, external context, authoritative instance state, and presentation.

### Architectural context

Environmental Instances own authoritative environmental state and independent simulated clocks.

Probabilistic simulation is separate from scheduling. Both may produce environmental occurrences, but they retain distinct evaluation responsibilities.

External stimuli may request occurrences directly or influence the likelihood of future behavior. External observations remain distinct from simulated environmental state and must not automatically overwrite it.

Multiple Zones may share an Environmental Instance and therefore share its authoritative simulation state. Zone-specific presentation preferences must not silently create conflicting simulation policies.

Independent environmental state requires explicit Environmental Instance branching. Convergence creates a new instance rather than overwriting either source.

### Decisions established

- Autonomous simulation, scheduled behavior, external stimuli, and external environmental context remain distinct but may interact.
- Probabilistic simulation evaluates eligible environmental behavior and may support individual probabilities or rates and relative weighted selection.
- Environmental eligibility constraints are distinct from selection weights.
- External stimuli may directly request an occurrence or influence probabilistic behavior without guaranteeing an occurrence.
- External stimuli may initiate selection from configurable, context-sensitive occurrence pools.
- Pool behavior may respect environmental constraints or selectively override designated constraints.
- Pools support configurable no-candidate policies: Reject, Defer, Fallback, or Override.
- Acceptance of an external trigger is distinct from successful occurrence generation.
- External influences may be immediate, temporary, or persistent.
- Influence strength and duration are independent dimensions.
- Multiple influences may stack, combine, refresh, replace, accumulate toward thresholds, or require explicit conflict resolution.
- Ongoing influences may decay gradually according to simulated time.
- Zone-specific presentation preferences may differ, but simulation policies affecting authoritative state belong to the Environmental Instance.
- Independent environmental state requires explicit branching and confirmation.
- Branches are independent Environmental Instances with their own clocks and evolving state.
- Branching preserves the source instance as historically identifiable and recoverable.
- Convergence is explicit and creates a new Environmental Instance derived from reconciliation of the source branches.
- Convergence does not overwrite source branches, and restoration does not erase branch history.

The complete decisions are recorded in:

- `docs/decisions/0005-probabilistic-environmental-behavior-and-external-influence.md`
- `docs/decisions/0006-environmental-instance-branching-and-state-convergence.md`

Supporting architectural context is recorded in `docs/TECHNICAL_REFERENCE.md`.

### Explicit non-goals

- Probabilistic simulation implementation.
- Random-number generation or deterministic random derivation.
- Probabilistic evaluation-window or activity-budget implementation.
- External stimulus ingestion, webhooks, or provider integration.
- Occurrence-pool implementation or selection algorithms.
- Deferred-trigger execution and expiration implementation.
- External influence persistence, combination, and decay implementation.
- Environmental Instance branching, convergence, or restoration operations.
- State reconciliation algorithms and lineage persistence.
- Persistence schema changes or migrations.
- General-purpose simulation orchestration framework.
- Renderer or presentation integration.

### Definition of done

- Probabilistic behavior and scheduling responsibilities are distinguished.
- External stimuli and environmental context have clearly defined architectural roles.
- Direct occurrence requests and probabilistic influence have distinct semantics.
- Occurrence-pool eligibility, selection, and fallback responsibilities are documented.
- External influence lifetimes and interaction policies are documented.
- Zone-level presentation preferences remain separate from instance-owned simulation policy.
- Explicit branching, convergence, and restoration direction is documented.
- ADR-0005 and ADR-0006 agree with the Technical Reference and approved decisions.
- Product requirement statuses remain accurate and do not imply unimplemented capabilities.
- Project task and progress records reflect the evaluation.

### Working rule

This iteration establishes architectural direction only. Do not introduce probabilistic simulation, external influence, occurrence selection, or instance branching implementation while recording these decisions.
