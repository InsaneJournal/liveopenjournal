import { afterAll, describe, expect, it } from "vitest";
import type { Account, Userpic } from "@liveopenjournal/db";
import { buildApp } from "../src/app.ts";
import type { Journal, JournalSource } from "../src/journals.ts";

function account(over: Partial<Account>): Account {
  return {
    userid: 1,
    user: "examplecat",
    name: "Example Cat",
    clusterid: 1,
    dversion: 10,
    journaltype: "P",
    statusvis: "V",
    defaultpicid: 12,
    ...over,
  };
}

function pic(picid: number, over: Partial<Userpic> = {}): Userpic {
  return { picid, width: 100, height: 100, state: "N", comment: "", sourceUrl: null, keywords: [], ...over };
}

const journals: Record<string, Journal> = {
  examplecat: { account: account({}), noindex: false },
  shy: { account: account({ userid: 2, user: "shy", defaultpicid: null }), noindex: true },
  oldname: { account: account({ userid: 3, user: "oldname", journaltype: "R" }), noindex: false, renamedTo: "examplecat" },
  gone: { account: account({ userid: 4, user: "gone", statusvis: "D" }), noindex: true },
  purged: { account: account({ userid: 5, user: "purged", statusvis: "X", clusterid: 0 }), noindex: true },
  banned: { account: account({ userid: 6, user: "banned", statusvis: "S" }), noindex: true },
};

const pics: Record<number, Userpic[]> = {
  1: [pic(5, { keywords: ["apple"], sourceUrl: "https://example.com/cat.png" }), pic(7, { state: "I" }), pic(12, { comment: "<b>hi</b>", keywords: ["a", "b"] })],
  2: [],
};

const source: JournalSource = {
  findJournal: async (name) => journals[name],
  userpics: async (j) => pics[j.account.userid] ?? [],
};

describe("users routes", () => {
  const app = buildApp({ source, userpicRoot: "https://static.example.com/userpic" });
  afterAll(() => app.close());

  const get = (url: string) => app.inject({ method: "GET", url });

  it("lists active icons in Dreamwidth's shape, default first", async () => {
    const res = await get("/api/v1/users/ExampleCat/icons");
    expect(res.statusCode).toBe(200);
    expect(res.headers["x-robots-tag"]).toBe("noindex");
    expect(res.json()).toEqual([
      {
        username: "examplecat",
        picid: 12,
        url: "https://static.example.com/userpic/12/1",
        comment: "<b>hi</b>",
        keywords: ["a", "b"],
        default: true,
        width: 100,
        height: 100,
        source_url: null,
      },
      expect.objectContaining({ picid: 5, default: false, keywords: ["apple"], source_url: "https://example.com/cat.png" }),
    ]);
  });

  it("returns one icon, but not an inactive one", async () => {
    expect((await get("/api/v1/users/examplecat/icons/5")).json()).toMatchObject({ picid: 5 });
    expect((await get("/api/v1/users/examplecat/icons/7")).statusCode).toBe(404);
    expect((await get("/api/v1/users/examplecat/icons/abc")).statusCode).toBe(400);
  });

  it("describes the journal", async () => {
    expect((await get("/api/v1/users/shy")).json()).toEqual({
      username: "shy",
      name: "Example Cat",
      journaltype: "P",
      noindex: true,
    });
    expect((await get("/api/v1/users/shy/icons")).json()).toEqual([]);
  });

  it("redirects a renamed journal to the same path", async () => {
    const res = await get("/api/v1/users/oldname/icons/5");
    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toBe("/api/v1/users/examplecat/icons/5");
  });

  it.each([
    ["nobody", 404, undefined],
    ["bad%20name", 400, undefined],
    ["gone", 410, "deleted"],
    ["purged", 410, "purged"],
    ["banned", 403, "suspended"],
  ])("refuses %s", async (name, code, status) => {
    const res = await get(`/api/v1/users/${name}/icons`);
    expect(res.statusCode).toBe(code);
    expect(res.json()).toMatchObject({ success: 0, ...(status ? { status } : {}) });
  });

  it("answers 503 without a database", async () => {
    const bare = buildApp();
    expect((await bare.inject({ method: "GET", url: "/api/v1/users/examplecat/icons" })).statusCode).toBe(503);
    await bare.close();
  });
});

describe("request timeout", () => {
  it("answers 503 instead of hanging when the database never answers", async () => {
    const stuck: JournalSource = {
      findJournal: () => new Promise(() => {}),
      userpics: async () => [],
    };
    const app = buildApp({ source: stuck, handlerTimeoutMs: 50 });
    const res = await app.inject({ method: "GET", url: "/api/v1/users/examplecat/icons" });
    expect(res.statusCode).toBe(503);
    expect(res.json()).toEqual({ success: 0, error: "Timed out." });
    await app.close();
  });
});
