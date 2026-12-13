import "server-only";
import { hmac, safeEqual } from "./crypto";
import { isUuid } from "../validation";

const HOUR = 3600;
const VALID_HOURS = 6;

/**
 * Short-lived signed URL for a gift photo, e.g. /photo/<id>?e=<expiry>&s=<sig>.
 * Pages only hand these out to people already allowed to see the wall, and the
 * image route checks the signature instead of a participant token, so loading
 * a wall full of photos doesn't eat into the per-IP token rate limit.
 * The expiry is rounded to the hour so URLs stay stable and browsers can cache them.
 */
export function signedPhotoUrl(photoId: string, now = Date.now()): string {
  const exp = (Math.ceil(now / 1000 / HOUR) + VALID_HOURS) * HOUR;
  return `/photo/${photoId}?e=${exp}&s=${hmac("photo-url", `${photoId}.${exp}`)}`;
}

export function verifyPhotoSignature(photoId: string, exp: string | null, sig: string | null, now = Date.now()): boolean {
  if (!isUuid(photoId) || !exp || !sig || !/^\d{1,12}$/.test(exp)) return false;
  if (Number(exp) * 1000 < now) return false;
  return safeEqual(sig, hmac("photo-url", `${photoId}.${exp}`));
}
