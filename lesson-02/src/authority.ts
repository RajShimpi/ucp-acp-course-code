// Authority binding: the host of a schema URL must own the capability's name.
// dev.ucp.shopping.checkout + https://ucp.dev/...  -> ok   (ucp.dev reversed is dev.ucp)
// dev.ucp.shopping.checkout + https://evil.example/ -> rejected
export function authorityOk(name: string, schemaUrl: string): boolean {
  let u: URL;
  try {
    u = new URL(schemaUrl);
  } catch {
    return false;
  }
  if (u.protocol !== "https:" || u.username || u.password) return false;
  const host = u.hostname.toLowerCase().replace(/\.$/, "");
  if (host.startsWith("[") || /^[\d.]+$/.test(host) || !host.includes(".")) return false; // no IPs, two labels
  const prefix = host.split(".").reverse().join(".");
  return name === prefix || name.startsWith(prefix + "."); // the "." keeps label boundaries
}
