"use client";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  horizontalListSortingStrategy,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getDemoBoard,
  getDemoLabels,
  getDemoLists,
  getDemoMembers,
} from "../../../lib/demo-board-data";
import { getErrorMessage } from "../../../lib/error-message";
import { supabase, supabaseConfigured } from "../../../lib/supabase";
import type {
  BoardListState,
  BoardRow,
  DueFilter,
  EnrichedCard,
  LabelRow,
  ListRow,
  Member,
} from "../../../lib/types";
import { BackgroundPicker } from "./BackgroundPicker";
import { CardModal } from "./CardModal";

function boardBgClass(bg: string): string {
  const map: Record<string, string> = {
    blue: "bg-[#0079bf]",
    ocean: "bg-gradient-to-br from-[#0079bf] to-[#5067c5]",
    sunset: "bg-gradient-to-br from-[#ff9f1a] to-[#eb5a46]",
    forest: "bg-gradient-to-br from-[#61bd4f] to-[#0079bf]",
    purple: "bg-[#5067c5]",
    pink: "bg-gradient-to-br from-[#eb5a46] to-[#c377e0]",
    dark: "bg-[#172b4d]",
    teal: "bg-gradient-to-br from-[#00c2e0] to-[#61bd4f]",
  };
  return map[bg] ?? map.blue;
}

function matchesDue(card: EnrichedCard, due: DueFilter): boolean {
  if (due === "none") return true;
  const raw = card.due_date;
  if (due === "no_date") return !raw;
  if (!raw) return false;
  const d = new Date(raw);
  d.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = (d.getTime() - today.getTime()) / 86400000;
  if (due === "overdue") return diff < 0;
  if (due === "today") return diff === 0;
  if (due === "week") return diff >= 0 && diff <= 7;
  return true;
}

function cardVisible(
  card: EnrichedCard,
  search: string,
  filterLabelIds: string[],
  filterMemberIds: string[],
  due: DueFilter
): boolean {
  if (search.trim() && !card.title.toLowerCase().includes(search.trim().toLowerCase())) {
    return false;
  }
  if (filterLabelIds.length && !filterLabelIds.some((id) => card.labelIds.includes(id))) {
    return false;
  }
  if (
    filterMemberIds.length &&
    !filterMemberIds.some((id) => card.memberIds.includes(id))
  ) {
    return false;
  }
  if (!matchesDue(card, due)) return false;
  return true;
}

type ListColumnProps = {
  list: BoardListState;
  labelById: Record<string, LabelRow>;
  memberById: Record<string, Member>;
  search: string;
  filterLabelIds: string[];
  filterMemberIds: string[];
  dueFilter: DueFilter;
  onRequestEditCard: (card: EnrichedCard) => void;
  onAddCard: (listId: string, title: string) => void;
  onRenameList: (listId: string, title: string) => void;
  onDeleteList: (listId: string) => void;
};

function ListColumn({
  list,
  labelById,
  memberById,
  search,
  filterLabelIds,
  filterMemberIds,
  dueFilter,
  onRequestEditCard,
  onAddCard,
  onRenameList,
  onDeleteList,
}: ListColumnProps) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(list.title);

  const {
    attributes,
    listeners,
    setNodeRef: setSortableListRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: list.id, data: { type: "list" } });

  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: `droplist-${list.id}`,
    data: { listId: list.id },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const visibleCards = useMemo(
    () =>
      list.cards.filter((c) =>
        cardVisible(c, search, filterLabelIds, filterMemberIds, dueFilter)
      ),
    [list.cards, search, filterLabelIds, filterMemberIds, dueFilter]
  );

  useEffect(() => {
    setTitleDraft(list.title);
  }, [list.title]);

  const cardIds = visibleCards.map((c) => c.id);

  return (
    <div
      ref={setSortableListRef}
      style={style}
      className="flex w-[272px] shrink-0 flex-col max-h-[calc(100vh-120px)] rounded-xl bg-[#ebecf0]"
    >
      <div className="flex items-start justify-between gap-2 px-3 pt-2">
        <div className="flex min-w-0 flex-1 items-start gap-1">
          <button
            type="button"
            className="mt-0.5 cursor-grab rounded p-0.5 text-[#5e6c84] hover:bg-black/10 active:cursor-grabbing"
            aria-label="Reorder list"
            {...attributes}
            {...listeners}
          >
            <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
              <circle cx="9" cy="6" r="1.5" /><circle cx="15" cy="6" r="1.5" />
              <circle cx="9" cy="12" r="1.5" /><circle cx="15" cy="12" r="1.5" />
              <circle cx="9" cy="18" r="1.5" /><circle cx="15" cy="18" r="1.5" />
            </svg>
          </button>
          {editingTitle ? (
            <input
              autoFocus
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={() => {
                setEditingTitle(false);
                onRenameList(list.id, titleDraft.trim() || list.title);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              }}
              className="min-w-0 flex-1 rounded border border-[#0079bf] bg-white px-1.5 py-0.5 text-sm font-semibold text-[#172b4d]"
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditingTitle(true)}
              className="min-w-0 flex-1 text-left text-sm font-semibold text-[#172b4d] hover:underline"
            >
              {list.title}
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            if (confirm("Delete this list and its cards?")) onDeleteList(list.id);
          }}
          className="shrink-0 rounded px-1 text-[#5e6c84] hover:bg-black/10"
          aria-label="Delete list"
        >
          ×
        </button>
      </div>

      <div
        ref={setDropRef}
        className={`mt-2 flex flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2 ${
          isOver ? "bg-[#091e4221] rounded-md" : ""
        }`}
      >
        <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
          {visibleCards.map((card) => (
            <SortableBoardCard
              key={card.id}
              card={card}
              labelById={labelById}
              memberById={memberById}
              onOpen={() => onRequestEditCard(card)}
            />
          ))}
        </SortableContext>

        {adding ? (
          <div className="rounded-lg bg-white p-2 shadow-sm">
            <textarea
              autoFocus
              rows={3}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Enter a title for this card…"
              className="w-full resize-none rounded border-0 bg-white text-sm text-[#172b4d] outline-none"
            />
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  if (draft.trim()) {
                    onAddCard(list.id, draft.trim());
                    setDraft("");
                    setAdding(false);
                  }
                }}
                className="rounded bg-[#0c66e4] px-3 py-1.5 text-sm font-medium text-white hover:bg-[#0055cc]"
              >
                Add card
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdding(false);
                  setDraft("");
                }}
                className="rounded px-2 py-1.5 text-sm text-[#172b4d] hover:bg-[#091e4214]"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex w-full items-center gap-1.5 rounded-lg px-2 py-2 text-left text-sm text-[#5e6c84] hover:bg-[#091e4214] hover:text-[#172b4d] transition"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add a card
          </button>
        )}
      </div>
    </div>
  );
}

function SortableBoardCard({
  card,
  labelById,
  memberById,
  onOpen,
}: {
  card: EnrichedCard;
  labelById: Record<string, LabelRow>;
  memberById: Record<string, Member>;
  onOpen: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: card.id, data: { type: "card" } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const due = card.due_date
    ? new Date(card.due_date).toLocaleDateString(undefined, { month: "short", day: "numeric" })
    : null;

  return (
    <div ref={setNodeRef} style={style} className="touch-none">
      <button
        type="button"
        {...attributes}
        {...listeners}
        onClick={(e) => {
          e.stopPropagation();
          onOpen();
        }}
        className="w-full rounded-lg bg-white text-left shadow-sm ring-1 ring-[#091e4240] hover:bg-[#f4f5f7] overflow-hidden"
      >
        {card.cover_color && (
          <div className="h-8 w-full" style={{ backgroundColor: card.cover_color }} />
        )}
        <div className="px-2 py-2">
          {card.labelIds.length > 0 && (
            <div className="mb-1 flex flex-wrap gap-1">
              {card.labelIds.map((id) => {
                const lb = labelById[id];
                return (
                  <span
                    key={id}
                    title={lb?.name}
                    className="h-2 min-w-[40px] max-w-full flex-1 rounded"
                    style={{ backgroundColor: lb?.color ?? "#b3bac5" }}
                  />
                );
              })}
            </div>
          )}
          <p className="text-sm text-[#172b4d]">{card.title}</p>
          {card.memberIds.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1">
              {card.memberIds.map((id) => {
                const m = memberById[id];
                if (!m) return null;
                return (
                  <span
                    key={id}
                    title={m.name}
                    className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white"
                    style={{ backgroundColor: m.avatar_color }}
                  >
                    {m.initials}
                  </span>
                );
              })}
            </div>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#5e6c84]">
            {due && <span>{due}</span>}
          </div>
        </div>
      </button>
    </div>
  );
}

type Props = { boardId: string };

export function BoardView({ boardId }: Props) {
  const isDemo = boardId === "demo";

  const [board, setBoard] = useState<BoardRow | null>(null);
  const [lists, setLists] = useState<BoardListState[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [labels, setLabels] = useState<LabelRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [filterLabelIds, setFilterLabelIds] = useState<string[]>([]);
  const [filterMemberIds, setFilterMemberIds] = useState<string[]>([]);
  const [dueFilter, setDueFilter] = useState<DueFilter>("none");
  const [showFilters, setShowFilters] = useState(false);

  const [newListName, setNewListName] = useState("");
  const [addingList, setAddingList] = useState(false);

  const [activeCard, setActiveCard] = useState<EnrichedCard | null>(null);
  const [dragCard, setDragCard] = useState<EnrichedCard | null>(null);
  const [showBgPicker, setShowBgPicker] = useState(false);

  const demoChecklistsRef = useRef<Record<string, {
    checklists: { id: string; card_id: string; title: string; position: number }[];
    itemsByChecklist: Record<string, { id: string; checklist_id: string; title: string; done: boolean; position: number }[]>;
  }>>({});

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const patchDemoCard = useCallback(
    (
      cardId: string,
      patch: Partial<EnrichedCard> & { labelIds?: string[]; memberIds?: string[] }
    ) => {
      setLists((prev) =>
        prev.map((list) => ({
          ...list,
          cards: list.cards.map((c) =>
            c.id === cardId
              ? {
                  ...c,
                  ...patch,
                  labelIds: patch.labelIds ?? c.labelIds,
                  memberIds: patch.memberIds ?? c.memberIds,
                }
              : c
          ),
        }))
      );
      setActiveCard((prev) =>
        prev && prev.id === cardId
          ? {
              ...prev,
              ...patch,
              labelIds: patch.labelIds ?? prev.labelIds,
              memberIds: patch.memberIds ?? prev.memberIds,
            }
          : prev
      );
    },
    []
  );

  const removeDemoCard = useCallback((cardId: string) => {
    setLists((prev) =>
      prev.map((list) => ({
        ...list,
        cards: list.cards.filter((c) => c.id !== cardId),
      }))
    );
    setActiveCard(null);
  }, []);

  const handleBgChange = async (bg: string) => {
    setBoard((prev) => prev ? { ...prev, background: bg } : prev);
    if (!isDemo) {
      await supabase.from("boards").update({ background: bg }).eq("id", boardId);
    }
  };

  const load = useCallback(async () => {
    setError(null);
    setLoading(true);
    if (isDemo) {
      setBoard(getDemoBoard());
      setLists(getDemoLists());
      setMembers(getDemoMembers());
      setLabels(getDemoLabels());
      setLoading(false);
      return;
    }
    if (!supabaseConfigured) {
      setError(
        "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local (see .env.example), run database/schema.sql in Supabase, or open the demo board below."
      );
      setLoading(false);
      return;
    }
    try {
      const { data: b, error: eb } = await supabase
        .from("boards")
        .select("*")
        .eq("id", boardId)
        .maybeSingle();
      if (eb) throw eb;
      if (!b) {
        setError("Board not found.");
        setLoading(false);
        return;
      }
      setBoard(b);

      const { data: listRows, error: el } = await supabase
        .from("lists")
        .select("*")
        .eq("board_id", boardId)
        .order("position");
      if (el) throw el;

      const { data: cardRows, error: ec } = await supabase
        .from("cards")
        .select("*")
        .eq("board_id", boardId)
        .eq("archived", false)
        .order("position");
      if (ec) throw ec;

      const ids = (cardRows ?? []).map((c) => c.id);
      let labelMap: Record<string, string[]> = {};
      let memberMap: Record<string, string[]> = {};
      if (ids.length) {
        const { data: cls } = await supabase.from("card_labels").select("card_id,label_id").in("card_id", ids);
        const { data: cms } = await supabase.from("card_members").select("card_id,member_id").in("card_id", ids);
        cls?.forEach((r) => {
          labelMap[r.card_id] = labelMap[r.card_id] ?? [];
          labelMap[r.card_id].push(r.label_id);
        });
        cms?.forEach((r) => {
          memberMap[r.card_id] = memberMap[r.card_id] ?? [];
          memberMap[r.card_id].push(r.member_id);
        });
      }

      const enriched: EnrichedCard[] = (cardRows ?? []).map((c) => ({
        ...c,
        labelIds: labelMap[c.id] ?? [],
        memberIds: memberMap[c.id] ?? [],
      }));

      const byList: Record<string, EnrichedCard[]> = {};
      (listRows ?? []).forEach((l) => {
        byList[l.id] = [];
      });
      enriched.forEach((c) => {
        if (!byList[c.list_id]) byList[c.list_id] = [];
        byList[c.list_id].push(c);
      });

      const merged: BoardListState[] = (listRows ?? []).map((l: ListRow) => ({
        ...l,
        cards: (byList[l.id] ?? []).sort((a, b) => a.position - b.position),
      }));

      setLists(merged);

      const { data: mems } = await supabase.from("members").select("*").order("name");
      setMembers(mems ?? []);

      const { data: lbs } = await supabase
        .from("labels")
        .select("*")
        .eq("board_id", boardId)
        .order("name");
      setLabels(lbs ?? []);
    } catch (e: unknown) {
      setError(getErrorMessage(e, "Failed to load board"));
    } finally {
      setLoading(false);
    }
  }, [boardId, isDemo]);

  useEffect(() => {
    load();
  }, [load]);

  const listIds = lists.map((l) => l.id);

  const labelById = useMemo(
    () => Object.fromEntries(labels.map((l) => [l.id, l])),
    [labels]
  );

  const memberById = useMemo(
    () => Object.fromEntries(members.map((m) => [m.id, m])),
    [members]
  );

  const findListWithCard = useCallback(
    (cardId: string) => lists.find((l) => l.cards.some((c) => c.id === cardId)),
    [lists]
  );

  const parseOver = useCallback(
    (overId: string): { listId: string; index: number } | null => {
      if (overId.startsWith("droplist-")) {
        const listId = overId.replace("droplist-", "");
        const list = lists.find((l) => l.id === listId);
        if (list) return { listId, index: list.cards.length };
        return null;
      }
      for (const list of lists) {
        if (list.id === overId) {
          return { listId: list.id, index: list.cards.length };
        }
        const idx = list.cards.findIndex((c) => c.id === overId);
        if (idx >= 0) return { listId: list.id, index: idx };
      }
      return null;
    },
    [lists]
  );

  const persistLists = async (next: BoardListState[]) => {
    if (isDemo) return;
    await Promise.all(
      next.map((l, i) => supabase.from("lists").update({ position: i }).eq("id", l.id))
    );
  };

  const persistCards = async (next: BoardListState[]) => {
    if (isDemo) return;
    for (const list of next) {
      for (let i = 0; i < list.cards.length; i++) {
        const c = list.cards[i];
        await supabase
          .from("cards")
          .update({ list_id: list.id, position: i })
          .eq("id", c.id);
      }
    }
  };

  const onDragStart = (e: DragStartEvent) => {
    const id = String(e.active.id);
    const fromList = findListWithCard(id);
    const card = fromList?.cards.find((c) => c.id === id);
    if (card) setDragCard(card);
  };

  const onDragEnd = async (e: DragEndEvent) => {
    setDragCard(null);
    const { active, over } = e;
    if (!over) return;
    const activeId = String(active.id);
    const overId = String(over.id);

    const isListDrag = lists.some((l) => l.id === activeId);
    if (isListDrag) {
      const oldIndex = lists.findIndex((l) => l.id === activeId);
      const newIndex = lists.findIndex((l) => l.id === overId);
      if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return;
      const next = arrayMove(lists, oldIndex, newIndex);
      setLists(next);
      await persistLists(next);
      return;
    }

    const sourceList = findListWithCard(activeId);
    if (!sourceList) return;
    const activeIndex = sourceList.cards.findIndex((c) => c.id === activeId);
    if (activeIndex < 0) return;

    const target = parseOver(overId);
    if (!target) return;

    const destList = lists.find((l) => l.id === target.listId);
    if (!destList) return;

    if (sourceList.id === destList.id) {
      if (overId.startsWith("droplist-")) {
        const lid = overId.replace("droplist-", "");
        if (lid !== sourceList.id) return;
        const newIndex = Math.max(0, sourceList.cards.length - 1);
        if (activeIndex === newIndex) return;
        const newCards = arrayMove(sourceList.cards, activeIndex, newIndex);
        const nextLists = lists.map((l) =>
          l.id === sourceList.id ? { ...l, cards: newCards } : l
        );
        setLists(nextLists);
        await persistCards(nextLists);
        return;
      }
      const newIndex = sourceList.cards.findIndex((c) => c.id === overId);
      if (newIndex < 0 || activeIndex === newIndex) return;
      const newCards = arrayMove(sourceList.cards, activeIndex, newIndex);
      const nextLists = lists.map((l) =>
        l.id === sourceList.id ? { ...l, cards: newCards } : l
      );
      setLists(nextLists);
      await persistCards(nextLists);
      return;
    }

    const moving = sourceList.cards[activeIndex];
    const sourceCards = sourceList.cards.filter((_, i) => i !== activeIndex);
    const destCards = [...destList.cards];
    const insertAt = target.index;
    destCards.splice(insertAt, 0, { ...moving, list_id: destList.id });

    const nextLists = lists.map((l) => {
      if (l.id === sourceList.id) return { ...l, cards: sourceCards };
      if (l.id === destList.id) return { ...l, cards: destCards };
      return l;
    });
    setLists(nextLists);
    await persistCards(nextLists);
  };

  const onAddList = async () => {
    const title = newListName.trim();
    if (!title) return;
    if (isDemo) {
      const id = crypto.randomUUID();
      setLists((prev) => [
        ...prev,
        { id, board_id: boardId, title, position: prev.length, cards: [] },
      ]);
      setNewListName("");
      setAddingList(false);
      return;
    }
    const pos = lists.length;
    const { data, error: err } = await supabase
      .from("lists")
      .insert({ board_id: boardId, title, position: pos })
      .select()
      .single();
    if (err || !data) return;
    setLists((prev) => [...prev, { ...data, cards: [] }]);
    setNewListName("");
    setAddingList(false);
  };

  const onRenameList = async (listId: string, title: string) => {
    if (isDemo) {
      setLists((prev) => prev.map((l) => (l.id === listId ? { ...l, title } : l)));
      return;
    }
    await supabase.from("lists").update({ title }).eq("id", listId);
    setLists((prev) => prev.map((l) => (l.id === listId ? { ...l, title } : l)));
  };

  const onDeleteList = async (listId: string) => {
    if (isDemo) {
      setLists((prev) => prev.filter((l) => l.id !== listId));
      return;
    }
    await supabase.from("lists").delete().eq("id", listId);
    setLists((prev) => prev.filter((l) => l.id !== listId));
  };

  const onAddCard = async (listId: string, title: string) => {
    const list = lists.find((l) => l.id === listId);
    if (!list) return;
    const pos = list.cards.length;
    if (isDemo) {
      const id = crypto.randomUUID();
      const enriched: EnrichedCard = {
        id,
        board_id: boardId,
        list_id: listId,
        title,
        description: null,
        position: pos,
        due_date: null,
        cover_color: null,
        archived: false,
        labelIds: [],
        memberIds: [],
      };
      setLists((prev) =>
        prev.map((l) =>
          l.id === listId ? { ...l, cards: [...l.cards, enriched] } : l
        )
      );
      return;
    }
    const { data, error: err } = await supabase
      .from("cards")
      .insert({
        board_id: boardId,
        list_id: listId,
        title,
        position: pos,
      })
      .select()
      .single();
    if (err || !data) return;
    const enriched: EnrichedCard = {
      ...data,
      labelIds: [],
      memberIds: [],
    };
    setLists((prev) =>
      prev.map((l) =>
        l.id === listId ? { ...l, cards: [...l.cards, enriched] } : l
      )
    );
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0079bf] text-white">
        Loading board…
      </div>
    );
  }

  if (error || !board) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#0079bf] p-6 text-center text-white">
        <p className="max-w-lg text-sm leading-relaxed whitespace-pre-wrap">
          {error ?? "Missing board"}
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:gap-4">
          <Link
            href="/board/demo"
            className="rounded bg-[#ffffff26] px-4 py-2 text-sm font-semibold hover:bg-[#ffffff40]"
          >
            Open demo board (no setup)
          </Link>
          <Link href="/dashboard" className="rounded px-4 py-2 text-sm underline">
            Back to boards
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex flex-col ${boardBgClass(board.background)}`}>
      {isDemo && (
        <div className="bg-[#f2d600]/95 px-4 py-2 text-center text-sm font-medium text-[#172b4d] shadow-sm">
          Demo board — runs in the browser only. Configure Supabase to load real boards from the
          database.
        </div>
      )}
      <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center gap-3 bg-[#0000003d] px-4 text-white backdrop-blur-sm">
        <Link
          href="/dashboard"
          className="flex items-center gap-1.5 rounded px-2 py-1 text-sm text-white/80 hover:bg-white/20 hover:text-white transition"
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <polyline points="15 18 9 12 15 6" />
          </svg>
          <span className="hidden sm:inline">Boards</span>
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-lg font-bold">{board.title}</h1>
        <div className="relative hidden max-w-md flex-1 md:block">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search cards"
            className="w-full rounded border-0 bg-[#ffffff26] px-3 py-1.5 text-sm text-white placeholder:text-[#ffffffaa] outline-none focus:bg-[#ffffff40]"
          />
        </div>
        {/* Member avatars in header */}
        <div className="hidden items-center gap-1 sm:flex">
          {members.slice(0, 5).map((m) => {
            const active = filterMemberIds.includes(m.id);
            return (
              <button
                key={m.id}
                type="button"
                title={m.name}
                onClick={() =>
                  setFilterMemberIds((prev) =>
                    active ? prev.filter((id) => id !== m.id) : [...prev, m.id]
                  )
                }
                className={`flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold text-white transition ${
                  active ? "ring-2 ring-white ring-offset-1 ring-offset-transparent" : "opacity-80 hover:opacity-100"
                }`}
                style={{ backgroundColor: m.avatar_color }}
              >
                {m.initials}
              </button>
            );
          })}
          {members.length > 5 && (
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ffffff26] text-[10px] font-bold text-white">
              +{members.length - 5}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowFilters((v) => !v)}
          className="rounded px-3 py-1.5 text-sm hover:bg-[#ffffff26]"
        >
          Filter
        </button>
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowBgPicker((v) => !v)}
            className="flex items-center gap-1.5 rounded px-2.5 py-1.5 text-sm text-white/80 hover:bg-white/20 hover:text-white transition"
            aria-label="Change background"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 2a10 10 0 0 1 0 20" />
              <path d="M2 12h20" />
            </svg>
            <span className="hidden sm:inline text-xs">Background</span>
          </button>
          {showBgPicker && board && (
            <BackgroundPicker
              current={board.background}
              onSelect={handleBgChange}
              onClose={() => setShowBgPicker(false)}
            />
          )}
        </div>
      </header>

      <div className="sticky top-14 z-30 border-b border-[#00000026] bg-[#00000026] px-4 py-2 md:hidden">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search cards"
          className="w-full rounded border-0 bg-[#ffffff26] px-3 py-1.5 text-sm text-white placeholder:text-[#ffffffaa] outline-none focus:bg-[#ffffff40]"
        />
      </div>

      {showFilters && (
        <div className="border-b border-[#00000026] bg-[#00000026] px-4 py-3 text-white backdrop-blur-sm">
          <div className="mx-auto flex max-w-6xl flex-wrap items-end gap-4">
            <label className="flex flex-col gap-1 text-xs">
              <span className="text-[#ffffffcc]">Due</span>
              <select
                value={dueFilter}
                onChange={(e) => setDueFilter(e.target.value as DueFilter)}
                className="rounded border-0 bg-[#ffffff26] px-2 py-1 text-sm text-white outline-none"
              >
                <option value="none" className="text-black">
                  Any due
                </option>
                <option value="no_date" className="text-black">
                  No due date
                </option>
                <option value="overdue" className="text-black">
                  Overdue
                </option>
                <option value="today" className="text-black">
                  Due today
                </option>
                <option value="week" className="text-black">
                  Due in next week
                </option>
              </select>
            </label>
            <div className="flex flex-col gap-1 text-xs">
              <span className="text-[#ffffffcc]">Labels</span>
              <div className="flex flex-wrap gap-1">
                {labels.map((lb) => {
                  const on = filterLabelIds.includes(lb.id);
                  return (
                    <button
                      key={lb.id}
                      type="button"
                      onClick={() =>
                        setFilterLabelIds((prev) =>
                          on ? prev.filter((id) => id !== lb.id) : [...prev, lb.id]
                        )
                      }
                      className="rounded px-2 py-0.5 text-xs font-semibold text-white"
                      style={{ backgroundColor: lb.color, opacity: on ? 1 : 0.35 }}
                    >
                      {lb.name || "—"}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex flex-col gap-1 text-xs">
              <span className="text-[#ffffffcc]">Members</span>
              <div className="flex flex-wrap gap-1">
                {members.map((m) => {
                  const on = filterMemberIds.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        setFilterMemberIds((prev) =>
                          on ? prev.filter((id) => id !== m.id) : [...prev, m.id]
                        )
                      }
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold text-white ${
                        on ? "ring-2 ring-white" : "opacity-40"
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
            <button
              type="button"
              onClick={() => {
                setFilterLabelIds([]);
                setFilterMemberIds([]);
                setDueFilter("none");
                setSearch("");
              }}
              className="rounded bg-[#ffffff26] px-3 py-1.5 text-sm hover:bg-[#ffffff40]"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-1 gap-3 overflow-x-auto px-4 pb-6 pt-3">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
        >
          <SortableContext items={listIds} strategy={horizontalListSortingStrategy}>
            {lists.map((list) => (
              <ListColumn
                key={list.id}
                list={list}
                labelById={labelById}
                memberById={memberById}
                search={search}
                filterLabelIds={filterLabelIds}
                filterMemberIds={filterMemberIds}
                dueFilter={dueFilter}
                onRequestEditCard={setActiveCard}
                onAddCard={onAddCard}
                onRenameList={onRenameList}
                onDeleteList={onDeleteList}
              />
            ))}
          </SortableContext>

          <DragOverlay>
            {dragCard ? (
              <div className="w-[248px] rounded-lg bg-white px-2 py-2 text-left text-sm text-[#172b4d] shadow-lg ring-2 ring-[#0079bf]">
                {dragCard.title}
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>

        <div className="w-[272px] shrink-0">
          {addingList ? (
            <div className="rounded-xl bg-[#1012043d] p-2">
              <input
                autoFocus
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                placeholder="Enter list title…"
                className="mb-2 w-full rounded border-0 bg-white px-2 py-1.5 text-sm text-[#172b4d] outline-none"
                onKeyDown={(e) => {
                  if (e.key === "Enter") onAddList();
                }}
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onAddList}
                  className="rounded bg-[#0c66e4] px-3 py-1.5 text-sm font-medium text-white"
                >
                  Add list
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddingList(false);
                    setNewListName("");
                  }}
                  className="rounded px-2 py-1.5 text-sm text-white hover:bg-[#ffffff26]"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAddingList(true)}
              className="flex w-full items-center gap-2 rounded-xl bg-white/20 px-3 py-2.5 text-left text-sm font-medium text-white hover:bg-white/30 transition"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Add another list
            </button>
          )}
        </div>
      </div>

      {activeCard && (
        <CardModal
          card={activeCard}
          labels={labels}
          members={members}
          lists={lists.map((l) => ({ id: l.id, title: l.title }))}
          onClose={() => setActiveCard(null)}
          onSaved={load}
          demoMode={isDemo}
          onDemoPatch={patchDemoCard}
          onDemoRemoveCard={removeDemoCard}
          demoChecklistsRef={demoChecklistsRef}
          onMoveCard={(cardId, destListId) => {
            setLists((prev) => {
              const card = prev.flatMap((l) => l.cards).find((c) => c.id === cardId);
              if (!card) return prev;
              return prev.map((l) => {
                if (l.cards.some((c) => c.id === cardId)) return { ...l, cards: l.cards.filter((c) => c.id !== cardId) };
                if (l.id === destListId) return { ...l, cards: [...l.cards, { ...card, list_id: destListId }] };
                return l;
              });
            });
            setActiveCard(null);
          }}
          onCopyCard={(newCard, listId) => {
            setLists((prev) => prev.map((l) => l.id === listId ? { ...l, cards: [...l.cards, newCard] } : l));
          }}
        />
      )}
    </div>
  );
}
