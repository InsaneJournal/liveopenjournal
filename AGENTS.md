# AGENTS.md

Notes for coding agents (and the people driving them) working on this
repository.

## Ground rules

- Never put real user data in code, tests, fixtures, commit messages or
  issues: no real usernames, email addresses or journal content. Use
  `example.com` addresses and made-up names.
- Security problems go through GitHub's private vulnerability reporting
  (see `SECURITY.md`), never a public issue or pull request.
- Contributions are GPL version 3, except code under `services/`, which
  keeps its upstream licence (see `services/README.md`).
- Comments explain why, not what, and stand on their own: no ticket or
  pull request numbers in code.

## Layout

| Path | What lives there |
| --- | --- |
| `apps/api/` | Fastify API. Routes follow Dreamwidth's OpenAPI spec where one exists |
| `apps/web/` | Next.js front end. Talks to the API, never to the database |
| `packages/db/` | Kysely data layer: table types and connections |
| `services/` | Standalone services, mostly copied from upstream. Read `services/AGENTS.md` and the service's own `AGENTS.md` before changing anything there |

## The database

The new code shares the database with the Perl site, so the Perl code's
schema is the source of truth: `bin/upgrading/update-db-general.pl` in
[insanejournal-perl](https://github.com/InsaneJournal/insanejournal-perl).
Text is stored as UTF-8 bytes in latin1 columns; `packages/db` handles
that, so don't change the connection charset. Nothing here writes to the
database yet.

## Checks

```sh
pnpm install
pnpm typecheck
pnpm test
pnpm build
```

The checks above cover the TypeScript code only. Each service under
`services/` has its own checks, listed in its `AGENTS.md`.
