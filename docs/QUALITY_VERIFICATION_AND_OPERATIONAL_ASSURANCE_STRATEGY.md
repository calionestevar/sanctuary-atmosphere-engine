# The Sanctuary — Quality, Verification & Operational Assurance Strategy

**Document:** Quality, Verification & Operational Assurance Strategy

**Version:** 1.0

**Status:** Proposed engineering baseline

**Scope:** Cross-milestone, project-wide

**Owner:** The Sanctuary engineering project

---

## 1. Purpose

This strategy establishes how The Sanctuary evaluates and maintains confidence that its software:

- Solves the intended customer problems and satisfies approved product requirements.
- Implements its architectural contracts and behavioral expectations correctly.
- Remains understandable, usable, and maintainable.
- Protects data, users, systems, and connected environments.
- Handles invalid inputs, unexpected conditions, failures, interruptions, and recovery safely.
- Performs predictably under expected and demanding workloads.
- Preserves correctness as the system, its data, and its dependencies evolve.
- Provides sufficient evidence to support implementation, release, and operational decisions.

The strategy treats software quality as a continuous engineering responsibility rather than a final testing phase.

Its purpose is not to maximize test counts, coverage percentages, tooling, or process overhead. Its purpose is to identify meaningful risks, establish appropriate evidence, detect defects, and reduce uncertainty about whether the system is fit for its intended use.

## 2. Scope and applicability

This strategy applies across Sanctuary milestones, applications, packages, services, integrations, persistence boundaries, and operational capabilities.

It covers seven quality dimensions:

1. Product correctness and customer value.
2. Functional correctness and architectural integrity.
3. Reliability, resilience, and recovery.
4. Security, privacy, and safety.
5. Performance, scalability, and resource management.
6. Usability, accessibility, and operability.
7. Evolution, compatibility, and maintainability.

Not every dimension requires a dedicated test suite for every change.

Verification must be proportionate to the behavior being changed, its consequences, the sensitivity of affected data, its failure modes, and the confidence already established by existing evidence.

This strategy does not independently establish product requirements, authorize architectural changes, or redefine milestone scope. Those responsibilities remain with the Product Requirements, Technical Reference, accepted architecture decisions, and Implementation Roadmap.

## 3. Quality principles

### 3.1 Build the right product

Passing implementation tests does not establish that the implemented behavior is what customers need.

Product assumptions must be distinguished from validated customer needs. Requirements and acceptance criteria should describe observable outcomes rather than merely restating implementation choices.

Where customer expectations, discoverability, accessibility, or ease of use materially affect success, verification must include appropriate human evaluation.

### 3.2 Establish evidence, not just passing tests

A passing test demonstrates only the behavior covered by its assertions and execution conditions.

Verification evidence must be evaluated for relevance, independence, and effectiveness. Test quantity and code coverage are useful indicators, but neither independently establishes correctness.

### 3.3 Preserve explicit invariants

Architectural and domain invariants must be identifiable and enforced at appropriate boundaries.

Critical invariants should be protected through a combination of:

- Type and domain contracts.
- Runtime validation.
- Repository and transaction boundaries.
- Database constraints.
- Automated tests.
- Operational detection and recovery controls where applicable.

A test should not be the only protection for an invariant that can be enforced directly by the design.

### 3.4 Prefer prevention and containment

Prefer designs that make invalid states difficult or impossible to express.

Where failures remain possible, isolate their effects and preserve unrelated authoritative state.

A failure must not silently weaken data integrity, security, historical correctness, or required system guarantees.

### 3.5 Test failure behavior deliberately

Failure, interruption, retry, concurrency, recovery, and degraded operation are part of expected system behavior.

They must receive verification attention proportionate to their consequences, not be treated as secondary concerns after successful execution is demonstrated.

### 3.6 Keep verification independent where practical

Tests should avoid reproducing production implementation logic as their own oracle.

Expected outcomes should be derived from independent domain rules, explicit invariants, known examples, mathematical properties, approved requirements, or independently established reference behavior.

### 3.7 Preserve simplicity

Verification infrastructure must justify its maintenance cost.

Introduce specialized testing tools and frameworks when they address meaningful risks that existing techniques cannot adequately cover.

Do not build general-purpose testing infrastructure merely because a technique is available.

## 4. Quality dimensions

### 4.1 Product correctness and customer value

Establish that the system solves the intended problem and behaves in ways customers can understand and use.

Evaluate:

- Traceability to approved product requirements.
- Customer expectations and mental models.
- Acceptance criteria and observable outcomes.
- Discoverability and learnability.
- Usability and accessibility.
- Error prevention and recovery from user mistakes.
- Whether implemented complexity is justified by customer value.
- Whether a technically correct implementation still produces an undesirable customer outcome.

Appropriate evidence may include acceptance scenarios, usability sessions, customer feedback, workflow observation, prototypes, and product-owner review.

Automated tests cannot independently establish product-market fit, customer satisfaction, or the correctness of a not yet validated product assumption.

### 4.2 Functional correctness and architectural integrity

Establish that components, interfaces, state transitions, and interactions preserve their intended behavior and contracts.

Evaluate:

- Input validation and domain semantics.
- State transitions and lifecycle rules.
- Boundary and integration behavior.
- Data consistency and transaction atomicity.
- Ordering, identity, causality, and temporal correctness.
- Determinism where required.
- Concurrency and synchronization.
- Error handling and failure isolation.
- Architectural dependency boundaries.
- Enforcement of critical invariants.

Appropriate evidence may include unit tests, integration tests, contract tests, property-based tests, model-based tests, database constraint checks, and architecture reviews.

### 4.3 Reliability, resilience, and recovery

Establish that failures do not cause unacceptable loss of service, corruption, inconsistency, or unrecoverable state.

Evaluate:

- Startup and shutdown behavior.
- Persistence and restoration.
- Interrupted operations.
- Transaction rollback.
- Duplicate and retried requests.
- Timeouts and uncertain operation outcomes.
- Dependency and integration failures.
- Partial subsystem availability.
- Restart and recovery sequences.
- Backup, restoration, and data integrity.
- Long-running stability and accumulated state.
- Graceful degradation and explicit loss of guarantees.

Appropriate evidence may include failure injection, recovery tests, restart testing, fault isolation tests, backup restoration exercises, long-running tests, and operational scenario reviews.

Recovery behavior must be evaluated as part of correctness. A system that detects a failure but cannot establish whether an operation committed or whether retrying is safe has an unresolved reliability risk.

### 4.4 Security, privacy, and safety

Establish that the system protects users, information, authoritative state, and connected environments against accidental and malicious misuse.

Evaluate:

- Authentication and authorization.
- Ownership and tenant or household isolation where applicable.
- Least privilege and permission boundaries.
- Input and persisted-data trust boundaries.
- Injection and resource-exhaustion risks.
- Secret and credential handling.
- Sensitive information exposure.
- Auditability of privileged operations.
- Dependency and supply-chain risks.
- Abuse of retries, concurrency, and lifecycle operations.
- Safe handling of external observations and integrations.
- Protection of essential household and security functions from optional immersive capabilities.

Valid input is not necessarily authorized input. Validation, authorization, and operational safety must be evaluated independently.

Security and safety assessments should consider both malicious behavior and plausible accidental misuse.

Appropriate evidence may include threat modeling, security-focused code review, dependency analysis, authorization tests, adversarial input testing, static analysis, and targeted penetration testing.

### 4.5 Performance, scalability, and resource management

Establish that the system remains sufficiently responsive, efficient, predictable, and stable under relevant workloads and resource constraints.

Evaluate:

- Latency and throughput.
- CPU and memory consumption.
- Database growth and query cost.
- Storage consumption and retention.
- Concurrent workload behavior.
- Workload distribution and contention.
- Backlog accumulation.
- Resource exhaustion and pressure.
- Performance degradation and recovery.
- Scaling limits and bottlenecks.
- Whether degraded performance compromises correctness or safety.

Performance expectations must be based on identified workloads and intended operating conditions.

Avoid arbitrary universal thresholds before representative workloads, hardware constraints, and customer expectations are understood.

Where measurements are meaningful, establish reproducible baselines and compare changes against them. Performance results must identify relevant environment, workload, measurement method, and limitations.

### 4.6 Usability, accessibility, and operability

Establish that users can understand and operate the product and that maintainers can diagnose and manage it safely.

Evaluate:

- Interface clarity and consistency.
- Discoverability and feedback.
- Accessibility and alternative interaction needs.
- Error messages and recovery guidance.
- Operational diagnostics and observability.
- Clarity of system state and degraded operation.
- Ability to explain system behavior of significant automated decisions.
- Safe administrative workflows.
- Documentation quality and accuracy.

Usability and operability are related but distinct. A system may be intuitive to use while remaining difficult to diagnose, or easy to operate technically while being confusing to customers.

### 4.7 Evolution, compatibility, and maintainability

Establish that the system can change without silently invalidating existing behavior, persisted information, or external contracts.

Evaluate:

- Schema migration and rollback or recovery behavior.
- Compatibility with existing persisted data.
- API and message-contract compatibility.
- Versioned configuration and policy behavior.
- Dependency upgrades.
- Historical interpretation and provenance.
- Maintainability and architectural complexity.
- Test clarity and independence.
- Removal of obsolete behavior.
- Upgrade and downgrade constraints where supported.

Migration testing must consider realistic prior schema and data states, not only fresh database creation.

Compatibility guarantees must be explicit. Where backward or forward compatibility is not supported, the limitation and required migration path must be documented.

## 5. Verification approach

Verification techniques are selected according to risk and the behavior under examination.

### 5.1 Automated functional testing

Use the narrowest effective test level:

- **Unit tests:** Pure calculations, validation, domain rules, and isolated state transitions.
- **Integration tests:** Interaction between real components, repositories, databases, and service boundaries.
- **Contract tests:** Compatibility and required behavior across defined interfaces.
- **End-to-end tests:** Important user-visible workflows across integrated application boundaries.

Prefer deterministic tests with explicit inputs, controlled dependencies, and meaningful assertions.

Use fixed timestamps and deliberate values when testing time-dependent behavior. Randomized tests must preserve reproducibility through recorded seeds or reproducible failing examples.

### 5.2 Property-based testing

Use property-based testing when a domain has broad input spaces or important general properties that are difficult to cover with examples alone.

Potential applications include:

- Numerical stability and bounded results.
- State-transition invariants.
- Ordering and identity properties.
- Serialization and validation.
- Time progression and partition consistency.
- Repository idempotency.
- Reconstruction consistency.

Properties must represent valid domain expectations. A property test is not useful merely because it generates many inputs.

### 5.3 Model-based and stateful testing

Use model-based testing when behavior depends on sequences of operations, lifecycle state, or interactions between multiple entities.

Potential applications include:

- Environmental Instance lifecycle.
- Independent simulated clocks.
- Zone assignment and restoration.
- Scheduling and occurrence processing.
- Historical recording and reconstruction.
- Branching, convergence, and lineage.
- Workload allocation and recovery.

A reference model should be sufficiently independent of the implementation to provide meaningful expected behavior.

Stateful tests should explore both valid and invalid operation sequences, including retries and interruptions.

### 5.4 Mutation and test-effectiveness analysis

Use mutation testing selectively to assess whether important tests detect representative defects.

Mutations may include:

- Removing validation.
- Reversing comparisons.
- Changing boundary conditions.
- Omitting transaction or rollback behavior.
- Altering ordering.
- Bypassing authorization.
- Removing state updates.
- Weakening error handling.

Mutation results must be interpreted rather than treated as a universal score. Equivalent or behaviorally irrelevant mutations should not create artificial quality targets.

The objective is to find meaningful weaknesses in verification, not maximize a mutation percentage.

### 5.5 Fuzz and adversarial testing

Use fuzzing or structured adversarial input generation where untrusted, complex, or unusually broad input spaces create meaningful risk.

Prioritize:

- Deserialization and persisted data.
- API and integration boundaries.
- JSON and structured payload validation.
- Identifiers and causal references.
- Query parameters and filtering.
- Resource-intensive inputs.
- Malformed and contradictory state.

Fuzzing should have bounded execution, reproducible findings, and explicit failure classification.

### 5.6 Fault injection and recovery testing

Introduce controlled failures at meaningful boundaries.

Examples include:

- Database write failures.
- Transaction interruption.
- Process termination.
- Missing or unavailable dependencies.
- Timeouts and lost acknowledgements.
- Storage exhaustion.
- Corrupted or incompatible persisted data.
- Failures during initialization and recovery.

Verify both the immediate failure result and the resulting system state.

Where operations may be retried, verify idempotency or establish an explicit policy for uncertain outcomes.

### 5.7 Performance and stability testing

Use multiple levels of performance evidence:

- Small repeatable benchmarks for regression detection.
- Representative workload tests for feature and subsystem evaluation.
- Capacity and scalability tests at appropriate architectural milestones.
- Soak tests for long-running resource and stability behavior.
- Resource-pressure tests for constrained and overloaded operation.
- Recovery tests after workload pressure or resource exhaustion.

Benchmarks must avoid presenting machine-specific measurements as universal guarantees.

### 5.8 Manual and exploratory testing

Use human evaluation where automated verification cannot adequately establish the intended outcome.

Examples include:

- Customer workflow acceptance.
- Usability and accessibility.
- Visual and audio presentation quality.
- Complex operational procedures.
- Exploratory interaction between features.
- Review of unclear, surprising, or ambiguous behavior.

Exploratory findings should be recorded with sufficient context to reproduce and evaluate them. Important recurring discoveries should become explicit requirements, documented risks, or automated regression tests where practical.

## 6. Risk-based verification and proportionality

Verification depth is determined by the potential consequences of failure, the likelihood of failure, the complexity of the behavior, and the uncertainty of the available evidence.

Consider at least:

- Impact on authoritative state and data integrity.
- Security, privacy, and safety consequences.
- Customer-visible impact.
- Reversibility and recoverability.
- Number and complexity of affected boundaries.
- Concurrency and timing sensitivity.
- Persistence and migration implications.
- Resource and operational consequences.
- Novelty and uncertainty of the design.
- Strength of existing verification evidence.

### 6.1 Risk categories

Use the following categories as planning guidance, not as a substitute for engineering judgment.

**Low risk**

Localized changes with limited consequences, clear contracts, and established behavior.

Expected approach: focused tests and applicable repository quality gates.

**Moderate risk**

Changes affecting multiple components, meaningful state transitions, external interfaces, or nontrivial validation.

Expected approach: focused unit and integration coverage, relevant negative-path testing, and applicable repository quality gates.

**High risk**

Changes involving authoritative state, persistence, migrations, concurrency, security boundaries, recovery, or complex lifecycle behavior.

Expected approach: explicit invariant review, integration and failure-path testing, relevant compatibility or security evaluation, and documented verification evidence.

**Critical risk**

Changes capable of causing serious data loss, unauthorized access, unsafe physical or household behavior, widespread service failure, or irreversible corruption.

Expected approach: explicit risk assessment, independent review where practical, adversarial and failure analysis, recovery planning, and approval by the appropriate project authority before release or operational use.

A change may span multiple categories. Apply the highest relevant verification expectations to the affected behavior.

### 6.2 Avoid unnecessary process

Do not require every change to undergo every available testing technique.

Select techniques because they address identified risks.

A small pure-function change may need focused unit tests. A database migration may need upgrade-path, constraint, rollback, and persistence tests. A new authorization boundary may need threat modeling and adversarial access tests.

The absence of a specialized test is acceptable when its risk is understood and the selected evidence is sufficient.

Unresolved high-impact uncertainty must not be hidden by declaring a change low risk.

## 7. Invariants, assumptions, and risk management

Maintain a project-level catalogue of important invariants, assumptions, and risks as the system grows.

Each significant entry should identify, where applicable:

- A stable identifier.
- The invariant, assumption, or risk statement.
- The affected domain or subsystem.
- The reason it matters.
- The enforcement mechanism.
- The verification evidence.
- Failure detection and recovery expectations.
- Related requirements, ADRs, and implementation work.
- Current status and unresolved questions.

An invariant catalogue is not a duplicate of the Technical Reference. It is a verification-oriented index of what must remain true and how confidence is established.

Examples include:

- Environmental Instance state remains authoritative on the server.
- Presentation connectivity does not determine simulation continuity.
- Simulated time does not silently move backward.
- Committed historical records are immutable.
- Required authoritative changes and historical records commit atomically.
- Snapshot history boundaries cannot exceed committed history.
- Branching preserves source state and history.
- Convergence creates a new instance without overwriting contributing histories.
- External observations do not silently overwrite simulated environmental state.
- Optional integration failures do not compromise essential system responsibilities.

When an invariant changes, review its dependent tests, documentation, migration requirements, and operational controls.

## 8. Verification evidence and traceability

Verification claims must be supported by actual evidence.

Evidence may include:

- Test execution results.
- Type-check and build results.
- Lint, formatting, and spellcheck results.
- Reproducible benchmark results.
- Security assessment findings.
- Manual acceptance and usability results.
- Migration and recovery exercises.
- Code and architecture reviews.
- Operational observations.

Record enough context to understand what was verified, where, and under which conditions.

Where applicable, record:

- Requirement or invariant identifiers.
- Relevant commit or source revision.
- Commands and test suites executed.
- Test counts and outcomes.
- Environment and workload characteristics.
- Known exclusions and limitations.
- Defects discovered and their disposition.
- Remaining risks and follow-up work.

Distinguish clearly between:

- Implemented.
- Tested.
- Locally verified.
- Committed.
- Merged.
- Released.
- Deployed.
- Verified in production.

These statuses are not interchangeable.

A successful build does not establish behavioral correctness. Passing automated tests do not establish customer acceptance, production readiness, or absence of security vulnerabilities.

Never record a quality gate as passed without its actual result.

## 9. Repository quality gates

The repository's existing automated checks form the baseline for changes to the codebase.

Current root-level commands include:

- `npm test`
- `npm run typecheck`
- `npm run typecheck:tests`
- `npm run lint`
- `npm run format:check`
- `npm run spellcheck`
- `npm run build`

Apply the relevant checks to the changed code and its dependencies. For significant implementation changes, run the complete applicable repository verification sequence.

Do not silently omit a failing check. If a check is unavailable, inapplicable, or intentionally deferred, record the reason and remaining risk.

The exact baseline may evolve with repository tooling. The current package scripts and approved project verification instructions remain authoritative for executable commands.

CI should eventually execute the applicable baseline checks consistently. Local success and CI success should be recorded separately where their environments or responsibilities differ.

## 10. Data, persistence, and migration assurance

Persistence and historical data require particular care because defects may survive software restarts and propagate across future versions.

For persistence changes, evaluate:

- Schema constraints and ownership relationships.
- Transaction boundaries and rollback behavior.
- Uniqueness, identity, and ordering.
- Idempotency and duplicate operations.
- Defensive copying and mutation isolation where applicable.
- Corrupt, incomplete, and incompatible persisted data.
- Fresh database creation.
- Upgrade from supported prior schema versions.
- Reopening and continued operation.
- Recovery after interrupted or failed writes.
- Retention and pruning dependencies.
- Backup and restoration behavior when supported.

Migrations should be tested against representative prior schemas and meaningful persisted records, not just empty databases.

Database constraints should enforce critical invariants where practical. Application validation and database enforcement should complement rather than contradict each other.

Historical records, snapshots, and lineage must retain their defined identity, immutability, provenance, and consistency guarantees.

## 11. Temporal, lifecycle, and long-running assurance

Systems that evolve over time require verification beyond isolated operations.

Evaluate:

- Clock progression and discontinuities.
- Simulated-time and real-time separation.
- Pause, resume, and rate changes.
- Restart and downtime recovery.
- Repeated initialization.
- Long-running state accumulation.
- Scheduling boundaries and missed work.
- Ordering and causal relationships.
- Lifecycle transitions and invalid sequences.
- Persistence across multiple software versions.
- Behavior after repeated failures and recovery.

Long-running tests should use controlled time where possible and distinguish accelerated simulation time from actual elapsed execution time.

Where time-dependent behavior is deterministic, tests should use fixed inputs and explicit temporal boundaries.

## 12. Security and safety assurance

Security and safety risks must be considered throughout design, implementation, integration, and operation.

For significant new boundaries or capabilities, identify:

- Assets and protected state.
- Trust boundaries and data flows.
- Actors and permission levels.
- Potential misuse and adversarial actions.
- Impact of unauthorized or incorrect operations.
- Dependencies and external exposure.
- Detection and audit requirements.
- Prevention, containment, and recovery controls.

Threat modeling should be proportionate to the exposure and consequences of the capability.

Authorization must be enforced at authoritative service boundaries, not merely through presentation controls.

External inputs must be treated as untrusted until validated and authorized for their intended use.

Optional immersive capabilities and integrations must not compromise essential household, security, or safety responsibilities.

Security findings must be assessed by impact and exploitability. A clean automated scan does not establish that a system is secure.

## 13. Operational assurance and observability

Systems must provide sufficient information to understand significant behavior and diagnose failures.

As capabilities mature, operational evidence should cover:

- Service and subsystem health.
- Startup and recovery outcomes.
- Persistence and migration status.
- Significant state transitions.
- Failed and rejected operations.
- Resource utilization and capacity pressure.
- Backlogs and delayed work.
- Dependency and integration health.
- Degraded operation and unmet guarantees.
- Security-relevant and privileged actions.

Logs, metrics, traces, and audit records should be introduced where they answer meaningful operational questions.

Avoid indiscriminate telemetry that adds cost, exposes sensitive information, or produces data without a defined consumer.

Operational interfaces must distinguish observed facts, derived assessments, and uncertain information.

Critical state-changing operations should provide enough evidence to establish whether they committed, failed, or have an uncertain outcome.

## 14. Defect handling and learning

Defects should be evaluated according to impact, reproducibility, affected requirements and invariants, and potential downstream consequences.

For significant defects:

1. Establish the actual failure and affected conditions.
2. Identify the violated requirement, invariant, assumption, or boundary.
3. Determine the cause rather than only correcting the visible symptom.
4. Assess whether related components or historical data are affected.
5. Add or improve verification that would detect recurrence.
6. Evaluate whether documentation, architecture, or operational controls must change.
7. Record unresolved risk and recovery requirements.

Not every defect requires a new framework or broad architectural change.

A targeted correction is preferable when it adequately addresses the underlying cause and preserves design simplicity.

Recurring defects or patterns of escaped defects may justify broader changes to architecture, verification strategy, tooling, or review practices.

## 15. Continuous improvement and strategy review

This strategy should evolve as the project gains capabilities, operational experience, and evidence.

Review it when:

- A new major architectural boundary is introduced.
- The product begins handling sensitive household or personal information.
- Physical-device or safety-relevant operations are introduced.
- Persistent history, reconstruction, branching, or convergence capabilities expand.
- Workload management or resource-adaptive behavior is implemented.
- Deployment and production operations become established.
- Significant incidents reveal weaknesses in existing assurance.
- Testing costs or maintenance burden become disproportionate.
- New evidence shows that existing verification methods are insufficient.

Improvements should address observed risks and gaps rather than add process for its own sake.

The strategy does not require a separate testing-framework implementation iteration. Techniques and tooling should be introduced incrementally when a specific capability or risk justifies them.

## 16. Responsibilities and decision boundaries

Product requirements and acceptance criteria remain subject to product ownership and review.

Architectural invariants and significant technical decisions remain subject to the project's architecture and decision process.

Implementation owners are responsible for selecting appropriate verification techniques, providing truthful evidence, and identifying unresolved risks.

Significant security, safety, data-integrity, and operational risks require explicit review before the affected capability is treated as ready for its intended use.

Automated tooling provides evidence and assistance. It does not replace engineering judgment, customer validation, or required human approval.

Changes to this strategy must not silently change product requirements, architectural decisions, or milestone scope.

## 17. Guiding principle

The purpose of testing is not to prove that the software passes tests.

The purpose is to establish justified confidence that the software solves the right problem, preserves its required properties, behaves safely under expected and unexpected conditions, and can be operated and evolved responsibly.

**A passing test is evidence. A trustworthy system requires evidence across the full lifecycle.**
