"use client";

import { useState } from "react";
import { X, Plus, Trash2, FolderOpen } from "lucide-react";
import { Board } from "@/lib/types";

interface BoardsModalProps {
  open: boolean;
  boards: Board[];
  activeBoardId: string;
  counts: Record<string, number>;
  onClose: () => void;
  onSelectBoard: (boardId: string) => void;
  onCreated: (board: Board) => void;
  onDeleted: (id: string) => void;
  onNotify: (msg: string) => void;
}

export function BoardsModal({
  open,
  boards,
  activeBoardId,
  counts,
  onClose,
  onSelectBoard,
  onCreated,
  onDeleted,
  onNotify,
}: BoardsModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  if (!open) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      const res = await fetch("/api/boards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), description: description.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create board.");
      onCreated(data.board);
      setName("");
      setDescription("");
      onNotify(`Board "${data.board.name}" created.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to create board.");
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string, boardName: string) => {
    try {
      const res = await fetch(`/api/boards/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete board.");
      onDeleted(id);
      onNotify(`Board "${boardName}" deleted.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to delete board.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0B0D]/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-[8px] border border-[#D8D7D0] bg-[#FAFAFA] animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#D8D7D0] px-6 py-4">
          <div className="flex items-center gap-2">
            <FolderOpen className="h-4 w-4 text-[#181818]" />
            <h2 className="text-base font-bold tracking-[-0.02em] text-[#181818]">
              Boards
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#6B6B68] transition-colors hover:bg-[#F3F2EC] hover:text-[#181818]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleCreate}
          className="space-y-3 border-b border-[#D8D7D0] bg-[#F3F2EC]/60 px-6 py-4"
        >
          <div className="flex gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="New board name (e.g. Brand Identity)"
              className="flex-1 rounded-[6px] border border-[#D8D7D0] bg-white px-3 py-2 text-sm text-[#181818] outline-none focus:border-[#181818]"
            />
            <button
              type="submit"
              disabled={creating || !name.trim()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#181818] px-4 py-2 text-xs font-semibold text-[#F5F5F2] transition-colors hover:bg-[#0B0B0D] disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create</span>
            </button>
          </div>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional short note..."
            className="w-full rounded-[6px] border border-[#D8D7D0] bg-white px-3 py-1.5 text-xs text-[#181818] outline-none focus:border-[#181818]"
          />
        </form>

        <div className="max-h-[340px] divide-y divide-[#D8D7D0]/70 overflow-y-auto px-2 py-2">
          <button
            type="button"
            onClick={() => {
              onSelectBoard("all");
              onClose();
            }}
            className={`flex w-full items-center justify-between rounded-[6px] px-4 py-3 text-left transition-colors ${
              activeBoardId === "all"
                ? "bg-[#181818] text-[#F5F5F2]"
                : "text-[#181818] hover:bg-[#F3F2EC]"
            }`}
          >
            <span className="text-sm font-bold">All References</span>
            <span className="font-mono-editorial text-[10px] opacity-75">
              {counts.all || 0}
            </span>
          </button>

          {boards.map((board) => (
            <div
              key={board.id}
              className={`flex items-center justify-between gap-3 rounded-[6px] px-4 py-3 transition-colors ${
                activeBoardId === board.id
                  ? "bg-[#181818] text-[#F5F5F2]"
                  : "text-[#181818] hover:bg-[#F3F2EC]"
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  onSelectBoard(board.id);
                  onClose();
                }}
                className="min-w-0 flex-1 text-left"
              >
                <p className="truncate text-sm font-bold">{board.name}</p>
                {board.description && (
                  <p
                    className={`truncate text-xs ${
                      activeBoardId === board.id
                        ? "text-[#F5F5F2]/70"
                        : "text-[#6B6B68]"
                    }`}
                  >
                    {board.description}
                  </p>
                )}
              </button>
              <div className="flex shrink-0 items-center gap-2">
                <span className="font-mono-editorial text-[10px] opacity-75">
                  {counts[board.id] || 0}
                </span>
                <button
                  type="button"
                  onClick={() => handleDelete(board.id, board.name)}
                  title="Delete board"
                  className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                    activeBoardId === board.id
                      ? "text-[#F5F5F2]/70 hover:bg-white/15 hover:text-[#F5F5F2]"
                      : "text-[#6B6B68] hover:bg-[#D8D7D0]/50 hover:text-[#181818]"
                  }`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
