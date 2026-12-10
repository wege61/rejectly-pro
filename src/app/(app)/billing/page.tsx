import { redirect } from "next/navigation";

/* Settings and billing are one page now: the account. Old links (and Stripe's return) keep their query. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(await searchParams)) for (const x of [v].flat()) if (x != null) q.append(k, x);
  redirect(`/account${q.size ? `?${q}` : ""}`);
}
