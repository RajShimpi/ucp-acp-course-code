# Lesson 1: Why Agentic Commerce Needs Protocols

This folder has the code typed and run in the video: `shop-agent-intro`, a tiny online shop with two "doors", a scraper that reads the page made for humans, and a discover program that reads the shop's UCP profile at `/.well-known/ucp`. Tested with Node.js 26, TypeScript 7.1, tsx 4.23.

```bash
npm install
npm run check        # type-check, no output means no errors
npm run shop         # terminal 1: the shop on http://127.0.0.1:8080
```

Then, in a second terminal:

```bash
npm run scrape                       # price: $99.00 (correct)
echo v2 > layout.txt                 # the shop is redesigned for a sale
npm run scrape                       # price: $129.00 (wrong, and no error)
curl -s 127.0.0.1:8080/.well-known/ucp | head -14
npm run discover                     # still works after the redesign
curl -s -o /dev/null -w "%{http_code}\n" -A "FriendlyShoppingAgent/1.0 (trust me)" 127.0.0.1:8080/
```

## Files

- `src/shop.ts`: a Node `http` server. `GET /` returns the HTML page for the current layout (`v1`, or `v2` if `layout.txt` says so). `GET /.well-known/ucp` returns a UCP business profile (version `2026-08-25`, the shopping service over REST and MCP, and three capabilities). Every request is logged with its `User-Agent`.
- `src/scrape.ts`: the old way. It fetches the page and takes the first dollar amount as the price.
- `src/discover.ts`: the new way. It fetches the UCP profile and prints the version, each service and transport, and the capabilities.

## Expected output

```
$ npm run discover
UCP version: 2026-08-25
service dev.ucp.shopping over rest: http://127.0.0.1:8080/ucp/v1
service dev.ucp.shopping over mcp: http://127.0.0.1:8080/ucp/mcp
capabilities: dev.ucp.shopping.catalog.search, dev.ucp.shopping.cart, dev.ucp.shopping.checkout
```

## Notes

- The redesign shows the old price first (`<s>$129.00</s> <b>$99.00</b>`), so the scraper returns a confident, wrong answer. That silent failure is the point of the lesson.
- The `/ucp/v1` and `/ucp/mcp` endpoints in the profile are not served yet. Lessons 2 and 3 build them.
- The shop accepts any `User-Agent`, including a made-up one. Lesson 6 adds signed requests and identity linking.
- To go back to the first layout: `rm layout.txt` (or `echo v1 > layout.txt`).

## Exercise

Make `scrape.ts` "smarter" so it reads the `<b>` price on the v2 page. Then invent a v3 layout in `shop.ts` that breaks it again. How many layouts would a scraper need to handle for every shop on the internet?
