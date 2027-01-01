import { Databases, databasesConfigFromEnv } from "@liveopenjournal/db";
import { buildApp } from "./app.ts";
import { databaseSource } from "./journals.ts";

const port = Number(process.env.PORT ?? 3001);
const host = process.env.HOST ?? "0.0.0.0";

const dbConfig = databasesConfigFromEnv(process.env);
const dbs = dbConfig && new Databases(dbConfig.global, dbConfig.clusters);

const app = buildApp({
  logger: true,
  source: dbs && databaseSource(dbs),
  userpicRoot: process.env.USERPIC_ROOT || undefined,
});

if (!dbs) {
  app.log.warn("DB_GLOBAL_URL is not set; data routes will answer 503");
}

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    void app
      .close()
      .then(() => dbs?.destroy())
      .then(() => process.exit(0));
  });
}

if (dbs) {
  const unreachable = await dbs.warm();
  if (unreachable.length) {
    app.log.error({ unreachable }, "databases did not answer at startup");
  }
}

await app.listen({ port, host });
