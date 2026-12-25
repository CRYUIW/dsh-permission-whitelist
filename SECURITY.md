# Security policy

## Reporting a vulnerability

Please report security issues privately through this repository's **Security → Report a vulnerability** page. Do not open a public issue containing exploit details, real approval rules, tokens, session transcripts, or personal paths.

If private vulnerability reporting is unavailable, open a minimal issue asking the maintainer for a private channel without including sensitive details.

## Security model

This plugin can automatically approve matching permission requests. That is its purpose, and it means a misconfigured rule can widen an agent's access without a prompt. Before enabling a rule:

- Keep the tool name exact and prefer narrow `action`, `path`, `target`, and exact `command` conditions.
- Remember that a rule without an approval level also matches requests for any level, including `danger-full-access`.
- A shell-like rule without a `path` condition matches any working directory; a path condition is the effective working directory for shell-like tools.
- Path matching is case-insensitive on every platform. Do not rely on path casing for isolation.
- A matching rule returns early from the `approval/request` chain and skips later approval listeners. Add other approval/business rules to this plugin's conditions if they must be enforced.
- Imported rules are disabled on arrival; review them before enabling.
- The master switch pauses all automatic grants. Disabling or removing the plugin stops them completely.
- The plugin's only network request is the browser's same-origin request to the local DSH endpoint `/api/permission-whitelist`. It has no third-party runtime dependencies, no install scripts, and does not send rule or session data to external servers.

## Data

Rules, the master switch, and hit counters are stored at `$DSH_HOME/permission-whitelist/library.json`. Exports contain only rule definitions, not session history or counters. Review exported files before sharing them.

## Supported versions

Security fixes are provided for the latest released version on the default branch. DeepSeek Harness compatibility is declared in `package.json` (`engines.dsh`).
