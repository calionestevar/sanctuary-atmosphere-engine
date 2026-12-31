# Security Policy

## Reporting a vulnerability

The Sanctuary takes security reports seriously.

**Please do not report security vulnerabilities through public GitHub issues, discussions, or pull requests.**

Use GitHub's private vulnerability reporting feature for this repository, if it is enabled:

1. Open the repository's **Security** tab.
2. Select **Report a vulnerability**.
3. Provide a description of the issue and the steps needed to reproduce it.
4. Include relevant impact, affected components, and any suggested mitigation.

If private vulnerability reporting is not available, contact the project maintainer through the repository's designated private security contact:

**Security contact:** [Add a monitored private security contact before public release.]

Do not publish vulnerability details until the maintainer has had a reasonable opportunity to investigate and coordinate a response.

## What to include

A useful report should include, where applicable:

- Affected component, package, or application.
- A description of the vulnerability and its potential impact.
- Steps to reproduce the issue.
- Relevant versions, commits, or environment details.
- Proof-of-concept material that can be shared safely.
- Suggested mitigations, if known.

Please avoid including real credentials, private user data, or other sensitive information in a report unless it is essential to demonstrate the issue. Use sanitized examples wherever possible.

## Scope

Security reports are relevant to the repository's code, dependencies, build and development configuration, persistence layer, and documented application interfaces.

Areas of particular interest include:

- Authentication, authorization, and access-control boundaries as they are introduced.
- Exposure of secrets, credentials, and sensitive configuration.
- HTTP and WebSocket input handling.
- Validation of untrusted data.
- SQLite persistence and database integrity.
- Dependency vulnerabilities and supply-chain risks.
- Unsafe handling of filesystem paths and local data.
- Denial-of-service and resource-exhaustion conditions.

## Supported versions

The project is under active development and does not currently publish a stable release-support schedule.

Security fixes will be evaluated against the current development version on `main`. Older commits and development branches may not receive security updates.

## Response and disclosure

The project is maintained on an evolving development schedule. Acknowledgment, investigation, remediation, and disclosure timing will depend on the severity and complexity of the report and maintainer availability.

Please allow the maintainer an opportunity to investigate and coordinate remediation before publicly disclosing a vulnerability.

The project does not currently promise a fixed response or remediation service level.
