'use client';

/* Each auth page draws its own frame (components/r5/auth/AuthDesk), so the layout adds nothing. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
