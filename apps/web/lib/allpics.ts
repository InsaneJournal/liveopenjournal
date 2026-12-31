/**
 * Layout choices for the userpics gallery: how many per page and how
 * many columns. The URL wins over the saved cookie, which wins over the
 * defaults, as on the Perl page, and both pages read and write the same
 * cookie, so a choice made on either sticks on both.
 */

export const PAGE_SIZES = [10, 25, 50, 100, 250] as const;
export const COLUMN_CHOICES = [1, 2, 3, 4] as const;
export const DEFAULT_PAGE_SIZE = 25;

export type PageSize = number | "all";
export type Columns = number | "auto";

export const PREFS_COOKIE = "allpics_prefs";
/** The cookie is scoped to the page, so other pages don't carry it. */
export const PREFS_COOKIE_PATH = "/allpics.bml";

export interface Prefs {
  pagesize: PageSize;
  cols: Columns;
}

/** Like Perl's int(): leading digits, else 0. */
function perlInt(raw: string): number {
  const match = /^\s*[+-]?\d+/.exec(raw);
  return match ? Number.parseInt(match[0], 10) : 0;
}

export function parsePageSize(raw: string | undefined): PageSize {
  if (raw === undefined) {
    return DEFAULT_PAGE_SIZE;
  }
  if (raw === "all") {
    return "all";
  }
  const n = perlInt(raw);
  return (PAGE_SIZES as readonly number[]).includes(n) ? n : DEFAULT_PAGE_SIZE;
}

export function parseColumns(raw: string | undefined): Columns {
  if (raw === undefined || raw === "auto") {
    return "auto";
  }
  const n = perlInt(raw);
  return (COLUMN_CHOICES as readonly number[]).includes(n) ? n : "auto";
}

/** The cookie holds `pagesize=25&cols=auto`. */
export function parsePrefsCookie(value: string | undefined): Partial<Record<"pagesize" | "cols", string>> {
  const prefs: Partial<Record<"pagesize" | "cols", string>> = {};
  for (const pair of (value ?? "").split("&")) {
    const eq = pair.indexOf("=");
    if (eq < 0) {
      continue;
    }
    const key = pair.slice(0, eq);
    if (key === "pagesize" || key === "cols") {
      prefs[key] = pair.slice(eq + 1);
    }
  }
  return prefs;
}

export function resolvePrefs(query: { pagesize?: string | undefined; cols?: string | undefined }, cookie: string | undefined): Prefs {
  const saved = parsePrefsCookie(cookie);
  return {
    pagesize: parsePageSize(query.pagesize ?? saved.pagesize),
    cols: parseColumns(query.cols ?? saved.cols),
  };
}

export function prefsCookieValue(prefs: Prefs): string {
  return `pagesize=${prefs.pagesize}&cols=${prefs.cols}`;
}

export interface PageSlice<T> {
  items: T[];
  page: number;
  totalPages: number;
}

/** Clamps the page into range rather than showing an empty page. */
export function paginate<T>(all: readonly T[], pagesize: PageSize, rawPage: string | undefined): PageSlice<T> {
  if (pagesize === "all") {
    return { items: [...all], page: 1, totalPages: 1 };
  }
  const totalPages = Math.max(1, Math.ceil(all.length / pagesize));
  const page = Math.min(Math.max(perlInt(rawPage ?? "1"), 1), totalPages);
  const start = (page - 1) * pagesize;
  return { items: all.slice(start, start + pagesize), page, totalPages };
}

/** Links on the page keep the current layout and override one part. */
export function galleryHref(
  user: string,
  current: Prefs & { page: number },
  override: Partial<Prefs & { page: number }>,
): string {
  const p = { ...current, ...override };
  const params = new URLSearchParams({ user, pagesize: String(p.pagesize), cols: String(p.cols) });
  if (p.page > 1) {
    params.set("page", String(p.page));
  }
  return `/allpics.bml?${params.toString()}`;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };

/**
 * Userpic comments may hold HTML. Until there's an HTML cleaner to pass
 * it through, show the text only: drop the tags and decode the common
 * entities. React escapes the result, so nothing here can inject markup.
 */
export function commentText(html: string): string {
  let text = html.replace(/<br\s*\/?>/gi, " ");
  // Repeat until nothing changes, so removing one tag can't join the
  // pieces around it into another, then drop any unclosed `<` left over.
  // Only decoded `&lt;` entities can put a `<` in the result.
  let previous: string;
  do {
    previous = text;
    text = text.replace(/<[^<>]*>/g, "");
  } while (text !== previous);
  return text
    .replaceAll("<", "")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, ref: string) => {
      if (ref[0] === "#") {
        const code = ref[1] === "x" || ref[1] === "X" ? Number.parseInt(ref.slice(2), 16) : Number.parseInt(ref.slice(1), 10);
        return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
      }
      return ENTITIES[ref.toLowerCase()] ?? whole;
    })
    .replace(/\s+/g, " ")
    .trim();
}
