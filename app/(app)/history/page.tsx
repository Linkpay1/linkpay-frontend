import { redirect } from "next/navigation";

// The nav "History" entry previously hit /history which had no route.
// Route it to the transaction list (SRS FR-13 transaction history).
export default function HistoryPage() {
  redirect("/transactions");
}
