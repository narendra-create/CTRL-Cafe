import { requireAuth } from "@/lib/utils/helperFunctions";
import TicketClient from "./TicketClient";

type Props = {
  params: Promise<{
    bookingId?: string;
  }>;
};

export default async function TicketPage({ params }: Props) {
  // --protected-check
  await requireAuth();
  const { bookingId } = await params;

  return <TicketClient bookingId={bookingId} />;
}
