import { NextResponse } from "next/server";
import { requireAuthorizedUser } from "@/lib/auth-guard";
import { localDeleteReference, localUpdateReference } from "@/lib/local-store";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ReferenceCategory } from "@/lib/types";

const VALID_CATEGORIES = new Set<ReferenceCategory>([
  "photo",
  "video",
  "motion",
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
  if (typeof body.category === "string" && VALID_CATEGORIES.has(body.category as ReferenceCategory)) {
    patch.category = body.category;
  }
  if (body.board_id === null || typeof body.board_id === "string") {
    patch.board_id = body.board_id || null;
  }
  if (Array.isArray(body.tags)) {
    patch.tags = body.tags
      .map((t) => String(t).trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 20);
  }
  if (typeof body.notes === "string") patch.notes = body.notes.trim();
  if (typeof body.media_url === "string" && body.media_url.trim()) {
    patch.media_url = body.media_url.trim();
  }
  if (body.thumbnail_url === null || typeof body.thumbnail_url === "string") {
    patch.thumbnail_url = body.thumbnail_url ? body.thumbnail_url.trim() : null;
  }
  if (
    body.media_type === "image" ||
    body.media_type === "video" ||
    body.media_type === "gif"
  ) {
    patch.media_type = body.media_type;
  }
  if (typeof body.source_domain === "string" && body.source_domain.trim()) {
    patch.source_domain = body.source_domain.trim();
  }

  if (auth.ctx.mode === "local") {
    const updated = await localUpdateReference(id, patch);
    if (!updated) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ item: updated });
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("references")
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
    const deleted = await localDeleteReference(id);
    if (!deleted) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("references")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.ctx.userId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
