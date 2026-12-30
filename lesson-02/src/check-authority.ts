// Which schema URLs may define which capability names?
import { authorityOk } from "./authority.js";

const cases = [
  ["dev.ucp.shopping.checkout", "https://ucp.dev/2026-08-25/schemas/shopping/checkout.json"],
  ["org.acme.loyalty", "https://acme.org/ucp/loyalty.json"],
  ["dev.ucp.shopping.checkout", "https://evil.example/checkout.json"],
  ["dev.ucp.shopping.checkout", "https://ucp.dev@evil.example/checkout.json"],
  ["dev.ucp.shopping.checkout", "https://ucp.dev.evil.example/checkout.json"],
  ["dev.ucp.shopping.checkout", "http://ucp.dev/checkout.json"],
];
for (const [name, url] of cases) console.log(authorityOk(name, url) ? "ok    " : "REJECT", name.padEnd(26), url);
