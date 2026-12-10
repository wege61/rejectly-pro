import { KeptJob } from "@/components/desk/KeptJob";

export default async function Page({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  return <KeptJob jobId={jobId} />;
}
