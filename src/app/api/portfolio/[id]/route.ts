import { NextResponse } from "next/server";
import { requireAuthorizedUser } from "@/lib/auth-guard";
import { localDeletePortfolio, localUpdatePortfolio } from "@/lib/local-store";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PortfolioCategory } from "@/lib/types";

const VALID_CATEGORIES = new Set<PortfolioCategory>([
  "visual-direction",
  "motion-video",
  "graphic-design",
]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthorizedUser();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const patch: Record<string, unknown> = {};
  if (typeof body.title === "string") patch.title = body.title.trim();
  if (
    typeof body.category === "string" &&
    VALID_CATEGORIES.has(body.category as PortfolioCategory)
  ) {
    patch.category = body.category;
  }
  if (typeof body.notes === "string") patch.notes = body.notes.trim();

  if (auth.ctx.mode === "local") {
    const updated = await localUpdatePortfolio(id, patch);
    if (!updated) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ item: updated });
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("portfolio")
    .update(patch)
    .eq("id", id)
    .eq("user_id", auth.ctx.userId)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ item: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthorizedUser();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;

  if (auth.ctx.mode === "local") {
    const deleted = await localDeletePortfolio(id);
    if (!deleted) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("portfolio")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.ctx.userId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
