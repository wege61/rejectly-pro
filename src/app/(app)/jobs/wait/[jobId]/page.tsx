import { redirect } from "next/navigation";

/* Old links to a kept posting. */
export default async function Page({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  redirect(`/jobs/posting/${jobId}`);
}
