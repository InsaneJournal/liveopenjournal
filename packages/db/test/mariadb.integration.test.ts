import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPool, type Pool } from "mysql2/promise";
import { Databases, findAccount, loadUserProps, loadUserpics, parseDbUrl } from "../src/index.js";

// Runs against a real MariaDB when TEST_DB_URL names an empty database
// the test may fill, such as the one CI starts. Skipped otherwise.
const url = process.env.TEST_DB_URL;

describe.skipIf(!url)("against MariaDB", () => {
  let admin: Pool;
  let dbs: Databases;

  beforeAll(async () => {
    const config = parseDbUrl(url!);
    admin = createPool({ ...config, charset: "latin1" });
    const schema = readFileSync(new URL("fixtures/schema.sql", import.meta.url), "utf8");
    const tables = ["user", "userproplist", "userprop", "userproplite", "userproplite2", "userpic2", "userpicmap2", "userkeywords"];
    await admin.query(`DROP TABLE IF EXISTS ${tables.join(", ")}`);
    for (const statement of schema.replace(/^--.*$/gm, "").split(";")) {
      if (statement.trim()) {
        await admin.query(statement);
      }
    }
    // The Perl code writes UTF-8 bytes into latin1 columns; do the same.
    const utf8 = (s: string) => Buffer.from(s, "utf8");
    await admin.query(
      "INSERT INTO user (userid, user, name, clusterid, dversion, journaltype, statusvis, defaultpicid) VALUES ?",
      [[
        [1, "examplecat", utf8("Example Cat ✓"), 1, 10, "P", "V", 12],
        [2, "oldname", "Old", 1, 10, "R", "V", null],
      ]],
    );
    await admin.query("INSERT INTO userproplist (upropid, name, indexed, cldversion) VALUES ?", [[
      [1, "opt_blockrobots", "1", 4],
      [2, "renamedto", "1", 4],
      [3, "global_lite", "0", 0],
    ]]);
    await admin.query("INSERT INTO userproplite2 (userid, upropid, value) VALUES ?", [[[1, 1, "1"], [2, 2, "newname"]]]);
    await admin.query("INSERT INTO userproplite (userid, upropid, value) VALUES ?", [[[1, 3, "here"]]]);
    await admin.query("INSERT INTO userpic2 (userid, picid, width, height, state, comment, url) VALUES ?", [[
      [1, 12, 100, 100, "N", utf8("drawn by a friend — ☕"), null],
      [1, 5, 80, 60, "N", "", "https://example.com/pic.png"],
      [1, 7, 100, 100, "I", "", null],
      [1, 9, 100, 100, "X", "", null],
    ]]);
    await admin.query("INSERT INTO userkeywords (userid, kwid, keyword) VALUES ?", [[
      [1, 1, "zebra"], [1, 2, "Apple"], [1, 3, utf8("café")], [1, 4, "bad\nkeyword"],
    ]]);
    await admin.query("INSERT INTO userpicmap2 (userid, kwid, picid) VALUES ?", [[[1, 1, 12], [1, 2, 12], [1, 3, 5], [1, 4, 5]]]);

    dbs = new Databases(parseDbUrl(url!), new Map([[1, parseDbUrl(url!)]]));
  });

  afterAll(async () => {
    await dbs?.destroy();
    await admin?.end();
  });

  it("warms every database", async () => {
    expect(await dbs.warm()).toEqual([]);
  });

  it("finds an account and decodes its UTF-8 name", async () => {
    const account = await findAccount(dbs.global, "examplecat");
    expect(account).toMatchObject({ userid: 1, name: "Example Cat ✓", clusterid: 1, defaultpicid: 12 });
    expect(await findAccount(dbs.global, "nobody")).toBeUndefined();
  });

  it("reads userprops from the cluster or the global tables", async () => {
    const props = await loadUserProps(dbs.global, dbs.cluster(1), { userid: 1, dversion: 10 }, [
      "opt_blockrobots",
      "renamedto",
      "global_lite",
    ]);
    expect(Object.fromEntries(props)).toEqual({ opt_blockrobots: "1", global_lite: "here" });
  });

  it("loads userpics with sorted keywords, skipping expunged ones", async () => {
    const pics = await loadUserpics(dbs.cluster(1), 1);
    expect(pics.map((p) => [p.picid, p.state])).toEqual([[5, "N"], [7, "I"], [12, "N"]]);
    expect(pics[2]).toMatchObject({ comment: "drawn by a friend — ☕", keywords: ["Apple", "zebra"] });
    expect(pics[0]).toMatchObject({ keywords: ["café"], sourceUrl: "https://example.com/pic.png" });
  });
});
