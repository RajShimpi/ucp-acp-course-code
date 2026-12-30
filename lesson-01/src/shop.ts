// shop.ts: a tiny online shop. It has two "doors":
//   GET /                a web page, made for HUMANS (its HTML changes whenever the shop is redesigned)
//   GET /.well-known/ucp a UCP profile, made for AGENTS (a stable, published format)
import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";

const PORT = 8080;
const BASE = `http://127.0.0.1:${PORT}`;

// The designer switches the theme by writing "v1" or "v2" to layout.txt. No restart needed.
const layout = () => (existsSync("layout.txt") ? readFileSync("layout.txt", "utf8").trim() : "v1");

// Monday's page, and the redesign for the sale. Same product, same real price: $99.00.
const pages: Record<string, string> = {
  v1: `<h1>Trail Running Shoes</h1>
<span class="price">$99.00</span>
<button>Add to cart</button>`,
  v2: `<div class="product-card">
  <h2 class="title">Trail Running Shoes</h2>
  <p class="sale">Sale! <s>$129.00</s> <b>$99.00</b></p>
  <a class="buy" href="/cart/add/shoe-1">Buy now</a>
</div>`,
};

// The UCP business profile: who we are as a store, in a format every agent can read.
// (Lesson 2 goes through every field. URLs under ucp.dev are the spec's addresses.)
const profile = {
  ucp: {
    version: "2026-08-25",
    services: {
      "dev.ucp.shopping": [
        { version: "2026-08-25", transport: "rest", endpoint: `${BASE}/ucp/v1`, schema: "https://ucp.dev/2026-08-25/services/shopping/rest.openapi.json" },
        { version: "2026-08-25", transport: "mcp", endpoint: `${BASE}/ucp/mcp`, schema: "https://ucp.dev/2026-08-25/services/shopping/mcp.openrpc.json" },
      ],
    },
    capabilities: {
      "dev.ucp.shopping.catalog.search": [{ version: "2026-08-25", spec: "https://ucp.dev/2026-08-25/specification/shopping/catalog/search" }],
      "dev.ucp.shopping.cart": [{ version: "2026-08-25", spec: "https://ucp.dev/2026-08-25/specification/shopping/cart" }],
      "dev.ucp.shopping.checkout": [{ version: "2026-08-25", spec: "https://ucp.dev/2026-08-25/specification/shopping/checkout" }],
    },
    payment_handlers: {},
  },
};

createServer((req, res) => {
  // Who is asking? The shop only sees a User-Agent string, and anyone can type anything there.
  console.log(`${req.method} ${req.url}  layout=${layout()}  user-agent="${req.headers["user-agent"]}"`);
  if (req.url === "/.well-known/ucp") {
    res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(profile, null, 2));
  } else if (req.url === "/") {
    res.writeHead(200, { "content-type": "text/html" }).end(pages[layout()] ?? pages.v1);
  } else {
    res.writeHead(404).end("Not found");
  }
}).listen(PORT, "127.0.0.1", () => console.log(`shop on ${BASE}`));
