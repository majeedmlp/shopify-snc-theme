const FIRST_FORWARDED_FOR_VALUE_INDEX = 0;
// Local development and single-server deployments often have no forwarding
// header. Fall back to loopback so the private client can still be created.
const FALLBACK_BUYER_IP = "127.0.0.1";

// Resolve the buyer IP from trusted request headers. Adjust the header used
// here to match the deployment platform (Oxygen: oxygen-buyer-ip,
// Cloudflare: CF-Connecting-IP, Vercel/most proxies: x-forwarded-for).
export function getBuyerIp(headers: Headers): string {
  const forwardedFor = headers.get("x-forwarded-for");
  const first = forwardedFor?.split(",")[FIRST_FORWARDED_FOR_VALUE_INDEX]?.trim();
  return first || headers.get("x-real-ip")?.trim() || FALLBACK_BUYER_IP;
}
