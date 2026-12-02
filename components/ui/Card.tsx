import { cn } from "@/lib/utils";

export type CardVariant = "surface" | "elevated" | "tinted" | "dark";

export function Card({
  variant = "surface",
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { variant?: CardVariant }) {
  const map: Record<CardVariant, string> = {
    surface: "bg-white border border-[#DDE6DF] shadow-[0_1px_2px_rgba(32,40,35,0.04)]",
    elevated: "bg-white border border-[#DDE6DF] shadow-[0_12px_32px_rgba(32,40,35,0.10)]",
    tinted: "bg-[#E8F3EC] border border-[#C9DCCF]",
    dark: "bg-[#124B38] text-white border-0 shadow-md",
  };
  return <div className={cn("rounded-lg p-5 transition-shadow duration-180", map[variant], className)} {...props} />;
}
