import { describe, expect, it } from "vitest";
import { checkEnv } from "../src/lib/setupCheck";

const good = {
  SUPABASE_URL: "https://abcd.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "sb_secret_0123456789abcdefghij",
  ADMIN_PASSWORD: "a long passphrase",
  APP_SECRET: "x".repeat(43),
};
const byName = (env: Record<string, string | undefined>) => Object.fromEntries(checkEnv(env).map((c) => [c.name, c]));

describe("checkEnv", () => {
  it("passes a complete configuration", () => {
    expect(checkEnv(good).every((c) => c.ok)).toBe(true);
  });
  it("flags missing values", () => {
    const r = byName({});
    expect(Object.values(r).every((c) => !c.ok && c.problem === "Not set")).toBe(true);
  });
  it("catches common mistakes", () => {
    expect(byName({ ...good, SUPABASE_URL: "https://abcd.supabase.co/rest/v1" }).SUPABASE_URL.ok).toBe(false);
    expect(byName({ ...good, SUPABASE_URL: "abcd.supabase.co" }).SUPABASE_URL.ok).toBe(false);
    expect(byName({ ...good, SUPABASE_SERVICE_ROLE_KEY: "sb_publishable_abcdefghijklmnopqrstuvwxyz" }).SUPABASE_SERVICE_ROLE_KEY.ok).toBe(false);
    expect(byName({ ...good, ADMIN_PASSWORD: "short" }).ADMIN_PASSWORD.ok).toBe(false);
    expect(byName({ ...good, APP_SECRET: "too-short" }).APP_SECRET.problem).toContain("now 9");
  });
  it("never echoes values back", () => {
    expect(JSON.stringify(checkEnv(good))).not.toContain("passphrase");
    expect(JSON.stringify(checkEnv(good))).not.toContain("sb_secret");
  });
});
