import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { canonicalUsername } from "../../lib/username";
import { getIcons, getJournal, type Icon } from "../../lib/api";
import {
  COLUMN_CHOICES,
  PAGE_SIZES,
  PREFS_COOKIE,
  type Prefs,
  commentText,
  galleryHref,
  paginate,
  resolvePrefs,
} from "../../lib/allpics";
import { SITE_NAME, subscribeUrl } from "../../lib/site";
import { LjUser } from "./LjUser";
import { messages as m } from "./messages";
import "./allpics.css";

// Served at /allpics.bml (see next.config.ts), the Perl page's address,
// so links to it keep working whichever version answers.

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const user = canonicalUsername(one((await searchParams).user) ?? "");
  const journal = user ? await getJournal(user) : undefined;
  if (journal?.kind === "unavailable") {
    return { title: m.unavailable[journal.status].title, robots: { index: false, follow: false } };
  }
  const noindex = journal?.kind !== "ok" || journal.data.noindex;
  return { title: m.title, ...(noindex ? { robots: { index: false, follow: false } } : {}) };
}

export default async function AllpicsPage({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams;
  const user = canonicalUsername(one(query.user) ?? "");
  const journal = user ? await getJournal(user) : undefined;

  if (journal?.kind === "renamed") {
    redirect(`/allpics.bml?user=${journal.to}`);
  }
  if (journal?.kind === "unavailable") {
    const text = m.unavailable[journal.status];
    return (
      <main className="allpics">
        <h1>{text.name}</h1>
        <p>
          {text.before(SITE_NAME)}
          {text.after !== undefined && (
            <>
              <LjUser user={journal.username} />
              {text.after}
            </>
          )}
        </p>
      </main>
    );
  }
  if (!user || journal?.kind !== "ok") {
    return (
      <main className="allpics">
        <h1>{m.error}</h1>
        <p>{m.noParam}</p>
      </main>
    );
  }

  const icons = await getIcons(user);
  if (icons.kind !== "ok") {
    // The journal changed between the two calls; rare enough to just retry.
    redirect(`/allpics.bml?user=${user}`);
  }
  const { username, journaltype } = journal.data;
  const ljuser = <LjUser user={username} journaltype={journaltype} />;

  if (icons.data.length === 0) {
    return (
      <main className="allpics">
        <h1>{m.noPicsTitle}</h1>
        <p>
          {m.noPicsBefore}
          <a href={subscribeUrl(username)}>{m.getNotified}</a>
          {m.noPicsAfter}
        </p>
      </main>
    );
  }

  const prefs = resolvePrefs({ pagesize: one(query.pagesize), cols: one(query.cols) }, (await cookies()).get(PREFS_COOKIE)?.value);
  const slice = paginate(icons.data, prefs.pagesize, one(query.page));
  const current = { ...prefs, page: slice.page };

  return (
    <main className="allpics">
      <h1>{m.current}</h1>
      <p>
        {m.picsBefore}
        {ljuser}
        {m.picsMiddle}
        <a href={subscribeUrl(username)}>{m.getNotified}</a>
        {m.picsAfter}
      </p>
      <div className="allpics-wrap">
        <div
          className="allpics-grid"
          style={prefs.cols === "auto" ? undefined : { gridTemplateColumns: `repeat(${prefs.cols}, minmax(0, 1fr))` }}
        >
          {slice.items.map((icon) => (
            <Pair key={icon.picid} icon={icon} />
          ))}
        </div>
      </div>
      <Footer user={username} current={current} totalPages={slice.totalPages} total={icons.data.length} />
    </main>
  );
}

function Pair({ icon }: { icon: Icon }) {
  const comment = commentText(icon.comment);
  const img = <img src={icon.url} width={icon.width} height={icon.height} alt={icon.keywords[0] ?? ""} />;
  // A userpic uploaded from a web address links back to it. Only web
  // links, so a stored javascript: address can't become a link.
  const source = icon.source_url && /^https?:\/\//i.test(icon.source_url) ? icon.source_url : undefined;
  return (
    <div className="allpics-pair">
      <div className="allpics-img">{source ? <a href={source} rel="nofollow ugc">{img}</a> : img}</div>
      <div className="allpics-text">
        {icon.default && (
          <>
            <u>{m.default}</u>
            <br />
          </>
        )}
        {icon.keywords.length > 0 && (
          <>
            <b>{m.keywords}</b> {icon.keywords.join(", ")}
            <br />
          </>
        )}
        {comment}
      </div>
    </div>
  );
}

function joinWith(items: React.ReactNode[], sep: string): React.ReactNode[] {
  return items.flatMap((item, i) => (i === 0 ? [item] : [sep, item]));
}

function Footer({
  user,
  current,
  totalPages,
  total,
}: {
  user: string;
  current: Prefs & { page: number };
  totalPages: number;
  total: number;
}) {
  const href = (override: Parameters<typeof galleryHref>[2]) => galleryHref(user, current, override);
  const choice = (label: string, selected: boolean, to: string) =>
    selected ? <strong key={label}>{label}</strong> : <a key={label} href={to}>{label}</a>;

  const pages: React.ReactNode[] = [];
  if (current.pagesize !== "all" && totalPages > 1) {
    if (current.page > 1) {
      pages.push(<a key="prev" href={href({ page: current.page - 1 })}>{m.prev}</a>);
    }
    for (let p = 1; p <= totalPages; p++) {
      pages.push(choice(String(p), p === current.page, href({ page: p })));
    }
    if (current.page < totalPages) {
      pages.push(<a key="next" href={href({ page: current.page + 1 })}>{m.next}</a>);
    }
  }

  const sizes = [...PAGE_SIZES, "all" as const].map((size) =>
    choice(size === "all" ? m.all : String(size), size === current.pagesize, href({ pagesize: size, page: 1 })),
  );
  const cols = (["auto", ...COLUMN_CHOICES] as const).map((c) =>
    choice(c === "auto" ? m.auto : String(c), c === current.cols, href({ cols: c })),
  );

  return (
    <div className="allpics-footer">
      {pages.length > 0 && (
        <div className="allpics-pages">
          {m.page}
          {joinWith(pages, " · ")}
        </div>
      )}
      <div className="allpics-prefs">
        {m.perPage}
        {joinWith(sizes, " · ")}
        {"\u00a0|\u00a0"}
        {m.columns}
        {joinWith(cols, " · ")}
        {"\u00a0·\u00a0"}
        <span className="allpics-count">{m.count(total)}</span>
      </div>
    </div>
  );
}
