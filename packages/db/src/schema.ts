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
  name: ReadOnly<string>;
  clusterid: ReadOnly<number>;
  /** P = person, C = community, Y = syndicated, I = identity (OpenID). */
  journaltype: ReadOnly<string>;
  /** V = visible; anything else (deleted, suspended, renamed...) hides the journal. */
  statusvis: ReadOnly<string>;
}

export interface GlobalDatabase {
  user: UserTable;
}
