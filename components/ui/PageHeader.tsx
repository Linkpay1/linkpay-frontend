import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  icon,
  badge,
  actions,
  className,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        {badge && <div className="mb-2">{badge}</div>}
        <div className="flex items-center gap-2.5">
          {icon && (
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-surface-2 text-lg shadow-sm ring-1 ring-inset ring-border" aria-hidden="true">
              {icon}
            </span>
          )}
          <h2 className="text-xl font-bold tracking-tight text-charcoal-800 sm:text-2xl">{title}</h2>
        </div>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
