// UCP discovery rules (ucp.dev, release 2026-08-25): choose a version, then negotiate capabilities.
import { authorityOk } from "./authority.js";

export type Cap = { version: string; schema?: string; extends?: string | string[] };
export type Profile = {
  ucp: {
    version: string;
    supported_versions?: Record<string, string>; // older version -> URL of its complete profile
    services?: Record<string, unknown[]>;
    capabilities?: Record<string, Cap[]>;
  };
};

// 1. VERSION: the most recent date that both sides support.
export function pickVersion(business: Profile, platformVersions: string[]): string | null {
  const mine = [business.ucp.version, ...Object.keys(business.ucp.supported_versions ?? {})];
  const mutual = mine.filter((v) => platformVersions.includes(v)).sort();
  return mutual.at(-1) ?? null; // YYYY-MM-DD dates sort correctly as text
}

// 2. CAPABILITIES: intersect by name, keep the highest mutual version, then prune orphans.
export function intersect(business: Record<string, Cap[]>, platform: Record<string, Cap[]>) {
  const active: Record<string, Cap> = {};
  for (const [name, offers] of Object.entries(business)) {
    const theirs = new Set((platform[name] ?? []).map((c) => c.version));
    const best = offers.filter((c) => theirs.has(c.version)).sort((a, b) => a.version.localeCompare(b.version)).at(-1);
    if (best && authorityOk(name, best.schema ?? "")) active[name] = best;
  }

  // An extension stays only if at least one of its parents is still active. Repeat until stable.
  const pruned: string[] = [];
  for (let changed = true; changed; ) {
    changed = false;
    for (const [name, cap] of Object.entries(active)) {
      const parents = cap.extends === undefined ? [] : [cap.extends].flat();
      if (parents.length > 0 && !parents.some((p) => p in active)) {
        delete active[name];
        pruned.push(name);
        changed = true;
      }
    }
  }
  return { active, pruned };
}
