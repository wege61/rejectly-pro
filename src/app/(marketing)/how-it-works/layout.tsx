import type { Metadata } from "next";
import { BreadcrumbSchema } from "@/components/seo/StructuredData";

export const metadata: Metadata = {
  title: { absolute: "How Rejectly Works: 19 ATS Checks on One Page" },
  description: "Every check our free ATS scan runs, drawn on one resume with the points it is worth; how job matching quotes the posting and your resume; and which parts are code and which are AI.",
  keywords: [
    "how ATS reads a resume",
    "how ATS optimization works",
    "resume checker guide",
    "AI resume analyzer steps",
    "resume optimization process",
    "ATS checker tutorial",
    "resume analysis workflow",
    "AI resume improvement guide",
    "how to optimize resume",
    "resume analysis explained",
  ],
  openGraph: {
    title: "How Rejectly Works: 19 ATS Checks on One Page",
    description: "Every check our free ATS scan runs, drawn on one resume with the points it is worth; how job matching quotes the posting and your resume; and which parts are code and which are AI.",
    url: "https://rejectly.pro/how-it-works",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Rejectly.pro - How It Works",
      },
    ],
  },
  alternates: {
    canonical: "https://rejectly.pro/how-it-works",
  },
  twitter: {
    card: "summary_large_image",
    site: "@rejectlypro",
    creator: "@rejectlypro",
    title: "How Rejectly Works: 19 ATS Checks on One Page",
    description: "Every check our free ATS scan runs, drawn on one resume with the points it is worth; how job matching quotes the posting and your resume; and which parts are code and which are AI.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function HowItWorksLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: "Home", url: "https://rejectly.pro" },
          { name: "How It Works", url: "https://rejectly.pro/how-it-works" },
        ]}
      />
      {children}
    </>
  );
}
