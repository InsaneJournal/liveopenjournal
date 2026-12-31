import { describe, expect, it } from "vitest";
import { canonicalUsername, databasesConfigFromEnv, parseDbUrl } from "../src/index.js";

describe("parseDbUrl", () => {
  it("decodes credentials", () => {
    expect(parseDbUrl("mysql://lj:p%40ss%2Fword@db.example.com:3307/livejournal")).toEqual({
      host: "db.example.com",
      port: 3307,
      user: "lj",
      password: "p@ss/word",
      database: "livejournal",
    });
  });

  it("rejects other schemes and missing parts", () => {
    expect(() => parseDbUrl("postgres://u:p@h/d")).toThrow();
    expect(() => parseDbUrl("mysql://u:p@h/")).toThrow();
  });
});

describe("databasesConfigFromEnv", () => {
  it("is undefined without a global database", () => {
    expect(databasesConfigFromEnv({})).toBeUndefined();
  });

  it("collects each cluster", () => {
    const config = databasesConfigFromEnv({
      DB_GLOBAL_URL: "mysql://u:p@global/lj",
      DB_CLUSTER_1_URL: "mysql://u:p@c1/lj_c1",
      DB_CLUSTER_4_URL: "mysql://u:p@c4/lj_c4",
      DB_CLUSTER_X_URL: "mysql://u:p@bad/x",
    });
    expect(config?.global.host).toBe("global");
    expect([...(config?.clusters.keys() ?? [])].sort()).toEqual([1, 4]);
  });
});

describe("canonicalUsername", () => {
  it("lower-cases and turns dashes into underscores", () => {
    expect(canonicalUsername(" Example-Cat ")).toBe("example_cat");
  });

  it("rejects what can't be a username", () => {
    expect(canonicalUsername("")).toBeUndefined();
    expect(canonicalUsername("a".repeat(16))).toBeUndefined();
    expect(canonicalUsername("bad name")).toBeUndefined();
    expect(canonicalUsername("x'; DROP")).toBeUndefined();
  });
});
