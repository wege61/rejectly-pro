import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getOrBuildAsks } from "@/lib/match/asks";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  try {
    const asks = await getOrBuildAsks(supabase, user.id, id);
    if (!asks) return NextResponse.json({ error: "Report not found" }, { status: 404 });
    return NextResponse.json({ asks });
  } catch (error) {
    console.error("Asks error:", error);
    return NextResponse.json({ error: "We couldn't read this posting. Try again." }, { status: 500 });
  }
}
