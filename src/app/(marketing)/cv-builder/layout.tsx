import { Metadata } from "next";

const TITLE = "Free Resume Builder: PDF with No Account, No Watermark";
const DESCRIPTION =
  "Write a one-page, one-column resume an ATS can read. Type over the example, or drop in your old resume to fill the page. An ATS check marks every line it would trip on. The PDF is free: no account, no watermark.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "resume builder",
    "free resume builder",
    "ats friendly resume builder",
    "cv builder",
    "student resume builder",
    "new grad resume",
    "resume pdf",
  ],
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    url: "https://rejectly.pro/cv-builder",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Rejectly resume builder" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/og-image.png"],
  },
  alternates: {
    canonical: "https://rejectly.pro/cv-builder",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Rejectly Resume Builder",
  url: "https://rejectly.pro/cv-builder",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Any",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  description: DESCRIPTION,
  featureList: [
    "One-column layout with standard section headings",
    "Always fits one page",
    "Import an existing PDF or Word resume",
    "Line-by-line notes on what an ATS would trip on",
    "Free PDF download with no account and no watermark",
  ],
};

export default function CVBuilderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {children}
    </>
  );
}
