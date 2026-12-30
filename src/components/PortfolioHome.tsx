"use client";

import { useRef } from "react";
import { ArrowUpRight, Instagram } from "lucide-react";
import { Board, VaultReference } from "@/lib/types";
import { PortfolioView } from "./PortfolioView";
import { PitchDeckHome, type DeckCardData } from "./PitchDeckHome";

interface PortfolioHomeProps {
  items: VaultReference[];
  boards: Board[];
  canEdit: boolean;
  onSelectDeckCard: (card: DeckCardData) => void;
  onGoReferences: () => void;
}

export function PortfolioHome({
  items,
  boards,
  canEdit,
  onSelectDeckCard,
  onGoReferences,
}: PortfolioHomeProps) {
  const workRef = useRef<HTMLDivElement | null>(null);

  return (
    <div className="w-full bg-[#FAFAFA]">
      {/* 1. Editorial Studio Hero */}
      <section className="relative overflow-hidden border-b border-[#D8D7D0] bg-gradient-to-b from-[#FAFAFA] via-[#FAFAFA] to-[#F3F2EC]/60 px-6 py-16 sm:px-10 md:py-24">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.38]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #D8D7D0 1px, transparent 1px), linear-gradient(to bottom, #D8D7D0 1px, transparent 1px)",
            backgroundSize: "72px 72px",
          }}
        />

        <div className="relative z-10 mx-auto max-w-6xl">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#D8D7D0] bg-[#FAFAFA] px-3 py-1 font-mono-editorial text-[10px] uppercase tracking-[0.12em] text-[#181818]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#181818]" />
              Satyourday. · Creative Portfolio
            </span>
            <span className="font-mono-editorial text-[10px] uppercase tracking-[0.1em] text-[#6B6B68]">
              {items.length} curated references in Vault
            </span>
          </div>

          <h1 className="mt-6 max-w-4xl text-[clamp(2.6rem,6vw,4.9rem)] font-black leading-[0.95] tracking-[-0.045em] text-[#181818]">
            Visual direction,{" "}
            <span className="font-serif-editorial font-normal italic text-[#6B6B68]">
              motion &amp; graphic
            </span>{" "}
            design.
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-[#6B6B68]">
            Portofolio karya pilihan{" "}
            <strong className="font-bold text-[#181818]">Satyourday.</strong> —
            dilengkapi arsip referensi visual terkurasi yang bisa kamu telusuri
            langsung untuk menyamakan arah konsep sebelum produksi.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                workRef.current?.scrollIntoView({ behavior: "smooth" })
              }
              className="inline-flex items-center gap-1.5 rounded-full bg-[#181818] px-6 py-3 text-xs font-bold text-[#F5F5F2] transition-colors hover:bg-[#0B0B0D]"
            >
              <span>Lihat Karya</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={onGoReferences}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D7D0] bg-white px-5 py-3 text-xs font-semibold text-[#181818] transition-colors hover:border-[#181818] hover:bg-[#F3F2EC]"
            >
              <span>Jelajahi References</span>
            </button>

            <a
              href="https://www.instagram.com/satyourday.io/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 font-mono-editorial text-[10px] uppercase tracking-[0.1em] text-[#6B6B68] transition-colors hover:text-[#181818]"
            >
              <Instagram className="h-3.5 w-3.5" />
              <span>@satyourday.io</span>
            </a>
          </div>
        </div>
      </section>

      {/* 2. Selected Work (Dynamic Portfolio from Supabase) */}
      <div ref={workRef}>
        <PortfolioView
          canEdit={canEdit}
          embedded
          onGoHome={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          onGoReferences={onGoReferences}
        />
      </div>

      {/* 3. Teaser: Explore Visual References (Single Continuous Drafting Grid!) */}
      <section className="relative overflow-hidden border-t border-[#D8D7D0] bg-gradient-to-b from-[#FAFAFA] via-[#F3F2EC]/75 to-[#EAE9E2]/55">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.42]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #D8D7D0 1px, transparent 1px), linear-gradient(to bottom, #D8D7D0 1px, transparent 1px)",
            backgroundSize: "72px 72px",
          }}
        />

        <div className="relative z-10 mx-auto max-w-6xl px-6 pt-16 sm:px-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono-editorial text-[10px] uppercase tracking-[0.14em] text-[#6B6B68]">
                Vault · Client Moodboards
              </p>
              <h2 className="mt-2 text-[clamp(1.85rem,3.8vw,2.9rem)] font-black leading-[1.02] tracking-[-0.04em] text-[#181818]">
                Explore visual{" "}
                <span className="font-serif-editorial font-normal italic text-[#6B6B68]">
                  references.
                </span>
              </h2>
            </div>
            <button
              type="button"
              onClick={onGoReferences}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D7D0] bg-white px-4 py-2 text-xs font-semibold text-[#181818] transition-colors hover:border-[#181818] hover:bg-[#F3F2EC]"
            >
              <span>Buka Semua ({items.length})</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="relative z-10">
          <PitchDeckHome
            items={items}
            boards={boards}
            compact
            onSelectCard={onSelectDeckCard}
            onEnterAll={onGoReferences}
          />
        </div>
      </section>
    </div>
  );
}
