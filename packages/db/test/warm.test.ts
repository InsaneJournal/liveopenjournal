import { describe, expect, it } from "vitest";
import { Databases } from "../src/index.js";

describe("Databases.warm", () => {
  it("reports databases that don't answer, without throwing or hanging", async () => {
    const refused = { host: "127.0.0.1", port: 1, user: "u", password: "p", database: "d" };
    // A private address nothing answers on: the connection attempt either
    // fails at once or runs into the connect timeout.
    const silent = { host: "10.255.255.1", port: 3306, user: "u", password: "p", database: "d" };
    const dbs = new Databases(refused, new Map([[2, silent]]));
    const started = Date.now();
    try {
      expect(await dbs.warm(1)).toEqual(["global", "cluster 2"]);
      expect(Date.now() - started).toBeLessThan(4_000);
    } finally {
      await dbs.destroy();
    }
  }, 10_000);
});
