# AGENTS.md for services/css-cleaner/

Dreamwidth's CSS cleaner: a Rust HTTP service that parses user CSS with
Lightning CSS and keeps only what a named profile allows. Read
`services/AGENTS.md` first for the rules on copied code and patches.

## Where things are

Copied from `dreamwidth/dreamwidth` (`src/` there), at the commit in
`UPSTREAM`:

| Path | What it is |
| --- | --- |
| `Cargo.toml`, `Cargo.lock`, `rustfmt.toml` | The Cargo workspace (crates `dw-css-cleaner`, `dw-fetch`) |
| `README.md` | Upstream's guide: routes, headers, profiles, fetching. Read it before changing behaviour |
| `CLEANER-POLICY.md` | Upstream's policy for what cleaning may allow. Changes to what is allowed follow it |
| `css-cleaner/src/lib.rs` | The two entry points: clean a stylesheet, clean a declaration list |
| `css-cleaner/src/filter.rs`, `empty.rs` | Walks rules and declarations against the selected profile; drops empty ones |
| `css-cleaner/src/urls.rs` | Checks functions and URL tokens in the printed values |
| `css-cleaner/src/profile.rs`, `store.rs` | Loads the profiles file and reloads it when it changes |
| `css-cleaner/src/main.rs`, `service.rs`, `batch.rs` | HTTP routes, profile selection, the batch route |
| `css-cleaner/src/fetch.rs`, `resolve.rs` | The fetch-and-clean route and relative URL resolution |
| `css-cleaner/src/compare*` | Shadow comparison against the old Perl cleaner; never changes output |
| `css-cleaner/profiles.json` | Upstream's rule sets (`extcss`, `declarations`) |
| `css-cleaner/tests/` | Policy, profile and URL resolution tests |
| `fetch/` | `dw-fetch`: HTTP GET of third-party URLs, refusing private addresses |

Ours: `AGENTS.md`, `Dockerfile`, `.dockerignore`, `smoke-test.sh`,
`sync-upstream.sh`, `patches/`.

Current patches: `0001` adds a configurable fetch user agent; `0002` makes
the `DW_` prefix of the environment variables a build-time option
(`CSS_CLEANER_ENV_PREFIX`). Our image builds with an empty prefix, so it
reads `CSS_CLEANER_BIND`, `CSS_CLEANER_PROFILES` and
`CSS_CLEANER_USER_AGENT`; a plain `cargo run` still reads the `DW_` names.

## Checks

From this folder, before pushing any change to it (needs Rust 1.100 or
later):

```sh
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test --locked
```

Then, to try the service: `cargo run --release -p dw-css-cleaner` listens on
`127.0.0.1:8190`, and

```sh
printf 'p{color:red;width:expression(x)}' \
  | curl -s --data-binary @- http://127.0.0.1:8190/v1/css/stylesheet
```

should print only the `color` rule. `./smoke-test.sh http://127.0.0.1:8190`
runs the same check CI does. To check the image: `docker build -t
css-cleaner services/css-cleaner` from the repository root.

## Things to keep stable

- The `X-DW-CSS-*` headers, the routes and the JSON shapes are a contract
  with Dreamwidth's Perl client (`DW::CSSCleaner`), and will be with ours.
- `cssparser` and `lightningcss` are pinned exactly, because the printed
  output is part of the policy. A bump goes with a change to
  `ENGINE_REVISION` in `css-cleaner/src/lib.rs`; leave that to upstream.
- The service has no authentication. Bind it to localhost or a private
  network only, next to its callers.
- Different cleaning rules for this site go in our own profiles file,
  mounted into the container and named by `CSS_CLEANER_PROFILES`, not in an
  edit to `css-cleaner/profiles.json`.

## Sending a patch upstream

Only after a maintainer of this repository says so. Upstream's rules are
in `AGENTS.md` and `CONTRIBUTING.md` at the root of `dreamwidth/dreamwidth`:
one purpose per pull request, a short technical description followed by a
plain-language `CODE TOUR:` paragraph, and the full Dreamwidth header on new
files. Their paths have `src/` in front of ours, so apply a patch there with
`git apply --directory=src`.
