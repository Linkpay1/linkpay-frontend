"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/navigation/Sidebar";
import { wallet } from "@/lib/api";
import { Menu } from "lucide-react";

type AppWalletProfile = {
  username?: string;
  account_type?: string;
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountType, setAccountType] = useState("individual");

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!localStorage.getItem("access_token")) {
      router.replace("/login");
      return;
    }
    // Reveal the protected app only after confirming the browser session.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReady(true);
    wallet
      .overview()
      .then((w: AppWalletProfile) => {
        if (w?.username) localStorage.setItem("me_username", w.username);
        if (w?.account_type) {
          localStorage.setItem("me_account_type", w.account_type);
          setAccountType(w.account_type);
          window.dispatchEvent(new Event("linkpay:profile-updated"));
        }
      })
      .catch(() => {});
  }, [router]);

  if (!ready) {
    return (
      <div className="grid gap-6 md:grid-cols-[15rem_1fr]">
        <div className="hidden md:block">
          <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
        </div>
        <div className="space-y-3">
          <div className="h-4 w-1/3 animate-pulse rounded bg-slate-200" />
          <div className="h-40 animate-pulse rounded-2xl bg-slate-200" />
        </div>
      </div>
    );
  }

  return (
    <div className="-mx-4 -mt-8 -mb-24 grid min-h-[calc(100vh-65px)] md:-mx-6 md:-mt-8 md:grid-cols-[252px_minmax(0,1fr)] md:-mb-8">
      <div className="hidden border-r border-[#DDE6DF] bg-[#FBFCFB] px-3 py-5 md:block">
        <Sidebar accountType={accountType} />
      </div>

      <main className="min-w-0 px-4 pb-24 pt-5 md:px-7 md:pb-8 md:pt-7 lg:px-9">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="mb-4 inline-flex h-10 items-center gap-2 rounded-xl border border-[#DDE6DF] bg-white px-3 text-sm font-semibold text-[#202823] shadow-sm md:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-4 w-4" />
          Menu
        </button>
        {children}
      </main>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-charcoal-900/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          />
          <div className="relative h-full w-72 max-w-[80vw] overflow-y-auto bg-surface p-3 shadow-xl">
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-2 py-1 text-sm font-semibold text-slate-500 hover:text-charcoal-900"
                aria-label="Close navigation"
              >
                ✕
              </button>
            </div>
            <Sidebar accountType={accountType} onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
