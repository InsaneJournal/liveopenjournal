# AGENTS.md for services/

Each folder here is one standalone service that the API and the Perl site
call over HTTP. Most are copies of upstream code, so the rules differ from
the rest of the repository. Read this file, then the service's own
`AGENTS.md`.

## What you may edit

A service folder holds two kinds of file:

- **Copied from upstream.** The service's `UPSTREAM` file lists them. They
  are overwritten by the service's `sync-upstream.sh` on every refresh, so
  never leave a change in them on its own: every change to a copied file
  must also be saved as a patch in the folder's `patches/` (see below).
- **Ours.** Everything else: `AGENTS.md`, `Dockerfile`, `.dockerignore`,
  `smoke-test.sh`, `sync-upstream.sh`, `patches/`. Edit these normally.

## Licence

Copied code keeps its upstream licence (the folder's `LICENSE`), not this
repository's GPLv3, and so does any patch to it, since patches are meant
to go back upstream. Keep upstream's copyright and licence headers. Don't
paste GPLv3-only code from elsewhere in this repository into a service.

## Patches

`patches/NNNN-short-name.patch` are our changes to copied files that
upstream hasn't taken yet. The sync script applies them in name order
after copying, with `patch -p1` from the service folder, so their paths are
relative to that folder (`a/fetch/src/lib.rs`, not
`a/services/<name>/fetch/src/lib.rs`).

To add one:

1. Start from a clean tree, then run `services/<name>/sync-upstream.sh
   <commit from UPSTREAM>`. `git status` must show nothing: that proves the
   copy and the existing patches agree.
2. Make the change in the copied files, with tests, and run the service's
   checks.
3. Write the patch from only the copied paths, for example
   `git diff --relative=services/<name> -- services/<name>/<path> ... >
   services/<name>/patches/NNNN-short-name.patch`. Keep one purpose per
   patch, small enough to send upstream as one pull request.
4. Stage everything and run step 1's sync again. `git status` must show no
   unstaged change; if it does, the patch doesn't reproduce your edit.

When a refresh fails because a patch no longer applies, check whether
upstream took the change. If it did, delete the patch; if not, redo it on
the new code.

Site-specific behaviour belongs in configuration (environment variables, a
mounted profiles file) rather than in a patch, so prefer a patch that makes
something configurable over one that hard-codes our choice.

## Upstream

Changes we make are meant to go upstream as pull requests, but ask a
maintainer of this repository before opening anything there. Upstream's
own contribution rules apply to those pull requests; the service's
`AGENTS.md` says where they are.

## CI

`.github/workflows/ci.yml` builds every `services/*/` folder that has a
`Dockerfile`, on x86-64 and ARM64 (production runs on ARM64), with the
folder as the build context. If the folder has an executable
`smoke-test.sh`, CI starts the image with its exposed port published and
runs the script with the base URL as its only argument, retrying for up to
30 seconds. A new service needs nothing added to CI.

## Adding a service

Create `services/<name>/` named after what the service does, not where it
came from. Give it `UPSTREAM`, `LICENSE`, a `sync-upstream.sh` (copy the
CSS cleaner's and change the paths), a `Dockerfile` with no architecture
pinned, a `smoke-test.sh`, and an `AGENTS.md`. Add it to
`services/README.md`.
