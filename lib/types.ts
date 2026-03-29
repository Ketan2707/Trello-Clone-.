export type Member = {
  id: string;
  name: string;
  initials: string;
  avatar_color: string;
};

export type BoardRow = {
  id: string;
  title: string;
  background: string;
};

export type ListRow = {
  id: string;
  board_id: string;
  title: string;
  position: number;
};

export type CardRow = {
  id: string;
  board_id: string;
  list_id: string;
  title: string;
  description: string | null;
  position: number;
  due_date: string | null;
  cover_color: string | null;
  archived: boolean;
};

export type LabelRow = {
  id: string;
  board_id: string;
  name: string;
  color: string;
};

export type EnrichedCard = CardRow & {
  labelIds: string[];
  memberIds: string[];
};

export type BoardListState = ListRow & {
  cards: EnrichedCard[];
};

export type DueFilter = "none" | "overdue" | "today" | "week" | "no_date";

export type CardComment = {
  id: string;
  card_id: string;
  author_name: string;
  body: string;
  created_at: string;
};

export type CardAttachment = {
  id: string;
  card_id: string;
  name: string;
  url: string;
  created_at: string;
};
