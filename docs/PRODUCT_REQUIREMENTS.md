# The Sanctuary — Atmosphere & Immersion Engine

## Product Requirements Document

**Document status:** Initial baseline

**Version:** 1.1

**Project:** The Sanctuary

**Product:** Atmosphere & Immersion Engine

**Repository:** `sanctuary-atmosphere-engine`

**Last updated:** December 8, 2026

---

## 1. Purpose of This Document

This document defines the product requirements, intended capabilities, behavioral expectations, and established product decisions for The Sanctuary Atmosphere & Immersion Engine.

Its purpose is to provide a durable source of truth for the intended product, independent of individual conversations, implementation sessions, or development context.

It must help ensure that:

- Established decisions are not lost or unintentionally reversed.
- Future implementation work remains aligned with the product vision.
- Requirements are distinguishable from implementation details.
- Planned capabilities are not mistaken for completed functionality.
- Unresolved questions remain visible until explicitly decided.
- Implementation and testing can be traced back to documented requirements.

This document is the product requirements authority. It works alongside, rather than replaces, the project's Technical Reference.

### 1.1 Related documentation

| Document                         | Responsibility                                                                                      |
| -------------------------------- | --------------------------------------------------------------------------------------------------- |
| `README.md`                      | Project overview, installation, development instructions, and current status                        |
| `docs/PRODUCT_REQUIREMENTS.md`   | Product vision, requirements, expected functionality, and acceptance criteria                       |
| `docs/TECHNICAL_REFERENCE.md`    | System architecture, component responsibilities, technical constraints, and architectural decisions |
| `docs/IMPLEMENTATION_ROADMAP.md` | Milestones, implementation sequence, dependencies, and progress                                     |
| `docs/DECISIONS.md`              | Significant decisions, rationale, and decision history                                              |

The Technical Reference remains the architectural authority. This PRD describes what the product must accomplish; the Technical Reference describes the architectural approach to accomplishing it.

---

## 2. Product Vision

The Sanctuary Atmosphere & Immersion Engine is intended to create immersive environmental experiences throughout a physical space.

The central concept is the ability to transform an environment at the push of a button, while also allowing environments to respond dynamically to external context and simulated conditions.

A person should be able to experience the feeling of being somewhere else without having to physically travel there.

Examples include:

- A woodland environment with changing daylight, weather, wind, and ambient sound.
- A living environment that evolves naturally over time.
- An environment that responds to real-world weather or time of day.
- Multiple rooms presenting different perspectives of the same virtual world.
- Separate rooms presenting entirely different environments.
- A shared environment that can be synchronized across selected rooms.
- Temporary environmental experiences that can be activated and subsequently dismissed.

The system should create the impression of an environment that exists independently of the displays used to experience it.

**The environment is the experience. The displays are merely how that experience is presented.**

---

## 3. Product Goals

The Atmosphere & Immersion Engine must ultimately:

1. Create and manage persistent environmental experiences.
2. Simulate environments independently of their presentation devices.
3. Support multiple independent environmental instances.
4. Allow multiple physical zones to present the same environmental instance.
5. Allow different zones to present different environments simultaneously.
6. Support multiple perspectives of a shared environment.
7. Support temporary synchronization between otherwise independent environments.
8. Allow zones to change environments without destroying existing environmental state.
9. Evolve environmental conditions over time.
10. Respond to external context, including real-world conditions where configured.
11. Coordinate visual, audio, lighting, and other presentation capabilities.
12. Recover environmental state after application or server interruptions.
13. Provide a foundation that can be expanded without coupling simulation logic to particular rendering technologies or devices.

---

## 4. Product Scope and System Boundaries

### 4.1 Atmosphere & Immersion Engine

The Atmosphere Engine owns:

- Environmental definitions and simulation.
- Environmental instance lifecycle.
- Environmental state and persistence.
- Environmental clocks and time progression.
- Experience orchestration.
- Zone-to-instance assignments.
- Coordination of environmental presentations.
- Distribution of environmental state to presentation clients.
- Integration with external context providers.

It is the authoritative owner of simulated environmental state.

### 4.2 Family & Household Portal

The Family & Household Portal is a separate application.

It is intended to provide the household-facing interface for selecting, managing, and interacting with experiences and household functionality.

The Burrow is a potential starting point for this application, with interchangeable themes such as Erudôr.

The Portal must not become the owner of environmental simulation or instance lifecycle.

It should communicate with the Atmosphere Engine through an agreed coordination interface.

### 4.3 Home Assistant

Home Assistant is responsible for physical device integration and automation.

It may coordinate physical lighting, audio devices, displays, sensors, and other connected equipment.

It does not own the Atmosphere Engine's environmental simulation or virtual-world state.

### 4.4 Abode and security systems

Security responsibilities remain independent of the Atmosphere Engine and Home Assistant.

Abode and other security systems must retain their native security functionality and independent operation.

The Atmosphere Engine may receive appropriate security status or event information through integrations, subject to clearly defined boundaries.

An immersive experience must never compromise security functionality.

### 4.5 Coordination interface

The applications and services must communicate through a defined coordination interface.

The interface is expected to support:

- Commands.
- Events.
- State updates.
- Queries.
- Permissions and authorization boundaries.

The exact transport, protocol, and implementation remain to be decided.

---

## 5. Core Domain Concepts

The product distinguishes five fundamental concepts.

### 5.1 Environment Definition

An Environment Definition describes a reusable environment.

It establishes the identity, descriptive information, and rules associated with an environment.

Examples:

- Woodland.
- Coastal environment.
- Mountain landscape.
- Futuristic city.
- Interior space.

An Environment Definition is a reusable template, not an evolving occurrence of the environment.

### 5.2 Environmental Instance

An Environmental Instance is one actual, evolving occurrence of an Environment Definition.

It owns its independent environmental state, including applicable:

- Simulated time.
- Weather.
- Wind.
- Temperature.
- Environmental events.
- Ecological or other evolving conditions.
- Historical state and progression.

Multiple instances may use the same Environment Definition while evolving independently.

For example, two woodland instances may have different weather, times of day, and histories.

An instance must persist independently of the displays presenting it.

### 5.3 Zone Assignment

A Zone Assignment determines which Environmental Instance a zone presents.

Zone identity and assignment lifecycle are independent of Environmental Instance lifecycle and state.

A zone has one persistent environment assignment and may have multiple active temporary environment replacements. The most recently activated temporary replacement that remains active takes precedence.

Ending a temporary replacement ends only that assignment. Other active replacements remain effective. When no temporary replacement remains, the zone resolves to its current persistent assignment.

Changing the persistent assignment while temporary replacements are active changes the eventual restoration target without changing the currently effective temporary replacement.

### 5.4 Zone Presentation

Zone Presentation describes how a zone presents its effective Environmental Instance and any applicable experience overlays.

It includes the presentation capabilities and configuration associated with a zone, such as displays, perspectives, audio, lighting, effects, rendering quality, and transitions.

Zone Presentation does not own Environmental Instance state or Zone Assignment lifecycle.

### 5.5 Experience

An Experience is an orchestrated presentation or interaction involving one or more Environmental Instances, zones, and presentation capabilities.

An Experience may overlay an existing environment, temporarily replace a zone's assigned environment, or coordinate multiple zones and Environmental Instances.

An Experience is distinct from the Environmental Instances it uses, the Zone Assignments it may change, and the presentation systems that execute its intentions.

The Experience Orchestrator manages experience activation, duration, dependencies, priorities, and termination. It does not own Environmental Instance simulation state.

Multiple compatible experiences may operate concurrently. Ending or failing one experience must not inadvertently terminate, alter, or destroy unrelated active experiences or Environmental Instances.

---

## 6. Functional Requirements

Requirements are assigned stable identifiers so that they can be referenced from implementation plans, tests, and change reviews.

Priority definitions:

- **MUST:** Essential product requirement.
- **SHOULD:** Strongly expected capability.
- **COULD:** Potential future capability.

Status definitions:

- **Confirmed:** Product behavior or architectural decision has been established.
- **Planned:** Required or intended, but implementation is incomplete.
- **In progress:** Implementation has begun.
- **Implemented:** Functionality exists in the codebase.
- **Verified:** Functionality has been tested against its intended behavior.
- **Open:** Requires a decision or further specification.

A requirement being implemented does not automatically mean it is verified.

### 6.1 Environment definitions

| ID      | Priority | Requirement                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Status    |
| ------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| ENV-001 | MUST     | The system must support reusable Environment Definitions.                                                                                                                                                                                                                                                                                                                                                                                                                                       | Confirmed |
| ENV-002 | MUST     | Multiple Environmental Instances must be able to reference the same Environment Definition.                                                                                                                                                                                                                                                                                                                                                                                                     | Confirmed |
| ENV-003 | MUST     | An Environment Definition must be distinguishable from an Environmental Instance.                                                                                                                                                                                                                                                                                                                                                                                                               | Confirmed |
| ENV-004 | SHOULD   | Environment Definitions should support versioning and schema evolution.                                                                                                                                                                                                                                                                                                                                                                                                                         | Planned   |
| ENV-005 | SHOULD   | Environment Definitions should eventually describe the environmental rules, assets, and capabilities needed to instantiate an environment.                                                                                                                                                                                                                                                                                                                                                      | Planned   |
| ENV-006 | SHOULD   | An environmental instance should remain associated with the specific version of its environment definition under which it was created. Introducing newer versions of a definition should not silently change the meaning or behavior of existing instances. The system should verify compatibility when loading an instance and should require an explicit migration or fail safely when compatibility cannot be established. Instance state must never be silently discarded or reinterpreted. | Planned   |

### 6.2 Environmental instance lifecycle

| ID      | Priority | Requirement                                                                                           | Status      |
| ------- | -------- | ----------------------------------------------------------------------------------------------------- | ----------- |
| INS-001 | MUST     | The system must support explicitly creating an Environmental Instance.                                | Implemented |
| INS-002 | MUST     | Each instance must have a unique identifier.                                                          | Implemented |
| INS-003 | MUST     | Each instance must reference a valid Environment Definition.                                          | Implemented |
| INS-004 | MUST     | The system must support retrieving an individual instance.                                            | Implemented |
| INS-005 | MUST     | The system must support listing instances.                                                            | Implemented |
| INS-006 | MUST     | The system must support retiring an instance.                                                         | Implemented |
| INS-007 | MUST     | Retired instances must remain distinguishable from active instances.                                  | Implemented |
| INS-008 | MUST     | Retiring an instance must not silently destroy its historical state.                                  | Implemented |
| INS-009 | MUST     | Retired instances must not accept normal environmental mutations.                                     | Implemented |
| INS-010 | MUST     | The system must support multiple instances of the same environment with independent state.            | Verified    |
| INS-011 | SHOULD   | The system should eventually support explicit restoration or archival policies for retired instances. | Open        |
| INS-012 | MUST     | Instance creation and lifecycle operations must be available through defined application interfaces.  | In progress |

### 6.3 Environmental simulation

| ID      | Priority | Requirement                                                                                                         | Status      |
| ------- | -------- | ------------------------------------------------------------------------------------------------------------------- | ----------- |
| SIM-001 | MUST     | Environmental simulation must operate independently of rendering and presentation clients.                          | Confirmed   |
| SIM-002 | MUST     | Environmental instances must continue evolving when their presentation clients disconnect.                          | Confirmed   |
| SIM-003 | MUST     | Reconnecting presentation clients must receive current environmental state.                                         | Confirmed   |
| SIM-004 | MUST     | A client joining an existing instance must inherit its current state rather than create a new simulation.           | Confirmed   |
| SIM-005 | MUST     | Environmental conditions must be independently maintained per instance.                                             | Verified    |
| SIM-006 | MUST     | The simulation must support time progression.                                                                       | Implemented |
| SIM-007 | MUST     | The simulation must support weather and environmental condition changes.                                            | In progress |
| SIM-008 | SHOULD   | The simulation should support gradually evolving environmental processes such as weather, wind, water, and ecology. | Planned     |
| SIM-009 | SHOULD   | The simulation should support discrete environmental events.                                                        | Planned     |
| SIM-010 | SHOULD   | The simulation should support scheduled and probabilistic environmental behavior.                                   | Planned     |
| SIM-011 | SHOULD   | The simulation should preserve relevant historical state.                                                           | Planned     |
| SIM-012 | SHOULD   | The simulation should support appropriate levels of simulation detail based on relevance and demand.                | Planned     |
| SIM-013 | MUST     | Invalid environmental conditions must be rejected at the domain boundary.                                           | Implemented |
| SIM-014 | MUST     | Rejected environmental updates must not corrupt existing state.                                                     | Verified    |

The intended simulation model is hybrid:

- Time-stepped processes for continuously evolving conditions.
- Event-driven processes for discrete occurrences.
- Scheduled and probabilistic behavior where appropriate.

Simulation must not depend on the presence of an active display or renderer.

### 6.4 Environmental clocks and time progression

| ID      | Priority | Requirement                                                                                             | Status      |
| ------- | -------- | ------------------------------------------------------------------------------------------------------- | ----------- |
| CLK-001 | MUST     | Each Environmental Instance must own its own simulation clock.                                          | Implemented |
| CLK-002 | MUST     | Each instance must support an independently configurable time rate.                                     | Implemented |
| CLK-003 | MUST     | Each instance must support being paused and resumed.                                                    | Implemented |
| CLK-004 | MUST     | Pausing must preserve the configured time rate.                                                         | Implemented |
| CLK-005 | MUST     | Changing a time rate must apply the previous rate up to the moment of change.                           | Confirmed   |
| CLK-006 | MUST     | Clock progression must be calculated from timestamps rather than depending on timer callback frequency. | Confirmed   |
| CLK-007 | MUST     | The system must distinguish simulated time from real-world server timestamps.                           | Implemented |
| CLK-008 | MUST     | The system must recover environmental progression after server downtime.                                | In progress |
| CLK-009 | MUST     | Offline progression must use the persisted time rate.                                                   | Confirmed   |
| CLK-010 | MUST     | Paused instances must not advance during downtime.                                                      | Confirmed   |

#### Time-rate convention

The time rate is a multiplier relative to real time.

The current convention is:

| Rate | Meaning                              |
| ---- | ------------------------------------ |
| 60   | One simulated minute per real second |
| 1    | One simulated minute per real minute |
| 1440 | One simulated day per real minute    |

The time rate must be finite and greater than zero.

Pausing is represented independently through a boolean state, rather than by setting the time rate to zero.

The clock design must preserve the configured rate when an instance is paused and subsequently resumed.

#### Offline behavior

**Established decision: Environmental instances continue evolving while the server is offline.**

On restart, the system calculates elapsed real time since the last advancement and advances the simulated environment according to the persisted time rate.

An intentionally paused instance remains paused and does not advance.

### 6.5 Persistence and recovery

| ID      | Priority | Requirement                                                                           | Status      |
| ------- | -------- | ------------------------------------------------------------------------------------- | ----------- |
| PER-001 | MUST     | Environmental instances must survive server restarts.                                 | Implemented |
| PER-002 | MUST     | Environmental state must be persisted.                                                | Implemented |
| PER-003 | MUST     | Instance clocks and their configuration must be persisted.                            | Implemented |
| PER-004 | MUST     | Instance lifecycle status must be persisted.                                          | Implemented |
| PER-005 | MUST     | The system must restore persisted instances during initialization.                    | In progress |
| PER-006 | MUST     | Active instances must recover elapsed simulation time after downtime.                 | In progress |
| PER-007 | MUST     | Retired instances must remain retired after restart.                                  | Implemented |
| PER-008 | MUST     | Invalid or incompatible persisted state must be handled safely.                       | Implemented |
| PER-009 | SHOULD   | Persistence schema changes should use explicit migrations.                            | Implemented |
| PER-010 | MUST     | Persistence failures must not silently publish an unpersisted state as authoritative. | Implemented |

The current persistence implementation uses SQLite through `better-sqlite3`.

The database is intended to be local application data, not source-controlled project content.

The current default database location is `.data/instances.sqlite`, with `SANCTUARY_DATABASE_PATH` available to override it.

The persistence implementation must remain replaceable behind a repository abstraction so that domain and simulation logic do not become coupled to SQLite.

### 6.6 Zones and assignments

| ID      | Priority | Requirement                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Status    |
| ------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| ZON-001 | MUST     | The system must support multiple physical zones.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Planned   |
| ZON-002 | MUST     | Each zone must be able to select an Environmental Instance for presentation.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Planned   |
| ZON-003 | MUST     | Multiple zones must be able to share one Environmental Instance.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Confirmed |
| ZON-004 | MUST     | Different zones must be able to present different Environmental Instances simultaneously.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Confirmed |
| ZON-005 | MUST     | Multiple zones must be able to present different perspectives of the same instance.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Confirmed |
| ZON-006 | MUST     | Independent instances of the same Environment Definition must be supported.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Verified  |
| ZON-007 | MUST     | Zones must be able to change their assigned instance without destroying either instance's state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Confirmed |
| ZON-008 | SHOULD   | Zone assignments should be changeable dynamically.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Planned   |
| ZON-009 | SHOULD   | The system should support temporary synchronization between otherwise independent zones.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Planned   |
| ZON-010 | SHOULD   | The system should support selected groups of zones sharing one instance while other zones remain independent.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Confirmed |
| ZON-011 | SHOULD   | Zone transitions should support appropriate presentation changes without requiring simulation reconstruction.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Planned   |
| ZON-012 | SHOULD   | The system should maintain stable zone identities independently of the environmental instances and presentations assigned to them. Changing a zone's assignment should not change the zone's identity.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Planned   |
| ZON-013 | SHOULD   | The system should manage zone-to-instance and zone-to-presentation assignments independently of environmental instance creation, state, and lifecycle. Changing or removing an assignment must not implicitly create, modify, synchronize, or retire an environmental instance.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Planned   |
| ZON-014 | SHOULD   | The system should support one persistent environment assignment and multiple active temporary environment replacements per zone. The most recently activated temporary replacement that remains active must take precedence. Temporary replacements must be able to end out of order without disturbing other active replacements. Ending a temporary replacement must not destroy its Environmental Instance. When no temporary replacements remain, the zone must resolve to its current persistent assignment. Changing the persistent assignment while temporary replacements are active must update the eventual restoration target without changing the currently effective replacement. Unavailable-assignment failure and recovery must be observable and leave the zone in a defined safe state. | Planned   |

The system must not impose a one-zone-to-one-instance relationship.

The relationship between zones and instances must be flexible enough to support shared experiences, independent experiences, and changing group arrangements.

### 6.7 Experience orchestration

| ID      | Priority | Requirement                                                                                                                                                                                                                                                                                                                    | Status    |
| ------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- |
| EXP-001 | MUST     | The system must coordinate the selection and presentation of environmental experiences.                                                                                                                                                                                                                                        | Planned   |
| EXP-002 | MUST     | Experience orchestration must not become the owner of simulation state.                                                                                                                                                                                                                                                        | Confirmed |
| EXP-003 | MUST     | Experience changes must not require destroying and recreating an otherwise valid environmental instance.                                                                                                                                                                                                                       | Confirmed |
| EXP-004 | SHOULD   | The system should support transitions between experiences.                                                                                                                                                                                                                                                                     | Planned   |
| EXP-005 | SHOULD   | The system should support temporary experiences and subsequent restoration of previous assignments.                                                                                                                                                                                                                            | Planned   |
| EXP-006 | SHOULD   | The system should support grouping zones into coordinated experiences.                                                                                                                                                                                                                                                         | Planned   |
| EXP-007 | SHOULD   | The system should support user-initiated and context-triggered experience changes.                                                                                                                                                                                                                                             | Planned   |
| EXP-008 | SHOULD   | The system should support multiple compatible active experiences. Ending or failing one experience must not terminate, alter, or destroy unrelated active experiences or Environmental Instances. Experience compatibility, priority arbitration, and presentation-resource composition must be governed by explicit policies. | Planned   |

### 6.8 External context and environmental inputs

| ID      | Priority | Requirement                                                                                                                                                                                                                                                                                      | Status    |
| ------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- |
| CTX-001 | SHOULD   | Environmental instances should be able to respond to real-world weather information.                                                                                                                                                                                                             | Planned   |
| CTX-002 | SHOULD   | Environmental instances should be able to respond to real-world time and time-of-day context.                                                                                                                                                                                                    | Planned   |
| CTX-003 | SHOULD   | The system should support additional external context sources.                                                                                                                                                                                                                                   | Planned   |
| CTX-004 | MUST     | External context must be distinguishable from simulated environmental state.                                                                                                                                                                                                                     | Confirmed |
| CTX-005 | MUST     | External inputs must not bypass domain validation.                                                                                                                                                                                                                                               | Confirmed |
| CTX-006 | SHOULD   | Context integration should support configurable influence rather than assuming every external input directly controls simulation.                                                                                                                                                                | Planned   |
| CTX-007 | SHOULD   | The system should retain provenance for external context observations, including their source and observation time. It should distinguish when a value was observed from when it was received or processed, and should identify and appropriately handle stale, delayed, or unavailable context. | Planned   |
| CTX-008 | MUST     | External weather observations must remain distinguishable from simulated weather and must not automatically overwrite simulated environmental state.                                                                                                                                             | Planned   |
| CTX-009 | SHOULD   | The influence of external weather on simulation should be configurable by environmental variable. Temperature may track external conditions while precipitation and other variables remain independently simulated unless synchronization is explicitly configured.                              | Planned   |

The engine should be capable of using external information as an input to environmental behavior.

It must not assume that real-world weather, time, or other context must always directly determine simulated conditions.

The relationship between external context and simulation should be configurable as the product evolves.

### 6.9 Presentation and rendering

| ID      | Priority | Requirement                                                                                                                          | Status      |
| ------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------ | ----------- |
| REN-001 | MUST     | Presentation must be separated from environmental simulation.                                                                        | Confirmed   |
| REN-002 | MUST     | The simulation must continue independently of renderer availability.                                                                 | Confirmed   |
| REN-003 | MUST     | Presentation clients must be able to obtain current environmental state.                                                             | Implemented |
| REN-004 | MUST     | Rendering technology must not dictate the environmental domain model.                                                                | Confirmed   |
| REN-005 | SHOULD   | The system should support multiple rendering clients or technologies.                                                                | Planned     |
| REN-006 | SHOULD   | The system should support different perspectives of the same environment.                                                            | Planned     |
| REN-007 | SHOULD   | The system should support visual, audio, and lighting presentation.                                                                  | Planned     |
| REN-008 | SHOULD   | Presentation should be adaptable to the capabilities of individual zones and devices.                                                | Planned     |
| REN-009 | SHOULD   | A zone presentation should be able to communicate external observed weather independently of the simulated environmental conditions. | Planned     |

Potential rendering technologies have been evaluated, including Unreal Engine 5, Unity, Godot, Babylon.js, and Three.js.

No final renderer selection is recorded here.

OpenUSD is a potential scene-description and interchange technology. It is not itself the simulation engine or renderer.

### 6.10 Audio, lighting, and sensory presentation

| ID      | Priority | Requirement                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Status    |
| ------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| SEN-001 | SHOULD   | Environmental experiences should support coordinated ambient audio.                                                                                                                                                                                                                                                                                                                                                                                                       | Planned   |
| SEN-002 | SHOULD   | Environmental experiences should support coordinated lighting.                                                                                                                                                                                                                                                                                                                                                                                                            | Planned   |
| SEN-003 | SHOULD   | Audio and lighting should be coordinated with environmental state where appropriate.                                                                                                                                                                                                                                                                                                                                                                                      | Planned   |
| SEN-004 | MUST     | Sensory presentation must remain separate from authoritative simulation state.                                                                                                                                                                                                                                                                                                                                                                                            | Confirmed |
| SEN-005 | SHOULD   | Presentation must accommodate differences in device capabilities.                                                                                                                                                                                                                                                                                                                                                                                                         | Planned   |
| SEN-006 | SHOULD   | Audio events and schedules should be associated with the relevant environmental instance and its simulated timeline. Event scheduling should account for the instance's time rate, pause state, and synchronization behavior rather than relying exclusively on renderer or client wall-clock time. Audio playback duration and playback rate should remain independently controllable unless an experience explicitly requires playback itself to follow simulated time. | Planned   |
| SEN-007 | SHOULD   | The system should represent environmental lighting as semantic intent independently of physical device commands. Device integrations should translate that intent into supported physical commands. Physical device integrations must not become authoritative for environmental simulation or presentation state.                                                                                                                                                        | Planned   |

### 6.11 Client connectivity and coordination

| ID      | Priority | Requirement                                                                                    | Status      |
| ------- | -------- | ---------------------------------------------------------------------------------------------- | ----------- |
| NET-001 | MUST     | Presentation clients must communicate with the authoritative server.                           | Implemented |
| NET-002 | MUST     | Clients must be able to reconnect after disconnection.                                         | In progress |
| NET-003 | MUST     | Reconnected clients must obtain current state.                                                 | Verified    |
| NET-004 | MUST     | Client connectivity must not determine whether an environmental instance continues evolving.   | Confirmed   |
| NET-005 | SHOULD   | The system should support a defined command, event, state, query, and authorization interface. | Planned     |
| NET-006 | SHOULD   | Client communication should support multiple independently operating zones.                    | Planned     |

The current server uses WebSockets for live coordination.

The final cross-application coordination protocol remains open.

### 6.12 Security, privacy, and reliability

| ID      | Priority | Requirement                                                                                                                                                                                                                                                                                                                               | Status      |
| ------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| SEC-001 | MUST     | System boundaries and responsibilities must be explicit.                                                                                                                                                                                                                                                                                  | Confirmed   |
| SEC-002 | MUST     | Security system functionality must not depend on the Atmosphere Engine.                                                                                                                                                                                                                                                                   | Confirmed   |
| SEC-003 | MUST     | External inputs and client requests must be validated.                                                                                                                                                                                                                                                                                    | In progress |
| SEC-004 | MUST     | The system must not expose internal errors or sensitive implementation details unnecessarily.                                                                                                                                                                                                                                             | In progress |
| SEC-005 | MUST     | Authorization boundaries must be defined before exposing management functionality to other applications.                                                                                                                                                                                                                                  | Planned     |
| SEC-006 | SHOULD   | Operational failures should be diagnosable through appropriate logging and health information.                                                                                                                                                                                                                                            | In progress |
| SEC-007 | SHOULD   | The system should support recovery from interrupted operations and server restarts.                                                                                                                                                                                                                                                       | In progress |
| SEC-008 | MUST     | The application must preserve its essential operation when unrelated integrations are unavailable.                                                                                                                                                                                                                                        | Confirmed   |
| SEC-009 | MUST     | The system shall isolate failures in external integrations so that an integration failure does not unnecessarily compromise environmental simulation, authoritative state, or unrelated integrations. Integration failures and degraded capabilities shall be observable, and defined recovery behavior shall be provided.                | Confirmed   |
| SEC-010 | MUST     | The system shall restore and validate the persisted authoritative state required for normal operation before reporting itself ready or accepting normal state-changing requests. If required state is unavailable or invalid, the system shall remain unavailable for normal operations and explicitly report the initialization failure. | Confirmed   |

---

## 7. Required Multi-Zone Behaviors

The following scenarios are essential product requirements, not optional implementation conveniences.

### Scenario A: Independent environments

- Zone A presents Environmental Instance A.
- Zone B presents Environmental Instance B.
- Both instances evolve independently.
- Changes to one instance do not affect the other.

### Scenario B: Shared environment

- Zone A and Zone B present the same Environmental Instance.
- Both receive the same underlying environmental state.
- Their presentation perspectives may differ.
- A change to the shared simulation is reflected in both presentations.

### Scenario C: Different perspectives

- Multiple zones present one shared instance.
- Each zone can present a different perspective or composition.
- Perspective differences do not create independent simulation state.

### Scenario D: Independent instances of the same environment

- Two instances reference the same Environment Definition.
- Each has its own clock, weather, and environmental history.
- Changes to one instance do not modify the other.

### Scenario E: Temporary synchronization

- Two or more independent zones may temporarily synchronize.
- The system must support an explicit synchronization arrangement.
- The synchronization must not accidentally destroy the underlying independent instances.
- The intended behavior when synchronization ends must be defined by the orchestration model.

### Scenario F: Selective group sharing

- A selected group of zones shares one Environmental Instance.
- Other zones continue presenting independent instances.
- Group membership can change without destroying environmental state.

### Scenario G: Dynamic reassignment

- A zone changes from one Environmental Instance to another.
- The previously assigned instance continues evolving if active.
- The newly assigned instance retains its existing state.
- The transition changes presentation and assignment, not the identity of either instance.

---

## 8. Essential Behavioral Guarantees

The following guarantees apply across the product.

1. **Simulation independence:** A disconnected or powered-off presentation client must not stop simulation.
2. **State continuity:** Reconnecting to an existing instance must recover its current state.
3. **Instance independence:** Separate instances must not unintentionally share mutable environmental state.
4. **Shared-instance consistency:** Zones presenting the same instance must receive the same authoritative simulation state.
5. **Presentation independence:** Changing presentation technology must not require redesigning the simulation domain.
6. **Persistence:** Server restarts must not silently reset environmental instances.
7. **Offline progression:** Active instances must account for elapsed downtime using their persisted clock settings.
8. **Pause integrity:** Paused instances must remain paused during downtime.
9. **Lifecycle integrity:** Retired instances must not become active through accidental reconnection or restart.
10. **Validation:** Invalid state must be rejected before it becomes authoritative.
11. **Integration boundaries:** Failure of an optional integration must not compromise core simulation or security responsibilities.
12. **State preservation:** Reassigning a zone must not destroy the environmental state of either instance involved.

---

## 9. Non-Functional Requirements

### 9.1 Maintainability

- The system must use clear package and module boundaries.
- Domain models must not depend on presentation technology.
- Persistence must be abstracted from simulation logic.
- Shared contracts must be explicit.
- Significant architectural decisions must be documented.
- Automated tests must cover important domain behavior and integration boundaries.

### 9.2 Extensibility

- New environment types should be possible without rewriting core instance management.
- Additional simulation systems should be possible without coupling them to presentation.
- Additional rendering clients should be possible without changing environmental ownership.
- New external context providers should integrate through defined interfaces.
- Additional physical zones should not require fundamental architectural changes.

### 9.3 Reliability

- Environmental state must survive application restarts.
- Initialization must restore persisted state before the server accepts normal operations.
- Persistence errors must not be silently ignored.
- Invalid persisted state must be detected and handled safely.
- Disconnected clients must not compromise environmental progression.

### 9.4 Performance and scalability

The system should support multiple independently evolving environments and multiple presentation clients.

Specific capacity, latency, and resource-consumption targets have not yet been established.

These targets must be defined before performance-sensitive production deployment.

### 9.5 Security and privacy

- Management operations must eventually enforce appropriate authorization.
- External integrations must have clearly defined permissions.
- Security-sensitive household systems must remain independent.
- Logs and persisted data must avoid unnecessary exposure of sensitive information.

---

## 10. Current Implementation Baseline

This section records known implementation as of December 7, 2026. It is not a substitute for running the test suite or inspecting the current repository.

### 10.1 Technology baseline

- Node.js 24.
- TypeScript.
- npm workspaces.
- React and Vite presentation client.
- Node.js server.
- WebSockets.
- SQLite through `better-sqlite3`.
- Mocha and Chai tests.
- ESLint, Prettier, and CSpell.
- GitHub Actions quality and security workflows.

### 10.2 Implemented capabilities

The current codebase includes:

- Renderer-independent environmental domain models.
- Environmental simulation core.
- Environmental instance manager.
- Independent instance clocks.
- Configurable instance time rates.
- Pause and resume behavior.
- Environmental condition updates and validation.
- In-memory instance repository.
- SQLite-backed instance repository.
- Persistence schema migrations.
- Instance recovery after server restart.
- Offline time advancement.
- Explicit instance creation.
- Instance retrieval and listing.
- Active and retired instance states.
- Instance retirement.
- HTTP lifecycle endpoints.
- HTTP validation and typed domain error handling.
- WebSocket server coordination.
- Presentation client.
- Automated manager and SQLite repository tests.
- Application and test TypeScript configurations.

### 10.3 Verified capabilities

The latest recorded verification included:

- Instance-manager package build.
- Application typecheck.
- Test typecheck.
- 31 passing automated tests.
- SQLite persistence across close and reopen.
- Retired-state persistence.
- Environmental condition validation.
- HTTP creation and retrieval.
- Duplicate instance rejection.
- Unknown environment rejection.
- Invalid configuration rejection.
- Instance retirement and retired-state retrieval.
- Active and retired instance filtering.
- Invalid status-filter rejection.

These results describe the latest recorded verification, not a guarantee that the current working tree has remained unchanged.

### 10.4 Remaining Milestone 4 work

The current development focus is Milestone 4:

- Persistent instance lifecycle.
- Explicit lifecycle operations.
- Zone assignment management.
- Restart and recovery verification.
- Reconnection behavior.

The implementation of zone assignment management is not yet recorded as complete.

---

## 11. Acceptance Criteria

A requirement should not be marked verified merely because its code compiles.

Verification should demonstrate observable behavior.

The following acceptance criteria establish the minimum evidence expected for major capabilities.

### 11.1 Instance lifecycle

- An instance can be explicitly created.
- Duplicate identifiers are rejected.
- Unknown environment definitions are rejected.
- An existing instance can be retrieved.
- Instances can be listed and filtered by lifecycle status.
- Retiring an instance preserves its record.
- A retired instance cannot be mutated through normal active-instance operations.

### 11.2 Independent simulation

- Two instances of the same environment can be created.
- Each can maintain a different time and environmental state.
- Updating one does not change the other.
- Their clocks can be configured independently.

### 11.3 Clock behavior

- A configured rate advances simulated time correctly.
- Changing a rate applies the old rate up to the change point.
- Pausing prevents further progression.
- Resuming preserves the configured rate.
- Clock progression does not depend on timer callback frequency.
- Time calculations remain correct across server restarts.

### 11.4 Persistence and recovery

- An active instance survives server restart.
- Its persisted state is restored.
- Offline time is accounted for correctly.
- Its configured time rate is retained.
- A paused instance does not advance during downtime.
- A retired instance remains retired after restart.
- Persistence errors are surfaced rather than silently ignored.

### 11.5 Zone assignment

- Multiple zones can share one instance.
- Different zones can present different instances.
- Different perspectives can share one simulation.
- Reassigning a zone does not destroy either instance.
- Synchronization does not accidentally merge independent state.

### 11.6 Presentation independence

- Simulation continues when presentation clients disconnect.
- Reconnecting clients obtain current state.
- Presentation changes do not reset simulation.
- A renderer can be replaced without changing domain ownership.

### 11.7 Definition compatibility

- An instance retains its associated definition version when newer versions of that definition are introduced.
- Compatible persisted instances can be restored without changing their definition association.
- Incompatible instances are explicitly migrated or fail safely.
- No instance state is silently discarded or reinterpreted during loading, restoration, or migration.

### 11.8 Zone identity and assignment

- A zone retains its identity when its instance or presentation assignment changes.
- Assigning or unassigning a zone does not implicitly create or retire an environmental instance.
- Zone assignments can be managed independently of instance state and lifecycle.
- Ending a temporary assignment restores the previous persistent assignment according to the applicable policy.
- Failed restoration is explicitly reported and leaves the zone in a defined safe state.

### 11.9 External context provenance and weather behavior

- External context observations retain their source and observation time.
- Observation time is distinguishable from receipt and processing time.
- Stale, delayed, and unavailable context can be identified.
- The system handles those conditions according to defined behavior rather than treating them as current, valid observations.
- External weather observations remain distinguishable from simulated environmental state.
- External precipitation does not automatically cause simulated precipitation.
- The influence of external observations can be configured independently for relevant environmental variables.
- A simulated temperature may gradually respond to an externally supplied equilibrium target without being overwritten by each observation.
- Outside weather and simulated weather can be presented independently.

### 11.10 Audio and lighting

- Audio events and schedules are associated with the appropriate environmental instance and simulated timeline.
- Audio event scheduling responds correctly to instance time rate, pause, and synchronization behavior.
- Audio playback duration and rate can be controlled independently unless an experience explicitly requires simulated-time playback.
- Environmental lighting intent can be represented independently of physical device commands.
- Device adapters translate lighting intent without becoming authoritative for simulation or presentation state.

### 11.11 Integration isolation and initialization

- An unavailable external integration does not unnecessarily prevent unrelated environmental simulation or core operations.
- Integration failures and degraded capabilities are observable, with defined recovery behavior.
- The server does not report itself ready until required persisted authoritative state has been restored and validated.
- Failed initialization prevents normal state-changing operations.
- Initialization and recovery failures are explicitly reported.

### 11.12 Concurrent experience isolation

- Multiple compatible experiences can remain active at the same time. Ending or failing one experience does not terminate or destroy unrelated active experiences or Environmental Instances. Conflicting presentation requests are handled according to explicit compatibility and arbitration policies.

---

## 12. Implementation Roadmap Relationship

The PRD defines the destination. The implementation roadmap defines the sequence for getting there.

Implementation milestones must map to requirements in this document.

The roadmap must not silently redefine or remove requirements.

A milestone may defer a requirement, but should record that deferral and its rationale.

The current development sequence has included:

- Initial environmental simulation proof of concept.
- Server-authoritative environmental instances.
- Live client coordination.
- Persistent instance lifecycle and recovery.
- Subsequent zone management and experience orchestration.
- Expanded simulation and presentation capabilities.

The precise future milestone sequence remains subject to the implementation roadmap.

---

## 13. Open Questions and Decisions Required

These are intentionally visible. An open question must not be treated as a settled decision.

| ID       | Topic                | Question                                                                                                      |
| -------- | -------------------- | ------------------------------------------------------------------------------------------------------------- |
| OPEN-001 | Rendering            | Which rendering technology will be selected for the primary immersive client?                                 |
| OPEN-002 | Scene interchange    | Will OpenUSD be adopted, and for which specific responsibilities?                                             |
| OPEN-003 | Coordination         | What protocol and transport will be used for cross-application coordination?                                  |
| OPEN-004 | Zone identity        | How will physical zones be defined, identified, and discovered?                                               |
| OPEN-005 | Zone assignments     | How will failure and recovery occur when an assigned instance becomes retired, unavailable, or incompatible ? |
| OPEN-006 | Synchronization      | What precisely does temporary synchronization mean for clocks, state, and subsequent separation?              |
| OPEN-007 | Transitions          | What transition types, timing, and interruption behavior should be supported?                                 |
| OPEN-009 | External context     | Which weather, time, sensor, and other context providers will be supported initially?                         |
| OPEN-010 | Simulation fidelity  | What environmental simulation fidelity is required for the first production environments?                     |
| OPEN-011 | Audio                | What audio architecture and spatial-audio capabilities are required?                                          |
| OPEN-012 | Lighting             | Which lighting capabilities belong to the engine versus Home Assistant?                                       |
| OPEN-013 | Authorization        | What authentication and authorization model will protect management and coordination interfaces?              |
| OPEN-014 | Performance          | What are the target limits for instance count, connected clients, update frequency, and latency?              |
| OPEN-015 | Instance archival    | What retention and restoration policies should apply to retired instances?                                    |
| OPEN-016 | Multi-user operation | How will concurrent user requests and conflicting experience selections be resolved?                          |

### Resolved Questions

- **OPEN-008 — Experience definitions:** Resolved. Experience is established as a first-class domain concept, distinct from Environmental Instance, Zone Assignment, and Zone Presentation. Its detailed schema and configuration remain design and implementation work.

---

## 14. Product Decision Register

These decisions have already been established and should not be casually revisited during implementation.

| ID      | Decision                                                                                              | Rationale                                                                                                                                                                                                                                                                                                              |
| ------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DEC-001 | Environmental simulation is independent of rendering.                                                 | Simulation must continue regardless of presentation availability.                                                                                                                                                                                                                                                      |
| DEC-002 | Environment Definitions and Environmental Instances are distinct concepts.                            | Reusable environment descriptions must be separated from evolving occurrences.                                                                                                                                                                                                                                         |
| DEC-003 | Each Environmental Instance owns its own state and clock.                                             | Independent environments must evolve independently.                                                                                                                                                                                                                                                                    |
| DEC-004 | Multiple zones may share one Environmental Instance.                                                  | Shared experiences must not require duplicated simulation.                                                                                                                                                                                                                                                             |
| DEC-005 | Multiple instances of the same Environment Definition may exist independently.                        | Repeated environments must be capable of different conditions and histories.                                                                                                                                                                                                                                           |
| DEC-006 | Zone presentation is distinct from simulation ownership.                                              | Different presentations must not create competing simulation authorities.                                                                                                                                                                                                                                              |
| DEC-007 | The Atmosphere Engine owns environmental simulation.                                                  | Simulation responsibilities must not migrate into the Portal or Home Assistant.                                                                                                                                                                                                                                        |
| DEC-008 | Home Assistant owns physical device integration and automation, not virtual environmental simulation. | Clear system boundaries prevent responsibility overlap.                                                                                                                                                                                                                                                                |
| DEC-009 | Security systems retain independent security responsibilities.                                        | Immersion must never compromise security functionality.                                                                                                                                                                                                                                                                |
| DEC-010 | Active instances continue evolving during server downtime.                                            | Server availability must not determine environmental time progression.                                                                                                                                                                                                                                                 |
| DEC-011 | Paused instances remain paused during downtime.                                                       | Intentional pause must be respected.                                                                                                                                                                                                                                                                                   |
| DEC-012 | Each instance has an independently configurable time rate.                                            | Different experiences may progress at different speeds.                                                                                                                                                                                                                                                                |
| DEC-013 | Pause is separate from time rate.                                                                     | Pausing must preserve the configured rate.                                                                                                                                                                                                                                                                             |
| DEC-014 | Time progression is timestamp-based, not callback-count-based.                                        | Clock accuracy must not depend on timer scheduling.                                                                                                                                                                                                                                                                    |
| DEC-015 | Rate changes apply from the moment of change.                                                         | Previously elapsed time must use the previous rate.                                                                                                                                                                                                                                                                    |
| DEC-016 | SQLite is the approved initial persistence technology.                                                | Provides durable local persistence with a repository abstraction.                                                                                                                                                                                                                                                      |
| DEC-017 | Retiring an instance preserves its historical record.                                                 | Lifecycle management must not silently erase state.                                                                                                                                                                                                                                                                    |
| DEC-018 | A hybrid event-driven and time-stepped simulation model is intended.                                  | Different environmental processes require different simulation approaches.                                                                                                                                                                                                                                             |
| DEC-019 | The Family & Household Portal remains a separate application.                                         | Household interaction and environmental simulation have distinct responsibilities.                                                                                                                                                                                                                                     |
| DEC-020 | The Technical Reference remains the architectural authority.                                          | Product requirements should not duplicate or contradict architecture documentation.                                                                                                                                                                                                                                    |
| DEC-021 | Experience is a First-Class Domain Concept                                                            | Experience is a distinct orchestration concept, separate from Environmental Instance, Zone Assignment, and Zone Presentation. An Experience may overlay an existing environment, temporarily replace a zone's environment, or coordinate multiple zones and instances.                                                 |
| DEC-022 | Zone Assignment Management is Independent                                                             | Zone Assignment management is independent of Environmental Instance lifecycle and simulation state, and is distinct from Experience Orchestration.                                                                                                                                                                     |
| DEC-023 | Persistent and Temporary Zone Assignments                                                             | A zone has one persistent environment assignment and may have multiple active temporary replacements. The newest active replacement takes precedence. Temporary replacements may end out of order. Changing the persistent assignment while temporary replacements are active changes the eventual restoration target. |
| DEC-024 | Environment Replacement and Experience Overlay are Distinct                                           | A temporary environment replacement changes the effective Zone Assignment. An experience overlay adds presentation or interaction behavior without replacing the underlying environment assignment.                                                                                                                    |
| DEC-025 | Concurrent Compatible Experiences                                                                     | Multiple compatible experiences may operate concurrently. Ending or failing one experience must not inadvertently terminate, alter, or destroy unrelated active experiences or Environmental Instances. Detailed compatibility, priority, and presentation-resource arbitration policies remain open.                  |

A decision may be changed, but changes must be explicit, documented, and reflected in affected requirements and technical documentation.

---

## 15. Change Management

This PRD is a living product document.

It must be updated when:

- A new product requirement is established.
- An existing requirement changes.
- A previously open question is resolved.
- An architectural decision materially affects product behavior.
- An acceptance criterion changes.
- A capability is implemented or verified.
- A requirement is deliberately deferred, replaced, or removed.

Changes must preserve decision history where practical.

### 15.1 Rules for future development

1. Do not silently remove established requirements.
2. Do not treat implementation convenience as justification for changing product responsibilities.
3. Do not mark functionality verified without appropriate evidence.
4. Do not treat open questions as settled decisions.
5. Update requirement status as implementation progresses.
6. Keep architectural detail in the Technical Reference.
7. Keep implementation sequencing in the Implementation Roadmap.
8. Record significant decisions and their rationale.
9. Ensure automated tests cover critical behavioral guarantees.
10. When implementation conflicts with this document, identify and resolve the conflict explicitly rather than allowing accidental architectural drift.

---

## 16. Guiding Principle

The Atmosphere & Immersion Engine is not simply a display controller, a collection of visual effects, or a device automation system.

It is an environmental simulation and experience orchestration platform.

It must maintain a persistent, evolving world independently of how that world is presented, where it is presented, or whether anyone is currently looking at it.

**The environment exists independently. The experience is how we encounter it.**
