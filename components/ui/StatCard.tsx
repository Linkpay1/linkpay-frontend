import { cn } from "@/lib/utils";

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  trend,
  variant = "surface",
  className,
}: {
  title: string;
  value: React.ReactNode;
  subtitle?: string;
  icon?: React.ReactNode;
  trend?: { label: string; value: string; positive: boolean };
  variant?: "surface" | "elevated" | "tinted" | "dark";
  className?: string;
}) {
  const map: Record<string, string> = {
    surface: "bg-surface border border-border shadow-sm",
    elevated: "bg-surface border border-transparent shadow-sm",
    tinted: "bg-gradient-to-b from-gold-50 to-white border border-gold-200",
    dark: "bg-gradient-to-br from-charcoal-900 to-charcoal-700 text-white border-0",
  };

  const trendColor = trend?.positive ? "text-success" : "text-charcoal-500";

  return (
    <div
      className={cn("rounded-xl p-5 transition-all duration-200 hover:shadow-md hover:-translate-y-0.5", map[variant], className)}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <p className={cn("text-xs uppercase tracking-wider", variant === "dark" ? "text-white/60" : "text-muted")}>{title}</p>
          {trend && (
            <span className={`flex items-center gap-1 text-xs font-medium rounded-full bg-opacity-10 px-2 py-0.5 ${trendColor} ${trend.positive ? "bg-success-soft" : "bg-surface-2"}`}>
              {trend.value} {trend.label}
            </span>
          )}
        </div>
        {icon && <div className={cn("rounded-lg p-2", variant === "dark" ? "bg-white/10 text-white" : "bg-surface-3 text-charcoal-500")}>{icon}</div>}
      </div>
      <div className={cn("text-2xl font-bold tabular-nums sm:text-3xl", variant === "dark" ? "text-white" : "text-charcoal-900")}>{value}</div>
      {subtitle && <p className={cn("mt-1 text-sm", variant === "dark" ? "text-white/60" : "text-muted")}>{subtitle}</p>}
    </div>
  );
}
