// The agent, step 2: call checkout as one of our platform profiles.
// npm run checkout <full | old | no-checkout | future | huge>
const name = process.argv[2] ?? "full";
const res = await fetch("http://127.0.0.1:8080/ucp/v1/checkout-sessions", {
  method: "POST",
  headers: { "content-type": "application/json", "UCP-Agent": `profile="http://127.0.0.1:8081/${name}.json"` },
  body: "{}",
});
const body = (await res.json()) as Record<string, unknown>;
console.log("HTTP", res.status);
for (const [key, value] of Object.entries(body)) console.log(`  ${key}:`, JSON.stringify(value));
