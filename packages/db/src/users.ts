import type { Kysely } from "kysely";
import type { ClusterDatabase, GlobalDatabase } from "./schema.js";

export interface Account {
  userid: number;
  user: string;
  name: string;
  clusterid: number;
  dversion: number;
  journaltype: string;
  statusvis: string;
  defaultpicid: number | null;
}

/**
 * Usernames as the Perl code stores them: lower case, `-` written as
 * `_`, at most 15 characters. Returns undefined for anything that can't
 * be a username.
 */
export function canonicalUsername(raw: string): string | undefined {
  const match = /^\s*([A-Za-z0-9_-]{1,15})\s*$/.exec(raw);
  return match?.[1]?.toLowerCase().replaceAll("-", "_");
}

export async function findAccount(db: Kysely<GlobalDatabase>, username: string): Promise<Account | undefined> {
  const row = await db
    .selectFrom("user")
    .select(["userid", "user", "name", "clusterid", "dversion", "journaltype", "statusvis", "defaultpicid"])
    .where("user", "=", username)
    .executeTakeFirst();
  return row && { ...row, name: row.name ?? "" };
}

/**
 * Reads user settings ("userprops") by name, from wherever the Perl code
 * keeps each one: the user's cluster for props moved there (most of
 * them), otherwise the global tables. Settings that aren't set are left
 * out of the result.
 */
export async function loadUserProps(
  global: Kysely<GlobalDatabase>,
  cluster: Kysely<ClusterDatabase>,
  account: Pick<Account, "userid" | "dversion">,
  names: readonly string[],
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  if (names.length === 0) {
    return result;
  }
  const defs = await global
    .selectFrom("userproplist")
    .select(["upropid", "name", "cldversion", "indexed"])
    .where("name", "in", names)
    .execute();

  const byTable = { userproplite2: [] as number[], userprop: [] as number[], userproplite: [] as number[] };
  const nameOf = new Map<number, string>();
  for (const def of defs) {
    nameOf.set(def.upropid, def.name);
    if (def.cldversion && account.dversion >= def.cldversion) {
      byTable.userproplite2.push(def.upropid);
    } else if (def.indexed === "1") {
      byTable.userprop.push(def.upropid);
    } else {
      byTable.userproplite.push(def.upropid);
    }
  }

  const rows = await Promise.all([
    byTable.userproplite2.length
      ? cluster
          .selectFrom("userproplite2")
          .select(["upropid", "value"])
          .where("userid", "=", account.userid)
          .where("upropid", "in", byTable.userproplite2)
          .execute()
      : [],
    ...(["userprop", "userproplite"] as const).map((table) =>
      byTable[table].length
        ? global
            .selectFrom(table)
            .select(["upropid", "value"])
            .where("userid", "=", account.userid)
            .where("upropid", "in", byTable[table])
            .execute()
        : [],
    ),
  ]);
  for (const row of rows.flat()) {
    const name = nameOf.get(row.upropid);
    if (name && row.value !== null) {
      result.set(name, row.value);
    }
  }
  return result;
}
