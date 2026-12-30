// The agent, step 1: read the shop's profile and choose a protocol version.
import { pickVersion, type Profile } from "./negotiate.js";

const shop = (await (await fetch("http://127.0.0.1:8080/.well-known/ucp")).json()) as Profile;
console.log("shop speaks", shop.ucp.version, "and older:", shop.ucp.supported_versions);
console.log("capabilities:", Object.keys(shop.ucp.capabilities ?? {}).join(", "));

for (const known of [["2026-08-25", "2026-04-08"], ["2026-04-08"], ["2027-03-01"]]) {
  console.log(`agent knows ${known.join(" + ")} -> use ${pickVersion(shop, known) ?? "nothing (no mutual version)"}`);
}
