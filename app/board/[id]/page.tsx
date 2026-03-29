import { BoardView } from "../../components/trello/BoardView";

type Props = { params: Promise<{ id: string }> };

export default async function BoardPage({ params }: Props) {
  const { id } = await params;
  return <BoardView boardId={id} />;
}
