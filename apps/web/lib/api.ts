import { cache } from "react";

/**
 * Server-side calls to the API. The web front end never talks to the
 * database; everything it shows comes through here.
 */
function apiUrl(path: string): string {
  const base = process.env.API_URL ?? "http://127.0.0.1:3001";
  return `${base.replace(/\/$/, "")}${path}`;
}

export interface JournalInfo {
  username: string;
  name: string;
  journaltype: string;
  noindex: boolean;
}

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

export type Lookup<T> =
  | { kind: "ok"; data: T }
  | { kind: "missing" }
  | { kind: "renamed"; to: string }
  | { kind: "unavailable"; status: "suspended" | "deleted" | "purged"; username: string };

async function get<T>(path: string): Promise<Lookup<T>> {
  const res = await fetch(apiUrl(path), { cache: "no-store", redirect: "manual" });
  if (res.status === 301 || res.status === 302) {
    const match = /\/api\/v1\/users\/([a-z0-9_]+)/.exec(res.headers.get("location") ?? "");
    if (match?.[1]) {
      return { kind: "renamed", to: match[1] };
    }
  }
  if (res.ok) {
    return { kind: "ok", data: (await res.json()) as T };
  }
  if (res.status === 400 || res.status === 404) {
    return { kind: "missing" };
  }
  if (res.status === 403 || res.status === 410) {
    const body = (await res.json()) as { status?: string; username?: string };
    if (body.status === "suspended" || body.status === "deleted" || body.status === "purged") {
      return { kind: "unavailable", status: body.status, username: body.username ?? "" };
    }
  }
  throw new Error(`API ${path} answered ${res.status}`);
}

/** Shared by a page and its metadata, so each request calls the API once. */
export const getJournal = cache((username: string) =>
  get<JournalInfo>(`/api/v1/users/${encodeURIComponent(username)}`),
);

export const getIcons = cache((username: string) =>
  get<Icon[]>(`/api/v1/users/${encodeURIComponent(username)}/icons`),
);
