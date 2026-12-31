# The Sanctuary — Implementation Roadmap

**Document:** Implementation Roadmap

**Version:** 0.4

**Status:** Active planning baseline

**Last Updated:** December 29, 2026

---

## 1. Purpose

This document defines the planned implementation sequence for The Sanctuary — Atmosphere & Immersion Engine Studio.

It records completed milestones, active implementation, planned capabilities, dependencies, verification expectations, and future research.

The roadmap is a delivery-planning document. It does not replace or duplicate the project's architectural and product authorities.

### 1.1 Documentation authority

The project's documentation has three primary authorities:

| Document                         | Authority                                                              |
| -------------------------------- | ---------------------------------------------------------------------- |
| `docs/PRODUCT_REQUIREMENTS.md`   | Product requirements, priorities, scope, and acceptance criteria       |
| `docs/TECHNICAL_REFERENCE.md`    | Architecture, technical boundaries, decisions, and technical direction |
| `docs/IMPLEMENTATION_ROADMAP.md` | Delivery sequence, milestone status, dependencies, and verification    |

When implementation planning exposes a missing product requirement or architectural decision, update the appropriate authority before treating the implementation as settled.

### 1.2 Roadmap principles

1. Preserve the separation between environmental simulation, experience orchestration, and presentation.
2. Implement and verify foundational behavior before expanding into integrations and advanced presentation.
3. Maintain authoritative server-side environmental state.
4. Keep external integrations replaceable and isolate their failures.
5. Preserve existing independent instances and their state when assignments or synchronization change.
6. Use stable PRD requirement IDs for implementation and verification traceability.
7. Distinguish implemented, tested, locally verified, committed, and released work.
8. Do not make future integrations prerequisites for the core Atmosphere Engine.
9. Revisit milestone sequencing when new evidence or requirements justify doing so.

---

## 2. Status Definitions

| Status      | Meaning                                                          |
| ----------- | ---------------------------------------------------------------- |
| Not Started | Work has not begun                                               |
| Planned     | Scope and intended outcome are identified                        |
| In Progress | Implementation is underway                                       |
| Implemented | Code or documentation has been created                           |
| Verified    | Defined verification has passed                                  |
| Complete    | All milestone acceptance criteria have been met                  |
| Blocked     | Work cannot proceed because of an identified dependency or issue |
| Deferred    | Deliberately postponed                                           |

A milestone is not Complete merely because its code has been written.

Verification evidence should identify the commands, tests, or manual scenarios used. A successful local test does not imply that changes have been committed, merged, deployed, or verified in production.

---

## 3. Historical Milestones

### Milestone 1 — Initial Browser Prototype

**Status:** Complete

**Objective:** Establish that multiple immersive environmental presentations could operate independently and optionally synchronize.

**Delivered:**

- Initial browser-based 2D canvas prototype.
- Two independently simulated woodland presentations.
- Optional synchronization between presentations.
- Initial proof of the concept of multiple environmental experiences.

**Outcome:**

Established the feasibility of independently presenting and synchronizing environmental experiences.

This prototype was exploratory and is not the final production architecture.

### Milestone 2 — Server and Client Foundation

**Status:** Complete

**Objective:** Establish the initial full-stack application architecture.

**Delivered:**

- Node.js and TypeScript server.
- React and Vite presentation client.
- WebSocket communication.
- npm workspace monorepo.
- Shared package structure and initial coordination contracts.

**Outcome:**

Established the initial server/client architecture and shared code foundation.

The foundational architecture was merged through the initial repository pull request.

### Milestone 3 — Server-Authoritative Environmental Instances

**Status:** Complete

**Objective:** Move environmental instance ownership and simulation authority to the server.

**Delivered:**

- Server-authoritative environmental instances.
- Independent environmental instances.
- Shared presentation of an existing instance.
- Initial instance and environment management.
- WebSocket acknowledgements and state delivery.
- Reconnection behavior preserving existing instance state.

**Verification recorded:**

- TypeScript type checking.
- Production build.
- Health endpoint.
- WebSocket acknowledgement.
- Independent instance behavior.
- Shared instance behavior.
- Reconnection preserving state.

**Outcome:**

Established the server as the authority for environmental instance state.

The milestone was merged locally, with commit `dc614f8` representing the Milestone 3 merge.

### Milestone 4 — Persistence, Instance Lifecycle, and Zone Assignment

**Status:** Complete — implemented and locally verified.

**Objective:** Make environmental instances persistent, explicitly manageable, recoverable, and independently assignable to presentation zones.

This milestone establishes the operational foundation for continuously evolving environments and independently managed presentation zones.

#### 4.1 Implemented capabilities

**A. Environmental instance persistence and lifecycle**

- SQLite persistence using `better-sqlite3`.
- Shared database connection and versioned schema migrations.
- Environmental instance repository abstraction.
- Instance creation, retrieval, listing, updating, and retirement.
- Explicit HTTP lifecycle endpoints.
- Instance status and retirement timestamps.
- Configurable per-instance simulation time rate.
- Explicit pause and resume behavior.
- Timestamp-based simulation advancement.
- Offline elapsed-time recovery using persisted clock configuration.
- Startup restoration and validation of persisted authoritative state before normal operation.
- Retention of retired instances without treating them as active simulation state.

**B. Zone identity and assignment management**

- Stable zone identities persisted independently of environmental instances.
- Persistent assignments referencing existing active instances.
- Multiple zones may share one environmental instance.
- Different zones may present independent instances.
- Changing a zone's assignment does not create, retire, or destroy environmental instances.
- Explicit removal of a zone's persistent assignment.
- Temporary assignments that take precedence over the persistent assignment.
- Multiple active temporary replacements per zone.
- Monotonically increasing activation order for temporary assignments.
- Correct effective-assignment resolution when temporary assignments end out of order.
- Restoration of the most recently activated remaining temporary assignment, or the current persistent assignment when no temporary replacements remain.
- Assignment history retained independently of instance lifecycle.
- Unavailable assigned instances reported explicitly rather than silently replaced.
- Atomic repository operations for persistent assignment replacement and temporary assignment activation.

**C. Server and presentation integration**

- HTTP endpoints for instance and zone inspection and management.
- WebSocket assignment status and assignment-change events.
- Presentation snapshots follow the zone's effective assignment.
- Connected clients are notified when their effective assignment or its availability changes.
- Changes to assignments beneath an active temporary replacement do not unnecessarily interrupt the current presentation.
- Unknown zones are rejected rather than silently created.
- Presentation clients reconnect and obtain current assignment and environmental state.
- Presentation clients remain consumers of authoritative state rather than state owners.

#### 4.2 Verification results

**Automated verification**

The final local verification run completed successfully:

- All six workspace type-checks passed.
- Test TypeScript compilation passed.
- **66 automated tests passed.**
- All workspace builds passed.
- Production presentation-client build passed.
- ESLint passed.
- Prettier formatting check passed.
- Spellcheck passed.

**Runtime integration verification**

The server and presentation client were exercised against an isolated SQLite database.

Verified scenarios included:

1. Initial server startup and zone provisioning.
2. Instance creation and inspection through the HTTP API.
3. Persistent assignment changes.
4. Independent presentation behavior across multiple zones.
5. Temporary assignment activation.
6. Nested temporary assignments and activation ordering.
7. Out-of-order termination while preserving the effective assignment.
8. Termination of the final temporary assignment and restoration of the persistent assignment.
9. Retirement of an assigned instance and reporting of unavailable assignment state.
10. Termination of the temporary assignment referencing the retired instance and restoration of the valid persistent assignment.
11. Clean server shutdown and restart.
12. Restoration of zone identities, assignment records, and instance lifecycle state.
13. Offline simulation advancement for active instances.
14. Preservation of retired instance state.
15. Presentation-client reconnection and recovery of the correct zone assignment after restart.

The runtime verification used an isolated database so that the original local database remained untouched.

#### 4.3 Acceptance criteria

| Acceptance criterion                                                              | Result                             |
| --------------------------------------------------------------------------------- | ---------------------------------- |
| Environmental instances survive server restarts.                                  | Verified                           |
| Persisted instance state is restored before normal operation.                     | Verified                           |
| Offline elapsed time follows instance clock configuration.                        | Verified                           |
| Pause, resume, and time-rate behavior are implemented.                            | Automated and runtime verification |
| Instances have explicit lifecycle operations.                                     | Verified                           |
| Zones have stable identities independent of assignments.                          | Verified                           |
| Assignment changes do not implicitly create or destroy instances.                 | Verified                           |
| Multiple zones can share an instance.                                             | Supported by implementation        |
| Independent instances retain independent state.                                   | Verified                           |
| Persistent and temporary assignments follow defined restoration policies.         | Verified                           |
| Recovery and reconnection scenarios are exercised.                                | Verified                           |
| Applicable build, type-check, lint, formatting, spellcheck, and test suites pass. | Verified                           |

#### 4.4 Remaining architectural considerations

Milestone 4 establishes the required behavior, but it does not resolve every future concurrency and orchestration concern.

In particular:

- Instance lifecycle operations and zone assignment operations currently use separate manager-level operation queues. Sequential lifecycle and assignment behavior is verified, but cross-manager concurrency—such as retiring an instance at the same time another operation attempts to assign it—still requires an explicit coordination or transaction boundary.
- Initial zone provisioning and its initial assignment are separate operations. A failure between them can leave a provisioned zone without its intended initial assignment. Explicit bootstrap recovery or transactional provisioning remains future hardening work.
- Persisted data validation and recovery policies can be strengthened as the domain model evolves.
- Multiple concurrent experiences and their presentation-resource conflicts belong to the future experience orchestration work, not this milestone.

These considerations do not invalidate the verified Milestone 4 acceptance behavior. They remain recorded engineering work rather than claims of already implemented guarantees.

#### 4.5 Repository and delivery status

The implementation and verification described here reflect the current local working tree.

The work remains local and uncommitted. This status does not imply that the implementation has been merged into `main`, released, or deployed.

---

## 4. Active Milestone

Milestone 5 is currently in progress. Iterations 5.1 through 5.7 have established and verified foundational simulated-time and environmental-process capabilities. Iterations 5.8 through 5.11 have established additional architectural decisions governing simulated-time scheduling, probabilistic behavior, external influence, Environmental Instance branching and convergence, historical-state preservation and reconstruction, and simulation workload management and adaptive level of detail.

The remaining milestone work includes implementation of the approved simulation-history architecture, simulation process coordination, workload management and adaptive fidelity, and the approved simulation mechanisms.

Architectural decisions and documentation do not, by themselves, satisfy implementation or verification criteria.

### Milestone 5 — Environmental Simulation and Clock Refinement

**Status:** In Progress

**Objective:** Strengthen the simulation model so environmental instances can evolve independently of their presentation clients.

**Scope:**

- Formalize simulation subsystem boundaries.
- Establish consistent instance clock behavior.
- Expand time-stepped and event-driven simulation patterns.
- Define simulation scheduling and advancement behavior.
- Establish deterministic behavior where appropriate for testing and recovery.
- Preserve meaningful environmental history and support reconstruction of recorded authoritative outcomes within defined retention coverage.
- Introduce simulation workload and level-of-detail policies.
- Improve the separation between external context, interpreted conditions, and simulated environmental state.
- Define behavior for stale, delayed, unavailable, and overridden external context.
- Preserve environmental state when presentation clients disconnect.

**Relevant requirements:** `SIM-001` through `SIM-014`, `CLK-001` through `CLK-010`, `CTX-001` through `CTX-009`.

**Acceptance criteria:**

- Simulation state remains authoritative on the server.
- Simulation advancement is independent of renderer connectivity.
- Instance clocks behave consistently with their configured time rates and pause states.
- Time-stepped and event-driven behavior can coexist.
- External context does not silently overwrite simulation state.
- Context provenance and observation times are retained where required.
- Simulation behavior can be tested independently of presentation.

**Scope boundary:** Milestone 5 establishes deterministic environmental processes and the simulation contracts they require. It does not implement weather-provider integrations, external observation acquisition, or outside-weather presentation. Processes may consume validated inputs supplied through their interfaces, but provider acquisition and presentation remain separate capabilities.

---

## 5. Planned Core Milestones

The following milestones remain planned. Their precise sequencing and scope may be refined as Milestone 5 progresses and implementation exposes additional requirements.

### Milestone 6 — Environmental Context and Integration Framework

**Status:** Planned

**Objective:** Introduce a reliable, extensible way to consume external information and integrate other home systems without compromising the core engine.

**Scope:**

- Establish integration boundaries and adapter contracts.
- Normalize incoming external context.
- Track source identity, observation time, receipt time, and validity.
- Define integration health and degraded-capability reporting.
- Establish explicit command, event, state, and query boundaries.
- Define authentication and authorization for integrations.
- Implement the first selected external context integration after its capabilities and operational requirements are evaluated.
- Evaluate and implement a weather-provider adapter for local observations where approved.
- Normalize temperature, precipitation, wind, humidity, and other selected observations without coupling simulation to a provider.
- Define configurable influence policies independently for environmental variables, including temperature tracking and optional precipitation synchronization.
- Define behavior for autonomous simulation, manual overrides, source priority, stale observations, and unavailable providers.
- Keep the Atmosphere Engine operational when optional integrations are unavailable.

**Relevant requirements:** `CTX-001` through `CTX-009`, `NET-001` through `NET-006`, `SEC-001` through `SEC-010`.

**Acceptance criteria:**

- External integrations cannot directly take ownership of environmental simulation.
- External observations retain provenance.
- Stale and unavailable information is handled explicitly.
- Integration failures are isolated.
- Integration recovery is observable.
- Optional integrations do not unnecessarily prevent unrelated engine operations.

### Milestone 7 — Rendering and Presentation Expansion

**Status:** Planned

**Objective:** Expand the presentation architecture while preserving renderer independence and simulation authority.

**Scope:**

- Define renderer-facing presentation contracts.
- Improve zone presentation configuration.
- Support different perspectives of a shared environmental instance.
- Support independent presentations of the same environment definition.
- Establish presentation lifecycle and reconnection behavior.
- Evaluate renderer candidates against project requirements.
- Introduce the selected renderer or renderer combination through a replaceable adapter boundary.
- Define asset and scene interchange practices where useful.
- Support presentation of external observed weather independently of simulated environmental conditions.
- Define how a zone distinguishes outside conditions from the weather and environmental state of its assigned instance.
- Support appropriate visual and audio representations of outside conditions without implicitly mutating simulation state.

**Relevant requirements:** `REN-001` through `REN-009`, `ZON-001` through `ZON-014`, `EXP-001` through `EXP-007`, `CTX-001` through `CTX-009`, `NET-001` through `NET-006`.

**Acceptance criteria:**

- Renderer clients consume authoritative state rather than owning it.
- A presentation can disconnect without stopping simulation.
- Different zones can display different perspectives of the same instance.
- Independent instances can use the same renderer without sharing simulation state.
- Presentation changes do not silently alter environmental simulation.
- Renderer-specific behavior remains behind defined boundaries.

---

## 6. Planned Audio and Physical Environment Capabilities

These milestones build on the core engine and integration framework. They must not become prerequisites for completing the foundational instance and zone architecture.

### Milestone 8 — Environmental Audio and Music Orchestration

**Status:** Planned

**Objective:** Provide instance-aware environmental audio and integrate dedicated music playback capabilities.

**Scope:**

- Define environmental audio intent and scheduling.
- Associate environmental audio events and schedules with instance timelines.
- Support transitions based on simulated time, weather, events, and presentation context.
- Define spatial and zone-specific audio behavior.
- Preserve playback behavior independently of simulation time unless explicitly configured otherwise.
- Support separate paths for music playback and short-form environmental sound effects.
- Evaluate Music Assistant as a candidate music and multi-room playback provider.
- Define how audio orchestration communicates with playback providers.
- Define behavior when a playback provider is unavailable.

**Relevant requirements:** `SEN-001` through `SEN-007`, `SIM-001` through `SIM-014`, `CLK-001` through `CLK-010`, `ZON-001` through `ZON-014`.

**Acceptance criteria:**

- Audio intent is separate from device-specific playback commands.
- Environmental audio events are associated with the appropriate instance.
- Scheduling responds correctly to pause, time-rate, and synchronization policies.
- Playback duration and playback rate are not implicitly tied to simulated time.
- Music playback providers can be replaced without redesigning the simulation core.
- Audio-provider failure does not stop environmental simulation.

### Milestone 9 — Environmental Lighting and Physical Effects

**Status:** Planned

**Objective:** Translate environmental presentation intent into physical lighting and supported home effects.

**Scope:**

- Define semantic lighting intent.
- Separate environmental lighting intent from physical device commands.
- Support indoor and outdoor lighting where hardware permits.
- Support groups of lights across multiple zones.
- Evaluate brightness, color, color temperature, effects, and transitions.
- Introduce seasonal and event-based lighting profiles, including holiday lighting.
- Support schedules, manual overrides, and restoration policies.
- Coordinate environmental lighting with simulated time and environmental events.
- Integrate physical execution through Home Assistant and appropriate adapters.
- Evaluate future physical effects without making unsupported hardware assumptions.

**Relevant requirements:** `SEN-001` through `SEN-007`, `ZON-001` through `ZON-014`, `CTX-001` through `CTX-007`.

**Acceptance criteria:**

- Simulation and presentation produce semantic intent rather than device-specific commands.
- Physical adapters translate intent into supported device operations.
- Device capability differences are handled explicitly.
- Manual overrides follow a defined priority and restoration policy.
- Seasonal profiles can be configured without introducing a Christmas-only subsystem.
- Loss of a physical integration does not compromise environmental simulation.

---

## 7. Planned Family and Ecosystem Work

### Milestone 10 — Family & Household Portal

**Status:** Planned / Separate application track

**Objective:** Establish the separate household-facing application through which family members can interact with Sanctuary capabilities.

**Scope:**

- Define the Portal's application boundaries.
- Establish household, member, and access concepts.
- Provide navigation and access to household applications.
- Define how the Portal communicates with the Atmosphere Engine.
- Evaluate theme and presentation configuration.
- Preserve the separation between household management and environmental simulation.
- Evaluate The Burrow as a starting reference for household application structure.

**Relevant requirements:** Product requirements and architecture decisions relating to application boundaries, identity, access, and coordination.

**Acceptance criteria:**

- The Portal remains a separate application.
- Portal functionality does not become a dependency of the simulation core.
- Household identity and authorization are explicit.
- Portal unavailability does not stop the Atmosphere Engine.
- Application-specific data remains owned by its appropriate domain.

### Milestone 11 — Household Application Integration Evaluation

**Status:** Planned / Research and decision milestone

**Objective:** Evaluate whether existing household applications should participate in the Sanctuary ecosystem.

**Scope:**

- Audit candidate applications and repositories.
- Inventory current functionality and data models.
- Assess code health, dependencies, authentication, authorization, and security.
- Identify data ownership and migration requirements.
- Define application boundaries and integration options.
- Evaluate shared identity, navigation, and theming only where justified.
- Make explicit integration decisions before moving code or data.

**Initial candidate:** Spare Oom.

Spare Oom is a homeschool planning application and should remain a distinct application/domain unless a future architecture decision establishes otherwise.

Its educational records and planning data must not become part of environmental simulation persistence.

**Acceptance criteria:**

- Current functionality is distinguished from historical documentation and intended functionality.
- Data ownership and security concerns are understood.
- Integration options are documented.
- The decision to retain, integrate, refactor, or defer is recorded.
- Existing repository history and independent usability are preserved unless an explicit migration decision is approved.

### Milestone 12 — Experience Orchestration

**Status:** Planned

**Scope:** Future core capability

**Objective:** Implement the Experience Orchestrator as a distinct system responsible for coordinating experiences across Environmental Instances, Zone Assignments, zones, and presentation capabilities.

The orchestrator must preserve the independence of Environmental Instance state and Zone Assignment lifecycle.

**Scope:**

- Define the Experience domain model and lifecycle.
- Implement experience activation, duration, dependencies, and termination.
- Support experiences that overlay an existing environment.
- Support experiences that temporarily replace a zone's assigned environment through the Zone Assignment Manager.
- Support experiences that coordinate multiple zones and Environmental Instances.
- Support multiple compatible active experiences.
- Define and implement experience compatibility and conflict handling.
- Establish explicit priority, presentation-resource ownership, and composition rules.
- Ensure ending or failing one experience does not terminate or destroy unrelated active experiences or Environmental Instances.
- Persist or recover experience state where required by the agreed continuity model.
- Add lifecycle, concurrency, failure-isolation, and recovery tests.

**Dependencies:**

- Milestone 4: foundational zone identity, assignment management, and persistence.
- Milestone 7: presentation and rendering contracts.
- Milestone 8: audio presentation integration and coordination contracts.
- Milestone 9: lighting and physical-effects coordination contracts.

These dependencies describe required capabilities and interfaces. They do not imply that Milestone 12 must be implemented immediately after Milestone 11.

**Boundaries:**

The Experience Orchestrator does not own Environmental Instance simulation state, replace the Instance Manager, or take over physical device execution.

The Zone Assignment Manager remains responsible for persistent assignments and temporary environment replacements.

Presentation coordination remains responsible for resolving semantic presentation intentions into instructions for the relevant presentation systems and device integrations.

**Acceptance criteria:**

- Experiences have explicit identities and lifecycle states.
- Experiences can reference and coordinate multiple Environmental Instances and zones.
- An experience overlay does not replace the underlying Zone Assignment.
- A temporary environment replacement uses Zone Assignment capabilities rather than independently managing a competing assignment state.
- Multiple compatible experiences can operate concurrently.
- Ending or failing an experience does not destroy unrelated experiences or Environmental Instances.
- Conflicts between incompatible experiences or presentation requests are resolved through explicit, testable policies.
- Experience lifecycle and failure behavior are observable and covered by automated tests.
- Existing persistent environmental assignments and instance state remain intact when experiences start, end, or fail.

---

## 8. Future Integration Research Register

These are candidates for research, not approved dependencies or commitments to implement.

| Candidate                   | Potential role                                                | Research questions                                                                                                |
| --------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Music Assistant             | Music library, playback, multi-room audio                     | Player grouping, playback APIs, queue management, announcements, zone mapping, resilience                         |
| FutureProofHomes Satellite1 | Voice, audio, presence, or sensor-related capabilities        | Hardware capabilities, software support, integration path, privacy, local operation, Home Assistant compatibility |
| Frigate                     | Camera feeds, object detection, motion and other video events | Event model, local processing, resource requirements, privacy, Home Assistant integration, security boundaries    |
| Home Assistant              | Physical devices and home automation                          | Adapter contracts, capability reporting, command execution, failure isolation                                     |
| Abode                       | Independent home security                                     | Status/event integration without transferring security authority                                                  |

### 8.1 Music Assistant

Evaluate Music Assistant as a dedicated music and multi-room playback provider.

The Atmosphere Engine should own environmental audio intent and timing. Music Assistant may own music sources, libraries, queues, player groups, and playback execution.

Research should establish whether Music Assistant can support Sanctuary's zone model and what audio responsibilities require a separate rendering or sound-effects path.

### 8.2 Satellite1

Evaluate its capabilities and integration options before selecting any role.

Do not introduce a direct dependency between Satellite1 and the Atmosphere Engine merely because an integration exists. Prefer normalized integration boundaries.

### 8.3 Frigate

Evaluate Frigate as a possible video and event source.

Preserve Abode's independent security responsibilities. Frigate must not silently replace or weaken the existing security architecture.

Camera feeds and detection events should be treated as distinct data and event sources, with explicit authorization and privacy boundaries.

### 8.4 Home Assistant

Continue treating Home Assistant as the physical-device and automation integration layer, not the owner of environmental simulation.

### 8.5 Abode

Maintain independent security operation. Any future integration must preserve native security responsibilities and define the permitted exchange of status and events.

---

## 9. Cross-Milestone Technical Work

The following concerns apply across milestones rather than belonging to a single feature milestone.

### 9.1 Security and privacy

- Authentication and authorization.
- Least-privilege integration access.
- Secret and credential management.
- Privacy boundaries for household, audio, and video information.
- Auditability of state-changing operations.
- Safe handling of unavailable integrations.
- Define household administrator and parent profiles and their authority boundaries.
- Define authorization for operational inspection and state-changing administrative controls.
- Evaluate additional authorization for sensitive operations, including password/PIN confirmation and reauthentication.
- Define temporary administrative overrides, including scope, reason, duration, expiration, and audit records.
- Preserve protected simulation, persistence, and security invariants regardless of user role.

The administrator/parent profile, authentication, authorization, and protected operational-control design is future Family & Household Portal and cross-system work. It is not part of Iteration 5.11 or a prerequisite for the simulation workload architecture.

**Relevant requirements:** `SEC-001` through `SEC-010`.

### 9.2 Reliability and recovery

- Authoritative state restoration.
- Database backup and recovery.
- Graceful shutdown and initialization.
- Client reconnection.
- Integration failure isolation.
- Observable degraded operation.

**Relevant requirements:** `PER-001` through `PER-010`, `NET-001` through `NET-006`, `SEC-009`, `SEC-010`.

### 9.3 Quality and maintainability

- Strict TypeScript.
- Automated tests.
- Consistent formatting and linting.
- Dependency and security monitoring.
- CI verification.
- Architecture and decision documentation.
- Stable requirement traceability.

These are continuous engineering responsibilities, not tasks to defer until the end.

### 9.4 Quality, verification, and operational assurance

The Quality, Verification & Operational Assurance Strategy is the project's cross-milestone reference for establishing confidence in product correctness, functional behavior, resilience, security, safety, performance, usability, compatibility, and maintainability.

The strategy applies proportionately across milestones and does not create an independent implementation milestone or require every testing technique for every change.

Cross-milestone responsibilities include:

- Maintaining traceability between product requirements, architectural invariants, implementation, and verification evidence.
- Evaluating product assumptions and customer acceptance independently of implementation correctness.
- Selecting verification techniques according to risk, complexity, and consequences of failure.
- Testing failure paths, interruptions, retries, concurrency, and recovery where relevant.
- Protecting persisted data, historical consistency, schema compatibility, and lifecycle guarantees.
- Evaluating security, privacy, and safety at trust boundaries.
- Establishing repeatable performance baselines and investigating meaningful regressions.
- Expanding stability, capacity, scalability, and resource-pressure testing as representative workloads and operational requirements become available.
- Improving test effectiveness through mutation testing, property-based testing, model-based testing, fuzzing, and fault injection where justified.
- Preserving truthful verification records and distinguishing local verification from integration, release, and production evidence.
- Reviewing significant defects and incidents for implications to requirements, architecture, verification, and operational controls.

Performance and stability assurance will expand in stages:

1. **Foundational implementation:** Establish targeted correctness tests and initial repeatable performance and storage baselines where useful.
2. **Historical query and reconstruction capabilities:** Evaluate query complexity, reconstruction cost, history growth, snapshot behavior, and retention-related resource consumption.
3. **Advanced simulation and workload capabilities:** Expand representative concurrent-load, capacity, stability, overload, and resource-pressure evaluation.
4. **Operational maturity:** Introduce sustained-load, recovery, production-observability, and capacity-regression practices as deployment conditions and operating expectations become established.

Numerical performance targets must be grounded in representative workloads, intended hardware, and product expectations. Do not introduce arbitrary universal thresholds before those conditions are understood.

The strategy guides implementation and verification planning but does not silently expand active iteration scope. Specialized test infrastructure is introduced when a concrete risk or capability justifies its cost.

**Authoritative reference:** `docs/QUALITY_VERIFICATION_AND_OPERATIONAL_ASSURANCE_STRATEGY.md`

---

## 10. Requirement Traceability

PRD requirement IDs are the stable identifiers for product requirements.

Implementation plans, test descriptions, and verification records should use these IDs where applicable.

Examples:

- `INS-010 - creates independent instances of the same environment`
- `ZON-012 - preserves zone identity when its assignment changes`
- `CLK-006 - applies a new time rate from the moment it is changed`
- `SEC-010 - prevents normal operations before authoritative state initialization`

Do not rename or renumber existing requirement IDs merely to improve grouping or formatting.

Where multiple requirements overlap, identify a primary verification and cross-reference the related requirements rather than creating redundant tests.

The PRD remains authoritative for exact requirement wording and acceptance criteria.

---

## 11. Open Decisions and Scheduling Constraints

The roadmap does not settle unresolved architectural questions.

Examples include:

- Final renderer selection.
- Sanctuary Coordination Layer transport and topology.
- Detailed synchronization semantics.
- Implementation-level workload scheduling algorithms, process-specific fidelity parameters, operational thresholds, and hardware capacity targets following ADR-0008.
- Music Assistant integration design.
- Audio rendering and spatialization approach.
- Lighting capability abstraction and hardware support.
- Satellite1 and Frigate integration decisions.
- Spare Oom integration or application hosting decision.
- Long-term Portal identity and shared-service architecture.
- Failure and recovery policy for assignments referencing unavailable or retired Environmental Instances.
- Experience compatibility and conflict-arbitration rules.
- Presentation-resource ownership and composition across concurrent experiences.
- Experience lifecycle persistence and recovery requirements.

These decisions must be evaluated in the appropriate technical or product document before implementation treats them as settled.

New integrations or capabilities may be added to the research register without changing active milestone scope.

A change to active milestone scope should be deliberate and should account for its effect on dependencies, verification, and delivery.

---

## 12. Immediate Delivery Sequence

Milestone 4 — Persistence, Instance Lifecycle, and Zone Assignment — is complete and merged.

Milestone 5 — Environmental Simulation and Clock Refinement — is in progress.

Completed implementation iterations have established canonical simulated time, deterministic temperature and wind evolution, a reusable environmental relaxation helper, and absolute simulated-time and event occurrence contracts.

Architectural evaluations have established the direction for simulated-time scheduling, probabilistic behavior, external influence, Environmental Instance branching and convergence, historical-state preservation and reconstruction, and simulation workload management and adaptive level of detail.

The current delivery sequence is:

1. **Establish foundational simulation history persistence.** Implement immutable historical-record and snapshot contracts, stable record identity and deterministic ordering, versioned SQLite persistence, and atomic persistence of authoritative changes with their required history records according to ADR-0007.
2. **Implement historical queries and reconstruction.** Add the read-oriented historical query boundary and snapshot-assisted reconstruction, including explicit completeness guarantees within retention coverage and defined behavior outside that coverage.
3. **Implement Environmental Instance branching and convergence according to ADR-0006.** This work depends on the completed and verified simulation-history foundation and reconstruction capabilities. Preserve source instances and histories, establish independent branch state and simulated clocks, create converged results as new instances, and retain explicit lineage to contributing histories. Restoration must not erase or rewrite historical lineage.
4. Continue expanding deterministic environmental simulation and its supporting process contracts.
5. Implement simulation workload management and adaptive fidelity according to ADR-0008 when its implementation dependencies and scope are ready.
6. Preserve the separation between environmental simulation, instance lifecycle, zone assignment, experience orchestration, and presentation coordination.

The history foundation and reconstruction work must be established before branching and convergence implementation begins. Branching and convergence remain a distinct planned implementation task; they are not part of the initial history-persistence foundation.

Performance regression testing and capacity evaluation are continuous engineering responsibilities. They should inform implementation and architectural tuning rather than being postponed until the end of the milestone.

Milestone 6 and subsequent milestones remain planned. They should not become active until their dependencies and implementation scope are appropriately established.

Do not treat local implementation or verification as equivalent to a Git commit, merge, release, or deployment. Those are separate delivery decisions.

Iteration 5.12 established and verified the foundational simulation-history persistence contracts and SQLite implementation according to ADR-0007. Historical query APIs and snapshot-assisted reconstruction remain the next implementation task. Branching and convergence remain dependent on the completed and verified history foundation and reconstruction capabilities.

---

## 13. Change Management

This roadmap is expected to evolve as the project develops.

When a new capability, integration, or architectural concern emerges:

1. Identify whether it changes product requirements, architecture, or delivery sequencing.
2. Update the PRD if it introduces or changes product behavior.
3. Update the Technical Reference if it changes architecture, boundaries, or technical decisions.
4. Update this roadmap if it changes delivery scope, dependencies, or priorities.
5. Preserve existing requirement IDs.
6. Record decisions and unresolved questions rather than silently assuming answers.

A research candidate does not automatically become an approved dependency.

A planned milestone does not become active until its scope and dependencies are ready.

---

## 14. Guiding Principle

The Sanctuary should be built as a reliable environmental simulation and orchestration platform first, then expanded through replaceable integrations and presentation capabilities.

The system must remain coherent when a renderer disconnects, a speaker becomes unavailable, a home automation integration fails, or a future application is not installed.

**The environment belongs to the Atmosphere Engine. Presentation and physical execution are ways of experiencing it, not the source of its existence.**
