/**
 * Next.js server instrumentation hook.
 * Prefers IPv4 DNS resolution in Node.js to avoid 10s `undici` IPv6
 * connect timeouts (`UND_ERR_CONNECT_TIMEOUT`) on dual-stack hosts with
 * broken IPv6 egress when calling Supabase.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const dns = await import("node:dns");
    dns.setDefaultResultOrder("ipv4first");
  }
}
