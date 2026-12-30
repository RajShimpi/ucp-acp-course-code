// discover.ts: the NEW way. Read the shop's UCP profile: a published format, not a guess.
type Service = { version: string; transport: string; endpoint: string };
type Profile = { ucp: { version: string; services: Record<string, Service[]>; capabilities: Record<string, unknown[]> } };

const res = await fetch("http://127.0.0.1:8080/.well-known/ucp");
if (!res.ok) throw new Error(`no UCP profile: HTTP ${res.status}`);
const { ucp } = (await res.json()) as Profile;

console.log(`UCP version: ${ucp.version}`);
for (const [name, list] of Object.entries(ucp.services))
  for (const s of list) console.log(`service ${name} over ${s.transport}: ${s.endpoint}`);
console.log(`capabilities: ${Object.keys(ucp.capabilities).join(", ")}`);
