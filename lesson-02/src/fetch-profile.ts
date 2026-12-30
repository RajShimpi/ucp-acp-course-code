// Download a profile from a URL that SOMEONE ELSE chose. Each failure maps to a UCP error code.
import type { Profile } from "./negotiate.js";

export type Fetched = { ok: true; profile: Profile } | { ok: false; status: number; code: string; content: string };
const no = (status: number, code: string, content: string): Fetched => ({ ok: false, status, code, content });
const ALLOW_LOCAL = process.env.ALLOW_LOCAL === "1"; // demo only: our platform runs on this machine

export async function fetchProfile(url: string, maxBytes = 64 * 1024): Promise<Fetched> {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return no(400, "invalid_profile_url", "not a URL");
  }
  if (u.username || u.password) return no(400, "invalid_profile_url", "no user:password in the URL");
  if (u.protocol !== "https:" && !(ALLOW_LOCAL && u.protocol === "http:")) return no(400, "invalid_profile_url", "https required");

  let res: Response;
  try {
    res = await fetch(u, { redirect: "error", signal: AbortSignal.timeout(3000) });
  } catch {
    return no(424, "profile_unreachable", "failed, timed out or redirected");
  }
  if (!res.ok || !res.body) return no(424, "profile_unreachable", `HTTP ${res.status}`);

  // Count the bytes as they arrive: a Content-Length header can lie.
  const decoder = new TextDecoder();
  let text = "";
  let total = 0;
  for await (const chunk of res.body) {
    total += chunk.length;
    if (total > maxBytes) return no(422, "profile_malformed", `larger than ${maxBytes} bytes`);
    text += decoder.decode(chunk, { stream: true });
  }
  try {
    const p = JSON.parse(text) as Profile;
    if (typeof p?.ucp?.version === "string") return { ok: true, profile: p };
  } catch {}
  return no(422, "profile_malformed", "not a UCP profile");
}
