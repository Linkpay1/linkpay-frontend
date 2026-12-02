import { cn } from "@/lib/utils";

export function EmptyState({
  title,
  description,
  icon,
  className,
  children,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-4 py-10 text-center", className)}>
      {icon && (
        <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-2 text-xl text-slate-400 ring-1 ring-inset ring-border" aria-hidden="true">
          {icon}
        </div>
      )}
      <p className="text-sm font-semibold text-charcoal-700">{title}</p>
      {description && <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {children && <div className="mt-4 flex justify-center gap-2">{children}</div>}
    </div>
  );
}
