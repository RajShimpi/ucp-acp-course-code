// The business: publish a UCP profile, then check and negotiate on EVERY request.
import { createServer } from "node:http";
import { fetchProfile } from "./fetch-profile.js";
import { intersect, type Cap, type Profile } from "./negotiate.js";

const BASE = "http://127.0.0.1:8080";
const CURRENT = "2026-08-25";
const OLDER = "2026-04-08";

const S = "dev.ucp.shopping."; // the namespace of the official shopping capabilities
const cap = (version: string, name: string, parent?: string | string[]): Cap => ({
  version,
  schema: `https://ucp.dev/${version}/schemas/shopping/${name}.json`,
  ...(parent ? { extends: parent } : {}),
});

function profile(version: string, older?: Record<string, string>): Profile {
  return {
    ucp: {
      version,
      ...(older ? { supported_versions: older } : {}),
      services: { "dev.ucp.shopping": [{ version, transport: "rest", endpoint: `${BASE}/ucp/v1` }] },
      capabilities: {
        [S + "checkout"]: [cap(version, "checkout")],
        [S + "cart"]: [cap(version, "cart")],
        [S + "fulfillment"]: [cap(version, "fulfillment", S + "checkout")], // an extension of checkout
        [S + "discount"]: [cap(version, "discount", [S + "checkout", S + "cart"])], // extends either one
        // a third-party extension, published under the vendor's OWN domain
        "org.acme.loyalty": [{ version: "1.0.0", schema: "https://acme.org/ucp/loyalty.json", extends: S + "checkout" }],
      },
    },
  };
}
const current = profile(CURRENT, { [OLDER]: `${BASE}/.well-known/ucp/${OLDER}` });
const leaf = profile(OLDER); // a "leaf" describes exactly one version, so no supported_versions

createServer(async (req, res) => {
  const send = (status: number, body: unknown) =>
    res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
  if (req.url === "/.well-known/ucp") return send(200, current);
  if (req.url === `/.well-known/ucp/${OLDER}`) return send(200, leaf);
  if (req.method !== "POST" || req.url !== "/ucp/v1/checkout-sessions") return send(404, { error: "not found" });
  const fail = (status: number, code: string, content: string) => send(status, { code, content, continue_url: `${BASE}/` });

  // 1. Who is calling? The UCP-Agent header points at the platform's own profile.
  const url = /profile="([^"]+)"/.exec(String(req.headers["ucp-agent"] ?? ""))?.[1];
  if (!url) return fail(400, "invalid_profile_url", 'UCP-Agent: profile="..." is required');
  const got = await fetchProfile(url);
  if (!got.ok) return fail(got.status, got.code, got.content);

  // 2. Check the version on every request: there is no session to remember it.
  const version = got.profile.ucp.version;
  if (version !== CURRENT && version !== OLDER) return fail(422, "version_unsupported", `we support ${CURRENT} and ${OLDER}`);

  // 3. Negotiate with OUR profile for that version. This operation needs checkout.
  const mine = (version === CURRENT ? current : leaf).ucp.capabilities ?? {};
  const { active, pruned } = intersect(mine, got.profile.ucp.capabilities ?? {});
  console.log(`${version} active: ${Object.keys(active).join(", ") || "none"} | pruned: ${pruned.join(", ") || "none"}`);
  if (!(S + "checkout" in active)) {
    return send(200, {
      ucp: { version, status: "error", capabilities: {} },
      messages: [{ type: "error", code: "capabilities_incompatible", severity: "unrecoverable", content: "no compatible capabilities" }],
      continue_url: `${BASE}/`,
    });
  }

  // 4. Success: confirm the negotiated version and capabilities in the response.
  const capabilities = Object.fromEntries(Object.entries(active).map(([n, c]) => [n, [{ version: c.version }]]));
  send(200, { ucp: { version, capabilities }, id: "chk_1", status: "incomplete" });
}).listen(8080, "127.0.0.1", () => console.log(`shop on ${BASE}`));
