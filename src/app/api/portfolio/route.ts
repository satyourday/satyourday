import { NextResponse } from "next/server";
import { requireAuthorizedUser } from "@/lib/auth-guard";
import { localCreatePortfolio, localListPortfolio } from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  MediaType,
  PortfolioCategory,
  inferMediaTypeFromUrl,
} from "@/lib/types";

const VALID_CATEGORIES = new Set<PortfolioCategory>([
  "visual-direction",
  "motion-video",
  "graphic-design",
]);

export async function GET() {
  if (!isSupabaseConfigured()) {
    const items = await localListPortfolio();
    return NextResponse.json({ items });
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("portfolio")
    .select("*")
    .order("created_at", { ascending: false });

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
  const title = String(body.title || "").trim() || "Untitled Work";
  if (!mediaUrl) {
    return NextResponse.json(
      { error: "media_url is required." },
      { status: 400 }
    );
  }

  const rawCategory = String(body.category || "motion-video") as PortfolioCategory;
  const category: PortfolioCategory = VALID_CATEGORIES.has(rawCategory)
    ? rawCategory
    : "motion-video";

  const mediaType =
    (body.media_type as MediaType) || inferMediaTypeFromUrl(mediaUrl);

  const payload = {
    title,
    category,
    media_type: mediaType,
    media_url: mediaUrl,
    thumbnail_url: body.thumbnail_url ? String(body.thumbnail_url).trim() : null,
    source_url: body.source_url ? String(body.source_url).trim() : null,
    notes: String(body.notes || "").trim(),
  };

  if (auth.ctx.mode === "local") {
    const item = await localCreatePortfolio(payload);
    return NextResponse.json({ item }, { status: 201 });
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("portfolio")
    .insert({ ...payload, user_id: auth.ctx.userId })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ item: data }, { status: 201 });
}
