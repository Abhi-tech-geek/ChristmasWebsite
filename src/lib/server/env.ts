import "server-only";
import { isPlaceholder } from "../setupCheck";

function required(name: string): string {
  const v = process.env[name];
  if (!v || !v.trim()) throw new Error(`Missing required environment variable ${name}`);
  if (isPlaceholder(name, v)) throw new Error(`${name} is still the example value from .env.example`);
  return v.trim();
}

export const env = {
  get supabaseUrl() {
    return required("SUPABASE_URL");
  },
  get serviceRoleKey() {
    return required("SUPABASE_SERVICE_ROLE_KEY");
  },
  get adminPassword() {
    const v = required("ADMIN_PASSWORD");
    if (v.length < 8) throw new Error("ADMIN_PASSWORD must be at least 8 characters");
    return v;
  },
  get appSecret() {
    const v = required("APP_SECRET");
    if (v.length < 32) throw new Error("APP_SECRET must be at least 32 characters");
    return v;
  },
  isProd: process.env.NODE_ENV === "production",
};
