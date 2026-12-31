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

Keep local changes small and send them upstream as pull requests, so the
copy here can be refreshed from upstream without losing anything.
Changes that only make sense for one site belong in configuration (such
as the cleaner's profiles file), not in the code.

## What is here

### `dreamwidth/`

A copy of part of Dreamwidth's Rust workspace (`src/` upstream): the CSS
cleaner (`dw-css-cleaner`) and the `fetch` crate it uses, with their
workspace `Cargo.toml`/`Cargo.lock`, upstream's `README.md`, the cleaning
policy (`CLEANER-POLICY.md`) and Dreamwidth's `LICENSE`. `UPSTREAM` names the
commit.

Files that are ours, not upstream's:

- `sync-upstream.sh` refreshes the copy: `services/dreamwidth/sync-upstream.sh
  <commit>`. It overwrites the copied paths, so put any change to them
  upstream first.
- `css-cleaner.Dockerfile` builds the service from this folder for either
  architecture (upstream publishes x86-64 only):
  `docker build -f services/dreamwidth/css-cleaner.Dockerfile services/dreamwidth`.
- `.dockerignore`.

The service listens on port 8190 with no authentication, so it must only be
reachable from the callers next to it. Upstream's README describes the
routes; `POST /v1/css/stylesheet` and `POST /v1/css/declarations` are the
main ones. The cleaning rules live in `css-cleaner/profiles.json`; a
different rule set for this site goes in our own profiles file, mounted
into the container, rather than in an edit to upstream's.

Dreamwidth has no HTML cleaner service yet. When one lands upstream, add it
to `sync-upstream.sh`.
