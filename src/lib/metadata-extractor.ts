import * as cheerio from "cheerio";
import { execFile } from "child_process";
import { promisify } from "util";
import { promises as fs } from "fs";
import path from "path";
import {
  ExtractedMetadata,
  ReferenceCategory,
  extractDomain,
  inferMediaTypeFromUrl,
} from "./types";

const execFileAsync = promisify(execFile);

async function tryExtractInstagramWithYtDlp(
  normalizedUrl: string,
  domain: string
): Promise<ExtractedMetadata | null> {
  if (!/(^|\.)instagram\.com$/i.test(domain)) return null;

  try {
    const { stdout } = await execFileAsync(
      "yt-dlp",
      ["--dump-json", "--no-download", normalizedUrl],
      { timeout: 15000, maxBuffer: 8 * 1024 * 1024 }
    );
    const info = JSON.parse(stdout) as {
      id?: string;
      title?: string;
      thumbnail?: string;
      ext?: string;
      url?: string;
      formats?: Array<{ url?: string; ext?: string; height?: number }>;
    };

    const idSlug = (info.id || `ig-${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, "");
    const title = (info.title || "Instagram Video").trim().slice(0, 110);
    const fileName = `ig-${idSlug}.mp4`;
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    const targetPath = path.join(uploadsDir, fileName);

    // Cache locally on disk in Local Preview Mode so fbcdn URLs never expire or hit CORS!
    const isLocalMode =
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (isLocalMode) {
      await fs.mkdir(uploadsDir, { recursive: true });
      await execFileAsync(
        "yt-dlp",
        [
          "-f",
          "best[ext=mp4]/bestvideo[ext=mp4]+bestaudio/best",
          "--merge-output-format",
          "mp4",
          "-o",
          targetPath,
          normalizedUrl,
        ],
        { timeout: 30000 }
      );
      return {
        title,
        media_url: `/uploads/${fileName}`,
        thumbnail_url: null,
        media_type: "video",
        suggested_category: "video",
        source_url: normalizedUrl,
        source_domain: domain,
        mime_type: "video/mp4",
      };
    }

    const bestMp4 =
      info.url ||
      (info.formats || [])
        .filter((f) => f.ext === "mp4" && f.url)
        .sort((a, b) => (b.height || 0) - (a.height || 0))[0]?.url;

    if (!bestMp4 && !info.thumbnail) return null;

    return {
      title,
      media_url: bestMp4 || info.thumbnail || normalizedUrl,
      thumbnail_url: info.thumbnail || null,
      media_type: bestMp4 ? "video" : "image",
      suggested_category: bestMp4 ? "video" : "photo",
      source_url: normalizedUrl,
      source_domain: domain,
      mime_type: bestMp4 ? "video/mp4" : null,
    };
  } catch {
    return null;
  }
}

const PRIVATE_IP_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^169\.254\./,
  /^0\./,
  /^\[?::1\]?$/,
];

export function validateExternalUrl(rawUrl: string): URL {
  const parsed = new URL(rawUrl.trim());
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http and https URLs are supported.");
  }
  const hostname = parsed.hostname;
  if (PRIVATE_IP_PATTERNS.some((re) => re.test(hostname))) {
    throw new Error("Private or local network URLs are not allowed.");
  }
  return parsed;
}

function resolveAbsolute(candidate: string | undefined | null, base: string): string | null {
  if (!candidate) return null;
  const trimmed = candidate.trim();
  if (!trimmed || trimmed.startsWith("data:")) return null;
  try {
    return new URL(trimmed, base).toString();
  } catch {
    return null;
  }
}

function filenameTitle(url: URL): string {
  const seg = url.pathname.split("/").filter(Boolean).pop() || url.hostname;
  return decodeURIComponent(seg)
    .replace(/\.[a-z0-9]{2,5}$/i, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 90);
}

function suggestCategory(
  mediaType: "image" | "video" | "gif",
  domain: string,
  title: string
): ReferenceCategory {
  const combined = `${domain} ${title}`.toLowerCase();
  if (mediaType === "video") {
    if (/(motion|kinetic|after effects|reel|animation|loop|3d)/.test(combined)) {
      return "motion";
    }
    return "video";
  }
  if (mediaType === "gif") return "motion";
  if (/(behance|dribbble|poster|cartaz|flyer|typo|typography|brand|graphic|layout|editorial|ui|logo|design|template|mockup|deck|slide|magazine|cover|print|packaging)/.test(combined)) {
    return "graphic-design";
  }
  return "photo";
}

export async function extractUrlMetadata(rawUrl: string): Promise<ExtractedMetadata> {
  const parsed = validateExternalUrl(rawUrl);
  const normalizedUrl = parsed.toString();
  const domain = extractDomain(normalizedUrl);

  // Special handling for Instagram Reels/Posts via yt-dlp when available
  const igMeta = await tryExtractInstagramWithYtDlp(normalizedUrl, domain);
  if (igMeta) return igMeta;

  // Quick direct check by extension
  const pathLower = parsed.pathname.toLowerCase();
  if (/\.(jpe?g|png|webp|avif|gif|svg|mp4|webm|mov|m4v)$/.test(pathLower)) {
    const mediaType = inferMediaTypeFromUrl(normalizedUrl);
    const title = filenameTitle(parsed) || "Untitled Reference";
    return {
      title,
      media_url: normalizedUrl,
      thumbnail_url: mediaType === "video" ? null : normalizedUrl,
      media_type: mediaType,
      suggested_category: suggestCategory(mediaType, domain, title),
      source_url: normalizedUrl,
      source_domain: domain,
      mime_type: null,
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);

  let response: Response;
  try {
    response = await fetch(normalizedUrl, {
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept:
          "text/html,application/xhtml+xml,image/*,video/*;q=0.9,*/*;q=0.8",
      },
    });
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    throw new Error(`Remote server responded with status ${response.status}.`);
  }

  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  const finalUrl = response.url || normalizedUrl;

  if (contentType.startsWith("image/") || contentType.startsWith("video/")) {
    const mediaType = inferMediaTypeFromUrl(finalUrl, contentType);
    const title = filenameTitle(new URL(finalUrl)) || "Untitled Reference";
    return {
      title,
      media_url: finalUrl,
      thumbnail_url: mediaType === "video" ? null : finalUrl,
      media_type: mediaType,
      suggested_category: suggestCategory(mediaType, domain, title),
      source_url: normalizedUrl,
      source_domain: extractDomain(finalUrl),
      mime_type: contentType.split(";")[0] || null,
    };
  }

  const html = await response.text();
  const $ = cheerio.load(html);

  const ogTitle =
    $('meta[property="og:title"]').attr("content") ||
    $('meta[name="twitter:title"]').attr("content") ||
    $("title").first().text() ||
    "";

  const ogVideo =
    $('meta[property="og:video:secure_url"]').attr("content") ||
    $('meta[property="og:video:url"]').attr("content") ||
    $('meta[property="og:video"]').attr("content") ||
    $("video source[src]").first().attr("src") ||
    $("video[src]").first().attr("src");

  const ogImage =
    $('meta[property="og:image:secure_url"]').attr("content") ||
    $('meta[property="og:image"]').attr("content") ||
    $('meta[name="twitter:image"]').attr("content") ||
    $('meta[name="twitter:image:src"]').attr("content") ||
    $('link[rel="image_src"]').attr("href");

  const videoCandidate = resolveAbsolute(ogVideo, finalUrl);
  const imageCandidate = resolveAbsolute(ogImage, finalUrl);

  // Special handling for Pinterest embedded MP4 videos (stored in JSON scripts, not og:video)
  let pinterestVideo: string | null = null;
  if (/(^|\.)pinterest\./i.test(domain) || /(^|\.)pin\.it$/i.test(domain)) {
    const mp4Matches = Array.from(
      new Set(
        html.match(/https:\/\/v1?\.pinimg\.com\/videos\/[^"'\s\\<>]+?\.mp4/g) ||
          []
      )
    );
    if (mp4Matches.length > 0) {
      const rankVideo = (u: string) => {
        let score = 0;
        if (u.includes("/expMp4/") || u.includes("/720p/")) score += 40;
        if (u.includes("_720w.mp4")) score += 30;
        else if (u.includes("_540w.mp4")) score += 20;
        else if (u.includes("_360w.mp4")) score += 10;
        if (u.includes("control")) score += 5;
        if (u.includes("av1Mp4")) score -= 3; // prefer H.264 if present
        return score;
      };
      mp4Matches.sort((a, b) => rankVideo(b) - rankVideo(a));
      pinterestVideo = mp4Matches[0];
    }
  }

  // Fallback to first substantial content image if no OG image
  let fallbackImg: string | null = null;
  if (!imageCandidate) {
    $("img[src]").each((_, el) => {
      if (fallbackImg) return;
      const src = resolveAbsolute($(el).attr("src"), finalUrl);
      if (!src) return;
      if (/(avatar|icon|logo|sprite|pixel|1x1|badge)/i.test(src)) return;
      fallbackImg = src;
    });
  }

  const isDirectPlayableVideo =
    (videoCandidate && /\.(mp4|webm|mov|m4v)(\?|$)/i.test(videoCandidate)) ||
    Boolean(pinterestVideo);

  const mediaUrl =
    pinterestVideo ||
    (videoCandidate && /\.(mp4|webm|mov|m4v)(\?|$)/i.test(videoCandidate)
      ? videoCandidate
      : null) ||
    imageCandidate ||
    fallbackImg ||
    finalUrl;

  const thumbnailUrl = imageCandidate || fallbackImg || null;
  const mediaType = isDirectPlayableVideo
    ? "video"
    : inferMediaTypeFromUrl(mediaUrl);

  const cleanTitle =
    ogTitle
      .replace(/\s*\|\s*[^|]+$/, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 110) ||
    filenameTitle(new URL(finalUrl)) ||
    domain;

  return {
    title: cleanTitle,
    media_url: mediaUrl,
    thumbnail_url: thumbnailUrl,
    media_type: mediaType,
    suggested_category: suggestCategory(mediaType, domain, cleanTitle),
    source_url: normalizedUrl,
    source_domain: extractDomain(finalUrl),
    mime_type: null,
  };
}
