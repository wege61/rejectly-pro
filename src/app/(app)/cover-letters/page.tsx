import { Letters } from "@/components/desk/Letters";

export default async function Page({ searchParams }: { searchParams: Promise<{ r?: string }> }) {
  const { r } = await searchParams;
  return <Letters initial={r} />;
}
