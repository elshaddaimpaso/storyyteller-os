import { describe, expect, it } from "vitest";
import {
  escapePostgrestLikePattern,
  escapeSearchWildcards,
} from "../src/lib/search-utils";

describe("global search", () => {
  it("escapes PostgreSQL LIKE wildcards", () => {
    expect(escapeSearchWildcards("100%_\\")).toBe("100\\%\\_\\\\");
  });

  it("quotes punctuation safely inside PostgREST OR filters", () => {
    expect(escapePostgrestLikePattern('brain, "cortex" (left)')).toBe(
      '"%brain, \\"cortex\\" (left)%"'
    );
    expect(escapePostgrestLikePattern("100%")).toBe('"%100\\\\%%"');
  });
});
