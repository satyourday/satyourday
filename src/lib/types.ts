export type ReferenceCategory = "photo" | "video" | "motion" | "graphic-design";
export type MediaType = "image" | "video" | "gif";
export type SourceType = "link" | "upload" | "seed";

export interface Board {
  id: string;
  name: string;
  slug: string;
  description: string;
  created_at: string;
}

export interface VaultReference {
  id: string;
  title: string;
  category: ReferenceCategory;
  media_type: MediaType;
  source_type: SourceType;
  media_url: string;
  thumbnail_url: string | null;
  source_url: string | null;
  source_domain: string | null;
  board_id: string | null;
  tags: string[];
  notes: string;
  aspect_ratio: number | null;
  file_name: string | null;
  mime_type: string | null;
  created_at: string;
}

export interface ExtractedMetadata {
  title: string;
  media_url: string;
  thumbnail_url: string | null;
  media_type: MediaType;
  suggested_category: ReferenceCategory;
  source_url: string;
  source_domain: string;
  mime_type: string | null;
}

export type PortfolioCategory =
  | "visual-direction"
  | "motion-video"
  | "graphic-design";

export interface PortfolioItem {
  id: string;
  title: string;
  category: PortfolioCategory;
  media_type: MediaType;
  media_url: string;
  thumbnail_url: string | null;
  source_url: string | null;
  notes: string;
  created_at: string;
}

export const PORTFOLIO_CATEGORY_LABELS: Record<PortfolioCategory | "all", string> = {
  all: "All",
  "visual-direction": "Visual Direction",
  "motion-video": "Motion & Video",
  "graphic-design": "Graphic Design",
};

export interface AuthState {
  mode: "local" | "supabase";
  authenticated: boolean;
  canEdit: boolean;
  email: string | null;
  allowedEmail: string | null;
}

export const CATEGORY_LABELS: Record<ReferenceCategory | "all", string> = {
  all: "All",
  photo: "Photo",
  video: "Video",
  motion: "Motion",
  "graphic-design": "Graphic Design",
};

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function extractDomain(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return parsed.hostname.replace(/^www\./, "");
  } catch {
    return "local";
  }
}

export function inferMediaTypeFromUrl(url: string, mime?: string | null): MediaType {
  if (mime) {
    if (mime.startsWith("video/")) return "video";
    if (mime === "image/gif") return "gif";
  }
  const clean = url.split("?")[0].split("#")[0].toLowerCase();
  if (/\.(mp4|webm|mov|m4v|ogv)$/.test(clean)) return "video";
  if (/\.gif$/.test(clean)) return "gif";
  return "image";
}
