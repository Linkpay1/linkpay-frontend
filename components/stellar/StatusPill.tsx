import { cn } from "@/lib/utils";

const MAP: Record<string, { cls: string; label: string }> = {
  successful: { cls: "bg-emerald-100 text-emerald-700 ring-emerald-200", label: "Successful" },
  succeeded: { cls: "bg-emerald-100 text-emerald-700 ring-emerald-200", label: "Succeeded" },
  completed: { cls: "bg-emerald-100 text-emerald-700 ring-emerald-200", label: "Completed" },
  paid: { cls: "bg-emerald-100 text-emerald-700 ring-emerald-200", label: "Paid" },
  pending: { cls: "bg-amber-100 text-amber-700 ring-amber-200", label: "Pending" },
  processing: { cls: "bg-amber-100 text-amber-700 ring-amber-200", label: "Processing" },
  initiated: { cls: "bg-sky-100 text-sky-700 ring-sky-200", label: "Initiated" },
  failed: { cls: "bg-red-100 text-red-700 ring-red-200", label: "Failed" },
  reversed: { cls: "bg-red-100 text-red-700 ring-red-200", label: "Reversed" },
};

export function StatusPill({ status, className }: { status: string; className?: string }) {
  const key = (status || "").toLowerCase();
  const cfg = MAP[key] || { cls: "bg-slate-100 text-slate-600 ring-slate-200", label: status || "Unknown" };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        cfg.cls,
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {cfg.label}
    </span>
  );
}
