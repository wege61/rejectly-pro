import { PRICING } from "@/lib/constants";
import { track } from "@/lib/analytics";

export type PlanId = "single" | "starter" | "pro";

/**
 * Sends the visitor straight to Stripe Checkout for one plan and brings them back to
 * `returnPath` (default: the page they are on) with `?payment=success|cancelled`.
 * Throws with a readable message when the session can't be created.
 */
export async function startCheckout(planId: PlanId, returnPath?: string): Promise<void> {
  const plan = Object.values(PRICING).find((p) => p.id === planId);
  if (!plan) throw new Error("That plan doesn't exist.");

  const mode = plan.type === "subscription" ? "subscription" : "payment";
  const back = new URL(returnPath ?? window.location.pathname, window.location.origin);
  const withStatus = (status: string) => {
    const url = new URL(back);
    url.searchParams.set("payment", status);
    return url.toString();
  };

  track("begin_checkout", { price_id: plan.priceId, mode, plan: plan.id, value: plan.price, currency: "USD" });

  const response = await fetch("/api/stripe/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      priceId: plan.priceId,
      mode,
      successUrl: withStatus("success"),
      cancelUrl: withStatus("cancelled"),
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.url) {
    throw new Error(data.error || "We couldn't open checkout. Please try again.");
  }
  window.location.href = data.url;
}
