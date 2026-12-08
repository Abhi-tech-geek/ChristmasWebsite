import { randomInt } from "node:crypto";

export type Pair<T> = { giver: T; receiver: T };

/** Returns a uniformly random integer in [0, maxExclusive). */
export type RandomInt = (maxExclusive: number) => number;

const cryptoRandomInt: RandomInt = (maxExclusive) => randomInt(maxExclusive);

export const MIN_PARTICIPANTS = 3;

/**
 * Secret Santa assignment using Sattolo's algorithm.
 *
 * Sattolo's algorithm produces a uniformly random cyclic permutation: a single
 * cycle that visits every element. Reading it as "person i gives to person
 * perm[i]" guarantees:
 *   - nobody gives to themselves (no fixed points),
 *   - everyone gives exactly once and receives exactly once,
 *   - no mutual pairs (A -> B and B -> A) when n >= 3, because the only
 *     cycle is of length n.
 *
 * Randomness comes from crypto.randomInt (CSPRNG, unbiased).
 */
export function createSecretSantaCycle<T>(
  participants: readonly T[],
  rng: RandomInt = cryptoRandomInt,
): Pair<T>[] {
  const n = participants.length;
  if (n < MIN_PARTICIPANTS) {
    throw new Error(`At least ${MIN_PARTICIPANTS} participants are required`);
  }
  if (new Set(participants).size !== n) {
    throw new Error("Participants must be unique");
  }

  const perm = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = rng(i); // 0 <= j < i  (strictly less than i: this is what makes it Sattolo)
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }

  return perm.map((target, i) => ({
    giver: participants[i],
    receiver: participants[target],
  }));
}
