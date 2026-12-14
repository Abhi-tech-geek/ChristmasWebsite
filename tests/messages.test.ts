import { describe, expect, it } from "vitest";
import { daysUntil, formatExchangeDate, inviteMessage, pendingSteps, reminderMessage } from "../src/lib/messages";

const event = { name: "Team Santa 2026", budget: { min: 0, max: 1500 }, date: "2026-12-24" };
const link = "https://example.test/s/abc";

describe("dates", () => {
  it("formats the exchange date without time-zone drift", () => {
    expect(formatExchangeDate("2026-12-24")).toBe("Thu, 24 Dec");
  });
  it("counts days between calendar dates", () => {
    expect(daysUntil("2026-12-24", "2026-12-13")).toBe(11);
    expect(daysUntil("2026-12-24", "2026-12-24")).toBe(0);
    expect(daysUntil("2026-12-24", "2026-12-25")).toBe(-1);
  });
});

describe("inviteMessage", () => {
  it("includes the full name, link, budget and countdown", () => {
    const msg = inviteMessage("Rahul Sharma", link, event, true, "2026-12-13");
    expect(msg).toContain("Hi Rahul Sharma!");
    expect(msg).toContain(link);
    expect(msg).toContain("₹1,500");
    expect(inviteMessage("Rahul", link, { ...event, budget: { min: 500, max: 1500 } }, true, "2026-12-13")).toContain("Budget: ₹500 – ₹1,500");
    expect(msg).toContain("(11 days to go)");
    expect(msg).toContain("see who you're gifting");
  });
  it("explains names aren't drawn yet", () => {
    expect(inviteMessage("A", link, event, false, "2026-12-13")).toContain("once names are drawn");
  });
  it("says today / tomorrow and drops the countdown once past", () => {
    expect(inviteMessage("A", link, event, true, "2026-12-24")).toContain("(that's today!)");
    expect(inviteMessage("A", link, event, true, "2026-12-23")).toContain("(that's tomorrow!)");
    expect(inviteMessage("A", link, event, true, "2026-12-26")).toMatch(/Exchange day: [^\n(]+\n/);
  });
});

describe("pendingSteps", () => {
  const p = (opened: boolean, revealed: boolean, wishlistFilled: boolean) => ({ opened, revealed, wishlistFilled });
  it("lists open (not reveal) for someone who never opened", () => {
    expect(pendingSteps(p(false, false, false), true)).toEqual(["open", "wishlist"]);
  });
  it("asks to reveal only after names are drawn", () => {
    expect(pendingSteps(p(true, false, true), true)).toEqual(["reveal"]);
    expect(pendingSteps(p(true, false, true), false)).toEqual([]);
  });
  it("is empty when everything is done", () => {
    expect(pendingSteps(p(true, true, true), true)).toEqual([]);
  });
});

describe("reminderMessage", () => {
  it("lists only what is pending, with the link", () => {
    const msg = reminderMessage("Priya", link, ["wishlist"], event, true, "2026-12-13");
    expect(msg).toContain("Hi Priya!");
    expect(msg).toContain("Add a few wishlist ideas");
    expect(msg).not.toContain("Reveal who you're gifting");
    expect(msg).toContain(link);
  });
});
