export type ShopLink = { store: "Amazon.in" | "Flipkart" | "Myntra"; href: string; note?: string };

/**
 * Builds search links for Indian stores. Budget filters are applied where the
 * store's URL supports it:
 *  - Amazon.in: `rh=p_36:<min>-<max>` (price in paise)
 *  - Flipkart:  `p[]=facets.price_range.from=Min&p[]=facets.price_range.to=<max>`
 *  - Myntra:    no URL price filter, so we sort by price, low to high.
 */
export function shoppingLinks(query: string, budgetInr: number): ShopLink[] {
  const q = query.trim().slice(0, 100);
  const enc = encodeURIComponent(q);
  const maxPaise = Math.max(1, Math.round(budgetInr)) * 100;

  const amazon = `https://www.amazon.in/s?k=${enc}&rh=${encodeURIComponent(`p_36:100-${maxPaise}`)}`;

  const flipkart =
    `https://www.flipkart.com/search?q=${enc}` +
    `&p%5B%5D=${encodeURIComponent("facets.price_range.from=Min")}` +
    `&p%5B%5D=${encodeURIComponent(`facets.price_range.to=${Math.round(budgetInr)}`)}`;

  const slug =
    q
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "gifts";
  const myntra = `https://www.myntra.com/${encodeURIComponent(slug)}?rawQuery=${enc}&sort=price_asc`;

  return [
    { store: "Amazon.in", href: amazon },
    { store: "Flipkart", href: flipkart },
    { store: "Myntra", href: myntra, note: "sorted by lowest price" },
  ];
}

const IDEAS: { maxBudget: number; ideas: string[] }[] = [
  { maxBudget: 300, ideas: ["Scented candle", "Desk plant succulent", "Fun coffee mug", "Chocolate box", "Sticky notes set"] },
  { maxBudget: 600, ideas: ["Coffee mug with coaster", "Indoor plant with pot", "Gourmet chocolate box", "Desk organiser", "Personal diary planner"] },
  { maxBudget: 1200, ideas: ["Insulated water bottle", "Bluetooth key finder", "Scented candle gift set", "Board game", "Wireless mouse"] },
  { maxBudget: 2500, ideas: ["Wireless earbuds", "Insulated tumbler", "Desk lamp LED", "Premium tea gift set", "Backpack laptop"] },
  { maxBudget: Infinity, ideas: ["Smart watch", "Bluetooth speaker", "Mechanical keyboard", "Coffee maker", "Noise cancelling headphones"] },
];

export function genericGiftIdeas(budgetInr: number): string[] {
  return (IDEAS.find((t) => budgetInr <= t.maxBudget) ?? IDEAS[IDEAS.length - 1]).ideas;
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
}
