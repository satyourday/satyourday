import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import { requireAuthorizedUser } from "@/lib/auth-guard";
import { getStorageBucket } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { inferMediaTypeFromUrl, slugify } from "@/lib/types";

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB

export async function POST(request: Request) {
  const auth = await requireAuthorizedUser();
  if (!auth.ok) return auth.response;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "File is required." }, { status: 400 });
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: "File exceeds 50 MB limit." },
      { status: 413 }
    );
  }

  const originalName = file.name || "reference";
  const extMatch = originalName.match(/\.([a-zA-Z0-9]{2,5})$/);
  const ext = extMatch ? extMatch[1].toLowerCase() : "bin";
  const baseName = slugify(originalName.replace(/\.[^.]+$/, "")) || "reference";
  const storedName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${baseName}.${ext}`;

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const mimeType = file.type || "application/octet-stream";
  const mediaType = inferMediaTypeFromUrl(storedName, mimeType);

  if (auth.ctx.mode === "local") {
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadsDir, { recursive: true });
    await fs.writeFile(path.join(uploadsDir, storedName), buffer);

    return NextResponse.json({
      media_url: `/uploads/${storedName}`,
      thumbnail_url: mediaType === "video" ? null : `/uploads/${storedName}`,
      media_type: mediaType,
      file_name: originalName,
      mime_type: mimeType,
    });
  }

  const supabase = await createServerSupabaseClient();
  const bucket = getStorageBucket();
  const storagePath = `${auth.ctx.userId}/${storedName}`;

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(storagePath, buffer, {
      contentType: mimeType,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(bucket).getPublicUrl(storagePath);

  return NextResponse.json({
    media_url: publicUrl,
    thumbnail_url: mediaType === "video" ? null : publicUrl,
    media_type: mediaType,
    file_name: originalName,
    mime_type: mimeType,
  });
}
