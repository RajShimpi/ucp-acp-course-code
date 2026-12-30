# Lesson 2: UCP Discovery and Negotiation

This folder has the code typed and run in the video: `shop-handshake`, a UCP business that publishes its profile and negotiates on every request, a platform (the agent's side) that hosts five test profiles, and three small agent programs. Tested with Node.js 26, TypeScript 7.1, tsx 4.23.

```bash
npm install
npm run check        # type-check, no output means no errors
npm run shop         # terminal 1: the business on http://127.0.0.1:8080
npm run platform     # terminal 2: the platform's profiles on http://127.0.0.1:8081
```

Then, in a third terminal:

```bash
npm run discover                 # the shop's versions and capabilities, and which version three agents would pick
npm run authority                # authority binding: 2 names accepted, 4 attacks rejected
npm run checkout full            # 200, negotiated: checkout, fulfillment, org.acme.loyalty
npm run checkout old             # 200, answered in the older version 2026-04-08
npm run checkout no-checkout     # 200 with ucp.status "error": capabilities_incompatible
npm run checkout future          # 422 version_unsupported
npm run checkout huge            # 422 profile_malformed (larger than 64 KB)
npm run checkout nope            # 424 profile_unreachable (HTTP 404)
curl -s -X POST 127.0.0.1:8080/ucp/v1/checkout-sessions -H 'UCP-Agent: profile="https://ucp.dev@evil.example/p.json"'; echo
curl -s -X POST 127.0.0.1:8080/ucp/v1/checkout-sessions; echo
```

Watch the shop's terminal while you run `checkout`: it logs the active and pruned capabilities of every negotiation.

## Files

- `src/authority.ts`: authority binding. A capability name such as `dev.ucp.shopping.checkout` is only valid if the host of its schema URL, reversed, is a label-aligned prefix of the name (`ucp.dev` owns `dev.ucp.*`). It also requires `https`, no `user:password@`, no IP address and at least two labels.
- `src/negotiate.ts`: the `Profile` and `Cap` types, `pickVersion` (the most recent version both sides support) and `intersect` (intersect by name, highest mutual version, then prune orphaned extensions until nothing changes).
- `src/fetch-profile.ts`: downloads a profile from a URL the caller chose. https only (plain http only when `ALLOW_LOCAL=1`), no userinfo, no redirects, a 3 second timeout and a 64 KB limit counted while reading. Each failure maps to a UCP error code and status.
- `src/shop.ts`: the business. `GET /.well-known/ucp` returns the current profile (with `supported_versions`), `GET /.well-known/ucp/2026-04-08` the leaf profile for the older version. `POST /ucp/v1/checkout-sessions` reads `UCP-Agent`, fetches the platform profile, checks the version, negotiates and confirms the result. The checkout itself is a stub.
- `src/platform.ts`: hosts the platform profiles `full`, `old`, `no-checkout`, `future` and `huge`.
- `src/discover.ts`, `src/checkout.ts`, `src/check-authority.ts`: the agent's programs.

## Expected output

```
$ npm run checkout no-checkout
HTTP 200
  ucp: {"version":"2026-08-25","status":"error","capabilities":{}}
  messages: [{"type":"error","code":"capabilities_incompatible","severity":"unrecoverable","content":"no compatible capabilities"}]
  continue_url: "http://127.0.0.1:8080/"
```

And in the shop's terminal:

```
2026-08-25 active: dev.ucp.shopping.cart | pruned: dev.ucp.shopping.fulfillment
```

## The error model

| Failure | REST status | Body |
|---|---|---|
| `invalid_profile_url` | 400 | `{code, content, continue_url}` |
| `profile_unreachable` | 424 | same |
| `profile_malformed` | 422 | same |
| `version_unsupported` | 422 | same |
| `capabilities_incompatible` | 200 | `ucp.status: "error"`, `capabilities: {}`, `messages[]` |

## Notes

- `ALLOW_LOCAL=1` (set by `npm run shop`) lets the shop fetch plain-http profiles, because in this demo the platform runs on the same machine. Never set it in production.
- The guard does not resolve DNS itself, so it does not refuse private addresses such as `10.0.0.5` or `169.254.169.254` behind a public name. A production fetcher resolves the name, refuses private, loopback and link-local addresses, and connects to the address it checked (ideally through an egress proxy).
- The schema URLs in the profiles follow the UCP pattern but are never fetched.
- Any caller can send any profile URL. Lesson 6 adds signed requests.

## Exercise

Add a sixth platform profile that asks for `checkout` and `discount` at version `2026-04-08` but speaks `2026-08-25`. Predict the result before you run `npm run checkout`. Then add an extension that extends `discount`, and check that pruning removes both when `checkout` and `cart` are missing.
