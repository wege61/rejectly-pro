import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RolePage } from "@/components/resume-role/RolePage";
import { ROLE_SLUGS, getRoleExample } from "@/lib/roleExamples";
import { STORIES } from "@/lib/roleExamples/stories";
import { storyScores } from "@/lib/roleExamples/stories/score";

const BASE_URL = "https://rejectly.pro";

// Only the known slugs are ever rendered; anything else 404s at the route level.
export const dynamicParams = false;

export function generateStaticParams() {
  return ROLE_SLUGS.map((role) => ({ role }));
}

export async function generateMetadata({ params }: { params: Promise<{ role: string }> }): Promise<Metadata> {
  const { role: slug } = await params;
  const example = getRoleExample(slug);
  if (!example) return {};
  const url = `${BASE_URL}/resume/${slug}`;
  return {
    title: { absolute: `${example.metaTitle} | Rejectly.pro` },
    description: example.metaDescription,
    alternates: { canonical: url },
    openGraph: { type: "article", url, title: example.metaTitle, description: example.metaDescription, siteName: "Rejectly.pro" },
    twitter: { card: "summary_large_image", title: example.metaTitle, description: example.metaDescription },
  };
}

export default async function RoleResumePage({ params }: { params: Promise<{ role: string }> }) {
  const { role: slug } = await params;
  const example = getRoleExample(slug);
  if (!example) notFound();

  const story = STORIES[slug];
  if (!story) notFound();
  const menu = ROLE_SLUGS.filter((s) => STORIES[s]).map((s) => ({ slug: s, label: STORIES[s].role }));
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: BASE_URL },
      { "@type": "ListItem", position: 2, name: example.metaTitle.split(":")[0], item: `${BASE_URL}/resume/${slug}` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <RolePage slug={slug} example={example} story={story} scores={storyScores(story)} menu={menu} />
    </>
  );
}
