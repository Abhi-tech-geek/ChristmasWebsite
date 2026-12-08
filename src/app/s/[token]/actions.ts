"use server";

import { authenticateToken } from "@/lib/server/participantAuth";
import { getMatch, getWishlist, markOpened, markRevealed, saveWishlist, type Match, type WishlistItem } from "@/lib/server/data";
import { validateWishlist } from "@/lib/validation";

const RATE_LIMITED = "Too many requests. Please wait a few minutes and try again.";
const INVALID = "This link is no longer valid. Ask your organiser for a new one.";

function authError(status: "rate_limited" | "not_found") {
  return status === "rate_limited" ? RATE_LIMITED : INVALID;
}

/** Called from the browser after the page renders, so link-preview bots (e.g. Teams unfurling) don't count as "opened". */
export async function markOpenedAction(token: string): Promise<void> {
  const auth = await authenticateToken(token);
  if (auth.status === "ok") await markOpened(auth.participant.id);
}

export async function saveWishlistAction(
  token: string,
  items: unknown,
): Promise<{ ok: true; wishlist: WishlistItem[] } | { ok: false; error: string }> {
  const auth = await authenticateToken(token);
  if (auth.status !== "ok") return { ok: false, error: authError(auth.status) };

  const parsed = validateWishlist(items);
  if (!parsed.ok) return { ok: false, error: parsed.error };

  try {
    await saveWishlist(auth.participant.id, parsed.value);
    return { ok: true, wishlist: await getWishlist(auth.participant.id) };
  } catch {
    return { ok: false, error: "Couldn't save your wishlist. Please try again." };
  }
}

export async function revealAction(token: string): Promise<{ ok: true; match: Match } | { ok: false; error: string }> {
  const auth = await authenticateToken(token);
  if (auth.status !== "ok") return { ok: false, error: authError(auth.status) };

  try {
    const match = await getMatch(auth.participant.id);
    if (!match) return { ok: false, error: "The names haven't been drawn yet. Check back soon!" };
    await markRevealed(auth.participant.id);
    return { ok: true, match };
  } catch {
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}
