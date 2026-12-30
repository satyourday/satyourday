"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Instagram,
} from "lucide-react";
import {
  Board,
  CATEGORY_LABELS,
  ReferenceCategory,
  VaultReference,
} from "@/lib/types";

interface DeckPreviewMedia {
  url: string;
  type: "image" | "video" | "gif";
}

export interface DeckCardData {
  id: string;
  indexLabel: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  description: string;
  count: number;
  variant: "dark" | "light" | "charcoal";
  previews: DeckPreviewMedia[];
  target:
    | { kind: "all" }
    | { kind: "category"; category: ReferenceCategory }
    | { kind: "board"; boardId: string };
}

interface PitchDeckHomeProps {
  items: VaultReference[];
  boards: Board[];
  compact?: boolean;
  onSelectCard: (card: DeckCardData) => void;
  onEnterAll: () => void;
}

const AUTO_INTERVAL_MS = 3500;

export function PitchDeckHome({
  items,
  boards,
  compact = false,
  onSelectCard,
  onEnterAll,
}: PitchDeckHomeProps) {
  const cards = useMemo<DeckCardData[]>(() => {
    const pickPreviews = (list: VaultReference[]): DeckPreviewMedia[] => {
      const result: DeckPreviewMedia[] = [];
      const seen = new Set<string>();
      for (const item of list) {
        if (result.length >= 4) break;
        const url =
          item.media_type === "image" || item.media_type === "gif"
            ? item.media_url
            : item.thumbnail_url || item.media_url;
        const type: DeckPreviewMedia["type"] =
          item.media_type === "video" && !item.thumbnail_url
            ? "video"
            : item.media_type === "gif"
            ? "gif"
            : "image";
        if (!url || seen.has(url)) continue;
        seen.add(url);
        result.push({ url, type });
      }
      return result;
    };

    const categories: Array<{
      key: ReferenceCategory;
      subtitle: string;
      description: string;
    }> = [
      {
        key: "photo",
        subtitle: "Frames, lighting & editorial stills",
        description:
          "Kumpulan referensi komposisi foto, arahan lighting, pose, dan mood warna untuk pemotretan maupun kampanye brand.",
      },
      {
        key: "motion",
        subtitle: "Kinetic type, transitions & pacing",
        description:
          "Referensi animasi tipografi, transisi tajam, dan ritme gerak untuk Reels, bumper brand, serta video launch.",
      },
      {
        key: "graphic-design",
        subtitle: "Posters, grids & identity systems",
        description:
          "Inspirasi desain poster, layout editorial, sistem tipografi, dan deck presentasi bernuansa modern bersih.",
      },
      {
        key: "video",
        subtitle: "Cinema cuts, reels & film references",
        description:
          "Kumpulan klip video, potongan sinematik, serta alur cerita visual untuk referensi produksi film dan konten.",
      },
    ];

    const list: Omit<DeckCardData, "indexLabel" | "variant">[] = [];

    list.push({
      id: "deck-all",
      eyebrow: "ARCHIVE",
      title: "All References",
      subtitle: "Complete curated visual library",
      description:
        "Seluruh koleksi referensi visual Vault by Satyourday dalam satu galeri masonry yang rapi dan mudah dicari.",
      count: items.length,
      previews: pickPreviews(items),
      target: { kind: "all" },
    });

    for (const c of categories) {
      const subset = items.filter((i) => i.category === c.key);
      list.push({
        id: `deck-cat-${c.key}`,
        eyebrow: "CATEGORY",
        title: CATEGORY_LABELS[c.key],
        subtitle: c.subtitle,
        description: c.description,
        count: subset.length,
        previews: pickPreviews(subset),
        target: { kind: "category", category: c.key },
      });
    }

    for (const board of boards) {
      const subset = items.filter((i) => i.board_id === board.id);
      list.push({
        id: `deck-board-${board.id}`,
        eyebrow: "BOARD",
        title: board.name,
        subtitle: board.description || "Curated project moodboard",
        description:
          board.description ||
          `Moodboard khusus berisi ${subset.length} referensi pilihan untuk project ${board.name}.`,
        count: subset.length,
        previews: pickPreviews(subset),
        target: { kind: "board", boardId: board.id },
      });
    }

    const variants: Array<"dark" | "light" | "charcoal"> = [
      "dark",
      "light",
      "charcoal",
      "light",
    ];

    return list.map((entry, idx) => ({
      ...entry,
      indexLabel: String(idx + 1).padStart(2, "0"),
      variant: variants[idx % variants.length],
    }));
  }, [items, boards]);

  const total = cards.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [hoverPaused, setHoverPaused] = useState(false);
  const aboutSectionRef = useRef<HTMLDivElement | null>(null);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  // Smooth infinite auto-loop to the right every 3.5s (pauses politely on hover)
  useEffect(() => {
    if (hoverPaused || total <= 1) return;
    const timer = setInterval(goNext, AUTO_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [hoverPaused, total, goNext]);

  // Keyboard ← / → / Enter navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (window.scrollY > 140) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === "Enter" && cards[activeIndex]) {
        onSelectCard(cards[activeIndex]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, cards, goNext, goPrev, onSelectCard]);

  // Signed circular offset so card N wraps smoothly back to card 0
  const getCircularOffset = (idx: number) => {
    let diff = idx - activeIndex;
    const half = total / 2;
    if (diff > half) diff -= total;
    if (diff < -half) diff += total;
    return diff;
  };

  const activeCard = cards[activeIndex];

  return (
    <div className={`w-full ${compact ? "bg-transparent" : "bg-[#FAFAFA]"}`}>
      {/* 1. Horizontal Auto-Looping 3D Pitch Deck Hero Stage */}
      <section
        className={`relative flex ${
          compact
            ? "py-14 bg-transparent"
            : "min-h-[calc(100dvh-65px)] pt-10 pb-8 bg-gradient-to-b from-[#FAFAFA] via-[#F3F2EC]/75 to-[#EAE9E2]/55"
        } w-full select-none flex-col items-center justify-center overflow-hidden px-4`}
      >
        {/* Subtle architectural 1px grid backdrop (standalone mode only; parent renders full grid when compact) */}
        {!compact && (
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.42]"
            style={{
              backgroundImage:
                "linear-gradient(to right, #D8D7D0 1px, transparent 1px), linear-gradient(to bottom, #D8D7D0 1px, transparent 1px)",
              backgroundSize: "72px 72px",
            }}
          />
        )}

        {/* Giant ghost watermark behind carousel per MOTION.md */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
          <span className="font-sans-editorial text-[clamp(8rem,22vw,20rem)] font-black tracking-[-0.06em] text-[#181818]/[0.045]">
            VAULT
          </span>
        </div>

        {/* Minimalist Eyebrow */}
        <div className="relative z-10 mb-6 text-center">
          <p className="font-mono-editorial text-[10px] uppercase tracking-[0.14em] text-[#6B6B68]">
            Curated Visual Reference Archive
          </p>
        </div>

        {/* 3D Horizontal Perspective Carousel Stage */}
        <div
          className="relative z-10 flex h-[270px] w-full max-w-6xl items-center justify-center sm:h-[300px]"
          onMouseEnter={() => setHoverPaused(true)}
          onMouseLeave={() => setHoverPaused(false)}
        >
          {cards.map((card, idx) => {
            const offset = getCircularOffset(idx);
            const absOffset = Math.abs(offset);
            if (absOffset > 2.1) return null;

            const isCenter = offset === 0;

            // Smooth horizontal spacing + inward 3D perspective turn (zero clipping!)
            const translateX = offset * 335;
            const rotateY = offset * -24;
            const translateY = absOffset * 10;
            const scale = isCenter ? 1 : Math.max(0.76, 1 - absOffset * 0.14);
            const opacity = isCenter ? 1 : Math.max(0.28, 1 - absOffset * 0.42);
            const zIndex = Math.round(60 - absOffset * 15);

            const isDark = card.variant !== "light";
            const textClass = isDark ? "text-[#F5F5F2]" : "text-[#181818]";
            const mutedClass = isDark ? "text-[#F5F5F2]/75" : "text-[#181818]/70";
            const dividerClass = isDark ? "border-white/25" : "border-[#181818]/18";
            const glassVeilClass = isDark
              ? "bg-[#0B0B0D]/55 backdrop-blur-[12px]"
              : "bg-[#FAFAFA]/62 backdrop-blur-[12px]";
            const rimClass = isDark
              ? "border-white/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]"
              : "border-white/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]";

            const gridColsClass =
              card.previews.length <= 1
                ? "grid-cols-1 grid-rows-1"
                : card.previews.length === 2
                ? "grid-cols-2 grid-rows-1"
                : "grid-cols-2 grid-rows-2";

            return (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  if (isCenter) {
                    onSelectCard(card);
                  } else {
                    setActiveIndex(idx);
                  }
                }}
                style={{
                  transform: `translate(-50%, -50%) translate3d(${translateX}px, ${translateY}px, 0) perspective(1400px) rotateY(${rotateY}deg) scale(${scale})`,
                  opacity,
                  zIndex,
                  transition:
                    "transform 620ms cubic-bezier(0.16, 1, 0.3, 1), opacity 520ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 520ms cubic-bezier(0.16, 1, 0.3, 1)",
                  boxShadow: isCenter
                    ? "0 34px 70px -18px rgba(11,11,13,0.34)"
                    : "0 18px 40px -16px rgba(11,11,13,0.20)",
                }}
                className={`absolute top-1/2 left-1/2 flex h-[238px] w-[min(86vw,420px)] cursor-pointer flex-col justify-between overflow-hidden rounded-[16px] border p-5 text-left sm:h-[264px] sm:w-[460px] sm:p-6 ${textClass} ${rimClass} ${
                  isDark ? "bg-[#0B0B0D]" : "bg-[#FAFAFA]"
                }`}
              >
                {/* Full-bleed background collage of up to 4 real references */}
                {card.previews.length > 0 && (
                  <div
                    className={`pointer-events-none absolute inset-0 grid gap-1 p-1 ${gridColsClass}`}
                  >
                    {card.previews.map((media, mIdx) => (
                      <div
                        key={`${card.id}-m-${mIdx}`}
                        className={`relative h-full w-full overflow-hidden rounded-[10px] ${
                          card.previews.length === 3 && mIdx === 0
                            ? "row-span-2"
                            : ""
                        }`}
                      >
                        {media.type === "video" ? (
                          <video
                            src={`${media.url}#t=0.1`}
                            muted
                            playsInline
                            preload="metadata"
                            className="h-full w-full scale-105 object-cover"
                          />
                        ) : (
                          <img
                            src={media.url}
                            alt=""
                            className="h-full w-full scale-105 object-cover"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Liquid Glass Frosted Overlay — blurs references behind text for crisp readability */}
                <div
                  className={`pointer-events-none absolute inset-0 ${glassVeilClass}`}
                />
                {/* Subtle specular sheen across top-left glass edge */}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: isDark
                      ? "linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 42%, rgba(0,0,0,0.18) 100%)"
                      : "linear-gradient(135deg, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0.18) 45%, rgba(24,24,24,0.05) 100%)",
                  }}
                />

                {/* Foreground Crisp Text Layer */}
                <div className="relative z-10 flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono-editorial text-[11px] font-bold tracking-[0.06em]">
                      {card.indexLabel}
                    </span>
                    <span
                      className={`font-mono-editorial text-[10px] uppercase tracking-[0.1em] ${mutedClass}`}
                    >
                      {card.eyebrow}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono-editorial text-[10px] uppercase tracking-[0.08em] ${mutedClass}`}
                    >
                      {card.count} {card.count === 1 ? "item" : "items"}
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 opacity-85" />
                  </div>
                </div>

                <div className="relative z-10 my-auto py-3">
                  <h2 className="truncate text-[clamp(1.85rem,3.6vw,2.65rem)] font-black leading-[0.98] tracking-[-0.04em] drop-shadow-sm">
                    {card.title}
                  </h2>
                  <p
                    className={`mt-2 truncate font-serif-editorial text-lg italic leading-none ${mutedClass}`}
                  >
                    {card.subtitle}
                  </p>
                </div>

                <div
                  className={`relative z-10 flex items-center justify-between border-t pt-3 ${dividerClass}`}
                >
                  <span
                    className={`font-mono-editorial text-[9px] uppercase tracking-[0.1em] ${mutedClass}`}
                  >
                    Satyourday. Vault
                  </span>
                  <span className="font-mono-editorial text-[9px] font-bold uppercase tracking-[0.1em]">
                    {isCenter ? "Open archive" : "Focus"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Card Description + Left/Right Controls directly beneath card */}
        {activeCard && (
          <div className="relative z-20 mt-7 flex w-full max-w-xl flex-col items-center text-center">
            <p className="min-h-[44px] max-w-md text-sm leading-relaxed text-[#6B6B68]">
              {activeCard.description}
            </p>

            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous card"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D8D7D0] bg-white text-[#181818] transition-colors hover:border-[#181818] hover:bg-[#181818] hover:text-[#F5F5F2]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-1.5 px-2">
                {cards.map((c, idx) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Go to ${c.title}`}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === activeIndex
                        ? "w-6 bg-[#181818]"
                        : "w-1.5 bg-[#D8D7D0] hover:bg-[#6B6B68]"
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={goNext}
                aria-label="Next card"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D8D7D0] bg-white text-[#181818] transition-colors hover:border-[#181818] hover:bg-[#181818] hover:text-[#F5F5F2]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onSelectCard(activeCard)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#181818] px-5 py-2 text-xs font-semibold text-[#F5F5F2] transition-colors hover:bg-[#0B0B0D]"
              >
                <span>Buka {activeCard.title}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  aboutSectionRef.current?.scrollIntoView({
                    behavior: "smooth",
                  })
                }
                className="font-mono-editorial text-[10px] uppercase tracking-[0.1em] text-[#6B6B68] transition-colors hover:text-[#181818]"
              >
                Info & Kontak ↓
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 2. Client-Facing Editorial Section (About + Services + Instagram CTA) */}
      <section
        ref={aboutSectionRef}
        className="border-t border-[#D8D7D0] bg-[#FAFAFA] px-6 py-20 sm:px-10 md:py-28"
      >
        <div className="mx-auto max-w-5xl">
          <p className="font-mono-editorial text-[10px] uppercase tracking-[0.14em] text-[#6B6B68]">
            01 / Tentang Archive Ini
          </p>
          <h2 className="mt-4 max-w-3xl text-[clamp(2rem,4.6vw,3.5rem)] font-black leading-[1.02] tracking-[-0.04em] text-[#181818]">
            Ruang kurasi visual{" "}
            <span className="font-serif-editorial font-normal italic text-[#6B6B68]">
              untuk menyamakan arah rasa
            </span>{" "}
            sebelum project dimulai.
          </h2>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#6B6B68]">
            <strong className="font-bold text-[#181818]">
              Vault by Satyourday
            </strong>{" "}
            adalah arsip referensi pribadi berisi potongan foto, motion, video,
            dan desain grafis pilihan. Cocok dipakai buat diskusi bareng klien,
            menentukan mood visual, dan membangun direction yang tepat sejak
            awal.
          </p>

          {/* 3 Services Grid */}
          <div className="mt-16 grid grid-cols-1 gap-6 border-t border-[#D8D7D0] pt-12 md:grid-cols-3">
            <div className="rounded-[10px] border border-[#D8D7D0] bg-[#F3F2EC]/55 p-6">
              <span className="font-mono-editorial text-[10px] uppercase tracking-[0.1em] text-[#6B6B68]">
                01
              </span>
              <h3 className="mt-3 text-lg font-bold tracking-[-0.02em] text-[#181818]">
                Visual Direction
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#6B6B68]">
                Menentukan konsep foto, lighting, palet warna, serta moodboard
                kampanye dan branding agar tetap konsisten.
              </p>
            </div>

            <div className="rounded-[10px] border border-[#D8D7D0] bg-[#F3F2EC]/55 p-6">
              <span className="font-mono-editorial text-[10px] uppercase tracking-[0.1em] text-[#6B6B68]">
                02
              </span>
              <h3 className="mt-3 text-lg font-bold tracking-[-0.02em] text-[#181818]">
                Motion & Video
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#6B6B68]">
                Produksi Reels, kinetic typography, transisi editorial, dan
                pacing video pendek yang tajam serta enak ditonton.
              </p>
            </div>

            <div className="rounded-[10px] border border-[#D8D7D0] bg-[#F3F2EC]/55 p-6">
              <span className="font-mono-editorial text-[10px] uppercase tracking-[0.1em] text-[#6B6B68]">
                03
              </span>
              <h3 className="mt-3 text-lg font-bold tracking-[-0.02em] text-[#181818]">
                Graphic Design
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#6B6B68]">
                Desain poster, layout editorial, sistem tipografi, serta deck
                presentasi yang rapi dan siap dipakai klien.
              </p>
            </div>
          </div>

          {/* Dark Obsidian CTA Block */}
          <div className="mt-16 flex flex-col items-start justify-between gap-8 rounded-[14px] border border-[#181818] bg-[#0B0B0D] p-8 text-[#F5F5F2] sm:p-12 md:flex-row md:items-end">
            <div>
              <p className="font-mono-editorial text-[10px] uppercase tracking-[0.14em] text-[#F5F5F2]/60">
                Punya Ide Project?
              </p>
              <h3 className="mt-3 text-[clamp(1.75rem,3.6vw,2.75rem)] font-black leading-[1.02] tracking-[-0.04em]">
                Yuk diskusi bareng{" "}
                <span className="font-serif-editorial font-normal italic text-[#F5F5F2]/75">
                  Satyourday.
                </span>
              </h3>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[#F5F5F2]/65">
                Kirim referensi yang paling cocok dari Vault ini lewat DM
                Instagram, lalu kita susun konsep & jadwal produksinya.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href="https://www.instagram.com/satyourday.io/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#FAFAFA] px-6 py-3 text-xs font-bold text-[#181818] transition-colors hover:bg-[#F3F2EC]"
              >
                <Instagram className="h-4 w-4" />
                <span>DM @satyourday.io</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>

              <button
                type="button"
                onClick={onEnterAll}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-5 py-3 text-xs font-semibold text-[#F5F5F2] transition-colors hover:bg-white/10"
              >
                <span>Lihat Semua Referensi</span>
              </button>
            </div>
          </div>

          {/* Minimalist Footer */}
          <footer className="mt-14 flex flex-col items-start justify-between gap-3 border-t border-[#D8D7D0] pt-6 sm:flex-row sm:items-center">
            <span className="font-mono-editorial text-[10px] uppercase tracking-[0.1em] text-[#6B6B68]">
              © {new Date().getFullYear()} Vault by Satyourday
            </span>
            <a
              href="https://www.instagram.com/satyourday.io/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-mono-editorial text-[10px] uppercase tracking-[0.1em] text-[#181818] transition-colors hover:text-[#6B6B68]"
            >
              <span>instagram.com/satyourday.io</span>
              <ArrowUpRight className="h-3 w-3" />
            </a>
          </footer>
        </div>
      </section>
    </div>
  );
}
