# Task Board

The implementation roadmap and technical reference remain authoritative for architectural scope and requirements. This board tracks execution priorities.

## Now

## Next

- [ ] [SIM] Implement historical queries and snapshot-assisted reconstruction according to ADR-0007, including retention-aware completeness guarantees.

## Later / Backlog

- [ ] [QUALITY] Establish staged performance, stability, and resource-management testing across simulation persistence, historical queries, reconstruction, workload management, and recovery. Establish initial repeatable baselines for existing persistence operations, then expand coverage as the relevant capabilities are implemented.
- [ ] [SIM] Implement Environmental Instance branching and convergence according to ADR-0006, after the ADR-0007 history foundation and reconstruction capabilities are implemented and verified. Preserve source instances and histories, establish independent branch histories and simulated clocks, create converged results as new instances, and retain lineage to contributing histories.
- [ ] [SIM] Define how time-stepped and event-driven processes coexist.
- [ ] [SIM] Define simulation advancement and scheduling responsibilities.
- [ ] [SIM] Define behavior for stale, delayed, unavailable, and overridden external context.
- [ ] [SIM] Implement one-time simulated-time scheduling as an initial proof of concept, including recurrence-compatible contracts.
- [ ] [SIM] Implement simulation workload management and adaptive fidelity according to ADR-0008.
- [ ] [SIM] Evaluate recurring schedules when recurrence is approved.
- [ ] [SIM] Implement recurring schedules when recurrence is approved.
- [ ] [SIM] Evaluate and implement behavior-specific missed-occurrence handling.
- [ ] [SIM] Implement probabilistic environmental behavior, including approved probability or rate models, weighted selection, optional activity budgets, and reproducible random derivation.
- [ ] [CTX] Implement normalized external context contracts and provenance.
- [ ] [CTX] Implement weather-provider integration in the appropriate later milestone.
- [ ] [PRESENTATION] Present external weather independently of simulated environmental state.
- [ ] [PRESENTATION] Support independently configurable presentation of external and simulated weather.
- [ ] [SIM] Implement external stimulus handling, context-sensitive occurrence pools, and influence lifecycles.

## Done

- [x] [M4] Persistent environmental instances and zone assignments.
- [x] [CLOCK] Iteration 5.1 — Establish canonical simulated time.
- [x] [SIM] Iteration 5.2 — Add deterministic temperature evolution.
- [x] [DOCS] Document external weather context, simulation-state separation, and future weather integration boundaries.
- [x] [SIM] Iteration 5.3 — Establish wind domain semantics and design a deterministic wind-evolution process.
- [x] [SIM] Implement the approved wind process and its behavioral tests.
- [x] [DOCS] Update relevant technical documentation after implementation and verification.
- [x] [SIM] Iteration 5.4 — Evaluate reusable environmental process abstractions against upcoming milestones.
- [x] [SIM] Extract a private exponential-relaxation helper while preserving domain-specific public APIs and validation.
- [x] [CLOCK] Iteration 5.5 — Establish canonical absolute simulated time and persistence.
- [x] [SIM] Iteration 5.5 — Define immutable environmental event occurrence contracts and shared validation.
- [x] [DOCS] Document occurrence/process separation and meaningful simulation variation.
- [x] [CLOCK] Iteration 5.6 — Verify server-downtime recovery across persisted simulated-time state, time rates, pause states, and instance lifecycle.
- [x] [SIM] Iteration 5.7 — Implement deterministic weather-transition occurrences using canonical simulated time.
- [x] [DOCS] Iteration 5.8 — Evaluate simulated-time scheduling, recurrence compatibility, occurrence ordering, missed-occurrence policies, and the separation of probabilistic simulation.
- [x] [DOCS] Iteration 5.9 — Evaluate probabilistic environmental behavior, external influence, context-sensitive occurrence selection, and Environmental Instance branching and convergence.
- [x] [DOCS] Iteration 5.10 — Evaluate environmental simulation history, recorded-outcome reconstruction, provenance, snapshots, consistency, uncertainty, and retention.
- [x] [DOCS] Iteration 5.11 — Evaluate simulation workload and adaptive level-of-detail policies.
- [x] [SIM] Iteration 5.12 — Establish foundational simulation history persistence according to ADR-0007.
- [x] [DOCS] Establish the cross-milestone Quality, Verification & Operational Assurance Strategy.

## Board conventions

- One primary task per iteration.
- Tasks remain open until implementation and applicable quality gates are verified.
- A successful build alone does not establish behavioral correctness.
- Architectural decisions with significant long-term consequences require human review.
- Git commits, pushes, merges, and pull requests require explicit user approval.

## Authoritative references

- `docs/IMPLEMENTATION_ROADMAP.md`
- `docs/PRODUCT_REQUIREMENTS.md`
- `docs/TECHNICAL_REFERENCE.md`
- `docs/QUALITY_VERIFICATION_AND_OPERATIONAL_ASSURANCE_STRATEGY.md`
- `.github/skills/mckay-looping-bootstrap/SKILL.md`
