# The Sanctuary — Atmosphere & Immersion Engine

## Technical Reference v1.11

**Document purpose:** Living architectural reference for the technical systems, software, programming, integrations, automation, and environmental simulation capabilities of The Sanctuary.

**Revision:** 1.11
**Updated:** December 24, 2026

---

# 1. Project Vision

The Sanctuary's Atmosphere & Immersion Engine is intended to transform ordinary rooms into immersive environments that can be selected, coordinated, and changed at the push of a button.

The system should be capable of creating the impression of being somewhere else through coordinated visual environments, sound, lighting, environmental effects, and eventually more advanced sensory elements.

The experience should be dynamic rather than limited to static scenes. Environments should evolve naturally, respond to context, and maintain continuity over time.

The system should ultimately support multiple environments operating simultaneously throughout the home, with the ability to share experiences across zones or operate independently.

## Guiding principles

1. **Immersion:** Create convincing, cohesive environments rather than collections of unrelated effects.
2. **Flexibility:** Experiences should be selectable and changeable without rebuilding the underlying system.
3. **Continuity:** Environments should evolve and maintain persistent state.
4. **Modularity:** Environments, applications, hardware, and integrations should be independently extensible.
5. **Interoperability:** Sanctuary systems should communicate through shared interfaces rather than bespoke connections.
6. **Reliability:** Essential household and security functions must remain reliable and independent of optional immersive experiences.
7. **Privacy:** Prefer local control and local data management where practical.
8. **Scalability:** The architecture should support additional rooms, displays, sensors, devices, and environmental capabilities.
9. **Graceful degradation:** A failure in one subsystem should not unnecessarily disable the others.
10. **User control:** Automatic behavior must remain understandable, controllable, and overridable.

---

# 2. Established Home-Wide Requirements

## 2.1 Independent and shared environmental experiences

Every Sanctuary zone must be capable of selecting and operating an entirely different environment from every other zone.

For example:

- Office: Ancient Woodland in Erudôr, a quiet and calm evening.
- Living room: A pirate ship deck in the rain.
- Another zone: A snowy afternoon in the Swiss Alps.

The architecture must also support:

- Multiple zones sharing one environmental instance.
- Different zones presenting different perspectives of the same instance.
- Independent instances of the same environment.
- Temporary synchronization between otherwise independent zones.
- Selected groups of zones sharing an instance while other zones remain independent.
- Dynamic reassignment between these configurations.

## 2.2 Environmental instance and zone assignment capabilities

A zone must be able to:

- Start a new environmental instance.
- Join an existing instance.
- Leave an instance.
- Switch to a different environment.
- Synchronize with another zone.
- Operate independently.
- Temporarily synchronize for a shared event.
- Use its own presentation and immersion settings.

## 2.3 Environmental continuity

Shared instances may eventually maintain common:

- Geography and spatial coordinates.
- Time and seasonal progression.
- Weather systems.
- Wildlife and persistent entities.
- Environmental events.
- Sound sources and spatial relationships.

The architecture should permit these capabilities without requiring a fully explorable 3D world in the first implementation.

## 2.4 Hardware flexibility

Different zones may have different display sizes, orientations, resolutions, computing capabilities, audio equipment, and physical effects.

The system must account for these differences without requiring identical hardware in every zone.

---

# 3. Family & Household Portal

## 3.1 Reference project: The Burrow

The Burrow, created by NetworkChuck, is the preferred starting reference for the Family & Household Portal.

Repository: https://github.com/theNetworkChuck/the-burrow

The Burrow provides a self-hosted family command center with capabilities such as:

- Household calendar and countdowns.
- Chores and rewards.
- Groceries and dinner planning.
- Family notes and messages.
- Photos and memories.
- Timers.
- Music.
- Household map and smart-home controls.
- Wall-mounted dashboard.

Its modular architecture and customization-oriented approach are particularly relevant.

## 3.2 Established decisions

- Adapt The Burrow to The Sanctuary.
- Erudôr will be one visual theme.
- Additional interchangeable themes will be developed.
- Themes must remain separate from application functionality, household data, permissions, and behavior.
- The system should support different themes across users, devices, and displays where practical.
- Exact theme inheritance and user preference behavior remain open.

## 3.3 Separation from the Atmosphere Engine

The Family Portal and Atmosphere Engine are distinct applications.

The Family Portal may request an environmental experience or display relevant environmental information, but it should not need to know how the Atmosphere Engine internally implements simulation, rendering, or audio.

The Atmosphere Engine should not need to know how the Family Portal stores household calendars, chores, or family data.

## 3.4 Spare Oom Integration

The Spare Oom application (https://github.com/calionestevar/SpareOom) should be considered as a candidate application within the broader Sanctuary ecosystem, managing homeschool-planning and adjacent tasks.

---

# 4. Reference Projects and Their Roles

## 4.1 Roomscape — Hands On Katie

Repository: https://github.com/HandsOnKatie/Roomscape

Roomscape is a reference for coordinated environmental presentation.

Its architecture includes:

- Central Node.js Conductor.
- Browser-based control interface.
- Browser-based display clients.
- Home Assistant integration.
- Music Assistant integration.
- WebSocket state synchronization.
- Coordinated display content, lighting, audio, effects, and transitions.

Its strongest architectural ideas are:

- Authoritative state management.
- Hub-and-spoke coordination.
- Reconnecting clients.
- Coordinated presentation.
- Modular theme and content organization.
- Timed and randomized ambient events.

### Limitations relevant to The Sanctuary

Roomscape is primarily a media and smart-home orchestration system rather than a full environmental simulation engine.

Its existing model centers on one room-wide active mode and a configured group of displays. Its global state model, global audio director, and display assignments would require substantial modification to support independent environmental instances and arbitrary zone combinations.

### Current direction

Build a new Atmosphere Engine core, borrowing and adapting Roomscape's useful presentation, synchronization, transition, audio, and device-integration concepts.

Do not assume the entire Roomscape application should be forked and expanded wholesale.

Individual components should be evaluated for reuse.

## 4.2 The Burrow — NetworkChuck

Repository: https://github.com/theNetworkChuck/the-burrow

Role: Family & Household Portal reference and potential starting foundation.

The Burrow is not intended to become the Atmosphere Engine.

Its modular application architecture, local-first data model, integrations, and wall-dashboard concepts are useful references.

## 4.3 Home Assistant

Home Assistant is the leading candidate for the Sanctuary's physical device integration and automation backbone.

Potential responsibilities:

- Lighting and smart-device control.
- Sensors and environmental measurements.
- Physical-device automation.
- Device availability and status.
- Integration with security systems.
- Routing commands to physical hardware.

Home Assistant should not own the Atmosphere Engine's sophisticated environmental simulation or world state.

---

# 5. Sanctuary Coordination Layer

## 5.1 Established decision

Sanctuary applications and systems should communicate through a shared coordination interface rather than creating direct, bespoke integrations between every application.

This is an architectural responsibility, not necessarily a single monolithic service.

## 5.2 Communication concepts

The interface should support:

- **Commands:** Requests for a system to perform an action.
- **Events:** Announcements that something has happened.
- **State:** Current conditions and system status.
- **Queries:** Requests for information.
- **Permissions:** Authorization to perform actions or access information.

Messages should use consistent structures for identifiers, timestamps, source and destination, payloads, errors, and authorization context.

## 5.3 Architectural separation

The Family Portal should be able to request an experience without knowing how the Atmosphere Engine implements it.

The Atmosphere Engine should be able to request physical lighting changes without knowing the internal details of Home Assistant.

Home Assistant should not need to know the internal simulation rules of an environment.

## 5.4 Provisional topology

The current working hypothesis is:

- Sanctuary Coordination Layer: shared system communication.
- Atmosphere Engine: environmental experience and simulation.
- Home Assistant: physical device integration and automation.
- Music Assistant or another appropriate service: audio playback.
- Family Portal: household interaction and command interface.

The exact messaging protocol, event transport, deployment topology, and technology choices remain open.

---

# 6. Atmosphere Engine Architecture

## 6.1 Core responsibility

The Atmosphere Engine owns:

- Environmental definitions.
- Environmental instances.
- Environmental state and continuity.
- Time, weather, ecology, wildlife, and events.
- Zone assignments.
- Environmental transitions.
- Experience orchestration.
- Presentation instructions.
- Synchronization between zones and instances.
- Environment definition version compatibility.
- Stable zone identity and independent zone assignment management.
- Persistent and temporary zone assignments.
- Definition-version-aware instance restoration and migration.
- Stable zone identity and zone lifecycle.
- Persistent and temporary zone assignment management.
- Effective assignment resolution using active assignment records and activation order.
- Experience lifecycle and orchestration, including concurrent experiences.
- Experience compatibility and presentation-resource coordination.

## 6.2 Environment Definition

An Environment Definition describes what an environment is and how it behaves.

It may include:

- Geography and terrain.
- Vegetation and wildlife.
- Climate and ecological rules.
- Environmental assets.
- Audio resources.
- Visual resources.
- Behavior definitions.
- Environmental events.
- Supported presentation capabilities.

Examples:

- Ancient Woodland — Erudôr.
- Pirate Ship — Open Sea.
- Swiss Alps.
- Enchanted Library.

An Environment Definition is reusable and does not represent one particular evolving occurrence.

Environment Definitions should be versioned. An Environmental Instance should retain its association with the specific definition version under which it was created. Introducing a newer definition version should not silently change the behavior or interpretation of existing instances.

When restoring an instance, the system should verify compatibility with its associated definition version. Incompatible instances require an explicit migration or should fail safely without silently discarding or reinterpreting their state.

## 6.3 Environmental Instance

An Environmental Instance represents one particular evolving occurrence of an Environment Definition.

It owns:

- Current environmental time.
- Season and weather.
- Ecological conditions.
- Wildlife activity.
- Active environmental events.
- Persistent environmental state.
- Instance history and continuity.

Multiple independent instances may use the same Environment Definition.

For example, two instances of Ancient Woodland may have different times, seasons, weather, and wildlife activity.

Each Environmental Instance should retain its Environment Definition version association as part of its persistent identity and state.

Instance lifecycle and state should remain independent of the zones currently assigned to that instance. Removing or changing a zone assignment should not implicitly modify, synchronize, or retire the instance.

## 6.4 Zone Assignment

A Zone represents a stable physical or logical presentation location. Its identity is independent of the Environmental Instance it presents and the presentation systems assigned to it.

Zone Assignment is a distinct domain responsibility. It determines which Environmental Instance a zone should currently present without owning or modifying that instance's simulation state or lifecycle.

A zone supports:

- One persistent environment assignment.
- Zero or more active temporary environment replacements.
- Explicit assignment identity and lifecycle.
- Effective assignment resolution based on the active assignments and their activation order.

The most recently activated temporary replacement that remains active takes precedence.

Ending a temporary replacement removes or ends only that assignment. Other active replacements remain in effect. When no temporary replacement remains active, the zone resolves to its current persistent assignment.

Temporary replacements may end out of order. The system must resolve the effective assignment from the remaining active records rather than relying on a saved previous-instance snapshot.

Changing the persistent assignment while temporary replacements are active changes the eventual restoration target without displacing the currently effective temporary replacement.

Assignments must reference eligible Environmental Instances. An unavailable or retired assigned instance must not cause its assignment to be silently discarded. The resulting failure and recovery policy remains to be defined.

Zone Assignment Management is independent of Environmental Instance creation, simulation, and retirement. It is also distinct from Experience Orchestration.

Zone-specific presentation and external-context preferences may differ without changing the authoritative simulation state of a shared Environmental Instance. Any configuration that requires independently evolving environmental state must use an explicit Environmental Instance branching operation. Such an operation requires explanation and confirmation and is governed by ADR-0006. Zone Assignment itself must not silently create branches or modify instance simulation policy.

## 6.5 Experience

An Experience is a first-class orchestration concept representing a coordinated presentation or interaction involving one or more Environmental Instances, zones, and presentation capabilities.

An Experience does not own the simulation state or lifecycle of the Environmental Instances it references. It does not replace the Zone Assignment Manager.

An Experience may:

- Overlay an existing environment with additional presentation or interaction behavior.
- Temporarily replace a zone's assigned environment.
- Coordinate multiple zones or Environmental Instances.

A temporary environment replacement changes the effective Zone Assignment. An overlay adds presentation or interaction behavior without replacing the underlying environment assignment.

The Experience Orchestrator manages experience activation, duration, dependencies, priorities, and termination. It must support multiple compatible active experiences.

Ending or failing one experience must not inadvertently terminate, alter, or destroy unrelated active experiences or Environmental Instances.

Compatibility, priority arbitration, resource ownership, and presentation composition require explicit policies. Those detailed policies remain future design work.

## 6.6 Zone Presentation

Zone Presentation describes how a zone presents its effective Environmental Instance and any applicable experience overlays. It does not own the zone's persistent or temporary assignments.

It determines:

- Assigned displays and rendering clients.
- Visual perspectives and content.
- Audio outputs and spatial sound.
- Lighting instructions.
- Physical effects where supported.
- Rendering quality and performance settings.
- Transitions and immersion level.

A zone can be assigned to any compatible Environmental Instance.

Zone identity should remain stable independently of its current Environmental Instance and Zone Presentation assignments. Assignment changes must not change the identity of the zone.

Persistent assignments and temporary replacements must be represented distinctly. The most recently activated temporary replacement that remains active takes precedence. Temporary replacements may end out of order without disturbing other active replacements. When no temporary replacements remain, the zone resolves to its current persistent assignment. Changing the persistent assignment while temporary replacements are active changes the eventual restoration target. Unavailable-assignment failure and recovery behavior remains subject to the open technical policy.

## 6.7 Internal coordination

The Atmosphere Engine should have its own internal coordinator, conceptually similar to Roomscape's Conductor.

This coordinator owns the Atmosphere Engine's internal state and manages communication between:

- Environment library.
- Instance manager.
- Zone manager.
- Simulation systems.
- Audio and visual directors.
- Rendering clients.
- Device adapters.

The Zone Assignment Manager and future Experience Orchestrator within the internal coordinator have distinct responsibilities apart from the Instance Manager and presentation directors.

The coordinator must remain distinct from the Sanctuary-wide Coordination Layer.

---

# 7. Environmental Awareness and Simulation

## 7.1 Environmental selection versus environmental context

These are separate concepts.

**Environmental selection:** The user chooses the world or place they want to experience.

**Environmental context:** External information and internal environmental rules influence how that world evolves.

External context may include:

- Local weather.
- Temperature.
- Humidity.
- Wind.
- Precipitation.
- Sunrise and sunset.
- Time of day.
- Season.
- Recent weather history.
- Forecasts and other relevant information.

**Wind representation:** The canonical `EnvironmentalConditions.wind` value represents wind speed in meters per second (m/s). This unit applies consistently to environmental state and coordination snapshots. Wind direction, gust speed, and turbulence are not represented by this scalar.

### External observations, simulation inputs, state, and presentation

The system must distinguish four related but independent layers:

1. **External observations:** Information reported by external sources, such as local temperature, precipitation, wind, humidity, and forecasts. Observations retain source identity and temporal provenance.
2. **Interpreted environmental context:** Normalized, validated information selected for use by the engine. Configured policies determine which observations influence which simulation processes and how strongly.
3. **Simulated environmental state:** The authoritative state of an Environmental Instance. Simulation processes evolve this state over simulated time; external observations do not directly become authoritative state merely because they were received.
4. **Presentation:** The visual and audible communication of environmental information to a zone. A presentation may communicate external observed conditions independently of the instance's simulated conditions.

External context may influence individual simulation variables independently. For example:

- An external temperature observation may provide an equilibrium target toward which simulated temperature gradually evolves.
- An external precipitation observation must not automatically cause simulated precipitation.
- An outdoor environment may explicitly configure precipitation to follow observed local conditions.
- An indoor environment may present outside rain through a window or as ambient sound while its simulated interior remains dry.
- A presentation may show external conditions and simulated conditions together, provided their meanings remain distinguishable.

Manual overrides and autonomous simulation remain valid operating modes. The absence, staleness, or failure of an external source must not silently invalidate the simulated world.

Provider-specific acquisition and normalization belong behind external integration boundaries. Simulation processes consume validated inputs and must not depend on a particular weather provider.

## 7.2 Ecological interpretation

External conditions should influence the selected environment in a contextually appropriate way.

For example, local rain should not simply cause a generic rain overlay. In Ancient Woodland, it might influence:

- Soil and vegetation moisture.
- Water sounds.
- Leaf movement.
- Wildlife behavior.
- Cloud cover and lighting.
- Streams and other water features.

Manual overrides must always be possible.

For example, the user may choose a bright summer afternoon in Erudôr even when it is snowing outside.

## 7.3 Simulation and presentation separation

**Established architectural direction:** Environmental simulation must remain independent of rendering and presentation clients.

The world should continue evolving even if a display is turned off or disconnected.

Display reconnection must not restart the environmental instance.

A zone joining an existing instance should receive its current state rather than create a new simulation.

## 7.4 Environmental Simulation, Scheduling, and Occurrence Generation

**Architectural direction:** Use a hybrid event-driven and time-stepped simulation model.

Time-stepped updates are suitable for continuous processes such as:

- Weather progression.
- Wind.
- Water movement.
- Environmental conditions.
- Gradual ecological changes.

Event-driven updates are suitable for:

- Wildlife calls and behavior events.
- Storms beginning or ending.
- Seasonal events.
- Environmental discoveries.
- Other discrete occurrences.

### Occurrence and process separation

A discrete environmental occurrence records that an event happened at a particular point on an Environmental Instance's simulated timeline. It does not, by itself, define or simulate the complete behavior or consequences of the associated phenomenon.

Ongoing and evolving behavior belongs to the appropriate environmental simulation processes. An occurrence may initiate, terminate, or otherwise relate to those processes, but should not become a container for all their evolving state.

Individual simulated phenomena should exhibit meaningful variation rather than repeatedly following an identical predefined sequence. Their development should remain coherent over time and respond appropriately to environmental conditions and simulation context.

Where stochastic behavior is used, it should contribute plausible variation rather than arbitrary changes. Simulation design should preserve reproducibility where determinism is required for testing, recovery, or continuity.

The simulation core provides a deterministic weather-transition occurrence operation. It records an already-determined transition between two valid weather conditions using the existing `EnvironmentalEventOccurrence` contract. Each occurrence records the previous and resulting weather conditions, a caller-supplied identity, and the absolute simulated-time coordinate at which the transition occurred. If the weather condition is unchanged, no occurrence is produced.

This operation does not determine when transitions happen, schedule or generate weather changes, or simulate ongoing weather behavior.

### Simulated-time scheduling

**Established architectural decision — ADR-0004:** Scheduled environmental behavior uses the owning Environmental Instance's simulated clock as its authoritative time domain.

Real-world time determines how quickly simulated time advances. It does not independently determine when an instance-owned schedule becomes due.

Consequently:

- Pausing an instance pauses the progression of its schedules.
- Accelerating an instance causes scheduled behavior to become due sooner in real time.
- Changing an instance's time rate does not change existing simulated-time due coordinates.
- Restart and downtime recovery preserve schedule meaning.
- Each Environmental Instance has independent scheduling progression.
- Retired instances do not continue normal schedule execution.

A schedule definition describes when or under what time-based rule a behavior may occur. An occurrence records an individual event produced by that schedule.

A one-time schedule produces at most one occurrence. A future recurring schedule may produce multiple independently identified occurrences. Each occurrence retains a reference to its originating schedule and its own simulated-time coordinate.

The initial scheduling implementation should support one-time schedules as a proof of concept. The model should accommodate future recurrence without requiring a fundamental redesign. Recurrence may be deterministic or may allow variable occurrence times; the architecture must not assume that every future occurrence can be predicted in advance.

### Scheduling evaluation semantics

For simulated-time advancement from `t0` to `t1`, scheduled occurrences are evaluated over:

`(t0, t1]`

The starting coordinate is excluded and the ending coordinate is included.

When multiple occurrences become due:

1. Identify eligible occurrences within the advancement interval.
2. Order them by scheduled simulated-time coordinate.
3. Resolve equal-time ordering using stable identity-based ordering.
4. Prevent duplicate processing of an occurrence.

Evaluation must not depend on database retrieval order or incidental application iteration order.

### Missed-occurrence policies

Different environmental behaviors require different treatment when occurrences become due during downtime or another delayed evaluation.

The architecture recognizes three policy categories:

| Policy   | Meaning                                                             |
| -------- | ------------------------------------------------------------------- |
| Replay   | Process every missed occurrence.                                    |
| Coalesce | Combine missed occurrences into an appropriate consolidated update. |
| Skip     | Discard occurrences that are no longer relevant.                    |

The appropriate policy belongs to the behavior rather than the instance clock.

The architecture must distinguish an occurrence becoming due from its effects being successfully applied. Future execution and persistence mechanisms must support safe recovery and duplicate prevention.

Exact execution, transaction, and idempotency mechanisms remain implementation decisions.

### Probabilistic simulation

**Established architectural decision — ADR-0004:** Probabilistic environmental behavior is a separate simulation mechanism, not a type of schedule.

Scheduling and probabilistic simulation may both produce environmental occurrences and share appropriate occurrence contracts and downstream processing semantics. They retain separate evaluation responsibilities.

Future probabilistic simulation design should consider both:

- Individual occurrence probabilities or rates.
- Relative weighted selection among eligible behaviors, with optional activity budgets controlling occurrence density.

Selection weights and activity costs are distinct concepts and should not be assumed to be interchangeable. Environmental conditions may influence eligibility and likelihood.

Deterministic random derivation should be considered where reproducibility is required. Hash-based derivation and canonical simulation windows are candidate approaches. Random decisions should not depend unintentionally on incidental evaluation frequency or arbitrary advancement interval boundaries.

These are deferred design considerations. The probability model, random derivation, activity-budget semantics, and associated contracts must be evaluated and decided when probabilistic simulation is scheduled for implementation.

### External stimuli and context-sensitive behavior

**Established architectural direction — ADR-0005:** Environmental behavior may arise through autonomous simulation, scheduling, external stimuli, and interpreted environmental context. These mechanisms may interact while retaining distinct responsibilities.

External stimuli may either directly request an occurrence or influence the probability of eligible behavior without guaranteeing an occurrence. An external input is not automatically an occurrence and must not directly mutate authoritative environmental state.

Probabilistic simulation should support individual probabilities or rates and relative weighted selection among eligible behaviors. Environmental conditions may influence both eligibility and likelihood.

Eligibility constraints and selection weights are distinct:

- Eligibility determines whether a candidate may occur under current conditions.
- Selection weights influence relative likelihood among eligible candidates.

A high selection weight must not implicitly bypass a hard eligibility constraint.

An external stimulus may initiate selection from a configured occurrence pool. Pools may contain different occurrence categories, and candidate eligibility and selection may depend on environmental conditions and configured rules.

Pool behavior may explicitly respect or selectively override designated environmental constraints. Constraint bypass is never implicit or universal.

When no candidate is eligible, a pool may use a configured policy:

- **Reject:** Do not generate an occurrence.
- **Defer:** Retain the accepted trigger for later evaluation until eligibility or expiration.
- **Fallback:** Select a designated alternative.
- **Override:** Explicitly bypass a configured constraint.

Acceptance of an external trigger is distinct from successful occurrence generation. Deferred triggers retain identity and provenance, and repeated delivery must not create duplicate effects.

A pool is a selection mechanism and is not necessarily a probabilistic simulation process.

### External influence lifecycle

External influences may have immediate, temporary, or persistent lifetimes.

Temporary influence duration is measured in simulated time and therefore follows the owning Environmental Instance's pause and acceleration semantics. Persistent influences remain until an explicit termination condition or intervention occurs.

Multiple influences may be handled through configured policies, including independent stacking, combination, refresh, replacement, accumulated thresholds, and explicit conflict resolution.

Influence strength and duration are independent dimensions. A new input may strengthen an influence, extend its duration, affect both, or refresh it without changing either dimension.

Ongoing influences may decay gradually according to simulated time. Different influence types may use different decay rates or curves. New inputs may refresh or strengthen a decaying influence.

Natural decay is distinct from explicit withdrawal or termination. Reaching zero strength is not necessarily equivalent to explicit termination.

Influence provenance and relevant lifecycle state must remain available throughout the influence's lifetime and survive persistence and restart.

The exact probability model, pool-selection algorithm, influence contracts, decay curves, conflict policies, and persistence mechanisms remain future implementation decisions.

### Zone-specific policy and authoritative instance state

Zone Presentation may independently determine how external observations and simulated conditions are presented. Zone-specific presentation preferences do not imply ownership of simulation state.

Simulation policies that alter authoritative environmental state belong to the Environmental Instance. Multiple Zones sharing one instance therefore share its authoritative simulation policy and evolving state.

If a Zone requests a configuration that requires independently evolving environmental state, the system must propose an explicit instance branch and explain its consequences before obtaining confirmation. It must not silently diverge shared state.

### Environmental Instance branching and convergence

**Established architectural direction — ADR-0006:** Environmental state divergence is represented by explicit Environmental Instance branching.

A branch creates a new Environmental Instance from the current state of a source instance. The branch receives its own identity, clock, schedules, and evolving state. The source remains historically identifiable and recoverable.

Branching requires an explanation of its consequences and explicit confirmation. It must not occur implicitly as a side effect of Zone configuration.

Convergence is also explicit and requires confirmation. It creates a new Environmental Instance whose initial state is derived by reconciling the selected branches. It does not overwrite either source branch.

The original instance and all branches remain historically identifiable after convergence. The original may be restored without erasing branch or convergence history. Restoration of an Environmental Instance is not a whole-application rewind.

The exact state-copying semantics, clock initialization, reconciliation algorithm, lifecycle transitions, lineage schema, and retention policy remain future design decisions.

### Architectural responsibilities

The following responsibilities remain separate:

- Environment Definitions describe reusable environmental configuration and rules.
- Environmental Instances own runtime environmental state, simulated clocks, and instance-specific schedule state.
- Scheduling evaluation identifies scheduled occurrences that become due.
- Probabilistic simulation independently evaluates chance-based environmental behavior.
- Simulation core provides deterministic domain calculations and contracts without persistence, server timer, or presentation dependencies.
- Application orchestration coordinates advancement, evaluation, execution, and persistence.
- External influence handling validates and interprets incoming stimuli and manages configured influence lifecycles.
- Occurrence selection evaluates candidate eligibility and selection policy independently of the process that initiates selection.
- Environmental Instance lifecycle orchestration coordinates explicit branching, convergence, and restoration.
- Zone Assignment and Zone Presentation do not own shared instance simulation state.

The InstanceManager must not become a general-purpose simulation engine. Scheduling and probabilistic simulation must not own rendering or presentation responsibilities.

### Instance clocks and continuity

Each Environmental Instance maintains its own simulated clock, independently of server wall-clock time and presentation-client clocks.

The simulated clock advances according to the instance's configured time rate. A time-rate change takes effect from the moment it is applied: elapsed time before the change is calculated using the previous rate, and subsequent elapsed time uses the new rate.

Pausing is represented independently of the configured time rate. Pausing must not discard the configured rate, and resuming must not introduce unintended elapsed-time jumps.

The implementation calculates progression from timestamps rather than relying on timer callback frequency. This allows instances to recover after service restarts and account for elapsed offline time.

An intentionally paused instance remains paused during offline periods. Active instances continue their simulated progression across downtime according to their persisted clock configuration.

## 7.5 Simulation Workload and Adaptive Level of Detail

**Established architectural decision — ADR-0008:** The simulation architecture defines hierarchical, dynamically allocated workload management and adaptive process-level fidelity.

The workload-management architecture defines how computational resources are allocated across active Environmental Instances and their simulation processes. Simulation workload management remains independent of rendering and presentation quality. Display activity alone does not determine authoritative simulation priority or fidelity.

### Simulation subsystems

Potential independent simulation subsystems include:

| Subsystem            | Responsibility                                          |
| -------------------- | ------------------------------------------------------- |
| Time and seasons     | Environmental clock and seasonal progression            |
| Weather and climate  | Temperature, precipitation, wind, humidity, cloud cover |
| Ecology              | Vegetation, habitats, natural cycles                    |
| Wildlife             | Activity schedules, movement, behavior, sound events    |
| Environmental events | Storms, fog, migrations, unusual events                 |
| World state          | Persistent conditions and history                       |
| External context     | Local weather, sunrise/sunset, forecasts, other data    |

These subsystems do not require permanent, uniform simulation fidelity. Individual processes may receive different levels of computational detail according to their semantics, relevance, activity, and resource requirements.

### Adaptive process-level fidelity

Fidelity is managed at the process or workload level rather than assigned permanently to an entire Environmental Instance or subsystem.

The system may adjust three independent dimensions:

- **Evaluation frequency:** How often a process evaluates or advances.
- **Model complexity:** The computational complexity and detail of its model.
- **Spatial granularity:** The resolution at which it represents environmental state.

These dimensions may change independently. A process may retain a detailed model while evaluating it less frequently, or use a broader spatial representation while maintaining a frequent evaluation cadence.

Increasing fidelity refines existing authoritative state rather than restarting the process. Reducing fidelity consolidates or approximates state without silently discarding meaningful outcomes, consequences, or required historical information.

Process semantics determine which approximations and deferrals are safe. Computational expense or low scheduling priority alone does not establish permission to approximate.

Presentation-level effects are not a simulation fidelity level. Rendering quality, frame rate, and visible detail remain presentation responsibilities.

### Workload allocation and resource management

Workload allocation follows a hierarchy:

1. Global capacity coordination and admission.
2. Environmental Instance resource allocation and process organization.
3. Individual process and work-item scheduling.

Capacity is dynamically shared rather than divided into fixed per-instance quotas. Allocation considers environmental relevance, process activity, temporal urgency, accumulated delay, dependency impact, approximation error, recovery obligations, computational demand, and safe execution efficiency.

Computational cost, environmental priority, and processing progress are distinct measurements. Cost informs allocation but does not automatically reduce environmental importance.

The global manager enforces bounded resource commitments and coordinates allocation. Instance-level managers organize process work within those limits.

Logical capacity budgets distinguish reserved, flexible, and emergency work. Unused reserved capacity may be reclaimed for useful work when safe. Emergency capacity is limited to eligible critical transitions and recovery obligations.

The system recognizes normal, constrained, and overloaded operating conditions. Constrained operation may use permitted fidelity reductions, prioritization, batching, generation control, and safe deferral. Overload is an explicit operational condition in which permitted adaptations cannot maintain required behavior or guarantees.

Authoritative continuity, correctness-sensitive work, and mandatory obligations must not be silently discarded or weakened to accommodate resource pressure.

### Scheduling responsiveness and backlog management

Scheduling responsiveness is adaptive and consequence-aware. Work types define stable semantic timing and correctness constraints, while current environmental conditions determine the appropriate responsiveness class:

- Immediate / correctness-sensitive.
- Urgent / time-sensitive.
- Adaptive / relevance-driven.
- Background / refinement.

Hard temporal constraints and maximum acceptable delays are defined by process semantics. Other work is governed by relative priority and adaptive escalation. Scheduling tie-breaking is deterministic, and bounded priority aging operates within equal-precedence groups.

Outstanding work is distinguished as ready, dependency-blocked, deferred, or recovery-required. Backlog pressure accounts for computational demand, resource consumption, age, dependencies, persistence and recovery obligations, and expected incoming work rather than queue length alone.

The scheduler uses consequence-aware escalation and dynamic weighted fairness across eligible instances. Logical minimum-service opportunities protect eligible lower-priority work without permanently reserving unused capacity.

### Batching, dependencies, and failure containment

Compatible work may be grouped into opportunistic batches, and large workloads may be subdivided when process semantics permit independent progress.

Batching must not delay urgent work or compromise instance isolation, causal ordering, synchronization, or independent failure boundaries. A failure should affect only the work requests within its actual failure scope.

Each independently completed work unit has its own atomic authoritative commit boundary, including required historical outcome records. Successful work remains committed when unrelated batch members fail. Failed commits must not publish partially persisted authoritative state or incomplete history.

Process dependencies distinguish prerequisites, synchronization requirements, and informational relationships. Consuming processes define acceptable information staleness.

Cross-process consistency uses strict synchronization, bounded staleness, eventual convergence, or deferred execution according to process semantics.

Cancellation, supersession, and backpressure are also process-semantic. Mandatory authoritative obligations cannot be silently suppressed. Backpressure operates globally, per instance, and per process, with bounded dependency-aware propagation.

### Policy configuration and determinism

Workload policies use versioned configurations. New instances inherit global defaults, while existing instances retain their assigned policy version until an explicit controlled transition occurs.

Policy changes apply prospectively and do not retroactively alter historical outcomes or their meaning.

Equivalent authoritative initial state, meaningful inputs, policy versions, and simulated-time progression should produce equivalent authoritative outcomes wherever process semantics permit order-independent execution. Incidental batching, parallelism, or scheduling order must not change authoritative meaning when required causal and synchronization boundaries are preserved.

Identical intermediate calculations, hardware execution paths, and internal scheduling sequences are not required.

### Observability and performance validation

Workload health is observable globally, per Environmental Instance, and per process or work item. Significant degradation, missed guarantees, persistent backlogs, emergency-capacity use, and recovery conditions must be visible.

Scheduling and allocation decisions must be explainable, including why work was prioritized, deferred, approximated, batched, cancelled, superseded, or rejected.

Performance validation is continuous. Smaller repeatable benchmarks detect regressions during development, while dedicated capacity and scalability tests evaluate hardware constraints, bottlenecks, workload distributions, overload behavior, and recovery at architectural milestones.

Performance measurements inform resource budgets, admission control, workload allocation, fidelity policy, and infrastructure decisions. Hardware limitations must produce observable constrained or overloaded operation rather than silent changes to authoritative simulation semantics.

### Implementation boundary

ADR-0008 establishes workload-management architecture, not an implemented workload manager or fidelity controller.

Scheduling algorithms, numerical priorities, resource-budget values, process-specific fidelity thresholds, telemetry, benchmark suites, hardware targets, and operational tuning remain implementation and measurement work.

SIM-012 remains Planned until its implementation and applicable verification are completed.

## 7.6 Environmental history and reconstruction

Environmental Instances must preserve sufficient historical information to support operational continuity and recovery, historical inspection, causal provenance, debugging and audit, instance lineage, and reconstruction of recorded authoritative state.

The history model is intended to reconstruct recorded outcomes. It does not require deterministic replay or identical re-execution of historical simulation logic.

### Independent instance histories and lineage

Each Environmental Instance owns an independent chronological history.

Branching establishes an explicit relationship between the new instance and its source. A branch records the source instance and the exact source-state coordinate from which it was created. Its initial state must be established from a complete snapshot or an equivalent recoverable representation.

Subsequent changes belong to the branch's own history and must not mutate the source instance's history or state.

Convergence creates a new Environmental Instance with its own history. Its provenance explicitly identifies both contributing instances and the reconciliation operation. The converged history is not simply a continuation of either source history.

Restoration does not erase branches, convergence records, or historical identities. Historical lineage must remain inspectable independently of whether an instance is currently active.

The exact lineage representation, state-copying semantics, and reconciliation algorithm remain implementation decisions.

### Historical record categories and causal provenance

Historical information must distinguish the following categories:

- **External observations:** Information received from outside the simulation, including environmental observations.
- **Simulation decisions:** Evaluations and decisions made by simulation processes, scheduling, probabilistic selection, or other authoritative mechanisms.
- **Generated occurrences:** Discrete occurrences produced by simulation or authorized external triggers.
- **Authoritative state changes:** Successfully applied changes to an Environmental Instance's authoritative state.
- **Lifecycle operations:** Operations such as branching, convergence, restoration, and retirement.

These categories may reference one another causally, but they are not interchangeable.

For example, an external weather observation may influence a simulation process, which evaluates a decision, generates an occurrence, and applies an authoritative environmental transition. The observation, decision, occurrence, and resulting state change remain separately identifiable.

This distinction preserves the separation between external context and simulated environmental state. An external observation does not automatically become an occurrence or overwrite authoritative simulated state.

For external observations, the observation time must be preserved separately from the time the observation was received and the time it was processed. Missing or unavailable timestamps remain explicitly unknown rather than being inferred.

Decision provenance must preserve material inputs and factors needed to explain an outcome, rather than every intermediate calculation. Relevant information may include:

- The process, schedule, or occurrence pool involved.
- Eligible candidates and environmental constraints affecting eligibility.
- Relevant external observations and active influences.
- The selection mechanism and applicable configuration version.
- The selected candidate and resulting decision.
- The relationship between the decision and any generated occurrence or applied effects.

The history model must distinguish decision evaluation, decision acceptance, occurrence generation, and successful application of resulting effects. An accepted external trigger does not establish that an occurrence was generated, and occurrence generation does not establish that its effects were successfully applied.

Rejected, deferred, and failed operations must remain distinguishable from successful environmental outcomes.

### Authoritative outcome records and consistency

A committed historical outcome record must preserve enough information to establish:

1. **What changed:** The affected environmental state or domain concept.
2. **Previous value:** The authoritative value before the change, where applicable.
3. **Resulting value:** The authoritative value after the change.
4. **When:** The simulated-time coordinate and relevant real-world timestamps.
5. **Why:** References to the decision and causal provenance associated with the outcome.
6. **Context:** Relevant Environment Definition and behavior-affecting configuration versions.
7. **Identity:** The Environmental Instance and stable identity of the historical record.

Complex transitions may require structured state-transition representations. Complete instance state need not be duplicated in every outcome record because snapshots provide complete reconstruction starting points.

Authoritative state changes and their required historical outcome records must be persisted as one logically atomic operation. A committed environmental change must not exist without its corresponding historical outcome record. Conversely, a historical outcome must not claim that a change was committed when authoritative state does not reflect it.

Snapshots must represent complete, consistent committed states. They must never capture a partially applied transition.

Failed or rejected operations must not be represented as committed environmental outcomes. Attempts and failures may be recorded separately for operational audit.

The exact transaction boundaries and persistence mechanisms remain implementation decisions.

### Immutability, identity, ordering, and correction

Committed historical records are immutable. They must not be silently edited or overwritten.

Corrections, superseding information, and administrative interventions are represented by additional records that preserve explicit relationships to the original records. Historical inspection must be able to distinguish the original record, its correction or successor, and the intervention that produced the change.

Historical records require stable unique identities. Simulated-time coordinates establish chronological position on an instance timeline. Explicit causal relationships establish why records are related.

Chronological ordering and causal ordering are distinct concepts. Records sharing a simulated-time coordinate require deterministic ordering that does not depend on database insertion order or retrieval order.

Exceptional redaction, if required, must be explicit and auditable rather than treated as ordinary record editing.

The exact identifier format and ordering algorithm remain implementation decisions.

### Configuration and definition version history

An Environmental Instance retains its association with the specific Environment Definition version governing its behavior.

Historical records preserve the relevant definition and behavior-affecting configuration versions used when an outcome was generated or applied. Configuration changes must be historically identifiable and must not retroactively alter historical records or reconstructed state.

Complete configuration need not be duplicated into every historical record. Immutable configuration artifacts and version references may provide the required historical context.

The exact versioning and artifact-storage strategy remains an implementation decision.

### History for gradual environmental processes

Gradual environmental processes must preserve meaningful historical transitions without recording every internal numerical update or time-step calculation.

Each process determines which changes are historically meaningful according to its domain behavior. There is no universal threshold that applies to every environmental variable or process.

Historical records preserve authoritative values and relevant causal context for recorded transitions or milestones. Snapshots preserve complete state at reconstruction checkpoints.

For example, a temperature process need not create a historical record for every simulated minute. It may record significant transitions or milestones according to its own historical-significance policy.

### Snapshot-assisted reconstruction

Historical reconstruction uses a snapshot-assisted, recorded-outcome model.

A reconstruction begins from a complete, consistent authoritative snapshot and applies the recorded authoritative outcomes required to reach the requested historical coordinate.

Reconstruction applies recorded outcomes; it does not rerun the original simulation decisions, probabilistic evaluations, random selection, or historical simulation algorithms.

Decision provenance explains why a recorded outcome occurred but is not reevaluated during reconstruction.

Each reconstruction identifies the source snapshot and the historical records used. It must distinguish reconstructing recorded outcomes from re-executing simulation logic and must not depend on retaining old simulation code.

Deterministic replay is not a foundational requirement.

### Snapshot creation and retention

Snapshot creation is an orchestration and persistence responsibility. It must not depend on renderer activity, display connections, or presentation update frequency.

The snapshot strategy is hybrid:

- **Periodic snapshots** limit reconstruction and recovery costs during normal operation.
- **Lifecycle-triggered snapshots** preserve complete state around branching, convergence, and restoration.
- **Operational checkpoints** may be created when recovery, consistency, or workload conditions justify them.

Exact snapshot intervals, triggers, and thresholds remain implementation decisions.

Retention distinguishes historical records from snapshots:

- Meaningful committed outcomes, causal provenance, and instance lineage are retained according to historical requirements.
- Redundant snapshots and supporting data may be pruned under an explicit retention policy.
- Pruning must not compromise active-instance recovery.
- Snapshot pruning must account for reconstruction dependencies. A required checkpoint must not be removed while retained history still relies on it.
- Historical identity and lineage must outlive an instance's active simulation lifecycle. Retiring an instance must not erase its historical identity.

Historical records and snapshots therefore have different retention requirements. A snapshot may become redundant, while a meaningful causal record may remain important indefinitely.

Exact retention periods, storage quotas, archival policies, and automated cleanup remain implementation decisions.

### Historical completeness and reconstruction guarantees

Historical information must distinguish known, unknown, unavailable, incomplete, and pruned information.

Missing timestamps remain unknown rather than being inferred. Unavailable provenance must be distinguishable from known provenance. Missing or pruned dependencies must be identifiable.

A reconstruction must report its completeness and identify missing dependencies. It must never silently present incomplete information as authoritative.

Two reconstruction coverage levels apply:

**Guaranteed reconstruction**

Within configured retention coverage, the required snapshots, records, and dependencies are retained and consistent. Reconstruction is expected to produce a complete authoritative state for the requested historical coordinate.

A reconstruction failure within this coverage is an integrity or operational failure, not an ordinary retention limitation.

**Best-effort reconstruction**

Outside guaranteed coverage, reconstruction may proceed only after identifying available information, missing records, unavailable dependencies, and uncertainty.

Best-effort reconstruction requires explicit user confirmation before proceeding. Its result must be marked partial and best-effort, and must never be represented as authoritative.

User confirmation does not make incomplete information authoritative. A best-effort result is derived historical information and must not modify the original instance history.

Historical uncertainty must remain visible. The system must not manufacture causal certainty from missing or incomplete records.

### Historical query boundary

Other systems may inspect historical information through read-oriented query interfaces.

Expected query capabilities include:

- Retrieving an instance's history over a simulated-time interval.
- Inspecting occurrences and their decision and causal provenance.
- Reconstructing state at a historical simulated-time coordinate.
- Inspecting instance lineage and lifecycle relationships.
- Looking up historical encounters or outcomes by stable identity.

Historical consumers must not mutate committed records. Authoritative changes remain within simulation and lifecycle operations. Persistence remains the responsibility of orchestration and repository boundaries.

The simulation core remains independent of persistence technology.

### Implementation boundary

This section establishes architectural requirements, not an implemented history subsystem.

Database schemas and migrations, transaction implementation, record and provenance schemas, snapshot scheduling, retention automation, configuration artifact storage, reconstruction algorithms, historical query APIs, and lineage persistence remain future implementation work.

---

# 8. Rendering and Presentation Technology

## 8.1 Established architectural principle

The Atmosphere Engine's simulation and coordination logic should not depend on a particular rendering engine.

Rendering technology should be replaceable or expandable without requiring the environmental simulation to be rebuilt.

The system should support multiple renderer types and different hardware capabilities across zones.

## 8.2 Candidate rendering technologies

No rendering engine has been selected.

### Unreal Engine 5

Candidate for the most visually ambitious environments.

Strengths:

- High-fidelity real-time rendering.
- Lumen dynamic global illumination and reflections.
- Nanite virtualized geometry.
- Advanced materials, lighting, and visual effects.

Considerations:

- Meaningful GPU requirements.
- Native application deployment and maintenance.
- Multiple independent rendering workloads must be managed carefully.

### Unity

Candidate for a versatile rendering and simulation ecosystem.

Strengths:

- HDRP advanced rendering.
- Unity ECS/DOTS data-oriented simulation framework.
- Mature tooling and broad platform support.

Considerations:

- Rendering pipeline and hardware requirements.
- ECS introduces additional architectural and development complexity.
- Must be evaluated against Unreal for the desired visual quality.

### Godot

Open-source alternative.

Strengths:

- Forward+, Mobile, and Compatibility renderers.
- Native desktop rendering options.
- Open-source ecosystem and control over the stack.

Considerations:

- Its web Compatibility renderer has fewer advanced rendering features than desktop Forward+.
- Must be evaluated against the visual ambitions of The Sanctuary.

### Babylon.js

Candidate for browser-based 3D display clients and prototypes.

Strengths:

- WebGL and WebGPU support.
- Scene graph, animation, particles, audio, physics integrations, and tooling.
- Browser deployment and distributed display potential.

Considerations:

- Browser and GPU limitations.
- WebGPU feature and device compatibility.
- High-end visual quality must be tested against native rendering.

### Three.js

Candidate for browser-based rendering.

Strengths:

- Flexible 3D graphics library.
- WebGPU renderer with WebGL 2 fallback.
- Node-based materials and TSL shader language.

Considerations:

- More rendering and application architecture may need to be developed directly.
- WebGPU renderer has ongoing feature and migration limitations.

## 8.3 Current rendering recommendation

**Provisional direction:** Do not commit to one universal renderer.

Investigate:

- Unreal Engine 5 for high-fidelity environments.
- Babylon.js for browser-based 3D clients and prototypes.
- Unity as an alternative high-fidelity and simulation ecosystem.
- Godot as an open-source alternative.

The system should allow lightweight browser clients and more powerful native rendering clients to coexist.

Roomscape's existing browser-based display clients and media orchestration concepts remain useful for appropriate experiences, even if a more advanced rendering engine is introduced.

## 8.4 Rendering workload management

The system should not assume every environmental instance needs a separate full rendering process.

A rendering host may serve several zones where hardware and workload allow.

Rendering workloads should be assigned according to:

- Available GPU and CPU resources.
- Display resolution and refresh rate.
- Environment complexity.
- Visual quality requirements.
- Number of simultaneous views.
- Hardware and client capabilities.

Simulation and rendering workloads should scale independently.

A rendering failure should not corrupt environmental state.

---

# 9. 3D Assets and Scene Interchange

## 9.1 OpenUSD

OpenUSD is a candidate technology for organizing and exchanging 3D assets and scene descriptions.

It is not a rendering or environmental simulation engine.

Potential uses:

- Reusable 3D asset packages.
- Complex scene composition.
- Layering and non-destructive overrides.
- Interchange between modeling and rendering tools.
- Large environment organization.
- Deferred loading of scene content.

**Provisional recommendation:** Investigate OpenUSD as a potential asset and scene interchange standard, but do not make the simulation core dependent on it.

Environment Definitions should remain conceptually independent of any particular asset format.

---

# 10. Audio Architecture

The Atmosphere Engine should own environmental audio intentions and coordinate audio presentation.

Potential capabilities:

- Ambient soundscapes.
- Continuous background loops.
- Spatial audio sources.
- Randomized environmental accents.
- Directional and targeted playback.
- Sound sweeps.
- Event-triggered sounds.
- Zone-specific audio.
- Shared spatial audio across synchronized zones.

Roomscape's spatial targeting and randomized accent concepts are valuable references.

The audio director should become instance-aware.

Each Environmental Instance should maintain its own audio context and event timeline.

Independent environmental instances should not interfere with each other's audio scheduling.

Physical audio outputs should be resolved through zone assignments and device capabilities.

Audio scheduling should be instance-aware. Events and schedules should follow the appropriate Environmental Instance's simulated timeline, accounting for its time rate, pause state, and synchronization behavior.

Event scheduling and audio playback are separate concerns. Playback duration and playback rate should remain independently controllable unless an experience explicitly requires audio playback itself to follow simulated time.

Renderer and audio clients must not become the authoritative owners of environmental event timing.

---

# 11. Lighting and Physical Effects

The Atmosphere Engine should determine the environmental lighting intentions, while Home Assistant or appropriate device adapters operate the physical hardware.

Lighting may respond to:

- Environmental time of day.
- Weather.
- Season.
- Environmental events.
- Scene transitions.
- User preferences and overrides.

Semantic lighting instructions should be preferred over direct device-specific instructions.

For example, an environment should request a suitable ambient lighting state rather than hardcode a particular bulb identifier.

Zone-level physical-device assignments should resolve conflicts when multiple requests affect the same physical resources.

Potential future physical effects include:

- Air movement.
- Temperature changes.
- Other sensory effects.

These are exploratory capabilities, not established implementation requirements.

Environmental lighting should be represented as semantic intent independently of physical device commands.

The Atmosphere Engine determines the desired environmental lighting state. Home Assistant or other device adapters translate that intent into supported physical commands.

Physical-device integrations should not become authoritative for environmental simulation or presentation state. Device availability, command failures, and conflicting physical-device assignments should be handled without corrupting the authoritative environmental state.

---

# 12. Abode and Security Boundaries

Abode should retain responsibility for its native security functions.

Home Assistant may expose relevant security status, sensor states, and events to the wider Sanctuary.

Security-related functions should remain reliable independently of the Atmosphere Engine and Family Portal.

The Atmosphere Engine must not be allowed to interfere with security arming, disarming, alarm handling, or other essential security operations.

The official Home Assistant Abode integration is cloud-connected; local independence and latency should not be assumed.

---

# 13. Reliability, Privacy, and Data Management

The system should prioritize local-first operation where practical.

Key requirements:

- Persistent environmental state.
- Reliable reconnection and resynchronization.
- Graceful recovery after service restarts.
- Separation of essential and optional services.
- Authentication and authorization for control interfaces.
- No unnecessary internet exposure.
- Secure handling of integration credentials.
- Clear permissions and user roles.
- Logging and diagnostics.
- Backup and restore procedures.
- Controlled updates and versioning.

The Atmosphere Engine should preserve simulation continuity when presentation clients disconnect.

Home security and essential household functions must not depend on the availability of the immersive systems.

**Initial persistence implementation**

SQLite using better-sqlite3 is the approved initial persistence technology for the Atmosphere Engine. Persistence is responsible for retaining authoritative environmental instance state and supporting restoration after service restarts.

This is an initial implementation decision, not a permanent requirement that all future Sanctuary services use SQLite.

**Initialization and readiness**

The Atmosphere Engine must restore and validate the persisted authoritative state required for normal operation before reporting itself ready or accepting normal state-changing requests.

If required persisted state is unavailable or invalid, the service must remain unavailable for normal operations and report the initialization failure explicitly.

**Integration failure isolation**

External integration failures must be isolated so they do not unnecessarily compromise environmental simulation, authoritative state, or unrelated integrations. Degraded capabilities and failures must be observable, with defined recovery behavior.

---

# 14. Provisional Technical Direction

The current preferred architecture is:

1. A shared Sanctuary Coordination Layer.
2. A distinct Atmosphere Engine with its own internal coordinator.
3. An Environment Library containing reusable definitions and assets.
4. An Instance Manager manages Environmental Instance creation, state, simulation lifecycle, and persistence.
5. A Zone Assignment Manager manages stable zone identities, persistent assignments, temporary replacements, activation order, and effective assignment resolution.
6. A renderer-independent Environmental Simulation Core.
7. An Experience Orchestrator manages experience activation, dependencies, duration, priorities, concurrent operation, and termination. This is a future capability, not a Milestone 4 deliverable.
8. Experience Directors for visuals, audio, lighting, transitions, and effects.
9. Multiple types of presentation clients.
10. Presentation Coordinator coordinates presentation intentions from the effective environment and active experiences, including visual, audio, lighting, transition, and effect instructions.
11. Home Assistant as the leading physical device integration backbone.
12. A separate Family & Household Portal adapted from The Burrow.

The preferred implementation strategy is a new Atmosphere Engine core informed by Roomscape rather than a wholesale expansion of Roomscape's global-state architecture.

The initial implementation uses Node.js and TypeScript for the server, React and Vite for the presentation client, WebSockets for the current client coordination prototype, and SQLite (better-sqlite3) for initial persistence.

These choices describe the current implementation baseline. They do not establish permanent technology requirements for every future subsystem.

The production Sanctuary Coordination Layer protocol and topology, rendering engine, simulation framework, deployment model, and asset interchange format remain open for evaluation.

---

# 15. Open Technical Questions

## Rendering

- Should Unreal Engine 5 be the primary high-fidelity rendering candidate?
- How does Unity HDRP compare for our intended visual quality and hardware?
- Can Babylon.js provide sufficient quality for some immersive zones?
- What should remain browser-based?
- Should rendering be hosted centrally, locally per zone, or through a hybrid deployment?

## Simulation

- How should time-stepped and event-driven simulation processes coordinate their advancement and state dependencies?
- How should ecological, wildlife, weather, and environmental-event processes coordinate their evolving state and dependencies?
- What persistence, schema-versioning, and migration strategies should support evolving environmental state and simulation contracts?
- What backup, historical retention, and recovery capabilities will be required for Environmental Instances, including their branching and convergence lineage?
- What process-specific fidelity parameters, evaluation frequencies, approximation thresholds, and workload scheduling algorithms should be selected during implementation?
- What hardware capacity targets, performance budgets, and workload limits are appropriate for the intended deployment environments?

### Probabilistic behavior and external influence

- What probability, rate, and weighted-selection models should govern eligible environmental behavior?
- How should deterministic random derivation and probabilistic evaluation windows preserve reproducibility across different advancement intervals and restarts?
- What activity-budget and occurrence-density controls are appropriate?
- How should external stimuli be authenticated, authorized, validated, deduplicated, and handled when delayed or delivered out of order?
- What exact schemas and algorithms should govern occurrence pools, candidate selection, and deferred-trigger expiration?
- How should influence compatibility, stacking, combination, replacement, conflict resolution, caps, and threshold accumulation be defined?
- What decay curves, termination conditions, and persistence semantics should apply to different influence types?

### Environmental Instance branching and convergence

- What environmental state should be copied, reinitialized, or otherwise handled when creating a branch?
- How should branch clock coordinates, time rates, and time-dependent state be initialized?
- What lifecycle state should the source instance occupy while its branches evolve independently?
- How should convergence reconcile different categories of environmental state and resolve incompatible values?
- Should convergence support more than two source instances?
- How should restoration affect clocks, assignments, and instance lifecycle without erasing historical lineage?
- What lineage, retention, and cleanup policies should govern original instances, branches, and converged instances?

## Asset management

- Should OpenUSD become the standard scene interchange format?
- How should Environment Packages be structured?
- How should assets be shared and cached between zones?
- How should asset versioning and dependencies work?

## Architecture and deployment

- What production architecture should the Atmosphere Engine's internal coordinator use as system complexity grows?
- What protocol and event transport should the Sanctuary Coordination Layer adopt?
- How should initialization, recovery, and readiness be coordinated if the system becomes distributed?
- How should simulation and rendering workloads be distributed?
- How should multiple rendering clients share resources?
- How should physical-device conflicts be resolved?
- Should Sanctuary eventually provide shared identity, household membership, and theme services for independently deployable applications?
- Should Spare Oom integrate with the Family & Household Portal, remain standalone, or become a separate Sanctuary application?
- Which existing Spare Oom capabilities and data models should be preserved or redesigned if integration is pursued?
- What failure, recovery, and presentation behavior should apply when a persistent or temporary zone assignment references an Environmental Instance that becomes retired, unavailable, or incompatible?

---

# 16. Decision Register

## Established decisions

- The Burrow is the starting reference for the Family & Household Portal.
- Erudôr will be one interchangeable portal theme.
- Portal themes remain separate from application functionality and data.
- Sanctuary applications use a shared coordination interface.
- The Atmosphere Engine is distinct from the Family Portal.
- The Atmosphere Engine owns environmental state and simulation.
- Home Assistant is the leading candidate for physical device integration and automation.
- Roomscape's Conductor is a useful architectural reference, but its global-state model is insufficient for Sanctuary requirements.
- Zones can select entirely different environments simultaneously.
- Multiple zones can share one environmental instance.
- Multiple independent instances of the same environment can coexist.
- Zones can dynamically join, leave, and switch environmental instances.
- Environment Definition, Environmental Instance, and Zone Presentation are distinct concepts.
- Simulation state must remain independent of rendering clients.
- The system must support different rendering and presentation capabilities across zones.
- Environmental Instances retain their associated Environment Definition version.
- Definition compatibility must be verified during restoration; incompatible instances require explicit migration or safe failure.
- Zone identity is independent of instance and presentation assignments.
- Zone assignment management is independent of Environmental Instance lifecycle and state.
- Persistent and temporary zone assignments are distinct concepts.
- Environmental Instances maintain independent simulated clocks and support configured time rates, pause, and offline progression.
- Audio event scheduling is associated with Environmental Instance timelines.
- Environmental lighting intent is separate from physical device commands.
- External integration failures must be isolated from unrelated core capabilities.
- Required persisted authoritative state must be restored and validated before normal operation is available.
- SQLite using better-sqlite3 is the approved initial persistence technology.
- Node.js and TypeScript are the current server implementation baseline.
- React and Vite are the current presentation-client implementation baseline.
- Zone assignments are explicit records managed independently of Environmental Instance lifecycle and state.
- A zone has one persistent environment assignment and may have multiple active temporary replacements.
- The most recently activated active temporary replacement takes precedence.
- Temporary replacements may end out of order without disturbing other active replacements.
- Changing a persistent assignment during temporary replacements changes the eventual restoration target.
- Temporary environment replacement and experience overlay are distinct behaviors.
- Experience is a first-class orchestration concept, separate from Environmental Instance, Zone Assignment, and Zone Presentation.
- Compatible experiences may operate concurrently; ending one experience must not destroy unrelated active experiences or Environmental Instances.
- The Experience Orchestrator does not own Environmental Instance simulation state.
- **DEC-026 — Simulated-Time Scheduling and Occurrence Generation:** Establishes simulated time as the authoritative scheduling domain, separates schedules from occurrences, defines evaluation ordering and missed-occurrence policy categories, and distinguishes probabilistic simulation from scheduling. See ADR-0004 for the complete decision.
- **DEC-027 — Probabilistic Environmental Behavior and External Influence:** Establishes distinct autonomous, scheduled, externally triggered, and context-influenced behavior mechanisms; supports direct occurrence requests, probabilistic influence, context-sensitive occurrence pools, configurable influence lifecycles, and instance-owned simulation policy. See ADR-0005 for the complete decision.
- **DEC-028 — Environmental Instance Branching and State Convergence:** Establishes explicit, confirmed branching for independent environmental state, preservation of source and branch lineage, and convergence into a new Environmental Instance without overwriting source histories. See ADR-0006 for the complete decision.
- **DEC-029 — Environmental Simulation History and Reconstruction:** Establishes immutable historical outcomes, causal provenance, snapshot-assisted reconstruction, explicit completeness and retention guarantees, and the distinction between reconstructing recorded outcomes and deterministic replay. See ADR-0007 for the complete decision.
- **DEC-030 — Simulation Workload and Adaptive Level of Detail:** Establishes hierarchical dynamic workload allocation, adaptive process-level fidelity, consequence-aware scheduling, bounded resource commitments, admission control, batching and subdivision, independent failure and commit boundaries, backlog and backpressure management, cross-process consistency, observable overload and recovery, versioned workload policies, authoritative determinism, and performance validation. See ADR-0008 for the complete decision.

## Provisional directions

- Build a new Atmosphere Engine core rather than expanding Roomscape wholesale.
- Preserve and adapt useful Roomscape presentation and orchestration components.
- Use a hybrid event-driven and time-stepped simulation model.
- Keep simulation independent of rendering technology.
- Support multiple renderer types.
- Evaluate Unreal Engine 5 for high-fidelity rendering.
- Evaluate Babylon.js for browser-based rendering.
- Compare Unity and Godot as alternatives.
- Investigate OpenUSD for asset and scene interchange.
- Manage simulation and rendering workloads independently.
- The initial SQLite persistence implementation may be replaced or supplemented if future scale or requirements justify it.
- The current WebSocket coordination implementation is a prototype baseline, not a final Sanctuary-wide messaging architecture.

## Not yet decided

- Primary rendering engine.
- Simulation framework.
- Message broker and communication protocol.
- Asset interchange standard.
- Hardware deployment topology.
- Rendering host allocation strategy.
- Exact process-specific fidelity parameters, evaluation frequencies, approximation thresholds, scheduling algorithms, and hardware capacity targets.

---

# 17. Research References

**Roomscape**

- https://github.com/HandsOnKatie/Roomscape
- https://github.com/HandsOnKatie/Roomscape/blob/main/docs/GUIDE.md

**The Burrow**

- https://github.com/theNetworkChuck/the-burrow

**Unreal Engine**

- https://dev.epicgames.com/documentation/unreal-engine/
- https://dev.epicgames.com/documentation/unreal-engine/hardware-and-software-specifications-for-unreal-engine

**Unity**

- https://docs.unity.com/
- https://unity.com/ecs

**Godot**

- https://docs.godotengine.org/en/stable/tutorials/rendering/renderers.html

**Babylon.js**

- https://doc.babylonjs.com/
- https://doc.babylonjs.com/setup/support/webGPU

**Three.js**

- https://threejs.org/manual/pages/webgpurenderer

**OpenUSD**

- https://openusd.org/release/intro.html

**NVIDIA Omniverse**

- https://docs.nvidia.com/omniverse/

**Home Assistant**

- https://www.home-assistant.io/

---

# 18. Revision History

## v1.7 — December 8, 2026

Established Zone Assignment and Experience as distinct architectural responsibilities and clarified their relationship to Environmental Instance lifecycle and Zone Presentation.

Updates include:

- Explicit persistent and temporary zone assignment records.
- Activation-order-based temporary replacement precedence and restoration.
- Support for out-of-order temporary assignment termination.
- Persistent assignment changes while temporary replacements are active.
- Experience as a first-class orchestration concept.
- Explicit distinction between temporary environment replacement and experience overlay.
- Concurrent compatible experiences and isolation of unrelated experience lifecycles.
- A defined architectural boundary between Milestone 4 assignment work and future Experience Orchestration.
- Updated established decisions and unresolved assignment-failure policy.

The revision does not finalize experience conflict arbitration, presentation-resource composition, or unavailable-assignment recovery behavior.

## v1.6 — December 7, 2026

Reconciled the architectural reference with the current Product Requirements Document and implementation decisions.

Updates include:

- Environment Definition version compatibility and instance version association.
- Stable zone identity and independent assignment lifecycle.
- Persistent and temporary zone assignments.
- Explicit instance clock, time-rate, pause, and offline progression behavior.
- Instance-aware audio scheduling.
- Semantic lighting intent separated from physical device commands.
- SQLite (`better-sqlite3`) approved as the initial persistence technology.
- Current Node.js, TypeScript, React, and Vite implementation baseline.
- Explicit integration failure isolation and initialization readiness requirements.
- Updated open questions and decision register.

The revision preserves the original architectural direction and does not imply that provisional renderer, simulation framework, coordination protocol, or deployment decisions have been finalized.

## v1.8 — December 21, 2026

Recorded the Iteration 5.8 architectural evaluation of simulated-time scheduling and occurrence generation.

Updates include:

- Established simulated time as the authoritative scheduling domain.
- Defined schedule-definition and occurrence separation.
- Established one-time scheduling as the initial implementation scope, with recurrence compatibility.
- Defined advancement interval boundaries and stable occurrence ordering.
- Established behavior-specific missed-occurrence policies.
- Distinguished scheduled behavior from probabilistic simulation.
- Recorded future probabilistic design considerations, including probabilities or rates, weighted selection, activity budgets, and deterministic random derivation.
- Added ADR-0004 as the durable decision record.

No scheduler, recurrence engine, probabilistic simulation mechanism, or associated persistence implementation was introduced by this revision.

## v1.9 — December 21, 2026

Recorded the Iteration 5.9 architectural evaluation of probabilistic environmental behavior, external influence, and Environmental Instance branching and convergence.

Updates include:

- Distinguished autonomous simulation, scheduled behavior, external stimuli, and external environmental context.
- Established support for direct occurrence requests and probabilistic influence from external stimuli.
- Defined context-sensitive occurrence pools, eligibility constraints, selection weights, and configurable no-candidate policies.
- Established immediate, temporary, and persistent external influence lifetimes.
- Defined architectural direction for influence combination, refresh, replacement, threshold behavior, and gradual simulated-time decay.
- Clarified the distinction between Zone-level presentation preferences and instance-owned simulation policy.
- Established explicit Environmental Instance branching for independently evolving environmental state.
- Established explicit convergence into a new Environmental Instance while preserving source histories and lineage.
- Added ADR-0005 and ADR-0006 as durable decision records.

No probabilistic simulation, external stimulus ingestion, occurrence-pool selection, influence lifecycle, branching, convergence, restoration, or associated persistence implementation was introduced by this revision.

## v1.10 — December 22, 2026

Recorded the Iteration 5.10 architectural evaluation of Environmental Instance history and reconstruction.

This revision establishes independent chronological histories and explicit lineage across branching and convergence; distinct historical categories for external observations, simulation decisions, generated occurrences, authoritative state changes, and lifecycle operations; and immutable authoritative outcome records with causal provenance and logical commit consistency.

It defines stable historical identities, deterministic ordering for equal-time outcomes, configuration-version context, and process-aware recording of meaningful gradual environmental changes.

It establishes hybrid periodic, lifecycle-triggered, and operational snapshot creation, with snapshot-assisted reconstruction of recorded outcomes rather than deterministic replay. It also defines historical completeness requirements, hybrid record and snapshot retention, and guaranteed versus best-effort reconstruction coverage.

ADR-0007 records the complete decision. DEC-029 has been added to the architectural decision register.

No history persistence, snapshotting, reconstruction, lineage, or historical query implementation was introduced by this revision.

## v1.11 — December 24, 2026

Recorded the Iteration 5.11 architectural evaluation of simulation workload management and adaptive level of detail.

This revision establishes hierarchical dynamic allocation across global, instance, and process levels; adaptive process-level fidelity across evaluation frequency, model complexity, and spatial granularity; and the separation of simulation workload from presentation quality.

It defines responsiveness classes, process-semantic timing constraints, deterministic tie-breaking, bounded priority aging, dynamic weighted fairness, logical service guarantees, capacity budgets, admission control, and explicit normal, constrained, and overloaded operating conditions.

It establishes opportunistic batching and workload subdivision with independent failure containment and atomic authoritative commit boundaries; process-semantic cancellation and supersession; hierarchical backpressure; multidimensional backlog management; and explicit cross-process consistency modes.

It also establishes observable workload decisions, prospective versioned policy transitions, reproducible authoritative outcomes, and continuous performance regression and capacity testing.

ADR-0008 records the complete decision. DEC-030 has been added to the architectural decision register.

No workload manager, scheduler, fidelity controller, admission system, telemetry, performance benchmark suite, or other simulation workload implementation was introduced by this revision. SIM-012 remains Planned.
