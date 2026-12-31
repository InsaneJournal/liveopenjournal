import { Kysely, MysqlDialect, type MysqlPool } from "kysely";
import { createPool, type PoolOptions } from "mysql2";
import type { GlobalDatabase } from "./schema.js";

export type * from "./schema.js";

export interface DbConfig {
  host: string;
  port?: number;
  user: string;
  password: string;
  database: string;
  connectionLimit?: number;
}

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
  return {
    host: config.host,
    port: config.port ?? 3306,
    user: config.user,
    password: config.password,
    database: config.database,
    connectionLimit: config.connectionLimit ?? 5,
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

export function createGlobalDb(config: DbConfig): Kysely<GlobalDatabase> {
  return new Kysely<GlobalDatabase>({
    dialect: new MysqlDialect({
      // mysql2's own typings and Kysely's structural pool type disagree on
      // the connection callback's shape; the runtime objects match.
      pool: createPool(poolOptions(config)) as unknown as MysqlPool,
    }),
  });
}
