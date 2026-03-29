"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase, supabaseConfigured } from "../../lib/supabase";

const STARRED_KEY = "trello_starred_boards";
const RECENT_KEY = "trello_recent_boards";

type Board = { id: string; title: string };
type RecentBoard = { id: string; title: string };

function readStarred(): string[] {
  try { return JSON.parse(localStorage.getItem(STARRED_KEY) ?? "[]") as string[]; }
  catch { return []; }
}
function writeStarred(ids: string[]) {
  try { localStorage.setItem(STARRED_KEY, JSON.stringify(ids)); } catch {}
}
function readRecent(): RecentBoard[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]") as RecentBoard[]; }
  catch { return []; }
}
function writeRecent(boards: RecentBoard[]) {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(boards)); } catch {}
}
function recordRecentBoard(board: RecentBoard) {
  const updated = [board, ...readRecent().filter((b) => b.id !== board.id)].slice(0, 5);
  writeRecent(updated);
}

// ── Board tile with edit / delete / star ──────────────────────────────────────
function BoardTile({
  board,
  isStarred,
  onStar,
  onRename,
  onDelete,
  onClick,
}: {
  board: Board;
  isStarred: boolean;
  onStar: (e: React.MouseEvent) => void;
  onRename: (newTitle: string) => void;
  onDelete: () => void;
  onClick: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(board.title);
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // close menu on outside click
  useEffect(() => {
    if (!menuOpen) return;
    function handler(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [menuOpen]);

  // focus input when editing starts
  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  const commitRename = () => {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== board.title) onRename(trimmed);
    else setDraft(board.title);
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="relative h-24 overflow-hidden rounded bg-gradient-to-br from-[#6e5dc6] to-[#0086d1] p-3 shadow-sm">
        <input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitRename}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitRename();
            if (e.key === "Escape") { setDraft(board.title); setEditing(false); }
          }}
          className="w-full rounded border-0 bg-white/20 px-2 py-1 text-sm font-semibold text-white placeholder:text-white/60 outline-none focus:bg-white/30"
        />
        <p className="mt-1 text-xs text-white/60">Enter to save · Esc to cancel</p>
      </div>
    );
  }

  return (
    <div className="group relative h-24 overflow-hidden rounded bg-gradient-to-br from-[#6e5dc6] to-[#0086d1] shadow-sm">
      <Link
        href={`/board/${board.id}`}
        onClick={onClick}
        className="absolute inset-0 p-3 flex items-start"
      >
        <span className="font-semibold text-white drop-shadow">{board.title}</span>
      </Link>

      {/* Top-right actions — visible on hover */}
      <div className="absolute right-1.5 top-1.5 flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
        {/* Star */}
        <button
          type="button"
          aria-label={isStarred ? "Unstar" : "Star"}
          onClick={onStar}
          className="flex h-6 w-6 items-center justify-center rounded text-white hover:bg-white/20"
        >
          <svg className="h-3.5 w-3.5" fill={isStarred ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
        </button>

        {/* Three-dot menu */}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            aria-label="Board options"
            onClick={(e) => { e.preventDefault(); setMenuOpen((o) => !o); }}
            className="flex h-6 w-6 items-center justify-center rounded text-white hover:bg-white/20"
          >
            <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 24 24">
              <circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" />
            </svg>
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-7 z-50 w-36 rounded-lg bg-white py-1 shadow-xl ring-1 ring-black/10">
              <button
                type="button"
                onClick={(e) => { e.preventDefault(); setMenuOpen(false); setEditing(true); }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[#172b4d] hover:bg-[#f4f5f7]"
              >
                <svg className="h-3.5 w-3.5 text-[#5e6c84]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
                Rename
              </button>
              <button
                type="button"
                onClick={(e) => { e.preventDefault(); setMenuOpen(false); onDelete(); }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[#eb5a46] hover:bg-[#fff0ee]"
              >
                <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                  <path d="M10 11v6M14 11v6" />
                  <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                </svg>
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
export default function Dashboard() {
  const [showModal, setShowModal] = useState(false);
  const [boardTitle, setBoardTitle] = useState("");
  const [boards, setBoards] = useState<Board[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [starredIds, setStarredIds] = useState<string[]>([]);
  const [recentBoards, setRecentBoards] = useState<RecentBoard[]>([]);
  const router = useRouter();

  useEffect(() => {
    setStarredIds(readStarred());
    setRecentBoards(readRecent());
    if (!supabaseConfigured) { setLoading(false); return; }
    (async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase.from("boards").select("id,title").order("created_at", { ascending: false });
        if (error) { setError(error.message); return; }
        if (data) setBoards(data);
      } finally { setLoading(false); }
    })();
  }, []);

  const toggleStar = (boardId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setStarredIds((prev) => {
      const next = prev.includes(boardId) ? prev.filter((id) => id !== boardId) : [...prev, boardId];
      writeStarred(next);
      return next;
    });
  };

  const handleRename = async (boardId: string, newTitle: string) => {
    setBoards((prev) => prev.map((b) => b.id === boardId ? { ...b, title: newTitle } : b));
    if (supabaseConfigured) {
      await supabase.from("boards").update({ title: newTitle }).eq("id", boardId);
    }
  };

  const handleDelete = async (boardId: string) => {
    if (!confirm("Delete this board and all its lists and cards? This cannot be undone.")) return;
    setBoards((prev) => prev.filter((b) => b.id !== boardId));
    setStarredIds((prev) => { const next = prev.filter((id) => id !== boardId); writeStarred(next); return next; });
    if (supabaseConfigured) {
      await supabase.from("boards").delete().eq("id", boardId);
    }
  };

  const createBoard = async () => {
    if (!boardTitle.trim() || !supabaseConfigured) return;
    const { data, error } = await supabase.from("boards").insert([{ title: boardTitle.trim() }]).select("id").single();
    if (error) { console.error(error); return; }
    setBoards((prev) => [{ id: data.id, title: boardTitle.trim() }, ...prev]);
    setShowModal(false);
    setBoardTitle("");
    router.push(`/board/${data.id}`);
  };

  const starredBoards = boards.filter((b) => starredIds.includes(b.id));

  const tileProps = (board: Board) => ({
    board,
    isStarred: starredIds.includes(board.id),
    onStar: (e: React.MouseEvent) => toggleStar(board.id, e),
    onRename: (t: string) => handleRename(board.id, t),
    onDelete: () => handleDelete(board.id),
    onClick: () => { recordRecentBoard(board); setRecentBoards(readRecent()); },
  });

  return (
    <div className="flex min-h-screen bg-[#f4f5f7]">
      {/* Sidebar */}
      <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-[#dfe1e6] bg-white">
        <div className="px-4 py-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5e6c84]">Workspace</p>
          <p className="mt-1 text-sm font-bold text-[#172b4d]">My Workspace</p>
        </div>
        <nav className="flex flex-col gap-0.5 px-2">
          <span className="flex items-center gap-2 rounded px-3 py-2 text-sm font-semibold bg-[#e9f2ff] text-[#0c66e4]">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" />
            </svg>
            Boards
          </span>
          <span className="flex items-center gap-2 rounded px-3 py-2 text-sm font-medium text-[#172b4d] hover:bg-[#f4f5f7] cursor-pointer">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            Members
          </span>
          <span className="flex items-center gap-2 rounded px-3 py-2 text-sm font-medium text-[#172b4d] hover:bg-[#f4f5f7] cursor-pointer">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14" />
            </svg>
            Settings
          </span>
        </nav>
      </aside>

      {/* Main */}
      <div className="flex flex-1 flex-col px-6 py-8">
        {!supabaseConfigured && (
          <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Set <code className="rounded bg-amber-100 px-1">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code className="rounded bg-amber-100 px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in{" "}
            <code className="rounded bg-amber-100 px-1">.env.local</code>, then run{" "}
            <code className="rounded bg-amber-100 px-1">database/schema.sql</code> in the Supabase SQL editor.
          </div>
        )}
        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            Failed to load boards: {error}
          </div>
        )}

        {/* Starred */}
        {starredBoards.length > 0 && (
          <section className="mb-8">
            <div className="mb-3 flex items-center gap-2">
              <svg className="h-4 w-4 text-[#f2d600]" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
              <h2 className="text-sm font-semibold text-[#172b4d]">Starred boards</h2>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {starredBoards.map((b) => <BoardTile key={b.id} {...tileProps(b)} />)}
            </div>
          </section>
        )}

        {/* Recent */}
        {recentBoards.length > 0 && (
          <section className="mb-8">
            <div className="mb-3 flex items-center gap-2">
              <svg className="h-4 w-4 text-[#5e6c84]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
              </svg>
              <h2 className="text-sm font-semibold text-[#172b4d]">Recently viewed</h2>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {recentBoards.map((b) => <BoardTile key={b.id} {...tileProps(b)} />)}
            </div>
          </section>
        )}

        {/* All boards */}
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#5e6c84]">Workspace</p>
              <h2 className="text-sm font-semibold text-[#172b4d]">Your boards</h2>
              <Link href="/board/demo" className="mt-1 inline-block text-sm font-medium text-[#0c66e4] hover:underline">
                Try demo board (works without database)
              </Link>
            </div>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="rounded bg-[#0c66e4] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#0055cc]"
            >
              Create board
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-24 animate-pulse rounded bg-[#dfe1e6]" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {boards.map((b) => <BoardTile key={b.id} {...tileProps(b)} />)}
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="flex h-24 items-center justify-center rounded border-2 border-dashed border-[#dfe1e6] bg-white text-sm font-medium text-[#5e6c84] transition hover:bg-[#f4f5f7]"
              >
                Create new board
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Create modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          onMouseDown={(e) => { if (e.target === e.currentTarget) setShowModal(false); }}
        >
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-semibold text-[#172b4d]">Create board</h2>
            <p className="mt-1 text-sm text-[#5e6c84]">Add a name for your new board.</p>
            <input
              autoFocus
              value={boardTitle}
              onChange={(e) => setBoardTitle(e.target.value)}
              placeholder="Board title"
              className="mt-4 w-full rounded border border-[#dfe1e6] bg-white px-3 py-2 text-[#172b4d] outline-none focus:border-[#0c66e4]"
              onKeyDown={(e) => { if (e.key === "Enter") createBoard(); }}
            />
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setShowModal(false)} className="rounded px-4 py-2 text-sm font-medium text-[#172b4d] hover:bg-[#091e4214]">
                Cancel
              </button>
              <button type="button" onClick={createBoard} disabled={!supabaseConfigured} className="rounded bg-[#0c66e4] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0055cc] disabled:opacity-50">
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
