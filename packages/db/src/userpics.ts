import type { Kysely } from "kysely";
import type { ClusterDatabase } from "./schema.js";

export interface Userpic {
  picid: number;
  width: number;
  height: number;
  /** N = normal, I = inactive (over the account's quota). */
  state: string;
  comment: string;
  /** Where the picture was copied from, when uploaded from a URL. */
  sourceUrl: string | null;
  /** Sorted case-insensitively. */
  keywords: string[];
}

/**
 * All of a user's userpics except expunged ones, in picid order, each
 * with its keywords.
 */
export async function loadUserpics(cluster: Kysely<ClusterDatabase>, userid: number): Promise<Userpic[]> {
  const [pics, keywords] = await Promise.all([
    cluster
      .selectFrom("userpic2")
      .select(["picid", "width", "height", "state", "comment", "url"])
      .where("userid", "=", userid)
      .where("state", "!=", "X")
      .orderBy("picid")
      .execute(),
    cluster
      .selectFrom("userpicmap2 as m")
      .innerJoin("userkeywords as k", (join) =>
        join.onRef("k.userid", "=", "m.userid").onRef("k.kwid", "=", "m.kwid"),
      )
      .select(["m.picid", "k.keyword"])
      .where("m.userid", "=", userid)
      .execute(),
  ]);

  const byPic = new Map<number, string[]>();
  for (const { picid, keyword } of keywords) {
    // Old bugs let line breaks and NULs into a few keywords; the Perl
    // code skips those too.
    if (/[\n\r\0]/.test(keyword)) {
      continue;
    }
    const list = byPic.get(picid) ?? [];
    list.push(keyword);
    byPic.set(picid, list);
  }

  return pics.map((pic) => ({
    picid: pic.picid,
    width: pic.width,
    height: pic.height,
    state: pic.state,
    comment: pic.comment,
    sourceUrl: pic.url,
    keywords: (byPic.get(pic.picid) ?? []).sort((a, b) => {
      const x = a.toLowerCase();
      const y = b.toLowerCase();
      return x < y ? -1 : x > y ? 1 : 0;
    }),
  }));
}
