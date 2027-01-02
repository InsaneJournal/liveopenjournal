import { describe, expect, it } from "vitest";
import { CONNECTION_CHARSET, poolOptions } from "../src/index.js";

describe("poolOptions", () => {
  it("talks latin1 so UTF-8 bytes pass through unchanged", () => {
    const opts = poolOptions({ host: "db", user: "u", password: "p", database: "d" });
    expect(opts.charset).toBe(CONNECTION_CHARSET);
    expect(CONNECTION_CHARSET).toBe("latin1");
  });

  it("decodes string columns as UTF-8", () => {
    const opts = poolOptions({ host: "db", user: "u", password: "p", database: "d" });
    const bytes = Buffer.from("日記 ✓", "utf8");
    const field = { type: "BLOB", characterSet: 8, string: (enc: BufferEncoding) => bytes.toString(enc) };
    const cast = opts.typeCast as (f: unknown, next: () => unknown) => unknown;
    expect(cast(field, () => "fallback")).toBe("日記 ✓");
  });

  it("leaves binary columns to the driver", () => {
    const opts = poolOptions({ host: "db", user: "u", password: "p", database: "d" });
    const field = { type: "BLOB", characterSet: 63, string: () => "wrong" };
    const cast = opts.typeCast as (f: unknown, next: () => unknown) => unknown;
    expect(cast(field, () => "raw")).toBe("raw");
  });
});

describe("connection lifetime", () => {
  const opts = poolOptions({ host: "db", user: "u", password: "p", database: "d" });

  it("closes idle connections before the server's 90-second wait_timeout", () => {
    expect(opts.idleTimeout).toBeLessThan(90_000);
    // mysql2 only runs its idle reaper when maxIdle is below the limit.
    expect(opts.maxIdle).toBeLessThan(opts.connectionLimit!);
    // Closed with COM_QUIT, so the server doesn't log an aborted connection.
    expect(opts.gracefulEnd).toBe(true);
  });

  it("gives up on connecting quickly and keeps connections alive", () => {
    expect(opts.connectTimeout).toBeLessThanOrEqual(2_000);
    expect(opts.enableKeepAlive).toBe(true);
  });
});
