// The platform (the agent's side) publishes its own profiles. Each one leads to a different outcome.
import { createServer } from "node:http";
import type { Cap, Profile } from "./negotiate.js";

const caps = (version: string, ...names: string[]): Record<string, Cap[]> =>
  Object.fromEntries(names.map((n) => [`dev.ucp.shopping.${n}`, [{ version }]]));
const profile = (version: string, capabilities: Record<string, Cap[]>): Profile => ({ ucp: { version, capabilities } });

const profiles: Record<string, Profile> = {
  "/full.json": profile("2026-08-25", { ...caps("2026-08-25", "checkout", "fulfillment"), "org.acme.loyalty": [{ version: "1.0.0" }] }),
  "/old.json": profile("2026-04-08", caps("2026-04-08", "checkout", "cart", "discount")),
  "/no-checkout.json": profile("2026-08-25", caps("2026-08-25", "cart", "fulfillment")),
  "/future.json": profile("2027-03-01", caps("2027-03-01", "checkout")),
  "/huge.json": profile("2026-08-25", { padding: [{ version: "x".repeat(100_000) }] }), // about 100 KB
};

createServer((req, res) => {
  const p = profiles[req.url ?? ""];
  res.writeHead(p ? 200 : 404, { "content-type": "application/json" }).end(JSON.stringify(p ?? {}));
}).listen(8081, "127.0.0.1", () => console.log("platform on http://127.0.0.1:8081"));
