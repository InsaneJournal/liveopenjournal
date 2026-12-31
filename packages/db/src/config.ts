import type { DbConfig } from "./index.js";

/**
 * Reads `mysql://user:password@host:port/database` URLs. Credentials are
 * percent-decoded so passwords can hold any character.
 */
export function parseDbUrl(raw: string): DbConfig {
  const url = new URL(raw);
  if (url.protocol !== "mysql:" && url.protocol !== "mariadb:") {
    throw new Error("database URL must start with mysql:// or mariadb://");
  }
  const database = decodeURIComponent(url.pathname.replace(/^\//, ""));
  if (!url.hostname || !database) {
    throw new Error("database URL needs a host and a database name");
  }
  return {
    host: url.hostname,
    port: url.port ? Number(url.port) : 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database,
  };
}

export interface DatabasesConfig {
  global: DbConfig;
  clusters: Map<number, DbConfig>;
}

/**
 * `DB_GLOBAL_URL` names the global database and `DB_CLUSTER_<id>_URL`
 * each user cluster. Returns undefined when `DB_GLOBAL_URL` is unset, so
 * the API can still start (and answer its health check) without one.
 */
export function databasesConfigFromEnv(env: Readonly<Record<string, string | undefined>>): DatabasesConfig | undefined {
  const global = env.DB_GLOBAL_URL;
  if (!global) {
    return undefined;
  }
  const clusters = new Map<number, DbConfig>();
  for (const [key, value] of Object.entries(env)) {
    const match = /^DB_CLUSTER_(\d+)_URL$/.exec(key);
    if (match?.[1] && value) {
      clusters.set(Number(match[1]), parseDbUrl(value));
    }
  }
  return { global: parseDbUrl(global), clusters };
}
