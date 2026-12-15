import { describe, expect, it } from "vitest";
import { escapeSearchWildcards } from "../src/lib/search-utils";

describe("global search", () => {
  it("escapes PostgreSQL LIKE wildcards", () => {
    expect(escapeSearchWildcards("100%_\\")).toBe("100\\%\\_\\\\");
  });
});
