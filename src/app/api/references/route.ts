import { NextResponse } from "next/server";
import { requireAuthorizedUser } from "@/lib/auth-guard";
import { localCreateReference, localListReferences } from "@/lib/local-store";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  MediaType,
  ReferenceCategory,
  SourceType,
  extractDomain,
  inferMediaTypeFromUrl,
} from "@/lib/types";

const VALID_CATEGORIES = new Set<ReferenceCategory>([
  "photo",
  "video",
  "motion",
  "graphic-design",
]);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") || "all";
  const boardId = searchParams.get("boardId") || "all";
  const tag = searchParams.get("tag") || "";
  const q = searchParams.get("q") || "";

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const items = await localListReferences({ category, boardId, tag, q });
    return NextResponse.json({ items });
  }

  const supabase = await createServerSupabaseClient();
  let query = supabase
    .from("references")
    .select("*")
    .order("created_at", { ascending: false });

  if (category && category !== "all") query = query.eq("category", category);
  if (boardId && boardId !== "all") query = query.eq("board_id", boardId);
  if (tag) query = query.contains("tags", [tag.toLowerCase()]);
  if (q.trim()) {
    const safe = q.trim().replace(/,/g, " ");
    query = query.or(
      `title.ilike.%${safe}%,notes.ilike.%${safe}%,source_domain.ilike.%${safe}%`
    );
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ items: data || [] });
}

export async function POST(request: Request) {
  const auth = await requireAuthorizedUser();
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const mediaUrl = String(body.media_url || "").trim();
  const title = String(body.title || "").trim() || "Untitled Reference";
  if (!mediaUrl) {
    return NextResponse.json(
      { error: "media_url is required." },
      { status: 400 }
    );
  }

  const rawCategory = String(body.category || "photo") as ReferenceCategory;
  const category: ReferenceCategory = VALID_CATEGORIES.has(rawCategory)
    ? rawCategory
    : "photo";

  const sourceUrl = body.source_url ? String(body.source_url).trim() : null;
  const sourceDomain =
    (body.source_domain ? String(body.source_domain).trim() : "") ||
    (sourceUrl ? extractDomain(sourceUrl) : extractDomain(mediaUrl));

  const mediaType = (body.media_type as MediaType) || inferMediaTypeFromUrl(mediaUrl);
  const sourceType = (body.source_type as SourceType) || "link";

  const tags = Array.isArray(body.tags)
    ? body.tags
        .map((t) => String(t).trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 20)
    : [];

  const payload = {
    title,
    category,
    media_type: mediaType,
    source_type: sourceType,
    media_url: mediaUrl,
    thumbnail_url: body.thumbnail_url ? String(body.thumbnail_url).trim() : null,
    source_url: sourceUrl,
    source_domain: sourceDomain,
    board_id: body.board_id ? String(body.board_id).trim() : null,
    tags,
    notes: String(body.notes || "").trim(),
    aspect_ratio:
      typeof body.aspect_ratio === "number" && body.aspect_ratio > 0
        ? body.aspect_ratio
        : null,
    file_name: body.file_name ? String(body.file_name).trim() : null,
    mime_type: body.mime_type ? String(body.mime_type).trim() : null,
  };

  if (auth.ctx.mode === "local") {
    const item = await localCreateReference(payload);
    return NextResponse.json({ item }, { status: 201 });
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("references")
    .insert({ ...payload, user_id: auth.ctx.userId })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ item: data }, { status: 201 });
}
