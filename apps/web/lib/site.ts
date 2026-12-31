/**
 * Where links to pages still served by the Perl site point. Left unset,
 * links are relative, which is right when both sites share a host name.
 */
export const SITE_ROOT = (process.env.SITE_ROOT ?? "").replace(/\/$/, "");
export const SITE_NAME = process.env.SITE_NAME ?? "InsaneJournal";

export function profileUrl(user: string): string {
  return `${SITE_ROOT}/userinfo.bml?user=${encodeURIComponent(user)}`;
}

export function journalUrl(user: string, journaltype: string): string {
  const dir = journaltype === "C" ? "community" : "users";
  return `${SITE_ROOT}/${dir}/${encodeURIComponent(user)}/`;
}

export function subscribeUrl(user: string): string {
  return `${SITE_ROOT}/manage/subscriptions/user.bml?journal=${encodeURIComponent(user)}`;
}
