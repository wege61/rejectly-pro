import { JobPage } from "@/components/desk/JobPage";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ p?: string }> }) {
  const { id } = await params;
  const { p } = await searchParams;
  return <JobPage id={id} initial={p} />;
}
