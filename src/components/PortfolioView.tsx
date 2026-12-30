"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  ExternalLink,
  Instagram,
  Link2,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  ExtractedMetadata,
  MediaType,
  PORTFOLIO_CATEGORY_LABELS,
  PortfolioCategory,
  PortfolioItem,
  inferMediaTypeFromUrl,
} from "@/lib/types";

interface PortfolioViewProps {
  canEdit: boolean;
  embedded?: boolean;
  onGoReferences: () => void;
  onGoHome: () => void;
}

const CATEGORIES: PortfolioCategory[] = [
  "visual-direction",
  "motion-video",
  "graphic-design",
];

function getInstagramEmbedUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const match = url.match(/instagram\.com\/(reel|p|tv)\/([A-Za-z0-9_-]+)/i);
  if (!match) return null;
  const kind = match[1].toLowerCase();
  const shortcode = match[2];
  return `https://www.instagram.com/${kind}/${shortcode}/embed/captioned/`;
}

function isHtmlPageMediaUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return /instagram\.com\/(reel|p|tv)\//i.test(url);
}

export function PortfolioView({
  canEdit,
  embedded = false,
  onGoReferences,
  onGoHome,
}: PortfolioViewProps) {
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<PortfolioItem | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  // Add modal state
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [addTab, setAddTab] = useState<"link" | "upload">("link");
  const [urlInput, setUrlInput] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [mediaUrl, setMediaUrl] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<MediaType>("video");
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<PortfolioCategory>("motion-video");
  const [notes, setNotes] = useState("");

  // Edit state in detail modal
  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState<PortfolioCategory>("motion-video");
  const [editNotes, setEditNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/portfolio");
        const data = await res.json();
        setItems(Array.isArray(data.items) ? data.items : []);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!selected) return;
    setEditTitle(selected.title);
    setEditCategory(selected.category);
    setEditNotes(selected.notes || "");
  }, [selected]);

  const filtered = useMemo(() => items, [items]);

  const resetAdd = () => {
    setUrlInput("");
    setFormError(null);
    setMediaUrl("");
    setThumbnailUrl(null);
    setMediaType("video");
    setSourceUrl(null);
    setTitle("");
    setCategory("motion-video");
    setNotes("");
  };

  const handleExtract = async (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    setExtracting(true);
    setFormError(null);
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: clean }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengambil preview.");
      const meta = data.metadata as ExtractedMetadata;
      setTitle(meta.title);
      setMediaUrl(meta.media_url);
      setThumbnailUrl(meta.thumbnail_url);
      setMediaType(meta.media_type);
      setSourceUrl(meta.source_url);
      setCategory(
        meta.media_type === "video"
          ? "motion-video"
          : meta.suggested_category === "graphic-design"
          ? "graphic-design"
          : "visual-direction"
      );
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Gagal mengambil preview."
      );
    } finally {
      setExtracting(false);
    }
  };

  const handleUpload = async (file: File) => {
    setUploading(true);
    setFormError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload gagal.");
      setMediaUrl(data.media_url);
      setThumbnailUrl(data.thumbnail_url);
      setMediaType(data.media_type);
      setSourceUrl(null);
      if (!title) {
        setTitle(file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "));
      }
      setCategory(data.media_type === "video" ? "motion-video" : "visual-direction");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Upload gagal.");
    } finally {
      setUploading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    let finalUrl = mediaUrl.trim();
    let finalTitle = title.trim();
    let finalType = mediaType;
    let finalThumb = thumbnailUrl;
    let finalSource = sourceUrl || (addTab === "link" ? urlInput.trim() : null);

    if (addTab === "link" && !finalUrl && urlInput.trim()) {
      setSubmitting(true);
      setFormError(null);
      try {
        const exRes = await fetch("/api/extract", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: urlInput.trim() }),
        });
        const exData = await exRes.json();
        if (!exRes.ok) throw new Error(exData.error || "Gagal mengambil preview.");
        const meta = exData.metadata as ExtractedMetadata;
        finalUrl = meta.media_url;
        finalTitle = finalTitle || meta.title;
        finalType = meta.media_type;
        finalThumb = meta.thumbnail_url;
        finalSource = meta.source_url;
      } catch (err) {
        setFormError(
          err instanceof Error ? err.message : "Gagal mengambil preview."
        );
        setSubmitting(false);
        return;
      }
    }

    if (!finalUrl) {
      setFormError("Masukkan link atau upload file dulu.");
      setSubmitting(false);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/portfolio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: finalTitle || "Untitled Work",
          category,
          media_type: finalType || inferMediaTypeFromUrl(finalUrl),
          media_url: finalUrl,
          thumbnail_url: finalThumb,
          source_url: addTab === "link" ? finalSource : null,
          notes: notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan karya.");
      setItems((prev) => [data.item, ...prev]);
      setAddOpen(false);
      resetAdd();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Gagal menyimpan.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/portfolio/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle.trim() || selected.title,
          category: editCategory,
          notes: editNotes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan.");
      setItems((prev) =>
        prev.map((x) => (x.id === data.item.id ? data.item : x))
      );
      setSelected(data.item);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/portfolio/${id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((x) => x.id !== id));
      setSelected(null);
    }
  };

  return (
    <main className={`${embedded ? "py-14 md:py-18" : "min-h-[calc(100dvh-65px)] py-12 md:py-16"} bg-[#FAFAFA] px-6 sm:px-10`}>
      <div className="mx-auto max-w-6xl">
        {/* Header Bar */}
        {!embedded && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D8D7D0] pb-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#D8D7D0] bg-[#F3F2EC] px-3 py-1">
            <Sparkles className="h-3 w-3 text-[#181818]" />
            <span className="font-mono-editorial text-[10px] uppercase tracking-[0.12em] text-[#181818]">
              Portofolio · Satyourday
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onGoHome}
              className="font-mono-editorial text-[10px] uppercase tracking-[0.1em] text-[#6B6B68] transition-colors hover:text-[#181818]"
            >
              ← Home
            </button>
            {canEdit && (
              <button
                type="button"
                onClick={() => {
                  resetAdd();
                  setAddOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#181818] px-4 py-2 text-xs font-semibold text-[#F5F5F2] transition-colors hover:bg-[#0B0B0D]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Karya</span>
              </button>
            )}
          </div>
        </div>
        )}

        {/* Title Row (Owner sees + Add Karya when signed in) */}
        <div className={`${embedded ? "" : "mt-10"} flex flex-wrap items-end justify-between gap-4`}>
          <div className="max-w-2xl">
            {embedded ? (
              <>
                <p className="font-mono-editorial text-[10px] uppercase tracking-[0.14em] text-[#6B6B68]">
                  Selected Work
                </p>
                <h2 className="mt-2 text-[clamp(1.85rem,3.8vw,2.9rem)] font-black leading-[1.02] tracking-[-0.04em] text-[#181818]">
                  Karya pilihan{" "}
                  <span className="font-serif-editorial font-normal italic text-[#6B6B68]">
                    Satyourday.
                  </span>
                </h2>
              </>
            ) : (
              <>
                <h1 className="text-[clamp(2.2rem,5vw,3.6rem)] font-black leading-[0.98] tracking-[-0.04em] text-[#181818]">
                  Karya pilihan{" "}
                  <span className="font-serif-editorial font-normal italic text-[#6B6B68]">
                    Satyourday.
                  </span>
                </h1>
                <p className="mt-4 text-sm leading-relaxed text-[#6B6B68] sm:text-base">
                  Kurasi project foto, motion, video, dan desain grafis. Terpisah
                  dari halaman References.
                </p>
              </>
            )}
          </div>

          {embedded && canEdit && (
            <button
              type="button"
              onClick={() => {
                resetAdd();
                setAddOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#181818] px-4 py-2 text-xs font-semibold text-[#F5F5F2] transition-colors hover:bg-[#0B0B0D]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Karya</span>
            </button>
          )}
        </div>

        {/* Gallery Grid */}
        {loading ? (
          <div className="mt-14 py-16 text-center font-mono-editorial text-xs uppercase tracking-[0.12em] text-[#6B6B68]">
            Memuat portofolio...
          </div>
        ) : filtered.length === 0 ? (
          embedded ? (
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <p className="font-mono-editorial text-[11px] uppercase tracking-[0.1em] text-[#6B6B68]">
                Belum ada karya yang ditampilkan.
              </p>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    resetAdd();
                    setAddOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#181818] px-3.5 py-1.5 text-xs font-semibold text-[#181818] transition-colors hover:bg-[#181818] hover:text-[#F5F5F2]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Karya Pertama</span>
                </button>
              )}
            </div>
          ) : (
            <div className="mt-10 flex min-h-[240px] flex-col items-center justify-center rounded-[10px] border border-dashed border-[#D8D7D0] bg-[#F3F2EC]/45 px-6 py-12 text-center">
              <p className="font-serif-editorial text-2xl italic text-[#181818]">
                {canEdit
                  ? "Belum ada karya yang ditambahkan."
                  : "Karya pilihan sedang ditambahkan."}
              </p>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    resetAdd();
                    setAddOpen(true);
                  }}
                  className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#181818] px-5 py-2.5 text-xs font-semibold text-[#F5F5F2] hover:bg-[#0B0B0D]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Karya Pertama</span>
                </button>
              )}
            </div>
          )
        ) : (
          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => {
              const igEmbed = isHtmlPageMediaUrl(item.media_url)
                ? getInstagramEmbedUrl(item.media_url || item.source_url)
                : null;
              return (
              <article
                key={item.id}
                onClick={() => setSelected(item)}
                className="group cursor-pointer overflow-hidden rounded-[10px] border border-[#D8D7D0] bg-white transition-all duration-300 hover:border-[#181818]/50"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#0B0B0D]">
                  {igEmbed ? (
                    <iframe
                      src={igEmbed}
                      title={item.title}
                      loading="lazy"
                      allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
                      className="pointer-events-none h-full w-full border-0 bg-[#FAFAFA]"
                    />
                  ) : item.media_type === "video" ? (
                    <video
                      src={item.media_url}
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <img
                      src={item.media_url}
                      alt={item.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                  )}
                  <span className="absolute top-3 left-3 z-10 rounded-full bg-[#181818]/85 px-2.5 py-1 font-mono-editorial text-[9px] uppercase tracking-[0.08em] text-[#F5F5F2] backdrop-blur-sm">
                    {PORTFOLIO_CATEGORY_LABELS[item.category]}
                  </span>
                </div>

                <div className="p-4">
                  <h2 className="truncate text-base font-bold tracking-[-0.02em] text-[#181818]">
                    {item.title}
                  </h2>
                  {item.notes && (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#6B6B68]">
                      {item.notes}
                    </p>
                  )}
                </div>
              </article>
              );
            })}
          </div>
        )}

        {/* CTA Footer (standalone view only) */}
        {!embedded && (
        <div className="mt-16 flex flex-col items-start justify-between gap-6 rounded-[14px] border border-[#181818] bg-[#0B0B0D] p-8 text-[#F5F5F2] sm:p-10 md:flex-row md:items-center">
          <div>
            <p className="font-mono-editorial text-[10px] uppercase tracking-[0.12em] text-[#F5F5F2]/60">
              Tertarik Kolaborasi?
            </p>
            <h3 className="mt-2 text-2xl font-black tracking-[-0.03em]">
              DM Instagram{" "}
              <span className="font-serif-editorial font-normal italic text-[#F5F5F2]/75">
                @satyourday.io
              </span>
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="https://www.instagram.com/satyourday.io/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#FAFAFA] px-5 py-2.5 text-xs font-bold text-[#181818] transition-colors hover:bg-[#F3F2EC]"
            >
              <Instagram className="h-4 w-4" />
              <span>DM @satyourday.io</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={onGoReferences}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-5 py-2.5 text-xs font-semibold text-[#F5F5F2] transition-colors hover:bg-white/10"
            >
              <span>Lihat References</span>
            </button>
          </div>
        </div>
        )}
      </div>

      {/* Add Karya Modal */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0B0D]/60 p-4 backdrop-blur-sm"
          onClick={() => setAddOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[10px] border border-[#D8D7D0] bg-[#FAFAFA] animate-modal-enter"
          >
            <div className="flex items-center justify-between border-b border-[#D8D7D0] px-6 py-4">
              <h2 className="text-base font-bold text-[#181818]">Add Karya</h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#6B6B68] hover:bg-[#F3F2EC] hover:text-[#181818]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex gap-2 border-b border-[#D8D7D0] px-6 py-3">
              <button
                type="button"
                onClick={() => setAddTab("link")}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold ${
                  addTab === "link"
                    ? "bg-[#181818] text-[#F5F5F2]"
                    : "text-[#6B6B68] hover:bg-[#F3F2EC]"
                }`}
              >
                <Link2 className="h-3.5 w-3.5" />
                <span>Paste Link</span>
              </button>
              <button
                type="button"
                onClick={() => setAddTab("upload")}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold ${
                  addTab === "upload"
                    ? "bg-[#181818] text-[#F5F5F2]"
                    : "text-[#6B6B68] hover:bg-[#F3F2EC]"
                }`}
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload File</span>
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 p-6">
              {addTab === "link" ? (
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://instagram.com/reel/... atau link web/media"
                    className="flex-1 rounded-[6px] border border-[#D8D7D0] bg-white px-3 py-2 text-sm outline-none focus:border-[#181818]"
                  />
                  <button
                    type="button"
                    onClick={() => void handleExtract(urlInput)}
                    disabled={extracting || !urlInput.trim()}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#181818] px-4 py-2 text-xs font-semibold text-[#F5F5F2] disabled:opacity-40"
                  >
                    {extracting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    <span>Fetch</span>
                  </button>
                </div>
              ) : (
                <div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*,video/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleUpload(file);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="flex w-full flex-col items-center justify-center rounded-[8px] border border-dashed border-[#D8D7D0] bg-[#F3F2EC]/50 px-6 py-8 text-center hover:border-[#181818]"
                  >
                    {uploading ? (
                      <Loader2 className="h-6 w-6 animate-spin text-[#181818]" />
                    ) : (
                      <>
                        <Upload className="mb-2 h-5 w-5 text-[#6B6B68]" />
                        <p className="text-sm font-bold text-[#181818]">
                          Pilih file foto / video
                        </p>
                      </>
                    )}
                  </button>
                </div>
              )}

              {formError && (
                <p className="rounded-[6px] border border-[#181818]/30 bg-[#F3F2EC] px-3 py-2 text-xs text-[#181818]">
                  {formError}
                </p>
              )}

              {mediaUrl && (
                <div className="flex h-36 items-center justify-center overflow-hidden rounded-[6px] bg-[#0B0B0D]">
                  {mediaType === "video" ? (
                    <video
                      src={mediaUrl}
                      autoPlay
                      muted
                      loop
                      playsInline
                      className="h-full w-auto object-contain"
                    />
                  ) : (
                    <img
                      src={mediaUrl}
                      alt="Preview"
                      className="h-full w-auto object-contain"
                    />
                  )}
                </div>
              )}

              <div>
                <label className="mb-1 block font-mono-editorial text-[10px] uppercase tracking-[0.08em] text-[#6B6B68]">
                  Judul
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Nama project / karya"
                  className="w-full rounded-[6px] border border-[#D8D7D0] bg-white px-3 py-2 text-sm outline-none focus:border-[#181818]"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono-editorial text-[10px] uppercase tracking-[0.08em] text-[#6B6B68]">
                  Kategori
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as PortfolioCategory)}
                  className="w-full rounded-[6px] border border-[#D8D7D0] bg-white px-3 py-2 text-sm outline-none focus:border-[#181818]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {PORTFOLIO_CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-mono-editorial text-[10px] uppercase tracking-[0.08em] text-[#6B6B68]">
                  Catatan Singkat
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Penjelasan singkat tentang karya ini..."
                  className="w-full resize-none rounded-[6px] border border-[#D8D7D0] bg-white px-3 py-2 text-sm outline-none focus:border-[#181818]"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-[#D8D7D0] pt-4">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="rounded-full px-4 py-2 text-xs font-medium text-[#6B6B68] hover:bg-[#F3F2EC]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploading || (!mediaUrl && !urlInput.trim())}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#181818] px-5 py-2 text-xs font-semibold text-[#F5F5F2] disabled:opacity-40"
                >
                  {submitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  <span>Simpan Karya</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0B0D]/70 p-4 backdrop-blur-sm md:p-8"
          onClick={() => setSelected(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[8px] border border-[#D8D7D0] bg-[#FAFAFA] animate-modal-enter md:flex-row"
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="absolute top-3 right-3 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-[#D8D7D0] bg-[#FAFAFA]/95 text-[#181818] hover:bg-[#181818] hover:text-[#F5F5F2]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex flex-1 items-center justify-center bg-[#0B0B0D] p-4">
              {isHtmlPageMediaUrl(selected.media_url) &&
              getInstagramEmbedUrl(selected.media_url || selected.source_url) ? (
                <iframe
                  src={
                    getInstagramEmbedUrl(
                      selected.media_url || selected.source_url
                    ) as string
                  }
                  title={selected.title}
                  allowFullScreen
                  allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
                  className="h-[72vh] w-full max-w-[420px] rounded-[6px] border-0 bg-[#FAFAFA]"
                />
              ) : selected.media_type === "video" ? (
                <video
                  src={selected.media_url}
                  controls
                  autoPlay
                  loop
                  playsInline
                  className="max-h-[75vh] w-auto max-w-full rounded-[4px]"
                />
              ) : (
                <img
                  src={selected.media_url}
                  alt={selected.title}
                  className="max-h-[75vh] w-auto max-w-full rounded-[4px] object-contain"
                />
              )}
            </div>

            <aside className="flex w-full shrink-0 flex-col border-t border-[#D8D7D0] p-6 md:w-[320px] md:border-t-0 md:border-l">
              {canEdit ? (
                <div className="space-y-4">
                  <div className="pr-8">
                    <span className="rounded-full bg-[#181818] px-2.5 py-0.5 font-mono-editorial text-[9px] uppercase tracking-[0.08em] text-[#F5F5F2]">
                      {selected.media_type}
                    </span>
                  </div>
                  <div>
                    <label className="mb-1 block font-mono-editorial text-[10px] uppercase tracking-[0.08em] text-[#6B6B68]">
                      Judul
                    </label>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full rounded-[6px] border border-[#D8D7D0] bg-white px-3 py-2 text-sm outline-none focus:border-[#181818]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono-editorial text-[10px] uppercase tracking-[0.08em] text-[#6B6B68]">
                      Kategori
                    </label>
                    <select
                      value={editCategory}
                      onChange={(e) =>
                        setEditCategory(e.target.value as PortfolioCategory)
                      }
                      className="w-full rounded-[6px] border border-[#D8D7D0] bg-white px-3 py-2 text-sm outline-none focus:border-[#181818]"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {PORTFOLIO_CATEGORY_LABELS[c]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-mono-editorial text-[10px] uppercase tracking-[0.08em] text-[#6B6B68]">
                      Catatan
                    </label>
                    <textarea
                      rows={4}
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      className="w-full resize-none rounded-[6px] border border-[#D8D7D0] bg-white px-3 py-2 text-sm outline-none focus:border-[#181818]"
                    />
                  </div>

                  {selected.source_url && (
                    <a
                      href={selected.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-mono-editorial text-[10px] uppercase tracking-[0.08em] text-[#181818] hover:underline"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>Buka Link Asli</span>
                    </a>
                  )}

                  <div className="mt-auto flex items-center justify-between border-t border-[#D8D7D0] pt-4">
                    <button
                      type="button"
                      onClick={() => void handleDelete(selected.id)}
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-[#6B6B68] hover:bg-[#F3F2EC] hover:text-[#181818]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSaveEdit()}
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#181818] px-4 py-2 text-xs font-semibold text-[#F5F5F2] disabled:opacity-50"
                    >
                      {saving ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                      <span>Simpan</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <span className="inline-block rounded-full bg-[#181818] px-2.5 py-0.5 font-mono-editorial text-[9px] uppercase tracking-[0.08em] text-[#F5F5F2]">
                    {PORTFOLIO_CATEGORY_LABELS[selected.category]}
                  </span>
                  <h2 className="text-xl font-bold tracking-[-0.02em] text-[#181818]">
                    {selected.title}
                  </h2>
                  {selected.notes && (
                    <p className="text-sm leading-relaxed text-[#6B6B68]">
                      {selected.notes}
                    </p>
                  )}
                  {selected.source_url && (
                    <a
                      href={selected.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D7D0] px-4 py-2 text-xs font-medium text-[#181818] hover:border-[#181818]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Lihat Sumber</span>
                    </a>
                  )}
                </div>
              )}
            </aside>
          </div>
        </div>
      )}
    </main>
  );
}
