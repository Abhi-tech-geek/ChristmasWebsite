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
  if (!(await hit(BUCKETS.tokenRoute))) return { status: "rate_limited" };
  if (await isBlocked(BUCKETS.tokenMiss)) return { status: "rate_limited" };

  const participant = isWellFormedToken(token) ? await findParticipantByToken(token) : null;
  if (!participant) {
    await hit(BUCKETS.tokenMiss);
    return { status: "not_found" };
  }
  return { status: "ok", participant };
}
