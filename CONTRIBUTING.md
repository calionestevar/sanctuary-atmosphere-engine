# Contributing to The Sanctuary

Thank you for your interest in contributing to The Sanctuary — Atmosphere & Immersion Engine Studio.

The project is under active development. Contributions that improve correctness, maintainability, documentation, testing, and architectural integrity are welcome.

Before proposing a substantial change, please review the project's requirements, technical architecture, implementation roadmap, and accepted architectural decisions.

## Project structure

The repository is an npm-workspace TypeScript monorepo.

- `apps/server` — HTTP and WebSocket server, application composition, and persistence.
- `apps/presentation-client` — React-based browser presentation client.
- `packages/coordination-contracts` — shared coordination and messaging contracts.
- `packages/environment-models` — environmental domain types and validation.
- `packages/instance-manager` — environmental instance lifecycle and state management.
- `packages/simulation-core` — renderer-independent environmental simulation.
- `docs` — requirements, architecture, roadmap, quality strategy, and architectural decisions.

## Development prerequisites

- Node.js 22 or later.
- npm with workspace support.

Clone the repository and install dependencies from the repository root:

```bash
npm ci
```

Run the server and presentation client in separate terminals:

```bash
npm run dev:server
```

```bash
npm run dev:client
```

See the README for additional local-development details.

## Before making a change

1. Review the relevant product requirements and acceptance criteria.
2. Review the Technical Reference and relevant architectural decision records.
3. Check the Implementation Roadmap and current project status.
4. Identify affected packages, application boundaries, and existing tests.
5. For changes that materially affect architecture or domain behavior, establish the necessary decision and documentation updates before treating the design as settled.

Avoid expanding an implementation task into unrelated features. Keep changes focused and preserve established architectural boundaries.

## Engineering expectations

Contributions should:

- Use TypeScript and preserve the project's strict type-checking expectations.
- Respect package and application boundaries.
- Keep environmental simulation independent of presentation and rendering technology.
- Preserve server authority over environmental instance state.
- Avoid introducing unnecessary dependencies or coupling.
- Validate untrusted data at appropriate boundaries.
- Preserve persistence, lifecycle, and recovery guarantees.
- Include automated tests for changed behavior.
- Use deterministic test inputs where practical, including fixed timestamps and explicit expected values.
- Update relevant documentation when behavior, architecture, or implementation status changes.

Do not treat an architectural proposal, contract, or roadmap entry as evidence that the corresponding capability has been implemented.

## Tests and quality checks

Run the relevant checks from the repository root after completing your changes and before submitting a pull request. Run the full set below unless a check is genuinely unrelated to the change; explain any omitted checks.

```bash
npm test
npm run typecheck
npm run lint
npm run format:check
npm run spellcheck
```

`npm test` runs the configured pretest lifecycle, which builds the workspaces and type-checks test projects before executing the automated test suite.

For changes involving persistence, migrations, or repository behavior, include tests for relevant success paths, failure paths, atomicity, and recovery behavior.

For changes involving time or simulation, use explicit time values and verify boundary conditions and ordering behavior.

If a check cannot be run, explain why and identify the remaining verification needed.

## Architectural decisions

Changes with long-term architectural consequences should not be introduced implicitly through implementation.

Examples include:

- Changes to ownership of domain state.
- New dependencies between application or package boundaries.
- Changes to persistence guarantees or historical-record semantics.
- Changes to simulation-time or lifecycle behavior.
- New integration responsibilities.
- Changes to concurrency, scheduling, or recovery models.

Document accepted decisions in `docs/decisions/` using the project's existing ADR conventions.

Do not silently override an accepted architectural decision. Explain the problem and propose a deliberate decision update.

## Pull requests

Contributions should be submitted as focused pull requests against `main`.

A pull request should include:

- A concise description of the problem and proposed change.
- The affected packages or application areas.
- Relevant requirement or roadmap references, where applicable.
- Tests added or updated.
- Verification commands run and their results.
- Documentation or architectural decision updates, where necessary.
- Known limitations or deferred work.

Keep unrelated formatting, refactoring, and feature work out of a focused pull request unless they are necessary to deliver the change safely.

Do not include secrets, credentials, local database files, generated build artifacts, or private information.

## Issues and proposals

For defects, provide reproducible steps, expected behavior, actual behavior, and relevant error output.

For feature proposals, explain the intended behavior, the problem being addressed, and any architectural or product implications.

For security vulnerabilities, follow the private reporting instructions in [SECURITY.md](SECURITY.md). Do not disclose vulnerabilities through public issues.

## Scope and project direction

The Sanctuary is being developed as an environmental simulation and immersion platform with distinct responsibilities for simulation, instance lifecycle, zone assignment, orchestration, and presentation.

Contributions should preserve those boundaries and avoid making optional integrations or future applications prerequisites for the core Atmosphere Engine.

Thank you for helping improve the project.
