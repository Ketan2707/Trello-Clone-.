import type { BoardListState, BoardRow, EnrichedCard, LabelRow, Member } from "./types";

const BOARD_ID = "demo";

/** Offline demo — no Supabase required. Open /board/demo */
export function getDemoBoard(): BoardRow {
  return {
    id: BOARD_ID,
    title: "Demo board (local only)",
    background: "blue",
  };
}

export function getDemoLists(): BoardListState[] {
  const l1 = "11111111-1111-1111-1111-111111111101";
  const l2 = "11111111-1111-1111-1111-111111111102";
  const l3 = "11111111-1111-1111-1111-111111111103";

  const c1: EnrichedCard = {
    id: "22222222-2222-2222-2222-222222222201",
    board_id: BOARD_ID,
    list_id: l1,
    title: "Welcome — drag cards between lists",
    description: "This demo works without a database.",
    position: 0,
    due_date: null,
    cover_color: null,
    archived: false,
    labelIds: ["lab-demo-1"],
    memberIds: ["aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1"],
  };
  const c2: EnrichedCard = {
    id: "22222222-2222-2222-2222-222222222202",
    board_id: BOARD_ID,
    list_id: l1,
    title: "Try search and filters",
    description: null,
    position: 1,
    due_date: null,
    cover_color: null,
    archived: false,
    labelIds: ["lab-demo-2"],
    memberIds: [],
  };
  const c3: EnrichedCard = {
    id: "22222222-2222-2222-2222-222222222203",
    board_id: BOARD_ID,
    list_id: l2,
    title: "In progress task",
    description: null,
    position: 0,
    due_date: null,
    cover_color: null,
    archived: false,
    labelIds: [],
    memberIds: ["aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2"],
  };

  return [
    {
      id: l1,
      board_id: BOARD_ID,
      title: "To Do",
      position: 0,
      cards: [c1, c2],
    },
    {
      id: l2,
      board_id: BOARD_ID,
      title: "Doing",
      position: 1,
      cards: [c3],
    },
    {
      id: l3,
      board_id: BOARD_ID,
      title: "Done",
      position: 2,
      cards: [],
    },
  ];
}

export function getDemoMembers(): Member[] {
  return [
    {
      id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1",
      name: "Alex Morgan",
      initials: "AM",
      avatar_color: "#0079bf",
    },
    {
      id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2",
      name: "Sam Lee",
      initials: "SL",
      avatar_color: "#61bd4f",
    },
    {
      id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3",
      name: "Jordan Kim",
      initials: "JK",
      avatar_color: "#f2d600",
    },
  ];
}

export function getDemoLabels(): LabelRow[] {
  return [
    {
      id: "lab-demo-1",
      board_id: "demo",
      name: "Urgent",
      color: "#eb5a46",
    },
    {
      id: "lab-demo-2",
      board_id: "demo",
      name: "Design",
      color: "#0079bf",
    },
    {
      id: "lab-demo-3",
      board_id: "demo",
      name: "Release",
      color: "#61bd4f",
    },
  ];
}
