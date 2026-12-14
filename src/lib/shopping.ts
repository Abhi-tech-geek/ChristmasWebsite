/** A gift budget in whole rupees. `min` is 0 when there's no minimum ("up to max"). */
export type Budget = { min: number; max: number };

export function toBudget(maxInr: number, minInr?: number | null): Budget {
  return { min: minInr && minInr > 0 && minInr < maxInr ? minInr : 0, max: maxInr };
}

/** "₹500 – ₹1,000" for a range, "₹1,000" otherwise. */
export function formatBudget(b: Budget): string {
  return b.min ? `${formatInr(b.min)} – ${formatInr(b.max)}` : formatInr(b.max);
}

export type ShopLink = { store: "Amazon.in" | "Flipkart" | "Myntra"; href: string; note?: string };

/**
 * Builds search links for Indian stores. Budget filters are applied where the
 * store's URL supports it:
 *  - Amazon.in: `rh=p_36:<min>-<max>` (price in paise)
 *  - Flipkart:  `p[]=facets.price_range.from=Min&p[]=facets.price_range.to=<max>`
 *  - Myntra:    no URL price filter, so we sort by price, low to high.
 */
export function shoppingLinks(query: string, budget: Budget): ShopLink[] {
  const q = query.trim().slice(0, 100);
  const enc = encodeURIComponent(q);
  const max = Math.max(1, Math.round(budget.max));
  const min = budget.min > 0 && budget.min < max ? Math.round(budget.min) : 0;

  const amazon = `https://www.amazon.in/s?k=${enc}&rh=${encodeURIComponent(`p_36:${min ? min * 100 : 100}-${max * 100}`)}`;

  const flipkart =
    `https://www.flipkart.com/search?q=${enc}` +
    `&p%5B%5D=${encodeURIComponent(`facets.price_range.from=${min || "Min"}`)}` +
    `&p%5B%5D=${encodeURIComponent(`facets.price_range.to=${max}`)}`;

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

export type GiftCategory = { id: string; label: string; emoji: string };
export const GIFT_CATEGORIES: GiftCategory[] = [
  { id: "food", label: "Food & drinks", emoji: "☕" },
  { id: "gadgets", label: "Gadgets", emoji: "🎧" },
  { id: "home", label: "Home & desk", emoji: "🪴" },
  { id: "fun", label: "Fun & games", emoji: "🎲" },
  { id: "care", label: "Self-care", emoji: "🧴" },
  { id: "books", label: "Books & stationery", emoji: "📚" },
];

/** A gift idea with a rough typical price in ₹ (a guide for picking ideas, not a quote). */
export type GiftIdea = { name: string; category: string; price: number };
const IDEAS: GiftIdea[] = [
  // Food & drinks
  { name: "Chocolate box", category: "food", price: 300 },
  { name: "Assorted cookies tin", category: "food", price: 350 },
  { name: "Premium tea sampler", category: "food", price: 500 },
  { name: "Coffee beans pack", category: "food", price: 600 },
  { name: "Dry fruits gift box", category: "food", price: 800 },
  { name: "Cold brew coffee kit", category: "food", price: 1000 },
  { name: "Chocolate hamper", category: "food", price: 1200 },
  { name: "Gourmet food hamper", category: "food", price: 2000 },
  // Gadgets
  { name: "Cable organiser", category: "gadgets", price: 200 },
  { name: "Phone stand", category: "gadgets", price: 300 },
  { name: "Wireless mouse", category: "gadgets", price: 600 },
  { name: "LED desk lamp", category: "gadgets", price: 800 },
  { name: "Power bank", category: "gadgets", price: 1000 },
  { name: "Wireless earbuds", category: "gadgets", price: 1500 },
  { name: "Bluetooth speaker", category: "gadgets", price: 2000 },
  { name: "Fitness band", category: "gadgets", price: 2500 },
  { name: "Mechanical keyboard", category: "gadgets", price: 3500 },
  { name: "Noise cancelling headphones", category: "gadgets", price: 5000 },
  // Home & desk
  { name: "Succulent desk plant", category: "home", price: 250 },
  { name: "Fun coffee mug", category: "home", price: 250 },
  { name: "Scented candle", category: "home", price: 350 },
  { name: "Fairy lights", category: "home", price: 350 },
  { name: "Desk organiser", category: "home", price: 500 },
  { name: "Insulated water bottle", category: "home", price: 700 },
  { name: "Indoor plant with planter", category: "home", price: 800 },
  { name: "Aroma diffuser", category: "home", price: 1200 },
  { name: "Insulated tumbler", category: "home", price: 1500 },
  // Fun & games
  { name: "UNO card game", category: "fun", price: 200 },
  { name: "Speed cube puzzle", category: "fun", price: 300 },
  { name: "Jigsaw puzzle", category: "fun", price: 600 },
  { name: "Party card game", category: "fun", price: 700 },
  { name: "Board game", category: "fun", price: 1000 },
  { name: "LEGO set", category: "fun", price: 2000 },
  // Self-care
  { name: "Hand cream", category: "care", price: 300 },
  { name: "Bath salts", category: "care", price: 400 },
  { name: "Massage roller", category: "care", price: 500 },
  { name: "Travel neck pillow", category: "care", price: 600 },
  { name: "Yoga mat", category: "care", price: 900 },
  { name: "Grooming kit", category: "care", price: 1000 },
  { name: "Perfume", category: "care", price: 1500 },
  // Books & stationery
  { name: "Bookmark set", category: "books", price: 150 },
  { name: "Notebook journal", category: "books", price: 300 },
  { name: "Bestseller novel", category: "books", price: 400 },
  { name: "Clip-on book light", category: "books", price: 500 },
  { name: "Fountain pen", category: "books", price: 600 },
  { name: "Weekly planner", category: "books", price: 600 },
  { name: "Premium leather diary", category: "books", price: 1200 },
];

/**
 * Up to `perCategory` ideas for each category that fit the budget, priciest first
 * (nearest to the budget feels most generous). Ideas below the minimum (or, with no minimum,
 * far below the maximum) are kept only when a category would otherwise have fewer than two.
 * Categories with nothing affordable are left out.
 */
export function giftIdeasByCategory(budget: Budget, perCategory = 4): { category: GiftCategory; ideas: GiftIdea[] }[] {
  const floor = budget.min > 0 ? budget.min : budget.max * 0.25;
  return GIFT_CATEGORIES.map((category) => {
    const fits = IDEAS.filter((i) => i.category === category.id && i.price <= budget.max).sort((a, b) => b.price - a.price);
    const generous = fits.filter((i) => i.price >= floor);
    return { category, ideas: (generous.length >= 2 ? generous : fits).slice(0, perCategory) };
  }).filter((c) => c.ideas.length > 0);
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
}
