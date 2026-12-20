import { requireAdmin } from "@/lib/utils/helperFunctions";
import ManageGamesClient, {
  type SelectedGamesStateType,
} from "./_components/ManageGamesClient";

export type { SelectedGamesStateType };

export default async function ManageGamesPage() {
  // --protected-check
  await requireAdmin();

  return <ManageGamesClient />;
}
