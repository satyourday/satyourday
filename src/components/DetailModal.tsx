"use client";

import { useEffect, useState } from "react";
import {
  X,
  Download,
  ExternalLink,
  Trash2,
  Check,
  Loader2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import {
  Board,
  CATEGORY_LABELS,
  ExtractedMetadata,
  ReferenceCategory,
  VaultReference,
} from "@/lib/types";
import { buildDownloadHref } from "./ReferenceCard";

interface DetailModalProps {
  item: VaultReference | null;
  boards: Board[];
  readOnly?: boolean;
  hasPrev?: boolean;
  hasNext?: boolean;
  positionLabel?: string;
  onPrev?: () => void;
  onNext?: () => void;
  onClose: () => void;
  onUpdated: (updated: VaultReference) => void;
  onDeleted: (id: string) => void;
  onNotify: (msg: string) => void;
}

const CATEGORIES: ReferenceCategory[] = [
  "photo",
  "video",
  "motion",
  "graphic-design",
];

export function DetailModal({
  item,
  boards,
  readOnly = false,
  hasPrev = false,
  hasNext = false,
  positionLabel,
  onPrev,
  onNext,
  onClose,
  onUpdated,
  onDeleted,
  onNotify,
}: DetailModalProps) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ReferenceCategory>("photo");
  const [boardId, setBoardId] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!item) return;
    setTitle(item.title);
    setCategory(item.category);
    setBoardId(item.board_id || "");
    setTagsInput(item.tags.join(", "));
    setNotes(item.notes || "");
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (isTyping) return;

      if (e.key === "ArrowLeft" && hasPrev && onPrev) {
        e.preventDefault();
        onPrev();
      } else if (e.key === "ArrowRight" && hasNext && onNext) {
        e.preventDefault();
        onNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [item, onClose, hasPrev, hasNext, onPrev, onNext]);

  if (!item) return null;

  const handleRefreshPreview = async () => {
    if (!item.source_url) return;
    setRefreshing(true);
    try {
      const exRes = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: item.source_url }),
      });
      const exData = await exRes.json();
      if (!exRes.ok) {
        throw new Error(exData.error || "Failed to refresh preview.");
      }
      const meta = exData.metadata as ExtractedMetadata;

      const patchRes = await fetch(`/api/references/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          media_url: meta.media_url,
          thumbnail_url: meta.thumbnail_url,
          media_type: meta.media_type,
          source_domain: meta.source_domain,
        }),
      });
      const patchData = await patchRes.json();
      if (!patchRes.ok) {
        throw new Error(patchData.error || "Failed to save refreshed preview.");
      }
      onUpdated(patchData.item);
      onNotify("Preview refreshed.");
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Could not refresh preview."
      );
    } finally {
      setRefreshing(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const tags = tagsInput
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

      const res = await fetch(`/api/references/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || item.title,
          category,
          board_id: boardId || null,
          tags,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save changes.");
      onUpdated(data.item);
      onNotify("Reference updated.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to save.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/references/${item.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete reference.");
      onDeleted(item.id);
      onClose();
      onNotify("Reference removed from vault.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to delete.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0B0D]/70 p-4 backdrop-blur-sm md:p-8"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={item.title}
        className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[8px] border border-[#D8D7D0] bg-[#FAFAFA] animate-modal-enter md:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close detail"
          className="absolute top-3 right-3 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-[#D8D7D0] bg-[#FAFAFA]/95 text-[#181818] transition-colors hover:bg-[#181818] hover:text-[#F5F5F2]"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Left: Media stage with prev/next navigation */}
        <div className="relative flex max-h-[52vh] flex-1 items-center justify-center overflow-auto bg-[#0B0B0D] p-4 md:max-h-[92vh] md:p-6">
          {hasPrev && onPrev && (
            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous reference"
              className="absolute top-1/2 left-3 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[#181818]/75 text-[#F5F5F2] backdrop-blur-sm transition-all hover:scale-105 hover:bg-[#FAFAFA] hover:text-[#181818]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
          {hasNext && onNext && (
            <button
              type="button"
              onClick={onNext}
              aria-label="Next reference"
              className="absolute top-1/2 right-3 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[#181818]/75 text-[#F5F5F2] backdrop-blur-sm transition-all hover:scale-105 hover:bg-[#FAFAFA] hover:text-[#181818]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}

          {item.media_type === "video" ? (
            <video
              key={item.media_url}
              src={item.media_url}
              controls
              autoPlay
              loop
              playsInline
              className="max-h-[78vh] w-auto max-w-full rounded-[4px]"
            />
          ) : (
            <img
              key={item.media_url}
              src={item.media_url}
              alt={item.title}
              className="max-h-[78vh] w-auto max-w-full rounded-[4px] object-contain"
            />
          )}

          {positionLabel && (
            <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-[#181818]/75 px-2.5 py-0.5 font-mono-editorial text-[9px] uppercase tracking-[0.08em] text-[#F5F5F2] backdrop-blur-sm">
              {positionLabel} · ← / →
            </span>
          )}
        </div>

        {/* Right: Clean metadata & actions panel */}
        <aside className="flex w-full shrink-0 flex-col overflow-y-auto border-t border-[#D8D7D0] bg-[#FAFAFA] p-6 md:w-[340px] md:border-t-0 md:border-l">
          <div className="mb-5 flex items-center gap-2 pr-8">
            <span className="rounded-full bg-[#181818] px-2.5 py-0.5 font-mono-editorial text-[9px] uppercase tracking-[0.08em] text-[#F5F5F2]">
              {item.media_type}
            </span>
            <span className="truncate font-mono-editorial text-[10px] text-[#6B6B68]">
              {item.source_domain || "local"}
            </span>
          </div>

          {/* Primary Actions */}
          <div className="mb-6 flex gap-2">
            <a
              href={buildDownloadHref(item)}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#181818] px-4 py-2.5 text-xs font-semibold text-[#F5F5F2] transition-colors hover:bg-[#0B0B0D]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download</span>
            </a>
            {item.source_url && (
              <>
                <a
                  href={item.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open source link"
                  className="flex items-center justify-center gap-1.5 rounded-full border border-[#D8D7D0] bg-[#FAFAFA] px-3.5 py-2.5 text-xs font-medium text-[#181818] transition-colors hover:border-[#181818] hover:bg-[#F3F2EC]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Source</span>
                </a>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={handleRefreshPreview}
                    disabled={refreshing}
                    title="Refresh preview from source URL"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D8D7D0] bg-[#FAFAFA] text-[#181818] transition-colors hover:border-[#181818] hover:bg-[#F3F2EC] disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
                    />
                  </button>
                )}
              </>
            )}
          </div>

          {readOnly ? (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-bold leading-snug tracking-[-0.02em] text-[#181818]">
                  {item.title}
                </h2>
                <p className="mt-1 font-mono-editorial text-[10px] uppercase tracking-[0.08em] text-[#6B6B68]">
                  {CATEGORY_LABELS[item.category]}
                  {boards.find((b) => b.id === item.board_id)
                    ? ` · ${boards.find((b) => b.id === item.board_id)?.name}`
                    : ""}
                </p>
              </div>

              {item.notes && (
                <div>
                  <span className="mb-1.5 block font-mono-editorial text-[10px] uppercase tracking-[0.08em] text-[#6B6B68]">
                    Notes
                  </span>
                  <p className="text-sm leading-relaxed text-[#181818]">
                    {item.notes}
                  </p>
                </div>
              )}

              {item.tags.length > 0 && (
                <div>
                  <span className="mb-2 block font-mono-editorial text-[10px] uppercase tracking-[0.08em] text-[#6B6B68]">
                    Tags
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-[#D8D7D0] bg-[#F3F2EC] px-2.5 py-0.5 font-mono-editorial text-[10px] text-[#181818]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block font-mono-editorial text-[10px] uppercase tracking-[0.08em] text-[#6B6B68]">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-[6px] border border-[#D8D7D0] bg-white px-3 py-2 text-sm font-medium text-[#181818] outline-none transition-colors focus:border-[#181818]"
              />
            </div>

            <div>
              <label className="mb-1.5 block font-mono-editorial text-[10px] uppercase tracking-[0.08em] text-[#6B6B68]">
                Category
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                      category === cat
                        ? "border-[#181818] bg-[#181818] text-[#F5F5F2]"
                        : "border-[#D8D7D0] bg-white text-[#181818] hover:bg-[#F3F2EC]"
                    }`}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>
            </div>

            <div>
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
            </div>

            <div>
              <label className="mb-1.5 block font-mono-editorial text-[10px] uppercase tracking-[0.08em] text-[#6B6B68]">
                Tags (comma separated)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="grid, typography, dark, minimal"
                className="w-full rounded-[6px] border border-[#D8D7D0] bg-white px-3 py-2 text-sm text-[#181818] outline-none focus:border-[#181818]"
              />
            </div>

            <div>
              <label className="mb-1.5 block font-mono-editorial text-[10px] uppercase tracking-[0.08em] text-[#6B6B68]">
                Notes
              </label>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Why did you save this reference?"
                className="w-full resize-none rounded-[6px] border border-[#D8D7D0] bg-white px-3 py-2 text-sm leading-relaxed text-[#181818] outline-none focus:border-[#181818]"
              />
            </div>
          </div>

          <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#D8D7D0] pt-5">
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-[#6B6B68] transition-colors hover:bg-[#F3F2EC] hover:text-[#181818] disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{deleting ? "Deleting..." : "Delete"}</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#181818] px-5 py-2 text-xs font-semibold text-[#F5F5F2] transition-colors hover:bg-[#0B0B0D] disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              <span>Save changes</span>
            </button>
          </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
