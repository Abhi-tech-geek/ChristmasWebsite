export type EnvCheck = { name: string; ok: boolean; problem?: string };

/** Example values shipped in .env.example. They are public, so they must never be accepted. */
export const PLACEHOLDER_VALUES: Record<string, string> = {
  SUPABASE_URL: "https://your-project-ref.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "your-service-role-key",
  ADMIN_PASSWORD: "change-me-to-a-long-passphrase",
  APP_SECRET: "replace-with-output-of-the-command-above",
};

export function isPlaceholder(name: string, value: string | undefined): boolean {
  return (value ?? "").trim() === PLACEHOLDER_VALUES[name];
}

const PLACEHOLDER_PROBLEM = "Still the example value from .env.example. Replace it with your own.";

/**
 * Checks the four required settings without ever returning their values.
 * Pure function so it can be unit-tested.
 */
export function checkEnv(env: Record<string, string | undefined>): EnvCheck[] {
  const v = (k: string) => (env[k] ?? "").trim();
  const url = v("SUPABASE_URL");
  const key = v("SUPABASE_SERVICE_ROLE_KEY");
  const pw = v("ADMIN_PASSWORD");
  const secret = v("APP_SECRET");

  const check = (name: string, value: string, problem: string | null): EnvCheck =>
    !value
      ? { name, ok: false, problem: "Not set" }
      : isPlaceholder(name, value)
        ? { name, ok: false, problem: PLACEHOLDER_PROBLEM }
        : problem
          ? { name, ok: false, problem }
          : { name, ok: true };

  let urlProblem: string | null = null;
  if (url) {
    try {
      const u = new URL(url);
      if (u.protocol !== "https:" && u.hostname !== "localhost" && u.hostname !== "127.0.0.1") urlProblem = "Must start with https://";
      else if (u.pathname !== "/" && u.pathname !== "") urlProblem = "Use only the base Project URL, e.g. https://abcd.supabase.co (no /rest/v1)";
    } catch {
      urlProblem = "Not a valid URL. It looks like https://abcd.supabase.co";
    }
  }

  let keyProblem: string | null = null;
  if (key.startsWith("sb_publishable_")) keyProblem = "This is the publishable (public) key. Use the secret / service_role key.";
  else if (key && key.length < 20) keyProblem = "Looks too short to be a Supabase secret key";

  return [
    check("SUPABASE_URL", url, urlProblem),
    check("SUPABASE_SERVICE_ROLE_KEY", key, keyProblem),
    check("ADMIN_PASSWORD", pw, pw.length < 8 ? "Must be at least 8 characters" : null),
    check("APP_SECRET", secret, secret.length < 32 ? `Must be at least 32 characters (now ${secret.length})` : null),
  ];
}
