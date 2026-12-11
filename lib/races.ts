import { createHash, randomBytes, randomInt, timingSafeEqual } from "crypto";
import { supabaseAdmin } from "./supabase";
import { PUBLIC_RACE_COLUMNS, type Race } from "./race-status";

export const LIMITS = {
  carsPerRace: 50,
  minMinutes: 10,
  maxMinutes: 240,
  createsPerIpPerHour: 5,
};

// No i, l, o (ambiguous with 1, 0).
const SLUG_ALPHABET = "abcdefghjkmnpqrstuvwxyz";

export function newSlug() {
  return Array.from({ length: 6 }, () => SLUG_ALPHABET[randomInt(SLUG_ALPHABET.length)]).join("");
}

export function newAdminKey() {
  return randomBytes(24).toString("base64url");
}

export function sha256(s: string) {
  return createHash("sha256").update(s).digest("hex");
}

export function keyMatches(key: string, hash: string | null) {
  if (!key || !hash) return false;
  const a = Buffer.from(sha256(key), "hex");
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export function clientIp(req: Request) {
  return (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
}

export async function getRace(slug: string): Promise<Race | null> {
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return null;
  const { data } = await supabaseAdmin().from("races").select(PUBLIC_RACE_COLUMNS).eq("slug", slug).maybeSingle();
  return (data as Race) ?? null;
}

/** Server-only: verify an organiser key for a race. */
export async function verifyAdmin(slug: string, key: string) {
  const { data } = await supabaseAdmin().from("races").select(`${PUBLIC_RACE_COLUMNS}, admin_key_hash`).eq("slug", slug).maybeSingle();
  if (!data || !keyMatches(key, data.admin_key_hash)) return null;
  const { admin_key_hash: _omit, ...race } = data;
  return race as Race;
}
