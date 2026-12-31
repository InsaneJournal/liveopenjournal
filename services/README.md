# Shared services

Small standalone services that the API and the Perl site both call over
HTTP, such as the CSS and HTML cleaners. Most come from Dreamwidth's
[Rust services](https://github.com/dreamwidth/dreamwidth/tree/main/src).

Each service gets its own folder here, holding:

- the upstream code, under **its own licence** (Dreamwidth's is
  "Artistic-1.0-Perl OR GPL-1.0-or-later"), with that licence file
  alongside;
- an `UPSTREAM` file naming the source repository and commit it was
  copied from.

Keep local changes small and send them upstream as pull requests. Until
upstream takes one, it lives as a file in the service's `patches/` folder,
which the sync script applies after each refresh, so the copy can be
refreshed from upstream without losing anything.
Changes that only make sense for one site belong in configuration (such
as the cleaner's profiles file), not in the code.

Each service folder also has a `Dockerfile` (built from the folder itself) and
may have an executable `smoke-test.sh`, which takes the base URL of a running
container. CI finds every folder under `services/` with a `Dockerfile`,
builds it on x86-64 and ARM64, and runs its smoke test.

## What is here

### `css-cleaner/`

Dreamwidth's CSS cleaner (`dw-css-cleaner`). The folder is a copy of part of
Dreamwidth's Rust workspace (`src/` upstream): the `css-cleaner` crate and
the `fetch` crate it uses, with their workspace `Cargo.toml`/`Cargo.lock`,
upstream's `README.md`, the cleaning policy (`CLEANER-POLICY.md`) and
Dreamwidth's `LICENSE`. `UPSTREAM` names the commit.

Files that are ours, not upstream's: `Dockerfile` (upstream's expects the
whole Dreamwidth tree; ours has no architecture pinned, while upstream
publishes x86-64 only), `smoke-test.sh`, `.dockerignore`, `AGENTS.md` (how to work on it), and
`sync-upstream.sh`, which refreshes the copy:
`services/css-cleaner/sync-upstream.sh <commit>`. It overwrites the copied
paths, then applies `patches/`.

Current patches: `0001-configurable-fetch-user-agent.patch` lets
`DW_CSS_CLEANER_USER_AGENT` set the user agent sent when fetching a
stylesheet, which otherwise names Dreamwidth's fetch crate. `0002-configurable-env-prefix.patch` makes the
`DW_` prefix of the service's environment variables a build-time option
(`CSS_CLEANER_ENV_PREFIX`), still `DW_` by default. Our image builds with an
empty prefix, so its settings are `CSS_CLEANER_BIND`, `CSS_CLEANER_PROFILES`
and `CSS_CLEANER_USER_AGENT`. It installs the binary as `css-cleaner` and
keeps its files under `/etc/css-cleaner/`.

Upstream's names stay where changing them would break Dreamwidth's own
callers or mean a large patch: the `X-DW-CSS-*` HTTP headers (which Dreamwidth's Perl client
reads), and the crate names `dw-css-cleaner` and `dw-fetch`. The copyright
headers stay as the licence requires.

The service listens on port 8190 with no authentication, so it must only be
reachable from the callers next to it. Upstream's README describes the
routes; `POST /v1/css/stylesheet` and `POST /v1/css/declarations` are the
main ones. The cleaning rules live in `css-cleaner/profiles.json`; a
different rule set for this site goes in our own profiles file, mounted
into the container, rather than in an edit to upstream's.

Dreamwidth has no HTML cleaner service yet. When one lands, it gets its own
folder here.
