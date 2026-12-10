import type { SupabaseClient, User } from "@supabase/supabase-js";

/*
 * Sign up asks only for an email and a password. The name is read from the first resume we see:
 * if the account has no name yet, the resume's contact name becomes it. Never overwrites a name.
 */
export async function nameFromResume(supabase: SupabaseClient, user: User, name: string | null | undefined) {
  const clean = (name || "").replace(/\s+/g, " ").trim();
  if (!clean || clean === "Resume" || clean.length > 100) return;
  if ((user.user_metadata?.name as string | undefined)?.trim()) return;
  await supabase.auth.updateUser({ data: { name: clean, full_name: clean } }).catch(() => {});
}
