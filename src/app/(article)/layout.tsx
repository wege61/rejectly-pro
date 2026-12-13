import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: {
    canonical: "https://rejectly.pro",
  },
};

/*
 * Guide articles live outside the marketing layout on purpose: that layout wraps pages in
 * Suspense, so a missing slug's notFound() came after the page had started streaming. That
 * answered 200 locally and 500 on Vercel. Here the 404 is decided before anything is sent.
 * The article draws its own bar and foot (components/r5).
 */
export default function ArticleLayout({ children }: { children: React.ReactNode }) {
  return <main>{children}</main>;
}
