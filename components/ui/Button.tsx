import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "accent" | "secondary" | "ghost" | "success" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex min-h-10 items-center justify-center gap-2 font-semibold transition-all duration-150 ease-out active:translate-y-px focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-success-soft disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-[#124B38] text-white shadow-sm hover:bg-[#1D7654] hover:shadow-md",
  accent: "bg-[#D4AF62] text-[#202823] shadow-sm hover:bg-[#E4C886]",
  secondary: "bg-white text-[#202823] border border-[#C7D5CB] hover:border-[#124B38] hover:bg-[#F5F7F5]",
  ghost: "bg-transparent text-[#124B38] hover:bg-[#E8F3EC]",
  success: "bg-success text-white hover:brightness-95",
  danger: "bg-danger text-white hover:brightness-95",
};

const sizes: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-xs rounded-xs",
  md: "px-4 py-2.5 text-sm rounded-sm",
  lg: "px-6 py-3 text-base rounded-md",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return <button className={cn(base, variants[variant], sizes[size], className)} {...props} />;
}
