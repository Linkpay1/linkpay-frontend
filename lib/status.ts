import type { BadgeVariant } from "@/components/ui/Badge";

export function statusVariant(status: string): BadgeVariant {
  const s = (status || "").toLowerCase();
  if (["completed", "paid", "success", "successful", "succeeded"].includes(s)) return "success";
  if (["failed", "error", "declined", "reversed"].includes(s)) return "danger";
  if (["pending", "processing"].includes(s)) return "warn";
  if (["refunded"].includes(s)) return "info";
  return "neutral";
}
