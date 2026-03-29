"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../../../lib/supabase";
import type { CardAttachment, CardComment, EnrichedCard, LabelRow, Member } from "../../../lib/types";

type ChecklistRow = { id: string; card_id: string; title: string; position: number };
type ChecklistItemRow = {
  id: string;
  checklist_id: string;
  title: string;
  done: boolean;
  position: number;
};

type DemoPatch = Partial<EnrichedCard> & {
  labelIds?: string[];
  memberIds?: string[];
};

type Props = {
  card: EnrichedCard;
  labels: LabelRow[];
  members: Member[];
  onClose: () => void;
  onSaved: () => void;
  demoMode?: boolean;
  onDemoPatch?: (cardId: string, patch: DemoPatch) => void;
  onDemoRemoveCard?: (cardId: string) => void;
  lists?: { id: string; title: string }[];
  onMoveCard?: (cardId: string, destListId: string) => void;
  onCopyCard?: (card: EnrichedCard, destListId: string) => void;
  demoChecklistsRef?: React.RefObject<Record<string, { checklists: ChecklistRow[]; itemsByChecklist: Record<string, ChecklistItemRow[]> }>>;
};

const WATCHED_KEY = "trello_watched_cards";

const COVER_COLORS = [
  "#eb5a46", "#f2d600", "#61bd4f", "#0079bf", "#5067c5",
  "#c377e0", "#ff9f1a", "#00c2e0", "#172b4d", "#b3bac5",
];

function getInitials(name: string): string {
  return name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);
}

export function CardModal({
  card,
  labels,
  members,
  onClose,
  onSaved,
  demoMode = false,
  onDemoPatch,
  onDemoRemoveCard,
  lists,
  onMoveCard,
  onCopyCard,
  demoChecklistsRef,
}: Props) {
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description ?? "");
  const [dueDate, setDueDate] = useState(card.due_date ?? "");
  const [labelIds, setLabelIds] = useState<string[]>(card.labelIds);
  const [memberIds, setMemberIds] = useState<string[]>(card.memberIds);
  const [checklists, setChecklists] = useState<ChecklistRow[]>([]);
  const [itemsByChecklist, setItemsByChecklist] = useState<Record<string, ChecklistItemRow[]>>({});
  const [newChecklistTitle, setNewChecklistTitle] = useState("");
  const [newItemTitle, setNewItemTitle] = useState<Record<string, string>>({});

  // Comments
  const [comments, setComments] = useState<CardComment[]>([]);
  const [commentBody, setCommentBody] = useState("");
  const [commentError, setCommentError] = useState("");

  // Actions
  const [watched, setWatched] = useState(() => {
    try { return (JSON.parse(localStorage.getItem(WATCHED_KEY) ?? "[]") as string[]).includes(card.id); }
    catch { return false; }
  });
  const [showMove, setShowMove] = useState(false);

  // Cover color
  const [coverColor, setCoverColor] = useState<string | null>(card.cover_color ?? null);
  const [showCoverPicker, setShowCoverPicker] = useState(false);

  // Attachments
  const [attachments, setAttachments] = useState<CardAttachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadChecklists = useCallback(async () => {
    if (demoMode) {
      const saved = demoChecklistsRef?.current?.[card.id];
      if (saved) {
        setChecklists(saved.checklists);
        setItemsByChecklist(saved.itemsByChecklist);
      }
      return;
    }
    const { data: cls } = await supabase
      .from("checklists")
      .select("*")
      .eq("card_id", card.id)
      .order("position");

    if (!cls?.length) {
      setChecklists([]);
      setItemsByChecklist({});
      return;
    }

    setChecklists(cls);
    const ids = cls.map((c) => c.id);
    const { data: items } = await supabase
      .from("checklist_items")
      .select("*")
      .in("checklist_id", ids)
      .order("position");

    const map: Record<string, ChecklistItemRow[]> = {};
    cls.forEach((c) => { map[c.id] = []; });
    items?.forEach((it) => {
      if (!map[it.checklist_id]) map[it.checklist_id] = [];
      map[it.checklist_id].push(it);
    });
    setItemsByChecklist(map);
  }, [card.id, demoMode]);

  const loadComments = useCallback(async () => {
    if (demoMode) return;
    const { data } = await supabase
      .from("card_comments")
      .select("*")
      .eq("card_id", card.id)
      .order("created_at");
    setComments(data ?? []);
  }, [card.id, demoMode]);

  useEffect(() => { loadChecklists(); }, [loadChecklists]);
  useEffect(() => { loadComments(); }, [loadComments]);

  // Load attachments
  const loadAttachments = useCallback(async () => {
    if (demoMode) return;
    const { data } = await supabase
      .from("card_attachments")
      .select("*")
      .eq("card_id", card.id)
      .order("created_at");
    setAttachments(data ?? []);
  }, [card.id, demoMode]);

  useEffect(() => { loadAttachments(); }, [loadAttachments]);

  useEffect(() => {
    if (demoMode && demoChecklistsRef?.current) {
      demoChecklistsRef.current[card.id] = { checklists, itemsByChecklist };
    }
  }, [demoMode, card.id, checklists, itemsByChecklist, demoChecklistsRef]);

  useEffect(() => {
    setTitle(card.title);
    setDescription(card.description ?? "");
    setDueDate(card.due_date ?? "");
    setLabelIds(card.labelIds);
    setMemberIds(card.memberIds);
    setCoverColor(card.cover_color ?? null);
  }, [card]);

  const persistCore = async () => {
    if (title.trim() === "") {
      setTitle(card.title);
      return;
    }
    const payload = {
      title: title.trim(),
      description: description || null,
      due_date: dueDate || null,
    };
    if (demoMode) {
      onDemoPatch?.(card.id, payload);
      return;
    }
    await supabase.from("cards").update(payload).eq("id", card.id);
    onSaved();
  };

  const toggleLabel = async (labelId: string) => {
    const has = labelIds.includes(labelId);
    const next = has ? labelIds.filter((id) => id !== labelId) : [...labelIds, labelId];
    setLabelIds(next);
    if (demoMode) {
      onDemoPatch?.(card.id, { labelIds: next });
      return;
    }
    if (has) {
      await supabase.from("card_labels").delete().eq("card_id", card.id).eq("label_id", labelId);
    } else {
      await supabase.from("card_labels").insert({ card_id: card.id, label_id: labelId });
    }
    onSaved();
  };

  const toggleMember = async (memberId: string) => {
    const has = memberIds.includes(memberId);
    const next = has ? memberIds.filter((id) => id !== memberId) : [...memberIds, memberId];
    setMemberIds(next);
    if (demoMode) {
      onDemoPatch?.(card.id, { memberIds: next });
      return;
    }
    if (has) {
      await supabase.from("card_members").delete().eq("card_id", card.id).eq("member_id", memberId);
    } else {
      await supabase.from("card_members").insert({ card_id: card.id, member_id: memberId });
    }
    onSaved();
  };

  const addChecklist = async () => {
    const t = newChecklistTitle.trim() || "Checklist";
    const pos = checklists.length;
    if (demoMode) {
      const id = crypto.randomUUID();
      const newCl: ChecklistRow = { id, card_id: card.id, title: t, position: pos };
      setChecklists((prev) => [...prev, newCl]);
      setItemsByChecklist((prev) => ({ ...prev, [id]: [] }));
      setNewChecklistTitle("");
      return;
    }
    const { data } = await supabase
      .from("checklists")
      .insert({ card_id: card.id, title: t, position: pos })
      .select()
      .single();
    if (data) {
      setChecklists((prev) => [...prev, data]);
      setItemsByChecklist((prev) => ({ ...prev, [data.id]: [] }));
    }
    setNewChecklistTitle("");
    onSaved();
  };

  const addChecklistItem = async (checklistId: string) => {
    const raw = newItemTitle[checklistId]?.trim();
    if (!raw) return;
    const list = itemsByChecklist[checklistId] ?? [];
    if (demoMode) {
      const id = crypto.randomUUID();
      const newItem: ChecklistItemRow = { id, checklist_id: checklistId, title: raw, done: false, position: list.length };
      setItemsByChecklist((prev) => ({ ...prev, [checklistId]: [...(prev[checklistId] ?? []), newItem] }));
      setNewItemTitle((prev) => ({ ...prev, [checklistId]: "" }));
      return;
    }
    const { data } = await supabase
      .from("checklist_items")
      .insert({ checklist_id: checklistId, title: raw, done: false, position: list.length })
      .select()
      .single();
    if (data) {
      setItemsByChecklist((prev) => ({
        ...prev,
        [checklistId]: [...(prev[checklistId] ?? []), data],
      }));
      setNewItemTitle((prev) => ({ ...prev, [checklistId]: "" }));
    }
    onSaved();
  };

  const toggleItem = async (item: ChecklistItemRow) => {
    if (demoMode) {
      setItemsByChecklist((prev) => ({
        ...prev,
        [item.checklist_id]: (prev[item.checklist_id] ?? []).map((i) =>
          i.id === item.id ? { ...i, done: !i.done } : i
        ),
      }));
      return;
    }
    await supabase.from("checklist_items").update({ done: !item.done }).eq("id", item.id);
    setItemsByChecklist((prev) => ({
      ...prev,
      [item.checklist_id]: (prev[item.checklist_id] ?? []).map((i) =>
        i.id === item.id ? { ...i, done: !i.done } : i
      ),
    }));
    onSaved();
  };

  const archiveCard = async () => {
    if (demoMode) {
      onDemoRemoveCard?.(card.id);
      onClose();
      return;
    }
    await supabase.from("cards").update({ archived: true }).eq("id", card.id);
    onSaved();
    onClose();
  };

  const deleteCard = async () => {
    if (demoMode) {
      onDemoRemoveCard?.(card.id);
      onClose();
      return;
    }
    await supabase.from("cards").delete().eq("id", card.id);
    onSaved();
    onClose();
  };

  // Watch
  const toggleWatch = () => {
    setWatched((prev) => {
      const next = !prev;
      try {
        const all = JSON.parse(localStorage.getItem(WATCHED_KEY) ?? "[]") as string[];
        const updated = next ? [...all, card.id] : all.filter((id) => id !== card.id);
        localStorage.setItem(WATCHED_KEY, JSON.stringify(updated));
      } catch {}
      return next;
    });
  };

  // Move
  const handleMove = async (destListId: string) => {
    setShowMove(false);
    onMoveCard?.(card.id, destListId);
    if (!demoMode) {
      await supabase.from("cards").update({ list_id: destListId, position: 9999 }).eq("id", card.id);
      onSaved();
    }
  };

  // Copy
  const handleCopy = async () => {
    const newCard: EnrichedCard = {
      ...card,
      id: crypto.randomUUID(),
      title: `${card.title} (copy)`,
      position: 9999,
      labelIds: [...card.labelIds],
      memberIds: [...card.memberIds],
    };
    onCopyCard?.(newCard, card.list_id);
    if (!demoMode) {
      const { data } = await supabase.from("cards").insert({
        board_id: card.board_id,
        list_id: card.list_id,
        title: newCard.title,
        description: card.description,
        position: 9999,
      }).select().single();
      if (data) {
        if (card.labelIds.length) {
          await supabase.from("card_labels").insert(card.labelIds.map((lid) => ({ card_id: data.id, label_id: lid })));
        }
        if (card.memberIds.length) {
          await supabase.from("card_members").insert(card.memberIds.map((mid) => ({ card_id: data.id, member_id: mid })));
        }
      }
      onSaved();
    }
  };

  // Cover color
  const handleCoverColor = async (color: string | null) => {
    setCoverColor(color);
    setShowCoverPicker(false);
    if (demoMode) {
      onDemoPatch?.(card.id, { cover_color: color } as DemoPatch);
      return;
    }
    await supabase.from("cards").update({ cover_color: color }).eq("id", card.id);
    onSaved();
  };

  // File upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || demoMode) return;
    setUploading(true);
    try {
      const path = `cards/${card.id}/${Date.now()}_${file.name}`;
      const { error: upErr } = await supabase.storage.from("attachments").upload(path, file);
      if (upErr) { alert("Upload failed: " + upErr.message); return; }
      const { data: urlData } = supabase.storage.from("attachments").getPublicUrl(path);
      const { data } = await supabase.from("card_attachments").insert({
        card_id: card.id,
        name: file.name,
        url: urlData.publicUrl,
      }).select().single();
      if (data) setAttachments((prev) => [...prev, data]);
      onSaved();
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const deleteAttachment = async (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
    await supabase.from("card_attachments").delete().eq("id", id);
  };

  // Comments
  const submitComment = async () => {
    if (!commentBody.trim()) { setCommentError("Comment cannot be empty."); return; }
    setCommentError("");
    const newComment: CardComment = {
      id: crypto.randomUUID(),
      card_id: card.id,
      author_name: "You",
      body: commentBody.trim(),
      created_at: new Date().toISOString(),
    };
    if (demoMode) {
      setComments((prev) => [...prev, newComment]);
      setCommentBody("");
      return;
    }
    const { data } = await supabase.from("card_comments").insert({
      card_id: card.id,
      author_name: "You",
      body: commentBody.trim(),
    }).select().single();
    if (data) setComments((prev) => [...prev, data]);
    setCommentBody("");
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/50 sm:p-4 sm:py-10"
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full sm:max-w-3xl sm:rounded-xl bg-[#f4f5f7] shadow-2xl min-h-screen sm:min-h-0">
        {/* Cover color bar */}
        {coverColor && (
          <div className="h-10 w-full sm:rounded-t-xl" style={{ backgroundColor: coverColor }} />
        )}
        <div className={`${coverColor ? "" : "rounded-t-xl"} bg-[#ebecf0] px-4 py-3`}>
          <button
            type="button"
            onClick={async () => { await persistCore(); onClose(); }}
            className="absolute right-3 top-3 rounded p-1.5 text-[#5e6c84] hover:bg-black/10"
            aria-label="Close"
          >
            <span className="text-xl leading-none">×</span>
          </button>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => persistCore()}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); persistCore(); } }}
            className="w-[calc(100%-2.5rem)] border-0 bg-transparent text-xl font-semibold text-[#172b4d] outline-none placeholder:text-[#5e6c84]"
            placeholder="Title"
          />
          {title !== card.title && (
            <button
              type="button"
              onClick={() => persistCore()}
              className="mt-1 rounded bg-[#0c66e4] px-2 py-0.5 text-xs font-medium text-white hover:bg-[#0055cc]"
            >
              Save
            </button>
          )}
          <p className="mt-1 text-sm text-[#5e6c84]">
            {demoMode ? "Demo — changes stay in this browser session only" : "in board"}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 p-4 md:grid-cols-[minmax(0,1fr)_280px]">
          <div className="space-y-4">
            <section>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#5e6c84]">
                Description
              </h3>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                onBlur={() => persistCore()}
                placeholder="Add a more detailed description…"
                rows={5}
                className="w-full resize-y rounded-lg border border-[#dfe1e6] bg-white px-3 py-2 text-sm text-[#172b4d] shadow-sm outline-none focus:border-[#0079bf]"
              />
            </section>

            <section>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#5e6c84]">
                Due date
              </h3>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                onBlur={() => persistCore()}
                className="rounded border border-[#dfe1e6] bg-white px-2 py-1.5 text-sm text-[#172b4d]"
              />
            </section>

            <section>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#5e6c84]">
                Checklist
              </h3>
              <div className="space-y-3">
                {checklists.map((cl) => (
                  <div key={cl.id} className="rounded-lg bg-white p-3 shadow-sm">
                    <p className="font-semibold text-[#172b4d]">{cl.title}</p>
                    <ul className="mt-2 space-y-1">
                      {(itemsByChecklist[cl.id] ?? []).map((it) => (
                        <li key={it.id} className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={it.done}
                            onChange={() => toggleItem(it)}
                            className="h-4 w-4 rounded border-[#dfe1e6]"
                          />
                          <span className={it.done ? "text-[#5e6c84] line-through" : "text-[#172b4d]"}>
                            {it.title}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-2 flex gap-2">
                      <input
                        value={newItemTitle[cl.id] ?? ""}
                        onChange={(e) =>
                          setNewItemTitle((prev) => ({ ...prev, [cl.id]: e.target.value }))
                        }
                        onKeyDown={(e) => { if (e.key === "Enter") addChecklistItem(cl.id); }}
                        placeholder="Add an item"
                        className="flex-1 rounded border border-[#dfe1e6] px-2 py-1 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => addChecklistItem(cl.id)}
                        className="rounded bg-[#0c66e4] px-3 py-1 text-sm font-medium text-white hover:bg-[#0055cc]"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                ))}
                <div className="flex gap-2">
                  <input
                    value={newChecklistTitle}
                    onChange={(e) => setNewChecklistTitle(e.target.value)}
                    placeholder="New checklist title"
                    className="flex-1 rounded border border-[#dfe1e6] bg-white px-2 py-1.5 text-sm"
                  />
                  <button
                    type="button"
                    onClick={addChecklist}
                    className="rounded bg-[#0c66e4] px-3 py-1.5 text-sm font-medium text-white hover:bg-[#0055cc]"
                  >
                    Add checklist
                  </button>
                </div>
              </div>
            </section>

            <section>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#5e6c84]">Activity</h3>
              <div className="space-y-3">
                {comments.map((c) => (
                  <div key={c.id} className="flex gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0079bf] text-[10px] font-bold text-white">
                      {getInitials(c.author_name)}
                    </span>
                    <div className="flex-1 rounded-lg bg-white p-2 shadow-sm text-sm">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#172b4d]">{c.author_name}</span>
                        <span className="text-xs text-[#5e6c84]">{new Date(c.created_at).toLocaleDateString()}</span>
                      </div>
                      <p className="mt-0.5 text-[#172b4d]">{c.body}</p>
                    </div>
                  </div>
                ))}
                <div className="flex gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0079bf] text-[10px] font-bold text-white">
                    Y
                  </span>
                  <div className="flex-1">
                    <textarea
                      value={commentBody}
                      onChange={(e) => { setCommentBody(e.target.value); setCommentError(""); }}
                      placeholder="Write a comment…"
                      rows={2}
                      className="w-full resize-none rounded-lg border border-[#dfe1e6] bg-white px-3 py-2 text-sm text-[#172b4d] outline-none focus:border-[#0079bf]"
                    />
                    {commentError && <p className="mt-0.5 text-xs text-red-600">{commentError}</p>}
                    <button
                      type="button"
                      onClick={submitComment}
                      className="mt-1 rounded bg-[#0c66e4] px-3 py-1 text-sm font-medium text-white hover:bg-[#0055cc]"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>
            </section>

            <div className="flex flex-wrap gap-2 border-t border-[#dfe1e6] pt-4">
              <button
                type="button"
                onClick={archiveCard}
                className="rounded bg-[#dfe1e6] px-3 py-1.5 text-sm font-medium text-[#172b4d] hover:bg-[#c9ccd1]"
              >
                Archive
              </button>
              <button
                type="button"
                onClick={deleteCard}
                className="rounded bg-[#eb5a46] px-3 py-1.5 text-sm font-medium text-white hover:bg-[#cf513d]"
              >
                Delete card
              </button>
            </div>
          </div>

          <aside className="space-y-4">
            {/* Actions */}
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#5e6c84]">Actions</h3>
              <div className="flex flex-col gap-1">
                {/* Watch */}
                <button
                  type="button"
                  onClick={toggleWatch}
                  className={`flex items-center gap-2 rounded px-3 py-1.5 text-sm font-medium transition ${watched ? "bg-[#e9f2ff] text-[#0c66e4]" : "bg-[#f4f5f7] text-[#172b4d] hover:bg-[#dfe1e6]"}`}
                >
                  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                  {watched ? "Watching" : "Watch"}
                </button>
                {/* Move */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowMove((v) => !v)}
                    className="flex w-full items-center gap-2 rounded bg-[#f4f5f7] px-3 py-1.5 text-sm font-medium text-[#172b4d] hover:bg-[#dfe1e6] transition"
                  >
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <polyline points="5 9 2 12 5 15" />
                      <polyline points="9 5 12 2 15 5" />
                      <line x1="2" y1="12" x2="22" y2="12" />
                      <line x1="12" y1="2" x2="12" y2="22" />
                    </svg>
                    Move
                  </button>
                  {showMove && lists && lists.length > 0 && (
                    <div className="absolute left-0 top-9 z-50 w-full rounded-lg bg-white py-1 shadow-xl ring-1 ring-black/10">
                      {lists.filter((l) => l.id !== card.list_id).map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => handleMove(l.id)}
                          className="w-full px-3 py-1.5 text-left text-sm text-[#172b4d] hover:bg-[#f4f5f7]"
                        >
                          {l.title}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {/* Copy */}
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex items-center gap-2 rounded bg-[#f4f5f7] px-3 py-1.5 text-sm font-medium text-[#172b4d] hover:bg-[#dfe1e6] transition"
                >
                  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <rect x="9" y="9" width="13" height="13" rx="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                  Copy
                </button>
              </div>
            </div>

            {/* Labels */}
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#5e6c84]">
                Labels
              </h3>
              <div className="flex flex-wrap gap-2">
                {labels.map((lb) => {
                  const on = labelIds.includes(lb.id);
                  return (
                    <button
                      key={lb.id}
                      type="button"
                      onClick={() => toggleLabel(lb.id)}
                      className="max-w-full min-w-[56px] rounded px-2 py-1 text-left text-xs font-semibold text-white shadow-sm"
                      style={{ backgroundColor: lb.color, opacity: on ? 1 : 0.35 }}
                      title={lb.name || "Label"}
                    >
                      {lb.name || " "}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Members */}
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#5e6c84]">
                Members
              </h3>
              <div className="flex flex-wrap gap-2">
                {members.map((m) => {
                  const on = memberIds.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleMember(m.id)}
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white ${
                        on ? "ring-2 ring-[#0c66e4] ring-offset-2" : "opacity-50"
                      }`}
                      style={{ backgroundColor: m.avatar_color }}
                      title={m.name}
                    >
                      {m.initials}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cover color */}
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#5e6c84]">Cover</h3>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowCoverPicker((v) => !v)}
                  className="flex w-full items-center gap-2 rounded bg-[#f4f5f7] px-3 py-1.5 text-sm font-medium text-[#172b4d] hover:bg-[#dfe1e6] transition"
                >
                  {coverColor ? (
                    <span className="h-4 w-4 rounded" style={{ backgroundColor: coverColor }} />
                  ) : (
                    <svg className="h-3.5 w-3.5 text-[#5e6c84]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <rect x="3" y="3" width="18" height="18" rx="2" />
                    </svg>
                  )}
                  {coverColor ? "Change cover" : "Add cover"}
                </button>
                {showCoverPicker && (
                  <div className="absolute left-0 top-9 z-50 w-full rounded-lg bg-white p-2 shadow-xl ring-1 ring-black/10">
                    <div className="grid grid-cols-5 gap-1.5 mb-2">
                      {COVER_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => handleCoverColor(c)}
                          className="relative h-7 w-full rounded transition hover:scale-105"
                          style={{ backgroundColor: c }}
                        >
                          {coverColor === c && (
                            <svg className="absolute inset-0 m-auto h-3.5 w-3.5 text-white" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          )}
                        </button>
                      ))}
                    </div>
                    {coverColor && (
                      <button
                        type="button"
                        onClick={() => handleCoverColor(null)}
                        className="w-full rounded bg-[#f4f5f7] px-2 py-1 text-xs text-[#172b4d] hover:bg-[#dfe1e6]"
                      >
                        Remove cover
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Attachments */}
            {!demoMode && (
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#5e6c84]">Attachments</h3>
                <div className="space-y-1.5">
                  {attachments.map((a) => (
                    <div key={a.id} className="flex items-center gap-2 rounded bg-white px-2 py-1.5 shadow-sm ring-1 ring-[#dfe1e6]">
                      <svg className="h-4 w-4 shrink-0 text-[#5e6c84]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                        <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                      </svg>
                      <a href={a.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate text-xs text-[#0c66e4] hover:underline">
                        {a.name}
                      </a>
                      <button type="button" onClick={() => deleteAttachment(a.id)} className="shrink-0 text-[#5e6c84] hover:text-[#eb5a46]">
                        <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                          <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                      </button>
                    </div>
                  ))}
                  <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileUpload} />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="flex w-full items-center gap-2 rounded bg-[#f4f5f7] px-3 py-1.5 text-sm font-medium text-[#172b4d] hover:bg-[#dfe1e6] disabled:opacity-50 transition"
                  >
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                    </svg>
                    {uploading ? "Uploading…" : "Attach file"}
                  </button>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
