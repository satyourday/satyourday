"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  FolderOpen,
  LogOut,
  X,
  Upload,
  LayoutGrid,
  CheckSquare,
  Trash2,
  Tag,
  Share2,
  Menu,
  ArrowLeft,
} from "lucide-react";
import {
  AuthState,
  Board,
  CATEGORY_LABELS,
  ReferenceCategory,
  VaultReference,
} from "@/lib/types";
import { createClient } from "@/lib/supabase/client";
import { ReferenceCard } from "./ReferenceCard";
import { DetailModal } from "./DetailModal";
import { AddReferenceModal } from "./AddReferenceModal";
import { BoardsModal } from "./BoardsModal";
import { type DeckCardData } from "./PitchDeckHome";
import { PortfolioHome } from "./PortfolioHome";
import { AboutView } from "./AboutView";

interface VaultClientProps {
  initialItems: VaultReference[];
  initialBoards: Board[];
  auth: AuthState;
}

const CATEGORY_TABS: Array<ReferenceCategory | "all"> = [
  "all",
  "photo",
  "video",
  "motion",
  "graphic-design",
];

function extractDroppedUrl(dt: DataTransfer | null): string | null {
  if (!dt) return null;

  // 1. Parse text/html (cross-tab drag of an <a><img/></a> from Pinterest/Behance/web)
  const html = dt.getData("text/html") || "";
  if (html) {
    const hrefMatch = html.match(/href=["'](https?:\/\/[^"']+)["']/i);
    if (hrefMatch?.[1] && !hrefMatch[1].startsWith("javascript:")) {
      if (/pinterest\.[^/]+\/pin\/|behance\.net\/gallery\/|dribbble\.com\/shots\//i.test(hrefMatch[1])) {
        return hrefMatch[1].replace(/&amp;/g, "&");
      }
    }
    const imgMatch = html.match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i);
    if (hrefMatch?.[1]) return hrefMatch[1].replace(/&amp;/g, "&");
    if (imgMatch?.[1]) return imgMatch[1].replace(/&amp;/g, "&");
  }

  // 2. text/uri-list (standard browser drag URL)
  const uriList = dt.getData("text/uri-list") || "";
  if (uriList) {
    const first = uriList
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line && !line.startsWith("#") && /^https?:\/\//i.test(line));
    if (first) return first;
  }

  // 3. text/plain fallback (handles URLs embedded in text)
  const plain = (dt.getData("text/plain") || "").trim();
  const urlInPlain = plain.match(/https?:\/\/[^\s"'<>]+/i);
  if (urlInPlain?.[0]) {
    return urlInPlain[0];
  }

  return null;
}

export function VaultClient({
  initialItems,
  initialBoards,
  auth,
}: VaultClientProps) {
  const [items, setItems] = useState<VaultReference[]>(initialItems);
  const [boards, setBoards] = useState<Board[]>(initialBoards);
  const canEdit = auth.canEdit;
  const [view, setView] = useState<"work" | "references" | "about">("work");
  const [refMode, setRefMode] = useState<"categories" | "boards">("categories");
  const [category, setCategory] = useState<ReferenceCategory | "all">("all");
  const [boardId, setBoardId] = useState<string>("all");
  const [activeTag, setActiveTag] = useState<string>("");
  const [search, setSearch] = useState<string>("");
  const [columns, setColumns] = useState<number>(4);
  const [menuOpen, setMenuOpen] = useState(false);

  const [selectedItem, setSelectedItem] = useState<VaultReference | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [boardsOpen, setBoardsOpen] = useState(false);
  const [initialUrl, setInitialUrl] = useState<string>("");
  const [initialFile, setInitialFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Bulk selection state
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkTagInput, setBulkTagInput] = useState("");
  const [showBulkTag, setShowBulkTag] = useState(false);

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      if (next.size > 0) setSelectionMode(true);
      return next;
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
    setSelectionMode(false);
    setShowBulkTag(false);
    setBulkTagInput("");
  }, []);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  // Read URL deep-link params on mount (?tab=references&board=yearbook&category=motion)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab");
    const boardParam = params.get("board");
    const catParam = params.get("category") as ReferenceCategory | null;

    if (tabParam === "references" || boardParam || catParam) {
      setView("references");
      if (catParam && ["photo", "video", "motion", "graphic-design"].includes(catParam)) {
        setCategory(catParam);
      }
      if (boardParam) {
        const matched = boards.find(
          (b) => b.slug === boardParam || b.id === boardParam
        );
        if (matched) {
          setRefMode("boards");
          setCategory("all");
          setBoardId(matched.id);
        }
      } else {
        setRefMode("categories");
      }
    } else if (tabParam === "about") {
      setView("about");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Copy direct share link for clients (e.g. ?tab=references&board=yearbook)
  const handleCopyShareLink = useCallback(async () => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.origin);
    url.searchParams.set("tab", "references");
    if (category !== "all") url.searchParams.set("category", category);
    if (boardId !== "all") {
      const b = boards.find((x) => x.id === boardId);
      url.searchParams.set("board", b?.slug || boardId);
    }
    try {
      await navigator.clipboard.writeText(url.toString());
      notify("Link moodboard disalin — siap dikirim ke klien!");
    } catch {
      notify(url.toString());
    }
  }, [boards, boardId, category, notify]);

  // Global Cmd/Ctrl + V paste listener for quick link capture (owner only)
  useEffect(() => {
    if (!canEdit) return;
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (addOpen || selectedItem || boardsOpen) return;

      const text = e.clipboardData?.getData("text/plain")?.trim() || "";
      if (/^https?:\/\/\S+$/i.test(text)) {
        e.preventDefault();
        setInitialFile(null);
        setInitialUrl(text);
        setAddOpen(true);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [canEdit, addOpen, selectedItem, boardsOpen]);

  // Global drag-and-drop overlay for local files AND cross-tab links/images (owner only)
  useEffect(() => {
    if (!canEdit) return;
    let hideTimer: ReturnType<typeof setTimeout> | null = null;

    const clearHideTimer = () => {
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }
    };

    const scheduleHide = () => {
      clearHideTimer();
      hideTimer = setTimeout(() => {
        setIsDragging(false);
      }, 180);
    };

    const onDragOver = (e: DragEvent) => {
      // Must ALWAYS call preventDefault() so the browser enables dropping
      // links/images dragged across split-screen windows.
      e.preventDefault();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = "copy";
      }
      setIsDragging(true);
      scheduleHide();
    };

    const onDragEnter = (e: DragEvent) => {
      e.preventDefault();
      setIsDragging(true);
      scheduleHide();
    };

    const onDragEnd = () => {
      clearHideTimer();
      setIsDragging(false);
    };

    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      clearHideTimer();
      setIsDragging(false);

      const file = e.dataTransfer?.files?.[0];
      if (file) {
        setInitialUrl("");
        setInitialFile(file);
        setAddOpen(true);
        return;
      }

      const droppedUrl = extractDroppedUrl(e.dataTransfer);
      if (droppedUrl) {
        setInitialFile(null);
        setInitialUrl(droppedUrl);
        setAddOpen(true);
      } else {
        notify("Could not detect a link or file. Try Cmd/Ctrl + V.");
      }
    };

    document.addEventListener("dragenter", onDragEnter, true);
    document.addEventListener("dragover", onDragOver, true);
    document.addEventListener("dragend", onDragEnd, true);
    document.addEventListener("drop", onDrop, true);
    return () => {
      clearHideTimer();
      document.removeEventListener("dragenter", onDragEnter, true);
      document.removeEventListener("dragover", onDragOver, true);
      document.removeEventListener("dragend", onDragEnd, true);
      document.removeEventListener("drop", onDrop, true);
    };
  }, [canEdit, notify]);

  const boardMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const b of boards) map[b.id] = b.name;
    return map;
  }, [boards]);

  const boardCounts = useMemo(() => {
    const counts: Record<string, number> = { all: items.length };
    for (const item of items) {
      if (item.board_id) {
        counts[item.board_id] = (counts[item.board_id] || 0) + 1;
      }
    }
    return counts;
  }, [items]);

  const categoryCounts = useMemo(() => {
    const counts: Record<ReferenceCategory | "all", number> = {
      all: items.length,
      photo: 0,
      video: 0,
      motion: 0,
      "graphic-design": 0,
    };
    for (const item of items) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return counts;
  }, [items]);

  const handleSelectDeckCard = useCallback((card: DeckCardData) => {
    setActiveTag("");
    setSearch("");
    if (card.target.kind === "all") {
      setRefMode("categories");
      setCategory("all");
      setBoardId("all");
    } else if (card.target.kind === "category") {
      setRefMode("categories");
      setCategory(card.target.category);
      setBoardId("all");
    } else {
      setRefMode("boards");
      setCategory("all");
      setBoardId(card.target.boardId);
    }
    setView("references");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const allTags = useMemo(() => {
    const freq: Record<string, number> = {};
    for (const item of items) {
      if (category !== "all" && item.category !== category) continue;
      if (boardId !== "all" && item.board_id !== boardId) continue;
      for (const t of item.tags) {
        freq[t] = (freq[t] || 0) + 1;
      }
    }
    return Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([tag]) => tag);
  }, [items, category, boardId]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (boardId !== "all" && item.board_id !== boardId) return false;
      if (activeTag && !item.tags.includes(activeTag)) return false;
      if (q) {
        const hay = `${item.title} ${item.notes} ${item.source_domain || ""} ${item.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, category, boardId, activeTag, search]);

  const columnClass = useMemo(() => {
    switch (columns) {
      case 2:
        return "columns-1 sm:columns-2";
      case 3:
        return "columns-1 sm:columns-2 lg:columns-3";
      case 4:
        return "columns-2 md:columns-3 lg:columns-4";
      case 5:
        return "columns-2 md:columns-3 lg:columns-4 xl:columns-5";
      case 6:
        return "columns-2 sm:columns-3 md:columns-4 lg:columns-5 xl:columns-6";
      default:
        return "columns-2 md:columns-3 lg:columns-4";
    }
  }, [columns]);

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/login";
  };

  const openAddModal = () => {
    setInitialUrl("");
    setInitialFile(null);
    setAddOpen(true);
  };

  const selectedIndex = useMemo(() => {
    if (!selectedItem) return -1;
    return filteredItems.findIndex((x) => x.id === selectedItem.id);
  }, [selectedItem, filteredItems]);

  const handleBulkUpdate = async (patch: {
    board_id?: string | null;
    category?: ReferenceCategory;
    add_tags?: string[];
  }) => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setBulkBusy(true);
    try {
      const res = await fetch("/api/references/bulk", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, ...patch }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Bulk update failed.");
      const updatedMap = new Map<string, VaultReference>();
      for (const row of data.items as VaultReference[]) {
        updatedMap.set(row.id, row);
      }
      setItems((prev) => prev.map((item) => updatedMap.get(item.id) || item));
      notify(`Updated ${ids.length} ${ids.length === 1 ? "item" : "items"}.`);
      clearSelection();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Bulk update failed.");
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setBulkBusy(true);
    try {
      const res = await fetch("/api/references/bulk", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Bulk delete failed.");
      const idSet = new Set(ids);
      setItems((prev) => prev.filter((item) => !idSet.has(item.id)));
      notify(`Deleted ${ids.length} ${ids.length === 1 ? "item" : "items"}.`);
      clearSelection();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Bulk delete failed.");
    } finally {
      setBulkBusy(false);
    }
  };

  const handleSelectAllFiltered = () => {
    setSelectionMode(true);
    setSelectedIds(new Set(filteredItems.map((i) => i.id)));
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#FAFAFA] text-[#181818]">
      {/* Sticky Horizontal Studio Header — Satyourday. */}
      <header className="sticky top-0 z-30 border-b border-[#D8D7D0] bg-[#FAFAFA]/95 backdrop-blur-md">
        <div className="relative mx-auto flex h-14 max-w-[1920px] items-center justify-between gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
          {/* Left: Burger Menu + Satyourday. Wordmark */}
          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <div className="relative">
              <button
                type="button"
                aria-label="Toggle navigation menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((prev) => !prev)}
                className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                  menuOpen
                    ? "border-[#181818] bg-[#181818] text-[#F5F5F2]"
                    : "border-[#D8D7D0] bg-white text-[#181818] hover:border-[#181818] hover:bg-[#F3F2EC]"
                }`}
              >
                {menuOpen ? (
                  <X className="h-4 w-4" />
                ) : (
                  <Menu className="h-4 w-4" />
                )}
              </button>

              {menuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setMenuOpen(false)}
                  />
                  <nav className="absolute top-[calc(100%+10px)] left-0 z-50 flex w-52 flex-col gap-1 rounded-[12px] border border-[#D8D7D0] bg-[#FAFAFA] p-2 shadow-[0_20px_50px_-16px_rgba(11,11,13,0.22)]">
                    {(
                      [
                        { id: "work", label: "Work" },
                        { id: "references", label: "References" },
                        { id: "about", label: "About" },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setView(tab.id);
                          setMenuOpen(false);
                          clearSelection();
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className={`flex w-full items-center justify-between rounded-[8px] px-3.5 py-2.5 text-left text-xs font-semibold transition-all duration-150 ${
                          view === tab.id
                            ? "bg-[#181818] text-[#F5F5F2]"
                            : "text-[#181818] hover:bg-[#F3F2EC]"
                        }`}
                      >
                        <span>{tab.label}</span>
                        {view === tab.id && (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#F5F5F2]" />
                        )}
                      </button>
                    ))}
                  </nav>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setView("work");
                setMenuOpen(false);
                setCategory("all");
                setBoardId("all");
                setActiveTag("");
                setSearch("");
                clearSelection();
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="flex shrink-0 items-baseline text-left"
            >
              <span className="text-[20px] font-black tracking-[-0.045em] text-[#181818] sm:text-[22px]">
                Satyourday<span className="text-[#6B6B68]">.</span>
              </span>
            </button>
          </div>

          {/* Right Controls */}
          <div className="flex shrink-0 items-center gap-2">
            {view === "references" && canEdit && (
              <>
                <button
                  type="button"
                  onClick={() => setBoardsOpen(true)}
                  className="hidden items-center gap-1.5 rounded-full border border-[#D8D7D0] bg-white px-3.5 py-2 text-xs font-semibold text-[#181818] transition-colors hover:border-[#181818] hover:bg-[#F3F2EC] sm:inline-flex"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  <span>Boards</span>
                </button>

                <button
                  type="button"
                  onClick={openAddModal}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#181818] px-3.5 py-1.5 text-xs font-semibold text-[#F5F5F2] transition-all hover:bg-[#0B0B0D] sm:px-4 sm:py-2"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </button>
              </>
            )}

            {auth.mode === "supabase" && canEdit && (
              <button
                type="button"
                onClick={handleSignOut}
                title={`Sign out (${auth.email || ""})`}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#D8D7D0] bg-white text-[#6B6B68] transition-colors hover:border-[#181818] hover:text-[#181818] sm:h-9 sm:w-9"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            )}

            {auth.mode === "supabase" && !canEdit && (
              <a
                href="/login"
                className="inline-flex items-center rounded-full border border-[#D8D7D0] bg-white px-3 py-1.5 text-xs font-semibold text-[#181818] transition-colors hover:border-[#181818] sm:px-3.5 sm:py-2"
              >
                Sign in
              </a>
            )}
          </div>
        </div>

        {/* Filter Bar (References / Vault View only) */}
        {view === "references" && (
        <div className="border-t border-[#D8D7D0]/70 bg-[#FAFAFA]">
          <div className="mx-auto flex max-w-[1920px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
              {/* Top Mode Switch: Kategori | Boards */}
              <div className="inline-flex shrink-0 items-center rounded-full border border-[#D8D7D0] bg-[#F3F2EC]/80 p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setRefMode("categories");
                    setBoardId("all");
                    setActiveTag("");
                  }}
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-all duration-150 ${
                    refMode === "categories"
                      ? "bg-[#181818] text-[#F5F5F2]"
                      : "text-[#6B6B68] hover:text-[#181818]"
                  }`}
                >
                  Kategori
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRefMode("boards");
                    setCategory("all");
                    setBoardId("all");
                    setActiveTag("");
                    clearSelection();
                  }}
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-all duration-150 ${
                    refMode === "boards"
                      ? "bg-[#181818] text-[#F5F5F2]"
                      : "text-[#6B6B68] hover:text-[#181818]"
                  }`}
                >
                  Boards
                </button>
              </div>

              {refMode === "categories" ? (
                <>
                  <span className="h-4 w-px shrink-0 bg-[#D8D7D0]" />
                  {CATEGORY_TABS.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setCategory(cat);
                        setBoardId("all");
                        setActiveTag("");
                      }}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 ${
                        category === cat
                          ? "bg-[#181818] text-[#F5F5F2]"
                          : "text-[#6B6B68] hover:bg-[#F3F2EC] hover:text-[#181818]"
                      }`}
                    >
                      {CATEGORY_LABELS[cat]}
                    </button>
                  ))}
                </>
              ) : boardId !== "all" ? (
                <>
                  <span className="h-4 w-px shrink-0 bg-[#D8D7D0]" />
                  <button
                    type="button"
                    onClick={() => {
                      setBoardId("all");
                      setActiveTag("");
                      clearSelection();
                    }}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#D8D7D0] bg-white px-3 py-1 text-xs font-semibold text-[#181818] transition-colors hover:border-[#181818] hover:bg-[#F3F2EC]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Semua Boards</span>
                  </button>
                  <span className="shrink-0 px-1 text-xs font-bold text-[#181818]">
                    {boardMap[boardId] || "Board"}
                  </span>
                </>
              ) : (
                <span className="shrink-0 pl-1 font-mono-editorial text-[10px] uppercase tracking-[0.08em] text-[#6B6B68]">
                  {boards.length} {boards.length === 1 ? "board" : "boards"}
                </span>
              )}
            </div>

            {/* Right: Share Link + Search + Select + Item count + Masonry Density Slider */}
            <div className="hidden items-center gap-3 lg:flex">
              <div className="relative w-52 xl:w-64">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6B6B68]" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari referensi..."
                  className="w-full rounded-full border border-[#D8D7D0] bg-[#F3F2EC]/60 py-1.5 pr-7 pl-8 text-xs text-[#181818] placeholder-[#6B6B68] outline-none focus:border-[#181818] focus:bg-white"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#6B6B68] hover:text-[#181818]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => void handleCopyShareLink()}
                title="Copy direct share link for client"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D7D0] bg-white px-3 py-1 text-[11px] font-semibold text-[#181818] transition-colors hover:border-[#181818] hover:bg-[#F3F2EC]"
              >
                <Share2 className="h-3 w-3" />
                <span>Share Link</span>
              </button>

              {canEdit && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      if (selectionMode) clearSelection();
                      else setSelectionMode(true);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                      selectionMode
                        ? "border-[#181818] bg-[#181818] text-[#F5F5F2]"
                        : "border-[#D8D7D0] bg-white text-[#181818] hover:border-[#181818] hover:bg-[#F3F2EC]"
                    }`}
                  >
                    <CheckSquare className="h-3 w-3" />
                    <span>{selectionMode ? "Done" : "Select"}</span>
                  </button>
                </>
              )}

              <span className="h-4 w-px bg-[#D8D7D0]" />
              <span className="font-mono-editorial text-[10px] uppercase tracking-[0.08em] text-[#6B6B68]">
                {filteredItems.length} {filteredItems.length === 1 ? "item" : "items"}
              </span>
              <div className="flex items-center gap-2">
                <LayoutGrid className="h-3.5 w-3.5 text-[#6B6B68]" />
                <input
                  type="range"
                  min={2}
                  max={6}
                  step={1}
                  value={columns}
                  onChange={(e) => setColumns(Number(e.target.value))}
                  aria-label="Masonry column density"
                  className="vault-slider w-20"
                />
                <span className="w-5 font-mono-editorial text-[10px] text-[#6B6B68]">
                  {columns}c
                </span>
              </div>
            </div>
          </div>

          {/* Mobile Search + Share Link */}
          <div className="flex items-center gap-2 px-4 pb-3 md:hidden">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6B6B68]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari referensi..."
                className="w-full rounded-full border border-[#D8D7D0] bg-[#F3F2EC]/60 py-2 pr-4 pl-9 text-sm outline-none focus:border-[#181818] focus:bg-white"
              />
            </div>
            <button
              type="button"
              onClick={() => void handleCopyShareLink()}
              aria-label="Share moodboard link"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D8D7D0] bg-white text-[#181818]"
            >
              <Share2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        )}
      </header>

      {view === "work" ? (
        <PortfolioHome
          items={items}
          boards={boards}
          canEdit={canEdit}
          onSelectDeckCard={handleSelectDeckCard}
          onGoReferences={() => {
            setCategory("all");
            setBoardId("all");
            setActiveTag("");
            setView("references");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      ) : view === "about" ? (
        <AboutView
          onGoWork={() => {
            setView("work");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onGoReferences={() => {
            setCategory("all");
            setBoardId("all");
            setActiveTag("");
            setView("references");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      ) : refMode === "boards" && boardId === "all" ? (
        <main className="mx-auto max-w-[1920px] px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono-editorial text-[10px] uppercase tracking-[0.14em] text-[#6B6B68]">
                Moodboards · All Categories
              </p>
              <h1 className="mt-1.5 text-[clamp(1.75rem,3.4vw,2.5rem)] font-black leading-none tracking-[-0.04em] text-[#181818]">
                Boards{" "}
                <span className="font-serif-editorial font-normal italic text-[#6B6B68]">
                  terkurasi.
                </span>
              </h1>
            </div>
            {canEdit && (
              <button
                type="button"
                onClick={() => setBoardsOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D7D0] bg-white px-4 py-2 text-xs font-semibold text-[#181818] transition-colors hover:border-[#181818] hover:bg-[#F3F2EC]"
              >
                <FolderOpen className="h-3.5 w-3.5" />
                <span>Kelola Boards</span>
              </button>
            )}
          </div>

          {boards.length === 0 ? (
            <div className="flex min-h-[40vh] flex-col items-center justify-center rounded-[10px] border border-dashed border-[#D8D7D0] bg-[#F3F2EC]/40 px-6 py-16 text-center">
              <p className="font-serif-editorial text-2xl italic text-[#181818]">
                Belum ada board yang dibuat.
              </p>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setBoardsOpen(true)}
                  className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#181818] px-5 py-2.5 text-xs font-semibold text-[#F5F5F2] hover:bg-[#0B0B0D]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Buat Board Pertama</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {boards.map((board) => {
                const boardItems = items.filter((i) => i.board_id === board.id);
                const previews = boardItems.slice(0, 4);
                return (
                  <button
                    key={board.id}
                    type="button"
                    onClick={() => {
                      setCategory("all");
                      setActiveTag("");
                      setSearch("");
                      setBoardId(board.id);
                      clearSelection();
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="group flex flex-col overflow-hidden rounded-[12px] border border-[#D8D7D0] bg-white text-left transition-all duration-200 hover:border-[#181818]"
                  >
                    <div className="grid aspect-[4/3] w-full grid-cols-2 grid-rows-2 gap-1 bg-[#F3F2EC] p-1">
                      {previews.length === 0 ? (
                        <div className="col-span-2 row-span-2 flex items-center justify-center font-mono-editorial text-[10px] uppercase tracking-[0.1em] text-[#6B6B68]">
                          Empty Board
                        </div>
                      ) : (
                        [0, 1, 2, 3].map((slot) => {
                          const ref = previews[slot];
                          if (!ref) {
                            return (
                              <div
                                key={`${board.id}-empty-${slot}`}
                                className="h-full w-full rounded-[8px] bg-[#E8E7E0]/70"
                              />
                            );
                          }
                          const isVid =
                            ref.media_type === "video" && !ref.thumbnail_url;
                          const src = ref.thumbnail_url || ref.media_url;
                          return (
                            <div
                              key={ref.id}
                              className="relative h-full w-full overflow-hidden rounded-[8px] bg-[#0B0B0D]"
                            >
                              {isVid ? (
                                <video
                                  src={`${src}#t=0.1`}
                                  muted
                                  playsInline
                                  preload="metadata"
                                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                />
                              ) : (
                                <img
                                  src={src}
                                  alt=""
                                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                />
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                    <div className="flex items-start justify-between gap-3 p-4">
                      <div className="min-w-0">
                        <h2 className="truncate text-base font-bold tracking-[-0.02em] text-[#181818]">
                          {board.name}
                        </h2>
                        {board.description && (
                          <p className="mt-1 line-clamp-1 text-xs text-[#6B6B68]">
                            {board.description}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 rounded-full border border-[#D8D7D0] bg-[#F3F2EC] px-2.5 py-0.5 font-mono-editorial text-[10px] font-bold text-[#181818]">
                        {boardItems.length}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </main>
      ) : (
        <>
      {/* Subtle Tag Strip */}
      {allTags.length > 0 && (
        <div className="mx-auto flex max-w-[1920px] items-center gap-2 overflow-x-auto px-4 pt-4 sm:px-6 lg:px-8 no-scrollbar">
          {activeTag && (
            <button
              type="button"
              onClick={() => setActiveTag("")}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#181818] px-2.5 py-1 font-mono-editorial text-[10px] text-[#F5F5F2]"
            >
              <span>#{activeTag}</span>
              <X className="h-3 w-3" />
            </button>
          )}
          {allTags
            .filter((t) => t !== activeTag)
            .map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveTag(tag)}
                className="shrink-0 rounded-full border border-[#D8D7D0]/80 bg-white px-2.5 py-1 font-mono-editorial text-[10px] text-[#6B6B68] transition-colors hover:border-[#181818] hover:text-[#181818]"
              >
                #{tag}
              </button>
            ))}
          {canEdit && (
            <span className="ml-auto hidden shrink-0 font-mono-editorial text-[10px] text-[#6B6B68]/80 xl:inline">
              Tip: Cmd/Ctrl + V any link anywhere to save
            </span>
          )}
        </div>
      )}

      {/* Main Masonry Waterfall Gallery */}
      <main className="mx-auto max-w-[1920px] px-4 py-6 sm:px-6 lg:px-8">
        {filteredItems.length === 0 ? (
          <div className="flex min-h-[50vh] flex-col items-center justify-center rounded-[8px] border border-dashed border-[#D8D7D0] bg-[#F3F2EC]/40 px-6 py-16 text-center">
            <p className="font-serif-editorial text-3xl italic text-[#181818]">
              Nothing matches this filter yet.
            </p>
            <p className="mt-2 max-w-sm text-sm text-[#6B6B68]">
              Paste a link from anywhere (Cmd/Ctrl + V), drag a file onto the page, or click Add.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-[#181818] px-5 py-2.5 text-xs font-semibold text-[#F5F5F2] hover:bg-[#0B0B0D]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Reference</span>
            </button>
          </div>
        ) : (
          <div className={`${columnClass} gap-5`}>
            {filteredItems.map((item, idx) => (
              <ReferenceCard
                key={item.id}
                item={item}
                boardName={item.board_id ? boardMap[item.board_id] : undefined}
                index={idx}
                selected={canEdit && selectedIds.has(item.id)}
                selectionMode={canEdit && selectionMode}
                onToggleSelect={canEdit ? toggleSelect : undefined}
                onOpen={setSelectedItem}
              />
            ))}
          </div>
        )}
      </main>
        </>
      )}

      {/* Global Drag & Drop Overlay (responsive for split-screen windows) */}
      {isDragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#0B0B0D]/75 p-4 backdrop-blur-sm sm:p-8">
          <div className="flex h-full w-full flex-col items-center justify-center rounded-[12px] border-2 border-dashed border-[#F5F5F2] px-6 py-10 text-center text-[#F5F5F2]">
            <Upload className="mb-3 h-9 w-9" />
            <p className="text-xl font-bold tracking-[-0.03em] sm:text-2xl">
              Drop link, image, or file
            </p>
            <p className="mt-1 font-mono-editorial text-[11px] text-[#F5F5F2]/80">
              Auto-detects Pinterest pins, web links, images & videos
            </p>
          </div>
        </div>
      )}

      {/* Modals */}
      <DetailModal
        item={selectedItem}
        boards={boards}
        readOnly={!canEdit}
        hasPrev={selectedIndex > 0}
        hasNext={selectedIndex >= 0 && selectedIndex < filteredItems.length - 1}
        positionLabel={
          selectedIndex >= 0
            ? `${selectedIndex + 1} / ${filteredItems.length}`
            : undefined
        }
        onPrev={() => {
          if (selectedIndex > 0) {
            setSelectedItem(filteredItems[selectedIndex - 1]);
          }
        }}
        onNext={() => {
          if (selectedIndex >= 0 && selectedIndex < filteredItems.length - 1) {
            setSelectedItem(filteredItems[selectedIndex + 1]);
          }
        }}
        onClose={() => setSelectedItem(null)}
        onUpdated={(updated) => {
          setItems((prev) =>
            prev.map((x) => (x.id === updated.id ? updated : x))
          );
          setSelectedItem(updated);
        }}
        onDeleted={(id) => {
          setItems((prev) => prev.filter((x) => x.id !== id));
          setSelectedIds((prev) => {
            const next = new Set(prev);
            next.delete(id);
            return next;
          });
        }}
        onNotify={notify}
      />

      <AddReferenceModal
        open={addOpen}
        boards={boards}
        existingItems={items}
        initialUrl={initialUrl}
        initialFile={initialFile}
        onClose={() => setAddOpen(false)}
        onCreated={(created) => {
          setItems((prev) => [created, ...prev]);
        }}
        onOpenExisting={(existing) => setSelectedItem(existing)}
        onNotify={notify}
      />

      <BoardsModal
        open={boardsOpen}
        boards={boards}
        activeBoardId={boardId}
        counts={boardCounts}
        onClose={() => setBoardsOpen(false)}
        onSelectBoard={setBoardId}
        onCreated={(board) => {
          setBoards((prev) =>
            [...prev, board].sort((a, b) => a.name.localeCompare(b.name))
          );
        }}
        onDeleted={(id) => {
          setBoards((prev) => prev.filter((b) => b.id !== id));
          setItems((prev) =>
            prev.map((item) =>
              item.board_id === id ? { ...item, board_id: null } : item
            )
          );
          if (boardId === id) setBoardId("all");
        }}
        onNotify={notify}
      />

      {/* Floating Bulk Action Bar */}
      {canEdit && selectedIds.size > 0 && (
        <div className="fixed bottom-6 left-1/2 z-40 flex max-w-[95vw] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-full border border-white/15 bg-[#181818] px-4 py-2.5 text-[#F5F5F2] shadow-2xl animate-modal-enter">
          <span className="px-1 font-mono-editorial text-[11px] font-bold">
            {selectedIds.size} selected
          </span>

          <button
            type="button"
            onClick={handleSelectAllFiltered}
            className="rounded-full px-2.5 py-1 text-[11px] text-[#F5F5F2]/80 transition-colors hover:bg-white/10 hover:text-[#F5F5F2]"
          >
            All ({filteredItems.length})
          </button>

          <span className="h-4 w-px bg-white/20" />

          <select
            disabled={bulkBusy}
            defaultValue=""
            onChange={(e) => {
              const val = e.target.value;
              if (val === "") return;
              void handleBulkUpdate({ board_id: val === "__none__" ? null : val });
              e.target.value = "";
            }}
            aria-label="Move selected to board"
            className="rounded-full border border-white/20 bg-[#1A1A1C] px-3 py-1 text-[11px] font-medium text-[#F5F5F2] outline-none hover:border-white/40 disabled:opacity-50"
          >
            <option value="" disabled>
              Move to board...
            </option>
            <option value="__none__">No board</option>
            {boards.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <select
            disabled={bulkBusy}
            defaultValue=""
            onChange={(e) => {
              const val = e.target.value as ReferenceCategory | "";
              if (!val) return;
              void handleBulkUpdate({ category: val });
              e.target.value = "";
            }}
            aria-label="Set category for selected"
            className="rounded-full border border-white/20 bg-[#1A1A1C] px-3 py-1 text-[11px] font-medium text-[#F5F5F2] outline-none hover:border-white/40 disabled:opacity-50"
          >
            <option value="" disabled>
              Set category...
            </option>
            {(["photo", "video", "motion", "graphic-design"] as ReferenceCategory[]).map(
              (cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat]}
                </option>
              )
            )}
          </select>

          {showBulkTag ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const tags = bulkTagInput
                  .split(",")
                  .map((t) => t.trim().toLowerCase())
                  .filter(Boolean);
                if (tags.length > 0) {
                  void handleBulkUpdate({ add_tags: tags });
                }
              }}
              className="flex items-center gap-1"
            >
              <input
                type="text"
                autoFocus
                value={bulkTagInput}
                onChange={(e) => setBulkTagInput(e.target.value)}
                placeholder="tag1, tag2"
                className="w-28 rounded-full border border-white/25 bg-[#0B0B0D] px-2.5 py-1 text-[11px] text-[#F5F5F2] outline-none focus:border-white"
              />
              <button
                type="submit"
                disabled={bulkBusy}
                className="rounded-full bg-[#F5F5F2] px-2.5 py-1 text-[11px] font-bold text-[#181818]"
              >
                Add
              </button>
            </form>
          ) : (
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => setShowBulkTag(true)}
              className="inline-flex items-center gap-1 rounded-full border border-white/20 px-3 py-1 text-[11px] font-medium text-[#F5F5F2] transition-colors hover:bg-white/10 disabled:opacity-50"
            >
              <Tag className="h-3 w-3" />
              <span>Tag</span>
            </button>
          )}

          <button
            type="button"
            disabled={bulkBusy}
            onClick={handleBulkDelete}
            className="inline-flex items-center gap-1 rounded-full bg-[#FAFAFA] px-3 py-1 text-[11px] font-semibold text-[#181818] transition-colors hover:bg-[#F3F2EC] disabled:opacity-50"
          >
            <Trash2 className="h-3 w-3" />
            <span>Delete</span>
          </button>

          <button
            type="button"
            onClick={clearSelection}
            aria-label="Clear selection"
            className="flex h-6 w-6 items-center justify-center rounded-full text-[#F5F5F2]/70 transition-colors hover:bg-white/15 hover:text-[#F5F5F2]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Minimal Toast */}
      {toast && (
        <div
          className={`fixed right-6 z-50 rounded-full bg-[#181818] px-5 py-2.5 text-xs font-semibold text-[#F5F5F2] shadow-lg animate-modal-enter ${
            selectedIds.size > 0 ? "bottom-24" : "bottom-6"
          }`}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
