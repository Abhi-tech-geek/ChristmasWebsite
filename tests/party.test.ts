import { describe, expect, it } from "vitest";
import { computeLeaderboard, sniffImageType } from "../src/lib/party";
import { createSecretSantaCycle } from "../src/lib/assignment";

const bytes = (...b: number[]) => new Uint8Array(b);

describe("sniffImageType", () => {
  it("recognises JPEG, PNG and WebP by their magic bytes", () => {
    expect(sniffImageType(bytes(0xff, 0xd8, 0xff, 0xe0, 0, 0))).toBe("image/jpeg");
    expect(sniffImageType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0))).toBe("image/png");
    expect(sniffImageType(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 "))).toBe("image/webp");
  });

  it("rejects anything else, whatever the file is called", () => {
    expect(sniffImageType(new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'><script/></svg>"))).toBeNull();
    expect(sniffImageType(new TextEncoder().encode("<!DOCTYPE html><html>"))).toBeNull();
    expect(sniffImageType(new TextEncoder().encode("GIF89a"))).toBeNull();
    expect(sniffImageType(new TextEncoder().encode("RIFF\0\0\0\0WAVEfmt "))).toBeNull();
    expect(sniffImageType(bytes())).toBeNull();
    expect(sniffImageType(bytes(0xff, 0xd8))).toBeNull();
  });
});

describe("computeLeaderboard", () => {
  // A gives to B, B gives to C, C gives to D, D gives to A.
  const pairs = [
    { giver_id: "a", receiver_id: "b" },
    { giver_id: "b", receiver_id: "c" },
    { giver_id: "c", receiver_id: "d" },
    { giver_id: "d", receiver_id: "a" },
  ];

  it("lists exactly the people who named their own Santa", () => {
    const people = [
      { id: "a", name: "Asha", guess_id: "d" }, // right: D is Asha's Santa
      { id: "b", name: "Bala", guess_id: "c" }, // wrong: A is Bala's Santa
      { id: "c", name: "Chetan", guess_id: "b" }, // right
      { id: "d", name: "Divya", guess_id: null }, // no guess
    ];
    expect(computeLeaderboard(people, pairs)).toEqual({ correct: ["Asha", "Chetan"], guessed: 3, total: 4 });
  });

  it("does not count guessing your receiver (who you give to) as correct", () => {
    const people = [{ id: "a", name: "Asha", guess_id: "b" }];
    expect(computeLeaderboard(people, pairs).correct).toEqual([]);
  });

  it("handles nobody guessing and an empty event", () => {
    expect(computeLeaderboard([{ id: "a", name: "Asha", guess_id: null }], pairs)).toEqual({ correct: [], guessed: 0, total: 1 });
    expect(computeLeaderboard([], [])).toEqual({ correct: [], guessed: 0, total: 0 });
  });

  it("gives everyone a full score when everyone guesses right on a real draw", () => {
    const ids = Array.from({ length: 12 }, (_, i) => `p${i}`);
    const drawn = createSecretSantaCycle(ids).map((p) => ({ giver_id: p.giver, receiver_id: p.receiver }));
    const santaOf = new Map(drawn.map((p) => [p.receiver_id, p.giver_id]));
    const people = ids.map((id) => ({ id, name: id, guess_id: santaOf.get(id)! }));
    expect(computeLeaderboard(people, drawn).correct).toHaveLength(12);
  });
});
