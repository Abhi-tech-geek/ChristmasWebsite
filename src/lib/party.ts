/**
 * Pure helpers for the party features ("Guess your Santa" and the photo wall).
 * No I/O, so they are unit-tested directly.
 */

export const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // 2 MB, matches the storage bucket limit
export const PHOTO_CAPTION_MAX = 120;

export type PhotoMime = "image/jpeg" | "image/png" | "image/webp";

/**
 * Identifies an image by its magic bytes. Never trust the browser's Content-Type:
 * only JPEG, PNG and WebP are accepted, so nothing scriptable (SVG, HTML) can be stored.
 */
export function sniffImageType(bytes: Uint8Array): PhotoMime | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) return "image/png";
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && // RIFF
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50 // WEBP
  ) return "image/webp";
  return null;
}

export const PHOTO_EXT: Record<PhotoMime, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export type GuessRow = { id: string; name: string; guess_id: string | null };
export type Pair = { giver_id: string; receiver_id: string };

export type Leaderboard = {
  /** Names of people who guessed their Santa correctly, alphabetical. */
  correct: string[];
  /** How many people made a guess at all. */
  guessed: number;
  total: number;
};

/** Works out who guessed their own Secret Santa correctly. */
export function computeLeaderboard(people: GuessRow[], pairs: Pair[]): Leaderboard {
  const santaOf = new Map(pairs.map((p) => [p.receiver_id, p.giver_id]));
  const correct = people
    .filter((p) => p.guess_id !== null && santaOf.get(p.id) === p.guess_id)
    .map((p) => p.name)
    .sort((a, b) => a.localeCompare(b));
  return { correct, guessed: people.filter((p) => p.guess_id !== null).length, total: people.length };
}
