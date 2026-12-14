import { describe, expect, it } from "vitest";
import { cleanText, isWellFormedToken, parseParticipantNames, safeUrl, validateEventInput, validateWishlist } from "../src/lib/validation";
import { formatBudget, shoppingLinks, toBudget } from "../src/lib/shopping";

describe("safeUrl", () => {
  it("accepts http and https", () => {
    expect(safeUrl("https://www.amazon.in/dp/B0123")).toBe("https://www.amazon.in/dp/B0123");
    expect(safeUrl("http://example.com/x")).toBe("http://example.com/x");
  });
  it("rejects dangerous or malformed schemes", () => {
    for (const bad of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,hi", "vbscript:x", "file:///etc/passwd",
      "ftp://example.com", "//example.com", "example.com", "https://user:pass@example.com", "https://localhost", ""]) {
      expect(safeUrl(bad), bad).toBeNull();
    }
  });
});

describe("cleanText", () => {
  it("strips control chars, angle brackets and trims", () => {
    expect(cleanText("  <b>Hi</b>\u0000 there‮ ", 50)).toBe("bHi/b there");
  });
  it("truncates", () => {
    expect(cleanText("abcdef", 3)).toBe("abc");
  });
});

describe("validateWishlist", () => {
  it("accepts up to 5 items and drops empty rows", () => {
    const r = validateWishlist([{ title: "Mug", note: "", url: "" }, { title: "", note: "", url: "" }]);
    expect(r).toEqual({ ok: true, value: [{ title: "Mug", note: null, url: null }] });
  });
  it("rejects more than 5 items", () => {
    expect(validateWishlist(Array.from({ length: 6 }, () => ({ title: "x" }))).ok).toBe(false);
  });
  it("rejects bad links", () => {
    expect(validateWishlist([{ title: "x", url: "javascript:alert(1)" }]).ok).toBe(false);
  });
  it("requires a title when other fields are filled", () => {
    expect(validateWishlist([{ title: " ", note: "size M" }]).ok).toBe(false);
  });
});

describe("misc validation", () => {
  it("parses names, de-duplicating case-insensitively", () => {
    expect(parseParticipantNames("Asha\nRavi, asha\n\n  Meera ")).toEqual(["Asha", "Ravi", "Meera"]);
  });
  it("validates event input", () => {
    expect(validateEventInput({ name: "Xmas", budget: "500", date: "2099-12-24" }).ok).toBe(true);
    expect(validateEventInput({ name: "Xmas", budget: "5.5", date: "2099-12-24" }).ok).toBe(false);
    expect(validateEventInput({ name: "", budget: "500", date: "2099-12-24" }).ok).toBe(false);
    expect(validateEventInput({ name: "Xmas", budget: "500", date: "24/12/2099" }).ok).toBe(false);
    // Already past the 30-day retention window: it would be deleted straight away.
    expect(validateEventInput({ name: "Xmas", budget: "500", date: "2020-12-24" }).ok).toBe(false);
  });
  it("checks token format", () => {
    expect(isWellFormedToken("a".repeat(43))).toBe(true);
    expect(isWellFormedToken("a".repeat(42))).toBe(false);
    expect(isWellFormedToken("../../etc/passwd")).toBe(false);
  });
});

describe("shoppingLinks", () => {
  it("builds budget-filtered store links", () => {
    const [amazon, flipkart, myntra] = shoppingLinks("Coffee mug & coaster", { min: 0, max: 500 });
    expect(amazon.href).toContain("amazon.in/s?k=Coffee%20mug%20%26%20coaster");
    expect(amazon.href).toContain(encodeURIComponent("p_36:100-50000"));
    expect(flipkart.href).toContain(encodeURIComponent("facets.price_range.to=500"));
    expect(myntra.href).toContain("myntra.com/coffee-mug-coaster");
    for (const l of [amazon, flipkart, myntra]) expect(l.href.startsWith("https://")).toBe(true);
  });
  it("uses the minimum when the budget is a range", () => {
    const [amazon, flipkart] = shoppingLinks("Mug", { min: 500, max: 1000 });
    expect(amazon.href).toContain(encodeURIComponent("p_36:50000-100000"));
    expect(flipkart.href).toContain(encodeURIComponent("facets.price_range.from=500"));
    expect(flipkart.href).toContain(encodeURIComponent("facets.price_range.to=1000"));
  });
});

describe("budget range", () => {
  it("formats a range or a single amount", () => {
    expect(formatBudget(toBudget(1000, 500))).toBe("₹500 – ₹1,000");
    expect(formatBudget(toBudget(1000, null))).toBe("₹1,000");
    expect(formatBudget(toBudget(1000, 1000))).toBe("₹1,000"); // a bad minimum is ignored
  });
  it("validates the optional minimum", () => {
    const base = { name: "Xmas", budget: "1000", date: "2099-12-24" };
    const ok = (budgetMin: unknown) => validateEventInput({ ...base, budgetMin });
    const min = (budgetMin: unknown) => { const r = ok(budgetMin); return r.ok ? r.value.budgetMinInr : "error"; };
    expect(min("")).toBe(null);
    expect(min(null)).toBe(null);
    expect(min("0")).toBe(null);
    expect(min("500")).toBe(500);
    expect(ok("1000").ok).toBe(false);
    expect(ok("1500").ok).toBe(false);
    expect(ok("5.5").ok).toBe(false);
    expect(ok("-1").ok).toBe(false);
  });
});
