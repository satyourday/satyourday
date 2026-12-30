"use client";

import { useEffect } from "react";
import {
  X,
  Layers,
  LayoutGrid,
  Plus,
  FolderOpen,
  ArrowUpRight,
  Briefcase,
} from "lucide-react";
import {
  Board,
  CATEGORY_LABELS,
  ReferenceCategory,
} from "@/lib/types";

interface NavDrawerProps {
  open: boolean;
  view: "home" | "portfolio" | "gallery";
  activeCategory: ReferenceCategory | "all";
  activeBoardId: string;
  boards: Board[];
  categoryCounts: Record<ReferenceCategory | "all", number>;
  boardCounts: Record<string, number>;
  canEdit: boolean;
  onClose: () => void;
  onGoHome: () => void;
  onGoPortfolio: () => void;
  onSelectCategory: (cat: ReferenceCategory | "all") => void;
  onSelectBoard: (boardId: string) => void;
  onOpenAdd: () => void;
  onOpenBoards: () => void;
}

const CATEGORY_LIST: ReferenceCategory[] = [
  "photo",
  "video",
  "motion",
  "graphic-design",
];

export function NavDrawer({
  open,
  view,
  activeCategory,
  activeBoardId,
  boards,
  categoryCounts,
  boardCounts,
  canEdit,
  onClose,
  onGoHome,
  onGoPortfolio,
  onSelectCategory,
  onSelectBoard,
  onOpenAdd,
  onOpenBoards,
}: NavDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex bg-[#0B0B0D]/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Vault navigation"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[310px] flex-col border-r border-[#D8D7D0] bg-[#FAFAFA] animate-modal-enter"
      >
        {/* Drawer Header */}
        <div className="flex h-16 items-center justify-between border-b border-[#D8D7D0] px-5">
          <button
            type="button"
            onClick={() => {
              onGoHome();
              onClose();
            }}
            className="flex items-baseline gap-1.5 text-left"
          >
            <span className="text-[19px] font-black tracking-[-0.04em] text-[#181818]">
              Vault
            </span>
            <span className="font-serif-editorial text-[20px] italic text-[#6B6B68]">
              by Satyourday
            </span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#6B6B68] transition-colors hover:bg-[#F3F2EC] hover:text-[#181818]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 overflow-y-auto px-4 py-5">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                onGoHome();
                onClose();
              }}
              className={`flex w-full items-center justify-between rounded-[8px] px-3 py-2.5 text-left text-sm font-bold transition-colors ${
                view === "home"
                  ? "bg-[#181818] text-[#F5F5F2]"
                  : "text-[#181818] hover:bg-[#F3F2EC]"
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Layers className="h-4 w-4" />
                <span>Home</span>
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
            </button>

            <button
              type="button"
              onClick={() => {
                onGoPortfolio();
                onClose();
              }}
              className={`flex w-full items-center justify-between rounded-[8px] px-3 py-2.5 text-left text-sm font-bold transition-colors ${
                view === "portfolio"
                  ? "bg-[#181818] text-[#F5F5F2]"
                  : "text-[#181818] hover:bg-[#F3F2EC]"
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Briefcase className="h-4 w-4" />
                <span>Portofolio</span>
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectCategory("all");
                onClose();
              }}
              className={`flex w-full items-center justify-between rounded-[8px] px-3 py-2.5 text-left text-sm font-bold transition-colors ${
                view === "gallery" &&
                activeCategory === "all" &&
                activeBoardId === "all"
                  ? "bg-[#181818] text-[#F5F5F2]"
                  : "text-[#181818] hover:bg-[#F3F2EC]"
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <LayoutGrid className="h-4 w-4" />
                <span>References</span>
              </span>
              <span className="font-mono-editorial text-[10px] opacity-70">
                {categoryCounts.all || 0}
              </span>
            </button>
          </div>

          {/* Categories */}
          <div className="mt-7">
            <p className="mb-2 px-3 font-mono-editorial text-[10px] uppercase tracking-[0.12em] text-[#6B6B68]">
              Categories
            </p>
            <div className="space-y-0.5">
              {CATEGORY_LIST.map((cat) => {
                const isActive =
                  view === "gallery" &&
                  activeCategory === cat &&
                  activeBoardId === "all";
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      onSelectCategory(cat);
                      onClose();
                    }}
                    className={`flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-[#181818] text-[#F5F5F2]"
                        : "text-[#181818] hover:bg-[#F3F2EC]"
                    }`}
                  >
                    <span>{CATEGORY_LABELS[cat]}</span>
                    <span className="font-mono-editorial text-[10px] opacity-70">
                      {categoryCounts[cat] || 0}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Boards */}
          <div className="mt-7">
            <div className="mb-2 flex items-center justify-between px-3">
              <p className="font-mono-editorial text-[10px] uppercase tracking-[0.12em] text-[#6B6B68]">
                Boards
              </p>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenBoards();
                  }}
                  className="font-mono-editorial text-[10px] text-[#181818] underline-offset-2 hover:underline"
                >
                  Manage
                </button>
              )}
            </div>
            <div className="space-y-0.5">
              {boards.length === 0 ? (
                <p className="px-3 py-2 text-xs text-[#6B6B68]">
                  No boards yet.
                </p>
              ) : (
                boards.map((board) => {
                  const isActive =
                    view === "gallery" && activeBoardId === board.id;
                  return (
                    <button
                      key={board.id}
                      type="button"
                      onClick={() => {
                        onSelectBoard(board.id);
                        onClose();
                      }}
                      className={`flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-[#181818] text-[#F5F5F2]"
                          : "text-[#181818] hover:bg-[#F3F2EC]"
                      }`}
                    >
                      <span className="truncate">{board.name}</span>
                      <span className="ml-2 shrink-0 font-mono-editorial text-[10px] opacity-70">
                        {boardCounts[board.id] || 0}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </nav>

        {/* Owner Quick Actions Footer */}
        {canEdit && (
          <div className="space-y-2 border-t border-[#D8D7D0] bg-[#F3F2EC]/60 p-4">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAdd();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#181818] px-4 py-2.5 text-xs font-semibold text-[#F5F5F2] transition-colors hover:bg-[#0B0B0D]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Reference</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenBoards();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-[#D8D7D0] bg-white px-4 py-2 text-xs font-semibold text-[#181818] transition-colors hover:border-[#181818] hover:bg-[#F3F2EC]"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span>Manage Boards</span>
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
