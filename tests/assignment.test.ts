import { describe, expect, it } from "vitest";
import { createSecretSantaCycle, MIN_PARTICIPANTS } from "../src/lib/assignment";

const people = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);

/** Returns a description of the first violated rule, or null if the assignment is valid. */
function violation(names: string[], pairs: { giver: string; receiver: string }[]): string | null {
  if (pairs.length !== names.length) return "wrong number of pairs";
  const givers = new Set(pairs.map((p) => p.giver));
  const receivers = new Set(pairs.map((p) => p.receiver));
  // Everyone gives exactly once and receives exactly once (no duplicates).
  if (givers.size !== names.length) return "duplicate giver";
  if (receivers.size !== names.length) return "duplicate receiver";
  for (const n of names) if (!givers.has(n) || !receivers.has(n)) return `missing ${n}`;

  const giveTo = new Map(pairs.map((p) => [p.giver, p.receiver]));
  for (const { giver, receiver } of pairs) {
    if (receiver === giver) return `self assignment: ${giver}`;
    if (giveTo.get(receiver) === giver) return `mutual pair: ${giver} <-> ${receiver}`;
  }

  // Single cycle: following the chain from anyone visits everyone.
  let cur = names[0];
  let steps = 0;
  do {
    cur = giveTo.get(cur)!;
    steps++;
  } while (cur !== names[0] && steps <= names.length);
  if (steps !== names.length) return "not a single cycle";
  return null;
}

function assertValid(names: string[], pairs: { giver: string; receiver: string }[]) {
  const v = violation(names, pairs);
  if (v) expect.fail(`${v}\n${JSON.stringify(pairs)}`);
}

describe("createSecretSantaCycle (Sattolo)", () => {
  it("is valid across 10,000 runs for a typical team size", () => {
    const names = people(12);
    for (let run = 0; run < 10_000; run++) assertValid(names, createSecretSantaCycle(names));
  });

  it("is valid across 10,000 runs at the minimum size of 3", () => {
    const names = people(3);
    for (let run = 0; run < 10_000; run++) assertValid(names, createSecretSantaCycle(names));
  });

  it("is valid across 10,000 runs with random sizes 3..50", () => {
    for (let run = 0; run < 10_000; run++) {
      const names = people(3 + Math.floor(Math.random() * 48));
      assertValid(names, createSecretSantaCycle(names));
    }
  });

  it("produces every possible cycle for n=4 with roughly uniform frequency", () => {
    // (n-1)! = 6 distinct cycles for 4 people.
    const names = people(4);
    const counts = new Map<string, number>();
    const runs = 12_000;
    for (let i = 0; i < runs; i++) {
      const key = createSecretSantaCycle(names).map((p) => p.receiver).join(",");
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    expect(counts.size).toBe(6);
    for (const c of counts.values()) {
      expect(c).toBeGreaterThan(runs / 6 * 0.85);
      expect(c).toBeLessThan(runs / 6 * 1.15);
    }
  });

  it(`rejects fewer than ${MIN_PARTICIPANTS} participants`, () => {
    expect(() => createSecretSantaCycle([])).toThrow();
    expect(() => createSecretSantaCycle(["a"])).toThrow();
    expect(() => createSecretSantaCycle(["a", "b"])).toThrow();
  });

  it("rejects duplicate participants", () => {
    expect(() => createSecretSantaCycle(["a", "b", "a"])).toThrow();
  });

  it("does not mutate the input", () => {
    const names = people(5);
    const copy = [...names];
    createSecretSantaCycle(names);
    expect(names).toEqual(copy);
  });
});
