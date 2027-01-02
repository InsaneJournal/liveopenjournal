import { Kysely, MysqlDialect, sql, type MysqlPool } from "kysely";
import { createPool, type PoolOptions } from "mysql2";
import type { ClusterDatabase, GlobalDatabase } from "./schema.js";

export type * from "./schema.js";
export * from "./config.js";
export * from "./users.js";
export * from "./userpics.js";

export interface DbConfig {
  host: string;
  port?: number;
  user: string;
  password: string;
  database: string;
  connectionLimit?: number;
}

/**
 * Close idle connections well before the server does. Cluster databases
 * drop connections idle for 90 seconds (`wait_timeout`); a connection the
 * server has dropped fails on next use and leaves an "Aborted connection"
 * warning in its log.
 */
export const IDLE_TIMEOUT_MS = 60_000;

/**
 * Give up on a new connection quickly. Queries answer in milliseconds, so
 * a connection that takes longer than this is not coming, and waiting
 * mysql2's default 10 seconds only holds the request open.
 */
export const CONNECT_TIMEOUT_MS = 2_000;

/**
 * The tables store UTF-8 bytes in latin1 columns, as the Perl code always
 * has. Talking latin1 on the connection passes those bytes through
 * unchanged; any other charset would make the server convert them and
 * mangle every non-ASCII character.
 */
export const CONNECTION_CHARSET = "latin1";

const BINARY_CHARSET = 63;
const TEXT_TYPES = new Set(["VAR_STRING", "STRING", "VARCHAR", "BLOB", "TINY_BLOB", "MEDIUM_BLOB", "LONG_BLOB"]);

export function poolOptions(config: DbConfig): PoolOptions {
  const connectionLimit = config.connectionLimit ?? 5;
  return {
    host: config.host,
    port: config.port ?? 3306,
    user: config.user,
    password: config.password,
    database: config.database,
    connectionLimit,
    // mysql2 only closes idle connections when maxIdle is below the
    // limit; then any idle longer than idleTimeout is closed.
    maxIdle: Math.max(connectionLimit - 1, 0),
    idleTimeout: IDLE_TIMEOUT_MS,
    // Say goodbye (COM_QUIT) when closing an idle connection instead of
    // dropping the socket, which the server logs as an aborted connection.
    gracefulEnd: true,
    connectTimeout: CONNECT_TIMEOUT_MS,
    // TCP keepalives, so a connection cut somewhere on the network path
    // is noticed rather than hanging the next query.
    enableKeepAlive: true,
    keepAliveInitialDelay: 10_000,
    charset: CONNECTION_CHARSET,
    // Text columns hold UTF-8 bytes labelled latin1: read those bytes as
    // UTF-8. Binary columns (charset 63) stay Buffers. Writes will need the
    // same care in reverse (pass UTF-8 Buffers), so nothing writes yet.
    typeCast(field, next) {
      const charset = (field as { characterSet?: number }).characterSet;
      if (TEXT_TYPES.has(field.type) && charset !== BINARY_CHARSET) {
        return field.string("utf8");
      }
      return next();
    },
  };
}

function createDb<T>(config: DbConfig): Kysely<T> {
  return new Kysely<T>({
    dialect: new MysqlDialect({
      // mysql2's own typings and Kysely's structural pool type disagree on
      // the connection callback's shape; the runtime objects match.
      pool: createPool(poolOptions(config)) as unknown as MysqlPool,
    }),
  });
}

export function createGlobalDb(config: DbConfig): Kysely<GlobalDatabase> {
  return createDb<GlobalDatabase>(config);
}

export function createClusterDb(config: DbConfig): Kysely<ClusterDatabase> {
  return createDb<ClusterDatabase>(config);
}

/**
 * The global database plus a connection to each user cluster. A site
 * that keeps everything in one database points every cluster at it.
 */
export class Databases {
  readonly global: Kysely<GlobalDatabase>;
  private readonly clusters = new Map<number, Kysely<ClusterDatabase>>();

  constructor(global: DbConfig, clusters: ReadonlyMap<number, DbConfig>) {
    this.global = createGlobalDb(global);
    for (const [id, config] of clusters) {
      this.clusters.set(id, createClusterDb(config));
    }
  }

  /** Throws for a cluster with no configured connection. */
  cluster(id: number): Kysely<ClusterDatabase> {
    const db = this.clusters.get(id);
    if (!db) {
      throw new Error(`no database configured for cluster ${id}`);
    }
    return db;
  }

  /**
   * Opens a connection to every database with a trivial query, so the
   * first requests don't each pay for connecting, and a database that
   * can't be reached shows up in the log at startup. Tries each one up to
   * `attempts` times; returns the ones that never answered (as "global"
   * or "cluster <id>") rather than throwing, so the service still starts.
   */
  async warm(attempts = 3): Promise<string[]> {
    const targets: [string, Kysely<unknown>][] = [
      ["global", this.global as Kysely<unknown>],
      ...[...this.clusters].map(([id, db]): [string, Kysely<unknown>] => [`cluster ${id}`, db as Kysely<unknown>]),
    ];
    const results = await Promise.all(
      targets.map(async ([name, db]) => {
        for (let i = 0; i < attempts; i++) {
          try {
            await sql`SELECT 1`.execute(db);
            return undefined;
          } catch {
            // Try again; the caller logs what never answered.
          }
        }
        return name;
      }),
    );
    return results.filter((name): name is string => name !== undefined);
  }

  async destroy(): Promise<void> {
    await Promise.all([this.global.destroy(), ...[...this.clusters.values()].map((db) => db.destroy())]);
  }
}
