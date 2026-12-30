import { NextResponse } from "next/server";
import { requireAuthorizedUser } from "@/lib/auth-guard";
import {
  localBulkDeleteReferences,
  localBulkUpdateReferences,
} from "@/lib/local-store";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ReferenceCategory } from "@/lib/types";

const VALID_CATEGORIES = new Set<ReferenceCategory>([
  "photo",
  "video",
  "motion",
  "graphic-design",
]);

export async function PATCH(request: Request) {
  const auth = await requireAuthorizedUser();
  if (!auth.ok) return auth.response;

  let body: {
    ids?: unknown;
    board_id?: string | null;
    category?: string;
    add_tags?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const ids = Array.isArray(body.ids)
    ? body.ids.map((x) => String(x).trim()).filter(Boolean)
    : [];

  if (ids.length === 0) {
    return NextResponse.json({ error: "No item IDs provided." }, { status: 400 });
  }

  const hasBoard = "board_id" in body;
  const board_id = hasBoard ? body.board_id || null : undefined;
  const category =
    typeof body.category === "string" &&
    VALID_CATEGORIES.has(body.category as ReferenceCategory)
      ? (body.category as ReferenceCategory)
      : undefined;
  const add_tags = Array.isArray(body.add_tags)
    ? body.add_tags
        .map((t) => String(t).trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 10)
    : undefined;

  if (auth.ctx.mode === "local") {
    const patch: {
      board_id?: string | null;
      category?: ReferenceCategory;
      add_tags?: string[];
    } = {};
    if (hasBoard) patch.board_id = board_id;
    if (category) patch.category = category;
    if (add_tags && add_tags.length > 0) patch.add_tags = add_tags;
    const items = await localBulkUpdateReferences(ids, patch);
    return NextResponse.json({ items });
  }

  const supabase = await createServerSupabaseClient();
  const basePatch: Record<string, unknown> = {};
  if (hasBoard) basePatch.board_id = board_id;
  if (category) basePatch.category = category;

  if (Object.keys(basePatch).length > 0) {
    const { error } = await supabase
      .from("references")
      .update(basePatch)
      .in("id", ids)
      .eq("user_id", auth.ctx.userId);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  if (add_tags && add_tags.length > 0) {
    const { data: rows, error: fetchError } = await supabase
      .from("references")
      .select("id, tags")
      .in("id", ids)
      .eq("user_id", auth.ctx.userId);
    if (fetchError) {
      return NextResponse.json({ error: fetchError.message }, { status: 500 });
    }
    for (const row of rows || []) {
      const merged = Array.from(
        new Set([...(Array.isArray(row.tags) ? row.tags : []), ...add_tags])
      ).slice(0, 25);
      await supabase
        .from("references")
        .update({ tags: merged })
        .eq("id", row.id)
        .eq("user_id", auth.ctx.userId);
    }
  }

  const { data: updated, error: reloadError } = await supabase
    .from("references")
    .select("*")
    .in("id", ids)
    .eq("user_id", auth.ctx.userId);

  if (reloadError) {
    return NextResponse.json({ error: reloadError.message }, { status: 500 });
  }
  return NextResponse.json({ items: updated || [] });
}

export async function DELETE(request: Request) {
  const auth = await requireAuthorizedUser();
  if (!auth.ok) return auth.response;

  let body: { ids?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const ids = Array.isArray(body.ids)
    ? body.ids.map((x) => String(x).trim()).filter(Boolean)
    : [];

  if (ids.length === 0) {
    return NextResponse.json({ error: "No item IDs provided." }, { status: 400 });
  }

  if (auth.ctx.mode === "local") {
    const deletedCount = await localBulkDeleteReferences(ids);
    return NextResponse.json({ ok: true, deletedCount });
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("references")
    .delete()
    .in("id", ids)
    .eq("user_id", auth.ctx.userId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, deletedCount: ids.length });
}
