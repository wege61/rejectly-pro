'use client';

/* Each auth page draws its own frame (components/desk/AuthDesk), so the layout adds nothing. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
