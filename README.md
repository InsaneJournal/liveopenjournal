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

## Licence

GPL version 3. See [LICENSE](LICENSE). Code under `services/` keeps its
upstream licence; see `services/README.md`.
