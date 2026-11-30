import { describe, expect, it } from "vitest";
import { parsePagination, paginationMeta } from "../src/utils/pagination.js";

describe("pagination", () => {
  it("uses defaults and calculates offsets and metadata", () => {
    expect(parsePagination({})).toEqual({ page: 1, limit: 20, skip: 0, take: 20 });
    expect(paginationMeta(2, 20, 41)).toEqual({ page: 2, limit: 20, total: 41, totalPages: 3 });
  });
  it("caps limit and rejects invalid values", () => {
    expect(() => parsePagination({ limit: 101 })).toThrow();
    expect(() => parsePagination({ page: 0 })).toThrow();
  });
});
