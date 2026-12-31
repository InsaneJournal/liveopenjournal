import type { FastifyInstance, FastifyReply } from "fastify";
import { type Userpic, canonicalUsername } from "@liveopenjournal/db";
import type { Journal, JournalSource } from "../journals.ts";

export interface UsersOptions {
  source: JournalSource | undefined;
  /** Base URL of userpic images; each is served at `<root>/<picid>/<userid>`. */
  userpicRoot: string;
}

/**
 * An icon as Dreamwidth's API returns it, plus its size and, for one
 * uploaded from a web address, that address (`source_url`, else null).
 */
export interface Icon {
  username: string;
  picid: number;
  url: string;
  comment: string;
  keywords: string[];
  default: boolean;
  width: number;
  height: number;
  source_url: string | null;
}

const PREFIX = "/api/v1/users";

/**
 * Error bodies follow Dreamwidth's API: `{ success: 0, error }`. A journal
 * that can't be shown says why in `status`, so a page can explain it.
 */
function fail(reply: FastifyReply, code: number, error: string, extra: Record<string, unknown> = {}) {
  return reply.code(code).send({ success: 0, error, ...extra });
}

export async function usersRoutes(app: FastifyInstance, opts: UsersOptions): Promise<void> {
  const { source, userpicRoot } = opts;

  /**
   * Looks the journal up and answers for it when it can't be shown:
   * bad name, no such journal, renamed (a redirect to the same path under
   * the new name), suspended, deleted or purged.
   */
  async function resolve(username: string, url: string, reply: FastifyReply): Promise<Journal | undefined> {
    if (!source) {
      fail(reply, 503, "No database is configured.");
      return undefined;
    }
    const name = canonicalUsername(username);
    if (!name) {
      fail(reply, 400, "Bad format for username.");
      return undefined;
    }
    const journal = await source.findJournal(name);
    if (!journal) {
      fail(reply, 404, "Username specified does not exist.");
      return undefined;
    }
    if (journal.renamedTo) {
      const rest = url.slice(url.indexOf(`/${username}`) + username.length + 1);
      // Not permanent: a rename can be undone.
      reply.redirect(`${PREFIX}/${journal.renamedTo}${rest}`, 302);
      return undefined;
    }
    const { statusvis, clusterid, user } = journal.account;
    if (statusvis === "X" || clusterid === 0) {
      fail(reply, 410, "This journal has been deleted and purged.", { status: "purged", username: user });
      return undefined;
    }
    if (statusvis === "D") {
      fail(reply, 410, "This journal has been deleted.", { status: "deleted", username: user });
      return undefined;
    }
    if (statusvis === "S") {
      fail(reply, 403, "This journal has been suspended.", { status: "suspended", username: user });
      return undefined;
    }
    return journal;
  }

  function toIcon(journal: Journal, pic: Userpic): Icon {
    const { user, userid, defaultpicid } = journal.account;
    return {
      username: user,
      picid: pic.picid,
      url: `${userpicRoot}/${pic.picid}/${userid}`,
      comment: pic.comment,
      keywords: pic.keywords,
      default: pic.picid === defaultpicid,
      width: pic.width,
      height: pic.height,
      source_url: pic.sourceUrl || null,
    };
  }

  /**
   * Inactive userpics (over the account's quota) are only shown to their
   * owner, and nobody is signed in here yet, so only active ones count.
   */
  function activeIcons(journal: Journal, pics: Userpic[]): Icon[] {
    return pics.filter((pic) => pic.state === "N").map((pic) => toIcon(journal, pic));
  }

  // Not in Dreamwidth's spec: what a page needs to know about a journal
  // before showing anything from it.
  app.get<{ Params: { username: string } }>(`${PREFIX}/:username`, async (req, reply) => {
    const journal = await resolve(req.params.username, req.url, reply);
    if (!journal) {
      return reply;
    }
    const { user, name, journaltype } = journal.account;
    return { username: user, name, journaltype, noindex: journal.noindex };
  });

  // Default first, then oldest first: the order the gallery shows them in.
  app.get<{ Params: { username: string } }>(`${PREFIX}/:username/icons`, async (req, reply) => {
    const journal = await resolve(req.params.username, req.url, reply);
    if (!journal) {
      return reply;
    }
    const icons = activeIcons(journal, await source!.userpics(journal));
    return [...icons.filter((i) => i.default), ...icons.filter((i) => !i.default)];
  });

  app.get<{ Params: { username: string; picid: string } }>(`${PREFIX}/:username/icons/:picid`, async (req, reply) => {
    if (!/^\d{1,10}$/.test(req.params.picid)) {
      return fail(reply, 400, "Bad format for picid.");
    }
    const journal = await resolve(req.params.username, req.url, reply);
    if (!journal) {
      return reply;
    }
    const picid = Number(req.params.picid);
    const icon = activeIcons(journal, await source!.userpics(journal)).find((i) => i.picid === picid);
    return icon ?? fail(reply, 404, "No such icon.");
  });
}
