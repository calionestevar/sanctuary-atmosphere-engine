# Implemented Architecture

The diagram below represents the current implemented component architecture of the Atmosphere Engine. It shows the principal application, domain, coordination, and persistence boundaries.

```mermaid
flowchart TB
    subgraph Client["Presentation"]
        PC["Presentation Client<br/>React · TypeScript · Vite"]
    end

    subgraph Server["Application Server"]
        HTTP["HTTP API"]
        WS["WebSocket Transport"]
        ZM["Zone Manager"]
        IM["Instance Manager"]
    end

    subgraph Domain["Shared Domain Packages"]
        CC["Coordination Contracts<br/>Message envelopes · Snapshots"]
        EM["Environment Models<br/>Domain types · Validation"]
        SC["Simulation Core<br/>Environmental calculations"]
    end

    subgraph Persistence["SQLite Persistence"]
        DB["SQLite Database<br/>Connection · Migrations"]
        ZR["SQLite Zone Repository"]
        IR["SQLite Instance Repository<br/>Historical records · Snapshots"]
    end

    PC <-->|WebSocket messages| WS
    PC --> CC
    WS --> CC
    HTTP --> ZM
    WS --> ZM
    WS --> IM
    ZM --> IM

    IM --> SC
    IM --> EM
    SC --> EM

    ZM --> ZR
    IM --> IR
    ZR --> DB
    IR --> DB

    classDef presentation fill:#234c5c,color:#fff,stroke:#79c5dc
    classDef application fill:#365b49,color:#fff,stroke:#91c9a6
    classDef domain fill:#51466f,color:#fff,stroke:#b9a5e8
    classDef persistence fill:#665139,color:#fff,stroke:#d8b77c

    class PC presentation
    class HTTP,WS,ZM,IM application
    class CC,EM,SC domain
    class DB,ZR,IR persistence
```

## Architectural boundaries

- Presentation displays server-provided environmental state. It does not own or independently advance environmental instances.
- Application Server exposes the HTTP and WebSocket interfaces and coordinates application behavior.
- Zone Manager owns zone identities and persistent and temporary instance assignments.
- Instance Manager owns environmental instance lifecycle, authoritative state, and simulated clocks.
- Coordination Contracts define shared messaging and state contracts independently of transport implementation.
- Environment Models define shared environmental domain types and validation.
- Simulation Core provides environmental calculations without depending on presentation technology.
- Persistence stores zone and instance state, assignments, historical records, and snapshots in SQLite.

## Historical persistence status

Foundational simulation history persistence was implemented in Iteration 5.12.

The current implementation includes immutable committed historical records, stable per-instance sequence ordering, snapshot storage, SQLite and in-memory repository implementations, and atomic persistence of authoritative state changes with their required historical records.

Historical query APIs, snapshot-assisted reconstruction, and deterministic historical replay are not yet implemented. They remain subsequent roadmap work.

## Scope

This document describes implemented component relationships, not the complete future architecture. Planned capabilities and architectural direction are documented in the Technical Reference, Product Requirements, and Implementation Roadmap.
