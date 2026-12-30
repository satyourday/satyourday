import { NextResponse } from "next/server";
import { requireAuthorizedUser } from "@/lib/auth-guard";
import { localCreateBoard, localListBoards } from "@/lib/local-store";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/types";

export async function GET() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const boards = await localListBoards();
    return NextResponse.json({ boards });
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("boards")
    .select("*")
    .order("name", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ boards: data || [] });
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

  const name = String(body.name || "").trim();
  if (!name) {
    return NextResponse.json({ error: "Board name is required." }, { status: 400 });
  }
  const description = String(body.description || "").trim();

  if (auth.ctx.mode === "local") {
    const board = await localCreateBoard({ name, description });
    return NextResponse.json({ board }, { status: 201 });
  }

  const supabase = await createServerSupabaseClient();
  const slug = `${slugify(name) || "board"}-${Date.now().toString(36).slice(-4)}`;
  const { data, error } = await supabase
    .from("boards")
    .insert({
      name,
      slug,
      description,
      user_id: auth.ctx.userId,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ board: data }, { status: 201 });
}
