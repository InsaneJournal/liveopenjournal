import { journalUrl, profileUrl, SITE_ROOT } from "../../lib/site";

/** A journal's name with its profile icon, as the Perl site draws it. */
export function LjUser({ user, journaltype = "P" }: { user: string; journaltype?: string }) {
  const icon = journaltype === "C" ? "community.gif" : "userinfo.gif";
  return (
    <span className="ljuser" style={{ whiteSpace: "nowrap" }}>
      <a href={profileUrl(user)}>
        <img src={`${SITE_ROOT}/img/${icon}`} alt="[info]" width={17} height={17} style={{ verticalAlign: "bottom", border: 0, paddingRight: 1 }} />
      </a>
      <a href={journalUrl(user, journaltype)}>
        <b>{user}</b>
      </a>
    </span>
  );
}
