"use client";

import { useRef, useState } from "react";
import { Check, Download, ExternalLink, Play } from "lucide-react";
import { CATEGORY_LABELS, VaultReference } from "@/lib/types";

interface ReferenceCardProps {
  item: VaultReference;
  boardName?: string;
  index: number;
  selected?: boolean;
  selectionMode?: boolean;
  onToggleSelect?: (id: string) => void;
  onOpen: (item: VaultReference) => void;
}

export function buildDownloadHref(item: VaultReference): string {
  const params = new URLSearchParams({
    url: item.media_url,
    name: item.file_name || item.title,
  });
  return `/api/download?${params.toString()}`;
}

export function ReferenceCard({
  item,
  boardName,
  index,
  selected = false,
  selectionMode = false,
  onToggleSelect,
  onOpen,
}: ReferenceCardProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [hovering, setHovering] = useState(false);

  const handleMouseEnter = () => {
    setHovering(true);
    if (item.media_type === "video" && videoRef.current) {
      videoRef.current.play().catch(() => {});
    }
  };

  const handleMouseLeave = () => {
    setHovering(false);
    if (item.media_type === "video" && videoRef.current) {
      videoRef.current.pause();
    }
  };

  const handleCardActivate = () => {
    if (selectionMode && onToggleSelect) {
      onToggleSelect(item.id);
    } else {
      onOpen(item);
    }
  };

  const staggerMs = Math.min(index * 28, 220);

  return (
    <article
      className="group mb-5 break-inside-avoid animate-vault-enter"
      style={{ animationDelay: `${staggerMs}ms` }}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={handleCardActivate}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleCardActivate();
          }
        }}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={`relative block w-full cursor-pointer overflow-hidden rounded-[6px] border bg-[#F3F2EC] text-left transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus:outline-none focus:ring-2 focus:ring-[#181818] ${
          selected
            ? "border-[#181818] ring-2 ring-[#181818]"
            : "border-[#D8D7D0]/80 hover:border-[#181818]/40"
        }`}
      >
        {item.media_type === "video" ? (
          <div className="relative w-full bg-[#0B0B0D]">
            <video
              ref={videoRef}
              src={item.media_url}
              poster={item.thumbnail_url || undefined}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              className="block h-auto w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.015]"
            />
            <div
              className={`pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-[#181818]/85 px-2 py-0.5 text-[#F5F5F2] backdrop-blur-sm transition-opacity duration-200 ${
                hovering || selectionMode || selected ? "opacity-0" : "opacity-100"
              }`}
            >
              <Play className="h-2.5 w-2.5 fill-current" />
              <span className="font-mono-editorial text-[9px] uppercase tracking-[0.08em]">
                {CATEGORY_LABELS[item.category]}
              </span>
            </div>
          </div>
        ) : (
          <img
            src={item.media_url}
            alt={item.title}
            loading="lazy"
            className="block h-auto w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.015]"
          />
        )}

        {/* Selection Checkbox */}
        {onToggleSelect && (
          <button
            type="button"
            aria-label={selected ? "Deselect reference" : "Select reference"}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSelect(item.id);
            }}
            className={`absolute top-2.5 left-2.5 z-20 flex h-6 w-6 items-center justify-center rounded-full border transition-all duration-150 ${
              selected
                ? "border-[#181818] bg-[#181818] text-[#F5F5F2] opacity-100"
                : selectionMode
                ? "border-[#181818]/70 bg-[#FAFAFA]/95 text-transparent opacity-100 hover:border-[#181818]"
                : "border-white/70 bg-[#181818]/60 text-transparent opacity-0 backdrop-blur-sm group-hover:opacity-100 hover:bg-[#181818]"
            }`}
          >
            <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
          </button>
        )}

        {/* Behance-style hover gradient scrim & quick actions */}
        <div
          className={`pointer-events-none absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-[#0B0B0D]/75 via-transparent to-[#0B0B0D]/25 p-3 transition-opacity duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            selectionMode
              ? selected
                ? "opacity-40"
                : "opacity-0 group-hover:opacity-50"
              : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
          }`}
        >
          <div className="flex items-start justify-end gap-2">
            {!selectionMode && (
              <div className="pointer-events-auto flex items-center gap-1.5">
                {item.source_url && (
                  <a
                    href={item.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    title="Open original link"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FAFAFA]/95 text-[#181818] transition-transform duration-150 hover:scale-105 hover:bg-white"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <a
                  href={buildDownloadHref(item)}
                  onClick={(e) => e.stopPropagation()}
                  title="Download media"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#181818] text-[#F5F5F2] transition-transform duration-150 hover:scale-105 hover:bg-[#0B0B0D]"
                >
                  <Download className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>

          <div className="flex items-end justify-between gap-2">
            <span className="truncate font-mono-editorial text-[10px] text-[#F5F5F2]/90">
              {item.source_domain || "local"}
            </span>
            <span className="rounded-full bg-[#181818]/90 px-2 py-0.5 font-mono-editorial text-[9px] uppercase tracking-[0.08em] text-[#F5F5F2]">
              {item.media_type === "gif" ? "GIF" : CATEGORY_LABELS[item.category]}
            </span>
          </div>
        </div>
      </div>

      {/* Clean Behance-style caption bar beneath card */}
      <div className="mt-2 flex items-start justify-between gap-2 px-0.5">
        <div className="min-w-0">
          <button
            type="button"
            onClick={handleCardActivate}
            className="block max-w-full truncate text-left text-[13px] font-bold tracking-[-0.01em] text-[#181818] transition-colors hover:text-[#6B6B68]"
          >
            {item.title}
          </button>
          <p className="truncate font-mono-editorial text-[10px] text-[#6B6B68]">
            {boardName ? `${boardName} · ` : ""}
            {item.source_domain || "local"}
          </p>
        </div>
      </div>
    </article>
  );
}
