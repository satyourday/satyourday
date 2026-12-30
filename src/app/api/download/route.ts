import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { validateExternalUrl } from "@/lib/metadata-extractor";
import { slugify } from "@/lib/types";

function extensionFromMime(mime: string | null): string {
  if (!mime) return "";
  const clean = mime.split(";")[0].trim().toLowerCase();
  const map: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "image/avif": ".avif",
    "image/svg+xml": ".svg",
    "video/mp4": ".mp4",
    "video/webm": ".webm",
    "video/quicktime": ".mov",
  };
  return map[clean] || "";
}

function buildSafeFilename(rawName: string | null, fallbackUrl: string, mime: string | null): string {
  const extFromUrl = fallbackUrl.split("?")[0].match(/\.(jpe?g|png|webp|gif|avif|svg|mp4|webm|mov)$/i)?.[0] || "";
  const ext = extFromUrl.toLowerCase() || extensionFromMime(mime) || ".bin";
  const base = slugify((rawName || "").replace(/\.[a-z0-9]{2,5}$/i, "")) || "vault-reference";
  return `${base}${ext}`;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const targetUrl = (searchParams.get("url") || "").trim();
  const nameParam = searchParams.get("name");

  if (!targetUrl) {
    return NextResponse.json({ error: "Missing url parameter." }, { status: 400 });
  }

  // Serve local /seed or /uploads files directly
  if (targetUrl.startsWith("/seed/") || targetUrl.startsWith("/uploads/")) {
    const publicDir = path.join(process.cwd(), "public");
    const resolved = path.resolve(publicDir, targetUrl.replace(/^\/+/, ""));
    if (!resolved.startsWith(publicDir)) {
      return NextResponse.json({ error: "Invalid file path." }, { status: 400 });
    }
    try {
      const data = await fs.readFile(resolved);
      const ext = path.extname(resolved).toLowerCase();
      const mimeMap: Record<string, string> = {
        ".mp4": "video/mp4",
        ".webm": "video/webm",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".webp": "image/webp",
        ".gif": "image/gif",
      };
      const contentType = mimeMap[ext] || "application/octet-stream";
      const fileName = buildSafeFilename(nameParam || path.basename(resolved), resolved, contentType);
      return new NextResponse(new Uint8Array(data), {
        headers: {
          "Content-Type": contentType,
          "Content-Disposition": `attachment; filename="${fileName}"`,
          "Cache-Control": "no-store",
        },
      });
    } catch {
      return NextResponse.json({ error: "Local file not found." }, { status: 404 });
    }
  }

  // Proxy remote hotlink URLs to bypass browser CORS restrictions
  let parsed: URL;
  try {
    parsed = validateExternalUrl(targetUrl);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid URL." },
      { status: 400 }
    );
  }

  try {
    const remote = await fetch(parsed.toString(), {
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Referer: `${parsed.origin}/`,
      },
    });

    if (!remote.ok) {
      return NextResponse.json(
        { error: `Failed to fetch media (status ${remote.status}).` },
        { status: 502 }
      );
    }

    const contentType = remote.headers.get("content-type") || "application/octet-stream";
    const fileName = buildSafeFilename(nameParam, remote.url || parsed.toString(), contentType);

    return new NextResponse(remote.body, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to download file from remote server." },
      { status: 502 }
    );
  }
}
