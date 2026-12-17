# ADR 0003: Zone Assignment and Experience Orchestration

**Status:** Accepted

**Date:** 2026-12-08

## Context

The Sanctuary distinguishes reusable Environment Definitions, evolving Environmental Instances, and the ways those instances are presented in physical zones.

As the architecture has developed, two additional responsibilities have become clear:

- Managing which Environmental Instance a zone currently presents, including persistent assignments and temporary replacements.
- Orchestrating experiences that coordinate one or more instances, zones, and presentation capabilities.

These responsibilities must not be conflated with Environmental Instance lifecycle or simulation state.

A simple temporary-assignment implementation that stores one `previousInstanceId` is insufficient. It cannot correctly represent nested replacements, out-of-order termination, or changes to a zone's persistent assignment while temporary replacements are active.

Experience orchestration also cannot assume that only one experience exists at a time. Compatible experiences may coexist, and ending one must not inadvertently terminate unrelated experiences or destroy environmental state.

## Decision

### 1. Environmental Instance ownership

An Environmental Instance owns its evolving environmental state, simulation timeline, and lifecycle.

Its existence and state are independent of:

- Which zones are assigned to present it.
- Which experiences reference or coordinate it.
- Which presentation systems currently render it.

Changing a zone assignment must not, by itself, modify, synchronize, retire, or destroy an Environmental Instance.

### 2. Zone Assignment is a distinct responsibility

Zone identity and assignment management are separate from Environmental Instance lifecycle and state.

A Zone Assignment Manager is responsible for determining which Environmental Instance a zone should present.

A zone has:

- One persistent environment assignment.
- Zero or more active temporary environment replacements.

Persistent assignments and temporary replacements must be represented as distinct assignment records, rather than as a single mutable instance reference with a saved previous value.

### 3. Temporary replacement precedence and restoration

Each temporary replacement has an identifiable activation order.

The most recently activated temporary replacement that remains active takes precedence.

When a temporary replacement ends:

- Only that assignment is ended or removed.
- Its Environmental Instance is not destroyed or retired.
- Other active temporary replacements remain unaffected.
- If another temporary replacement remains active, the most recently activated remaining replacement takes precedence.
- If no temporary replacement remains active, the zone resolves to its current persistent assignment.

Temporary replacements may end out of activation order.

Changing a zone's persistent assignment while temporary replacements are active changes the eventual restoration target. It does not displace the currently effective temporary replacement.

The system must resolve the effective assignment from the current assignment records and their activation order. It must not depend on a stale `previousInstanceId` snapshot.

### 4. Assignment validity and unavailable instances

An assignment must reference an existing, eligible Environmental Instance.

Retiring or otherwise making an assigned instance unavailable must not silently delete or rewrite the assignment.

The exact failure policy for an unavailable assigned instance — including the resulting presentation state, recovery behavior, and user-visible reporting — remains an open technical decision.

### 5. Experience is a distinct first-class concept

An Experience is an orchestrated presentation or interaction involving one or more Environmental Instances, zones, and presentation capabilities.

An Experience is distinct from:

- The Environmental Instances whose state it may use.
- The Zone Assignments that determine which instances zones present.
- The presentation systems that execute its visual, audio, lighting, and other intentions.

An Experience may:

- Overlay an existing environment with additional presentation or interaction.
- Temporarily replace a zone's assigned environment.
- Coordinate multiple zones or Environmental Instances.

A temporary environment replacement changes the effective Zone Assignment. An experience overlay adds presentation or interaction behavior without replacing the underlying environment assignment.

### 6. Experience Orchestrator ownership

An Experience Orchestrator is responsible for experience lifecycle and coordination, including activation, duration, dependencies, priorities, and termination.

It does not own Environmental Instance simulation state or replace the Zone Assignment Manager.

Presentation coordination translates experience intentions into presentation-level instructions. Physical device adapters and integrated systems remain responsible for executing device-specific commands.

### 7. Concurrent experiences

The architecture must support multiple compatible active experiences.

Ending or failing one experience must not, by itself, terminate, alter, or destroy unrelated active experiences or Environmental Instances.

Experience compatibility, priority arbitration, resource ownership, and composition rules must be explicit. Their detailed policies remain future design work.

### 8. Milestone boundary

Milestone 4 will implement foundational zone identity and assignment management, including persistent and temporary assignment behavior.

It will not implement the full Experience Orchestrator.

Milestone 4 interfaces and domain boundaries should allow future experience orchestration to use zone assignment capabilities without requiring a redesign.

## Consequences

### Positive

- Environmental simulation remains independent of zone assignment and experience lifecycle.
- Nested temporary replacements and out-of-order termination can be represented correctly.
- Persistent assignment changes remain effective even while temporary replacements are active.
- Experiences can coordinate multiple zones and instances without taking ownership of their state.
- Compatible experiences can coexist without requiring a single global experience lock.
- Milestone 4 remains focused on the foundational assignment capability.

### Trade-offs and follow-up work

- Zone assignments require stable identities and explicit lifecycle/status.
- Temporary assignments require activation ordering.
- Effective assignment must be resolved from current assignment records.
- The system needs an explicit policy for assignments whose instances become unavailable.
- Concurrent experiences require future compatibility, priority, and presentation-resource arbitration rules.
- Persistence and recovery must preserve assignment ordering and active status.

## Alternatives considered

### Store the current instance directly on the zone

Rejected as the complete assignment model. A single instance reference does not represent persistent assignment history or multiple nested temporary replacements.

### Store one `previousInstanceId` on each temporary assignment

Rejected. A snapshot-based approach becomes unreliable when temporary replacements end out of order or the persistent assignment changes while replacements are active.

### Make all experiences mutually exclusive

Rejected as a general architectural rule. It would prevent compatible experiences from coexisting and unnecessarily constrain future orchestration.

### Put assignment lifecycle inside the Environmental Instance Manager

Rejected. Instance lifecycle and zone assignment lifecycle are independent responsibilities. Combining them would couple environmental state to presentation allocation.

## Related documentation

- Product Requirements: `ZON-012` through `ZON-014`, `EXP-001` through `EXP-008`.
- Technical Reference: Domain Concepts, Core Responsibilities, Internal Coordination, and Decision Register.
- Implementation Roadmap: Milestone 4 and the future Experience Orchestration milestone.
