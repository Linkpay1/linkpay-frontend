"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearTokens } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  WalletCards,
  Send,
  ArrowDownToLine,
  ClipboardList,
  ReceiptText,
  Users,
  Settings,
  BarChart3,
  Store,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export type NavigationItem = { href: string; label: string; icon: string };

const INDIVIDUAL_ITEMS: NavigationItem[] = [
  { href: "/dashboard", label: "Overview", icon: "dashboard" },
  { href: "/wallet", label: "My Wallet", icon: "wallet" },
  { href: "/send", label: "Send Money", icon: "send" },
  { href: "/receive", label: "Receive Money", icon: "receive" },
  { href: "/requests", label: "Payment Requests", icon: "requests" },
  { href: "/transactions", label: "Transactions", icon: "history" },
  { href: "/beneficiaries", label: "Beneficiaries", icon: "people" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

const MERCHANT_ITEMS: NavigationItem[] = [
  { href: "/merchant", label: "Overview", icon: "dashboard" },
  { href: "/wallet", label: "Business Wallet", icon: "wallet" },
  { href: "/requests", label: "Collect Payments", icon: "collect" },
  { href: "/requests", label: "Payment Requests", icon: "requests" },
  { href: "/transactions", label: "Transactions", icon: "history" },
  { href: "/merchant/customers", label: "Customers", icon: "people" },
  { href: "/merchant/analytics", label: "Analytics", icon: "analytics" },
  { href: "/merchant/settings", label: "Business Settings", icon: "settings" },
];

const BUSINESS_TYPES = ["merchant", "freelancer", "service_provider", "supplier"];

export function getNavigation(accountType: string | null | undefined) {
  return BUSINESS_TYPES.includes(accountType || "") ? MERCHANT_ITEMS : INDIVIDUAL_ITEMS;
}

function Icon({ name, className = "h-5 w-5" }: { name: string; className?: string }) {
  switch (name) {
    case "dashboard": return <LayoutDashboard className={className} />;
    case "wallet": return <WalletCards className={className} />;
    case "send": return <Send className={className} />;
    case "receive": return <ArrowDownToLine className={className} />;
    case "requests": return <ClipboardList className={className} />;
    case "history": return <ReceiptText className={className} />;
    case "people": return <Users className={className} />;
    case "settings": return <Settings className={className} />;
    case "collect": return <Store className={className} />;
    case "analytics": return <BarChart3 className={className} />;
    default: return <LayoutDashboard className={className} />;
  }
}

export default function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const [accountType, setAccountType] = useState("individual");

  useEffect(() => {
    const stored = localStorage.getItem("me_account_type");
    if (stored) setAccountType(stored);
  }, [pathname]);

  const items = getNavigation(accountType);

  function logout() {
    clearTokens();
    onNavigate?.();
    router.push("/");
  }

  return <aside className="md:sticky md:top-20 md:self-start"><div className="rounded-2xl border border-border bg-white p-3 shadow-sm"><div className="mb-3 flex items-center justify-between px-3 pt-1"><p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">{BUSINESS_TYPES.includes(accountType) ? "Business" : "Personal"}</p><span className="rounded-full bg-info-soft px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-info">{BUSINESS_TYPES.includes(accountType) ? "Merchant" : "Individual"}</span></div><nav className="space-y-1">{items.map((item) => { const active = pathname === item.href || (item.href !== "/dashboard" && pathname?.startsWith(item.href + "/")); return <Link key={`${item.href}-${item.label}`} href={item.href} onClick={onNavigate} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors", active ? "bg-charcoal-800 text-white shadow-sm" : "text-charcoal-700 hover:bg-surface-2 hover:text-charcoal-900")}><Icon name={item.icon} /><span className="truncate">{item.label}</span></Link>; })}<button type="button" onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-charcoal-700 transition-colors hover:bg-surface-2 hover:text-charcoal-900"><svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5M21 12H9" /></svg><span>Logout</span></button></nav><div className="mt-4 rounded-xl bg-surface-2 p-3"><p className="text-xs font-semibold text-charcoal-700">Test environment</p><p className="mt-1 text-[11px] leading-relaxed text-slate-500">Balances are simulated, not real money.</p></div></div></aside>;
}
