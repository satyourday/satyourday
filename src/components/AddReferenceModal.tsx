"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  X,
  Link2,
  Upload,
  Loader2,
  Sparkles,
  Check,
  AlertCircle,
} from "lucide-react";
import {
  Board,
  ExtractedMetadata,
  MediaType,
  ReferenceCategory,
  VaultReference,
  extractDomain,
  inferMediaTypeFromUrl,
} from "@/lib/types";

interface AddReferenceModalProps {
  open: boolean;
  boards: Board[];
  existingItems?: VaultReference[];
  initialUrl?: string;
  initialFile?: File | null;
  onClose: () => void;
  onCreated: (item: VaultReference) => void;
  onOpenExisting?: (item: VaultReference) => void;
  onNotify: (msg: string) => void;
}

function normalizeUrlForCompare(raw?: string | null): string {
  if (!raw) return "";
  try {
    const parsed = new URL(raw.trim());
    parsed.hash = "";
    // Remove common tracking params
    for (const key of Array.from(parsed.searchParams.keys())) {
      if (/^(utm_|fbclid|gclid|ref|source)/i.test(key)) {
        parsed.searchParams.delete(key);
      }
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, "");
    return `${parsed.hostname.replace(/^www\./, "").toLowerCase()}${cleanPath}${parsed.search}`;
  } catch {
    return raw.trim().toLowerCase().replace(/\/+$/, "");
  }
}

export function AddReferenceModal({
  open,
  boards,
  existingItems = [],
  initialUrl,
  initialFile,
  onClose,
  onCreated,
  onOpenExisting,
  onNotify,
}: AddReferenceModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<"link" | "upload">("link");
  const [urlInput, setUrlInput] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);

  const [mediaUrl, setMediaUrl] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<MediaType>("image");
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [sourceDomain, setSourceDomain] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ReferenceCategory>("graphic-design");
  const [boardId, setBoardId] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [notes, setNotes] = useState("");

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const duplicateItem = useMemo(() => {
    if (tab !== "link") return null;
    const candidate = normalizeUrlForCompare(urlInput || sourceUrl);
    if (!candidate) return null;
    return (
      existingItems.find(
        (item) =>
          (item.source_url &&
            normalizeUrlForCompare(item.source_url) === candidate) ||
          normalizeUrlForCompare(item.media_url) === candidate
      ) || null
    );
  }, [tab, urlInput, sourceUrl, existingItems]);

  const resetForm = () => {
    setUrlInput("");
    setExtractError(null);
    setMediaUrl("");
    setThumbnailUrl(null);
    setMediaType("image");
    setSourceUrl(null);
    setSourceDomain("");
    setFileName(null);
    setMimeType(null);
    setTitle("");
    setCategory("graphic-design");
    setBoardId("");
    setTagsInput("");
    setNotes("");
  };

  useEffect(() => {
    if (!open) return;
    resetForm();
    if (initialFile) {
      setTab("upload");
      void handleFileUpload(initialFile);
    } else if (initialUrl) {
      setTab("link");
      setUrlInput(initialUrl);
      void runExtract(initialUrl);
    } else {
      setTab("link");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialUrl, initialFile]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const runExtract = async (target: string) => {
    const clean = target.trim();
    if (!clean) return;
    setExtracting(true);
    setExtractError(null);
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: clean }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not extract preview.");

      const meta = data.metadata as ExtractedMetadata;
      setTitle(meta.title);
      setMediaUrl(meta.media_url);
      setThumbnailUrl(meta.thumbnail_url);
      setMediaType(meta.media_type);
      setCategory(meta.suggested_category);
      setSourceUrl(meta.source_url);
      setSourceDomain(meta.source_domain);
      setMimeType(meta.mime_type);
    } catch (err) {
      setExtractError(
        err instanceof Error
          ? `${err.message} You can still paste a direct image/video URL below.`
          : "Extraction failed."
      );
      setSourceUrl(clean);
      setSourceDomain(extractDomain(clean));
    } finally {
      setExtracting(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    setExtractError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed.");

      setMediaUrl(data.media_url);
      setThumbnailUrl(data.thumbnail_url);
      setMediaType(data.media_type);
      setFileName(data.file_name);
      setMimeType(data.mime_type);
      setSourceUrl(null);
      setSourceDomain("uploaded");
      if (!title) {
        setTitle(
          file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim()
        );
      }
      if (data.media_type === "video") {
        setCategory("motion");
      } else {
        setCategory("graphic-design");
      }
    } catch (err) {
      setExtractError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let finalMediaUrl = mediaUrl.trim();
    let finalThumb = thumbnailUrl;
    let finalMediaType = mediaType;
    let finalTitle = title.trim();
    let finalSourceUrl = sourceUrl || (tab === "link" ? urlInput.trim() : null);
    let finalSourceDomain = sourceDomain;
    let finalMimeType = mimeType;
    let finalCategory = category;

    // Auto-extract metadata if user pasted a link and clicked Save without clicking Fetch
    if (tab === "link" && !finalMediaUrl && urlInput.trim()) {
      setSubmitting(true);
      setExtractError(null);
      try {
        const exRes = await fetch("/api/extract", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: urlInput.trim() }),
        });
        const exData = await exRes.json();
        if (!exRes.ok) {
          throw new Error(exData.error || "Could not extract preview.");
        }
        const meta = exData.metadata as ExtractedMetadata;
        finalMediaUrl = meta.media_url;
        finalThumb = meta.thumbnail_url;
        finalMediaType = meta.media_type;
        finalTitle = finalTitle || meta.title;
        finalSourceUrl = meta.source_url;
        finalSourceDomain = meta.source_domain;
        finalMimeType = meta.mime_type;
        finalCategory = meta.suggested_category;
      } catch (err) {
        setExtractError(
          err instanceof Error
            ? `${err.message} Paste a direct image/video URL below to continue.`
            : "Could not extract preview from that link."
        );
        setSubmitting(false);
        return;
      }
    }

    if (!finalMediaUrl) {
      setExtractError("Paste a link or upload a file first.");
      setSubmitting(false);
      return;
    }

    setSubmitting(true);
    try {
      const tags = tagsInput
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

      const resolvedType =
        tab === "upload"
          ? finalMediaType
          : finalMediaType || inferMediaTypeFromUrl(finalMediaUrl, finalMimeType);

      const res = await fetch("/api/references", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: finalTitle || "Untitled Reference",
          category: finalCategory,
          media_type: resolvedType,
          source_type: tab === "upload" ? "upload" : "link",
          media_url: finalMediaUrl,
          thumbnail_url: finalThumb,
          source_url: tab === "link" ? finalSourceUrl : null,
          source_domain:
            finalSourceDomain ||
            (tab === "upload" ? "uploaded" : extractDomain(finalMediaUrl)),
          board_id: boardId || null,
          tags,
          notes: notes.trim(),
          file_name: fileName,
          mime_type: finalMimeType,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save reference.");
      onCreated(data.item);
      onNotify("Saved to Vault.");
      onClose();
    } catch (err) {
      setExtractError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0B0D]/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[8px] border border-[#D8D7D0] bg-[#FAFAFA] animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#D8D7D0] px-6 py-4">
          <h2 className="text-base font-bold tracking-[-0.02em] text-[#181818]">
            Add Reference
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#6B6B68] transition-colors hover:bg-[#F3F2EC] hover:text-[#181818]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex gap-2 border-b border-[#D8D7D0] px-6 py-3">
          <button
            type="button"
            onClick={() => setTab("link")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              tab === "link"
                ? "bg-[#181818] text-[#F5F5F2]"
                : "text-[#6B6B68] hover:bg-[#F3F2EC] hover:text-[#181818]"
            }`}
          >
            <Link2 className="h-3.5 w-3.5" />
            <span>Paste Link</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("upload")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              tab === "upload"
                ? "bg-[#181818] text-[#F5F5F2]"
                : "text-[#6B6B68] hover:bg-[#F3F2EC] hover:text-[#181818]"
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Upload File</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {tab === "link" ? (
            <div className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://... (website or direct .jpg / .png / .gif / .mp4)"
                  className="flex-1 rounded-[6px] border border-[#D8D7D0] bg-white px-3.5 py-2.5 text-sm text-[#181818] outline-none focus:border-[#181818]"
                />
                <button
                  type="button"
                  onClick={() => runExtract(urlInput)}
                  disabled={extracting || !urlInput.trim()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#181818] px-4 py-2.5 text-xs font-semibold text-[#F5F5F2] transition-colors hover:bg-[#0B0B0D] disabled:opacity-40"
                >
                  {extracting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>Fetch</span>
                </button>
              </div>

              <p className="font-mono-editorial text-[10px] text-[#6B6B68]">
                Hotlink mode: saves preview URL directly to stay storage-free. Downloads stream through the server proxy.
              </p>

              {/* Duplicate link warning */}
              {duplicateItem && (
                <div className="flex items-center justify-between gap-3 rounded-[6px] border border-[#181818] bg-[#F3F2EC] px-3.5 py-2.5">
                  <div className="flex min-w-0 items-center gap-2 text-xs text-[#181818]">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span className="truncate">
                      Already in Vault:{" "}
                      <strong className="font-bold">{duplicateItem.title}</strong>
                    </span>
                  </div>
                  {onOpenExisting && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenExisting(duplicateItem);
                      }}
                      className="shrink-0 rounded-full bg-[#181818] px-3 py-1 text-[11px] font-semibold text-[#F5F5F2] transition-colors hover:bg-[#0B0B0D]"
                    >
                      View
                    </button>
                  )}
                </div>
              )}

              {/* Optional manual direct media URL fallback */}
              {extractError && (
                <div className="space-y-2 rounded-[6px] border border-[#181818]/30 bg-[#F3F2EC] p-3">
                  <div className="flex items-start gap-2 text-xs text-[#181818]">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{extractError}</span>
                  </div>
                  <input
                    type="url"
                    value={mediaUrl}
                    onChange={(e) => {
                      setMediaUrl(e.target.value);
                      setMediaType(inferMediaTypeFromUrl(e.target.value));
                    }}
                    placeholder="Direct media URL (.jpg, .png, .gif, .mp4)"
                    className="w-full rounded-[6px] border border-[#D8D7D0] bg-white px-3 py-2 text-xs text-[#181818] outline-none focus:border-[#181818]"
                  />
                </div>
              )}
            </div>
          ) : (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFileUpload(file);
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0];
                  if (file) void handleFileUpload(file);
                }}
                className="flex w-full flex-col items-center justify-center rounded-[8px] border border-dashed border-[#D8D7D0] bg-[#F3F2EC]/50 px-6 py-10 text-center transition-colors hover:border-[#181818] hover:bg-[#F3F2EC]"
              >
                {uploading ? (
                  <>
                    <Loader2 className="mb-2 h-6 w-6 animate-spin text-[#181818]" />
                    <p className="text-sm font-medium text-[#181818]">
                      Uploading media...
                    </p>
                  </>
                ) : (
                  <>
                    <Upload className="mb-2 h-6 w-6 text-[#6B6B68]" />
                    <p className="text-sm font-bold text-[#181818]">
                      Click to choose or drop a file here
                    </p>
                    <p className="mt-1 font-mono-editorial text-[10px] text-[#6B6B68]">
                      PNG, JPG, WEBP, GIF, MP4, WEBM · max 50 MB
                    </p>
                  </>
                )}
              </button>
              {extractError && (
                <p className="mt-2 text-xs text-[#181818]">{extractError}</p>
              )}
            </div>
          )}

          {/* Live Preview */}
          {mediaUrl && (
            <div className="flex items-center gap-4 rounded-[6px] border border-[#D8D7D0] bg-[#F3F2EC]/70 p-3">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[4px] bg-[#0B0B0D]">
                {mediaType === "video" ? (
                  <video
                    src={`${mediaUrl}#t=0.1`}
                    muted
                    playsInline
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <img
                    src={mediaUrl}
                    alt="Preview"
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <span className="inline-block rounded-full bg-[#181818] px-2 py-0.5 font-mono-editorial text-[9px] uppercase tracking-[0.08em] text-[#F5F5F2]">
                  {mediaType}
                </span>
                <p className="mt-1 truncate text-xs font-medium text-[#181818]">
                  {fileName || mediaUrl}
                </p>
                <p className="truncate font-mono-editorial text-[10px] text-[#6B6B68]">
                  {sourceDomain || "preview ready"}
                </p>
              </div>
            </div>
          )}

          {/* Fields */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block font-mono-editorial text-[10px] uppercase tracking-[0.08em] text-[#6B6B68]">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Give this reference a short title"
                className="w-full rounded-[6px] border border-[#D8D7D0] bg-white px-3 py-2 text-sm text-[#181818] outline-none focus:border-[#181818]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block font-mono-editorial text-[10px] uppercase tracking-[0.08em] text-[#6B6B68]">
                Board
              </label>
              <select
                value={boardId}
                onChange={(e) => setBoardId(e.target.value)}
                className="w-full rounded-[6px] border border-[#D8D7D0] bg-white px-3 py-2 text-sm text-[#181818] outline-none focus:border-[#181818]"
              >
                <option value="">No board</option>
                {boards.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 font-mono-editorial text-[10px] text-[#6B6B68]">
                Category is assigned automatically and can be edited later in detail view.
              </p>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block font-mono-editorial text-[10px] uppercase tracking-[0.08em] text-[#6B6B68]">
                Tags (comma separated)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="editorial, poster, kinetic, shadow"
                className="w-full rounded-[6px] border border-[#D8D7D0] bg-white px-3 py-2 text-sm text-[#181818] outline-none focus:border-[#181818]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block font-mono-editorial text-[10px] uppercase tracking-[0.08em] text-[#6B6B68]">
                Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional note on lighting, pacing, layout, or typography..."
                className="w-full resize-none rounded-[6px] border border-[#D8D7D0] bg-white px-3 py-2 text-sm text-[#181818] outline-none focus:border-[#181818]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[#D8D7D0] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-4 py-2 text-xs font-medium text-[#6B6B68] transition-colors hover:bg-[#F3F2EC] hover:text-[#181818]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || uploading || (!mediaUrl && !urlInput.trim())}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#181818] px-5 py-2.5 text-xs font-semibold text-[#F5F5F2] transition-colors hover:bg-[#0B0B0D] disabled:opacity-40"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              <span>Save to Vault</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
