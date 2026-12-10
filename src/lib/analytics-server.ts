import { GA_MEASUREMENT_ID } from "@/lib/analytics";

// GA4 Measurement Protocol: events sent from the server (the Stripe webhook).
// Needs GA4_API_SECRET (GA4 → Admin → Data streams → Web → Measurement Protocol API secrets).
// Without it, or without the visitor's GA client id, nothing is sent.

const SESSION_COOKIE = `_ga_${GA_MEASUREMENT_ID.replace(/^G-/, "")}`;

/** `_ga` = "GA1.1.1234567890.1700000000" → client id "1234567890.1700000000". */
export function gaClientId(cookie?: string): string | undefined {
  if (!cookie) return undefined;
  const parts = cookie.split(".");
  return parts.length >= 4 ? parts.slice(-2).join(".") : undefined;
}

/**
 * Session id from the `_ga_<id>` cookie, so a server event joins the visit (and its
 * traffic source) it came from. Handles both formats:
 * "GS1.1.1700000000.3.1.…" and "GS2.1.s1700000000$o3$g1$t…".
 */
export function gaSessionId(cookie?: string): string | undefined {
  if (!cookie) return undefined;
  const gs2 = cookie.match(/(?:^|[.$])s(\d+)/);
  if (cookie.startsWith("GS2") && gs2) return gs2[1];
  const parts = cookie.split(".");
  return parts.length >= 3 && /^\d+$/.test(parts[2]) ? parts[2] : undefined;
}

/** The two GA cookies, read from a request's cookie store, as Stripe metadata. */
export function gaMetadata(get: (name: string) => string | undefined): Record<string, string> {
  const clientId = gaClientId(get("_ga"));
  const sessionId = gaSessionId(get(SESSION_COOKIE));
  return {
    ...(clientId ? { gaClientId: clientId } : {}),
    ...(sessionId ? { gaSessionId: sessionId } : {}),
  };
}

export async function sendServerEvent(
  clientId: string | undefined,
  name: string,
  params: Record<string, unknown>,
  sessionId?: string
) {
  const secret = process.env.GA4_API_SECRET;
  if (!secret || !clientId) return;
  try {
    await fetch(
      `https://www.google-analytics.com/mp/collect?measurement_id=${GA_MEASUREMENT_ID}&api_secret=${secret}`,
      {
        method: "POST",
        body: JSON.stringify({
          client_id: clientId,
          events: [
            {
              name,
              params: {
                ...params,
                ...(sessionId ? { session_id: sessionId } : {}),
                // Lets the event count toward the session it joins.
                engagement_time_msec: 1,
              },
            },
          ],
        }),
      }
    );
  } catch (err) {
    console.error(`GA4 ${name} event failed (non-blocking):`, err);
  }
}
