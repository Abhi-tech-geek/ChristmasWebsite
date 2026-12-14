import { describe, expect, it } from "vitest";
import { giftIdeasByCategory } from "../src/lib/shopping";
import { pendingSteps } from "../src/lib/messages";

describe("giftIdeasByCategory", () => {
  it("only suggests ideas within the budget", () => {
    for (const budget of [200, 500, 1000, 3000, 10000]) {
      for (const g of giftIdeasByCategory(budget)) {
        for (const idea of g.ideas) expect(idea.price).toBeLessThanOrEqual(budget);
      }
    }
  });
  it("puts the ideas closest to the budget first", () => {
    const food = giftIdeasByCategory(1000).find((g) => g.category.id === "food")!;
    const prices = food.ideas.map((i) => i.price);
    expect(prices).toEqual([...prices].sort((a, b) => b - a));
    expect(prices[0]).toBe(1000);
  });
  it("skips ideas that feel too cheap when better ones exist", () => {
    const gadgets = giftIdeasByCategory(3000).find((g) => g.category.id === "gadgets")!;
    expect(gadgets.ideas.every((i) => i.price >= 750)).toBe(true);
  });
  it("still offers something on a tiny budget, and nothing impossible", () => {
    const groups = giftIdeasByCategory(250);
    expect(groups.length).toBeGreaterThan(2);
    expect(giftIdeasByCategory(100)).toEqual([]);
  });
  it("caps ideas per category", () => {
    for (const g of giftIdeasByCategory(10000)) expect(g.ideas.length).toBeLessThanOrEqual(4);
  });
});

describe("pendingSteps: gifts", () => {
  const done = { opened: true, revealed: true, wishlistFilled: true };
  it("asks for the gift only while gifts are due and after the reveal", () => {
    expect(pendingSteps({ ...done, giftBought: false }, true, true)).toEqual(["gift"]);
    expect(pendingSteps({ ...done, giftBought: true }, true, true)).toEqual([]);
    expect(pendingSteps({ ...done, giftBought: false }, true, false)).toEqual([]);
    expect(pendingSteps({ ...done, revealed: false, giftBought: false }, true, true)).toEqual(["reveal"]);
  });
});
