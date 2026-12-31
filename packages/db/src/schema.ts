import type { ColumnType } from "kysely";

/**
 * Tables shared by LiveJournal-family sites, typed as they exist in the
 * running databases. Only the columns the new code reads are listed;
 * the rest of each table stays the Perl code's business until a page
 * that needs it moves over.
 *
 * The global database holds accounts and routing. Each user's content
 * lives on one of several cluster databases, named by `user.clusterid`.
 */

/** Columns the Perl code owns: readable here, never written from here. */
type ReadOnly<T> = ColumnType<T, never, never>;

export interface UserTable {
  userid: ReadOnly<number>;
  user: ReadOnly<string>;
  name: ReadOnly<string | null>;
  clusterid: ReadOnly<number>;
  /** Data layout version. Every account on the supported sites is 10. */
  dversion: ReadOnly<number>;
  /**
   * P = person, C = community, Y = syndicated, I = identity (OpenID),
   * R = renamed (the `renamedto` userprop names the new journal).
   */
  journaltype: ReadOnly<string>;
  /** V = visible; anything else (deleted, suspended, purged...) hides the journal. */
  statusvis: ReadOnly<string>;
  defaultpicid: ReadOnly<number | null>;
}

export interface UserproplistTable {
  upropid: ReadOnly<number>;
  name: ReadOnly<string>;
  /** Cluster data version from which the prop lives on the user's cluster. */
  cldversion: ReadOnly<number>;
  indexed: ReadOnly<string>;
}

/** One row per user setting, on the global database. */
export interface UserpropTable {
  userid: ReadOnly<number>;
  upropid: ReadOnly<number>;
  value: ReadOnly<string | null>;
}

export interface GlobalDatabase {
  user: UserTable;
  userproplist: UserproplistTable;
  userprop: UserpropTable;
  userproplite: UserpropTable;
}

export interface Userpic2Table {
  userid: ReadOnly<number>;
  picid: ReadOnly<number>;
  width: ReadOnly<number>;
  height: ReadOnly<number>;
  /** N = normal, I = inactive (over the account's quota), X = expunged. */
  state: ReadOnly<string>;
  comment: ReadOnly<string>;
  /** Where the picture was copied from, when uploaded from a URL. */
  url: ReadOnly<string | null>;
}

export interface Userpicmap2Table {
  userid: ReadOnly<number>;
  kwid: ReadOnly<number>;
  picid: ReadOnly<number>;
}

export interface UserkeywordsTable {
  userid: ReadOnly<number>;
  kwid: ReadOnly<number>;
  keyword: ReadOnly<string>;
}

export interface ClusterDatabase {
  userpic2: Userpic2Table;
  userpicmap2: Userpicmap2Table;
  userkeywords: UserkeywordsTable;
  userproplite2: UserpropTable;
}
