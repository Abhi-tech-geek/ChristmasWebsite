"use server";

import { authenticateToken } from "@/lib/server/participantAuth";
import {
  deletePhoto, getMatch, getWishlist, listPhotos, markOpened, markRevealed, savePhoto, saveWishlist, setGiftBought, setGuess,
  type Match, type Photo, type WishlistItem,
} from "@/lib/server/data";
import { BUCKETS, hit } from "@/lib/server/rateLimit";
import { cleanText, isUuid, validateWishlist } from "@/lib/validation";
import { MAX_PHOTO_BYTES, PHOTO_CAPTION_MAX, sniffImageType } from "@/lib/party";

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

export async function setGiftBoughtAction(token: string, bought: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await authenticateToken(token);
  if (auth.status !== "ok") return { ok: false, error: authError(auth.status) };
  if (typeof bought !== "boolean") return { ok: false, error: "Invalid request." };
  if (!auth.participant.revealed) return { ok: false, error: "Reveal your match first." };
  try {
    if (!(await setGiftBought(auth.participant.id, bought))) {
      return { ok: false, error: "The names haven't been drawn yet. Check back soon!" };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

export async function setGuessAction(token: string, guessId: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await authenticateToken(token);
  if (auth.status !== "ok") return { ok: false, error: authError(auth.status) };
  if (guessId !== null && !isUuid(guessId)) return { ok: false, error: "Please pick someone from the list." };
  if (auth.participant.event.santas_revealed_at) return { ok: false, error: "The party has started, so guesses are locked." };

  const saved = await setGuess(auth.participant.id, guessId);
  return saved ? { ok: true } : { ok: false, error: "Couldn't save your guess. Please refresh and try again." };
}

type PhotoResult = { ok: true; photos: Photo[] } | { ok: false; error: string };

export async function uploadPhotoAction(token: string, formData: FormData): Promise<PhotoResult> {
  const auth = await authenticateToken(token);
  if (auth.status !== "ok") return { ok: false, error: authError(auth.status) };
  const p = auth.participant;
  if (!p.event.santas_revealed_at) return { ok: false, error: "The photo wall opens when the party starts." };
  if (!(await hit(BUCKETS.photoUpload, p.id))) return { ok: false, error: "That's a lot of uploads! Please wait a while and try again." };

  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Please choose a photo." };
  if (file.size > MAX_PHOTO_BYTES) return { ok: false, error: "That photo is too big. Please choose a smaller one." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffImageType(bytes);
  if (!mime) return { ok: false, error: "Please choose a JPG, PNG or WebP photo." };
  const caption = cleanText(formData.get("caption"), PHOTO_CAPTION_MAX) || null;

  try {
    await savePhoto(p.eventId, p.id, bytes, mime, caption);
    return { ok: true, photos: await listPhotos(p.eventId) };
  } catch {
    return { ok: false, error: "Couldn't upload your photo. Please try again." };
  }
}

export async function deleteMyPhotoAction(token: string): Promise<PhotoResult> {
  const auth = await authenticateToken(token);
  if (auth.status !== "ok") return { ok: false, error: authError(auth.status) };
  try {
    await deletePhoto({ participantId: auth.participant.id });
    return { ok: true, photos: await listPhotos(auth.participant.eventId) };
  } catch {
    return { ok: false, error: "Couldn't remove your photo. Please try again." };
  }
}
