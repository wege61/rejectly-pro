// GA4 events sent from the browser. Every call is a no-op when gtag isn't loaded
// (ad blockers, server render), so callers never need to guard.
//
// Funnel, in order: scan_started → scan_completed → sign_up → begin_checkout → purchase.
// `purchase` is sent from the Stripe webhook (lib/analytics-server.ts), not from here,
// so it is counted once even if the buyer closes the tab before returning.

export const GA_MEASUREMENT_ID = "G-8P38Q6H1DG";

type Params = Record<string, string | number | boolean | undefined>;

export function track(event: string, params: Params = {}) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  // Beacon transport survives a full-page redirect (e.g. to Stripe Checkout).
  window.gtag("event", event, { ...params, transport_type: "beacon" });
}
