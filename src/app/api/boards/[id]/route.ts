import { NextResponse } from "next/server";
import { requireAuthorizedUser } from "@/lib/auth-guard";
import { localDeleteBoard } from "@/lib/local-store";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthorizedUser();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;

  if (auth.ctx.mode === "local") {
    await localDeleteBoard(id);
    return NextResponse.json({ ok: true });
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("boards")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.ctx.userId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
