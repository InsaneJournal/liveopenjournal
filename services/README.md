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

Nothing is here yet.
