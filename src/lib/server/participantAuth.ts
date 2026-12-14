import "server-only";
import { BUCKETS, hit, isBlocked } from "./rateLimit";
import { sha256Hex } from "./crypto";
import { findParticipantByToken, type ParticipantView } from "./data";
import { isWellFormedToken } from "../validation";
import { isPastRetention, utcToday } from "../privacy";

export type ParticipantAuth =
  | { status: "ok"; participant: ParticipantView }
  | { status: "rate_limited" }
  | { status: "not_found" };

/**
 * Resolves a secret link token to a participant, with rate limiting:
 *  - every call counts against a per-link budget (so one office IP isn't shared),
 *  - and against a roomy per-IP ceiling,
 *  - unknown tokens also count against a smaller per-IP "miss" budget.
 * All checks and the lookup are independent, so they run in one parallel round trip.
 */
export async function authenticateToken(token: unknown): Promise<ParticipantAuth> {
  const wellFormed = isWellFormedToken(token);
  const [ipOk, blocked, linkOk, participant] = await Promise.all([
    hit(BUCKETS.tokenIp),
    isBlocked(BUCKETS.tokenMiss),
    // Keyed by a hash of the link, never the link itself.
    wellFormed ? hit(BUCKETS.tokenRoute, sha256Hex(`link:${token}`).slice(0, 32)) : true,
    wellFormed ? findParticipantByToken(token) : null,
  ]);
  if (!ipOk || blocked || !linkOk) return { status: "rate_limited" };

  if (!participant) {
    await hit(BUCKETS.tokenMiss);
    return { status: "not_found" };
  }
  // Past its deletion date: treat as gone even before the cleanup job has run.
  if (isPastRetention(participant.event.exchange_date, utcToday())) return { status: "not_found" };
  return { status: "ok", participant };
}
