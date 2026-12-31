# liveopenjournal

An open journaling platform for LiveJournal-style sites: journals,
communities, friends and access lists, comments and userpics, written in
TypeScript. It is being built gradually beside the existing Perl code that
runs [InsaneJournal](https://www.insanejournal.com/), one page at a time,
against the same database.

The aim is a generic core that any site descended from the original
LiveJournal code can run, with each site's own features kept in its own
plugin.

Nothing here is ready to run a site yet.

## Layout

- `apps/web`: the Next.js front end
- `apps/api`: the Fastify API
- `packages/db`: the data layer (Kysely, MariaDB)
- `services/`: shared services such as the CSS and HTML cleaners, kept
  under their upstream licences

## Working on it

Needs Node 26 and pnpm (the version is pinned in `package.json`).

```sh
pnpm install
pnpm dev:api     # http://localhost:3001/health
pnpm dev:web     # http://localhost:3000/
pnpm typecheck && pnpm test && pnpm build
```

Or run both in containers with `docker compose up --build`.

### Pages so far

- `/allpics.bml?user=<name>`: a journal's userpics, at the same address
  as the Perl page it replaces. Its data comes from
  `GET /api/v1/users/<name>/icons` (and `/icons/<picid>`), which answer
  in the shape of Dreamwidth's API.

### Settings

The API reads the database the Perl site uses, read-only:

| Variable | What it is |
| --- | --- |
| `DB_GLOBAL_URL` | `mysql://user:password@host:port/database` for the global database. Unset, the data routes answer 503 |
| `DB_CLUSTER_<id>_URL` | The same for each user cluster (`user.clusterid`). A one-database site points them all at it |
| `USERPIC_ROOT` | Base URL of userpic images, as `$LJ::USERPIC_ROOT` in the Perl config |

The web front end reads:

| Variable | What it is |
| --- | --- |
| `API_URL` | Where the API is, as the web server sees it |
| `SITE_ROOT` | Base URL for links to pages the Perl site still serves; unset, links are relative |
| `SITE_NAME` | The site's name, for page text |
| `COOKIE_DOMAIN` | Domain for cookies the pages set, as `$LJ::COOKIE_DOMAIN` |

Tests that need a database run when `TEST_DB_URL` names an empty one
they may fill; CI starts one.

## Licence

GPL version 3. See [LICENSE](LICENSE). Code under `services/` keeps its
upstream licence; see `services/README.md`.
