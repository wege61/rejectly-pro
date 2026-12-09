import { WaitPage } from "@/components/desk/WaitPage";

export default async function Page({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  return <WaitPage jobId={jobId} />;
}
