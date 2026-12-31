import {
  type Account,
  type Databases,
  type Userpic,
  canonicalUsername,
  findAccount,
  loadUserProps,
  loadUserpics,
} from "@liveopenjournal/db";

export interface Journal {
  account: Account;
  /** Whether search engines should be kept off the journal's pages. */
  noindex: boolean;
  /** For a renamed journal, the journal it now redirects to. */
  renamedTo?: string;
}

/** Where routes get journal data. Tests pass a fake. */
export interface JournalSource {
  findJournal(username: string): Promise<Journal | undefined>;
  userpics(journal: Journal): Promise<Userpic[]>;
}

export function databaseSource(dbs: Databases): JournalSource {
  return {
    async findJournal(username) {
      const account = await findAccount(dbs.global, username);
      if (!account) {
        return undefined;
      }
      // Purged accounts lose their cluster; there's nothing more to read.
      if (account.clusterid === 0) {
        return { account, noindex: true };
      }
      const props = await loadUserProps(dbs.global, dbs.cluster(account.clusterid), account, [
        "opt_blockrobots",
        "renamedto",
      ]);
      const renamedTo = account.journaltype === "R" ? canonicalUsername(props.get("renamedto") ?? "") : undefined;
      return {
        account,
        noindex: account.statusvis !== "V" || props.get("opt_blockrobots") === "1",
        ...(renamedTo ? { renamedTo } : {}),
      };
    },
    userpics(journal) {
      return loadUserpics(dbs.cluster(journal.account.clusterid), journal.account.userid);
    },
  };
}
