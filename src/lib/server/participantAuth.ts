import "server-only";
import { BUCKETS, hit, isBlocked } from "./rateLimit";
import { findParticipantByToken, type ParticipantView } from "./data";
import { isWellFormedToken } from "../validation";

export type ParticipantAuth =
  | { status: "ok"; participant: ParticipantView }
  | { status: "rate_limited" }
  | { status: "not_found" };

/**
 * Resolves a secret link token to a participant, with rate limiting:
 *  - every call counts against a per-IP request budget,
 *  - unknown tokens count against a much smaller per-IP "miss" budget.
 */
export async function authenticateToken(token: unknown): Promise<ParticipantAuth> {
  // Independent checks, so run them side by side (each is a database round trip).
  const [allowed, blocked] = await Promise.all([hit(BUCKETS.tokenRoute), isBlocked(BUCKETS.tokenMiss)]);
  if (!allowed || blocked) return { status: "rate_limited" };

  const participant = isWellFormedToken(token) ? await findParticipantByToken(token) : null;
  if (!participant) {
    await hit(BUCKETS.tokenMiss);
    return { status: "not_found" };
  }
  return { status: "ok", participant };
}
