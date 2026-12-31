import { describe, expect, it } from "vitest";
import { commentText, galleryHref, paginate, parsePrefsCookie, prefsCookieValue, resolvePrefs } from "../lib/allpics";

describe("resolvePrefs", () => {
  it("prefers the URL, then the cookie, then the defaults", () => {
    expect(resolvePrefs({}, undefined)).toEqual({ pagesize: 25, cols: "auto" });
    expect(resolvePrefs({}, "pagesize=100&cols=2")).toEqual({ pagesize: 100, cols: 2 });
    expect(resolvePrefs({ pagesize: "all" }, "pagesize=100&cols=2")).toEqual({ pagesize: "all", cols: 2 });
  });

  it("falls back for values that aren't offered", () => {
    expect(resolvePrefs({ pagesize: "7", cols: "9" }, undefined)).toEqual({ pagesize: 25, cols: "auto" });
    expect(resolvePrefs({ pagesize: "abc", cols: "x" }, undefined)).toEqual({ pagesize: 25, cols: "auto" });
    expect(resolvePrefs({ pagesize: "50abc" }, undefined)).toEqual({ pagesize: 50, cols: "auto" });
  });

  it("round-trips through the cookie", () => {
    const value = prefsCookieValue({ pagesize: 10, cols: 3 });
    expect(value).toBe("pagesize=10&cols=3");
    expect(parsePrefsCookie(value)).toEqual({ pagesize: "10", cols: "3" });
  });
});

describe("paginate", () => {
  const items = Array.from({ length: 23 }, (_, i) => i);

  it("slices a page", () => {
    expect(paginate(items, 10, "2")).toEqual({ items: [10, 11, 12, 13, 14, 15, 16, 17, 18, 19], page: 2, totalPages: 3 });
  });

  it("clamps the page number", () => {
    expect(paginate(items, 10, "99").page).toBe(3);
    expect(paginate(items, 10, "-1").page).toBe(1);
    expect(paginate(items, 10, "junk").page).toBe(1);
  });

  it("shows everything on one page for all", () => {
    expect(paginate(items, "all", "3")).toMatchObject({ page: 1, totalPages: 1 });
  });
});

describe("galleryHref", () => {
  it("keeps the layout and drops page 1", () => {
    const current = { pagesize: 10, cols: "auto" as const, page: 2 };
    expect(galleryHref("example_cat", current, { page: 1 })).toBe("/allpics.bml?user=example_cat&pagesize=10&cols=auto");
    expect(galleryHref("example_cat", current, { cols: 3 })).toBe("/allpics.bml?user=example_cat&pagesize=10&cols=3&page=2");
  });
});

describe("commentText", () => {
  it("keeps the text of HTML comments", () => {
    expect(commentText('made by <a href="https://example.com/">a friend</a> &amp; me<br/>2009')).toBe("made by a friend & me 2009");
    expect(commentText("&#9749; &#x2615; &hearts;")).toBe("☕ ☕ &hearts;");
  });

  it("never passes markup through", () => {
    expect(commentText("<script>alert(1)</script>hi")).toBe("alert(1)hi");
    expect(commentText("&lt;b&gt;")).toBe("<b>");
    expect(commentText("<scr<b>ipt>alert(1)")).toBe("alert(1)");
    expect(commentText("a <<b>script> b <img src=x")).toBe("a b img src=x");
  });
});
