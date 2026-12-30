import { NextResponse } from "next/server";
import { requireAuthorizedUser } from "@/lib/auth-guard";
import { extractUrlMetadata } from "@/lib/metadata-extractor";

export async function POST(request: Request) {
  const auth = await requireAuthorizedUser();
  if (!auth.ok) return auth.response;

  let body: { url?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const url = String(body.url || "").trim();
  if (!url) {
    return NextResponse.json({ error: "URL is required." }, { status: 400 });
  }

  try {
    const metadata = await extractUrlMetadata(url);
    return NextResponse.json({ metadata });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to extract link metadata.";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
