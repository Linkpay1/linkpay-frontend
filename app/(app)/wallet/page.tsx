"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Copy, Eye, EyeOff, WalletCards } from "lucide-react";
import { transactions, wallet } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export default function WalletPage() {
  const [walletData, setWalletData] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [visible, setVisible] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([wallet.overview(), transactions.list()])
      .then(([w, txs]) => { setWalletData(w); setItems(txs || []); })
      .catch((e) => setError(e.message));
  }, []);

  const balance = Number(walletData?.balance || 0);
  const currency = walletData?.currency || "KES";

  async function copy(value: string) {
    await navigator.clipboard?.writeText(value);
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#1D7654]">Digital wallet</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#202823] sm:text-3xl">My wallet</h1>
      </div>

      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}

      <section className="grid gap-5 lg:grid-cols-[1.45fr_.55fr]">
        <div className="relative overflow-hidden rounded-3xl bg-[#124B38] p-6 text-white shadow-[0_18px_40px_rgba(18,75,56,0.18)] sm:p-8">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#CDE2D4]">Available balance</p>
              <div className="mt-3 flex items-center gap-3">
                <p className="text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">
                  {visible ? `${currency} ${balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : "••••••••"}
                </p>
                <button type="button" onClick={() => setVisible((v) => !v)} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white hover:bg-white/15" aria-label={visible ? "Hide balance" : "Show balance"}>
                  {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <WalletCards className="h-7 w-7 text-[#D4AF62]" />
          </div>
          <p className="mt-6 text-xs text-[#CDE2D4]">Authoritative balance supplied by LinkPay API. Test environment data only.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/send" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#D4AF62] px-5 py-3 text-sm font-bold text-[#202823] hover:bg-[#E4C886]"><ArrowUpRight className="h-4 w-4" />Send money</Link>
            <Link href="/receive" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold text-white hover:bg-white/15"><ArrowDownLeft className="h-4 w-4" />Receive</Link>
          </div>
        </div>

        <Card variant="elevated" className="p-6">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#758078]">Wallet details</p>
          <div className="mt-5 space-y-4">
            <Detail label="LinkPay ID" value={walletData?.public_id || "Unavailable"} copyable />
            <Detail label="Username" value={walletData?.username ? `@${walletData.username}` : "Unavailable"} />
            <Detail label="Currency" value={currency} />
          </div>
        </Card>
      </section>

      <Card>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#758078]">Activity</p>
            <h2 className="mt-1 text-lg font-bold text-[#202823]">Recent transactions</h2>
          </div>
          <Link href="/transactions" className="text-sm font-bold text-[#1D7654]">View all</Link>
        </div>
        <div className="mt-5 divide-y divide-[#E7ECE8]">
          {items.slice(0, 8).map((tx) => (
            <Link key={tx.id} href={`/transactions/${tx.reference}`} className="flex items-center gap-3 py-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[#E8F3EC] text-[#124B38]"><ReceiptIcon /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-[#202823]">{tx.description || tx.transaction_type || "Payment"}</span>
                <span className="text-xs text-[#758078]">{new Date(tx.created_at).toLocaleDateString()} · {tx.reference}</span>
              </span>
              <span className="text-right">
                <span className="block text-sm font-bold text-[#202823]">{Number(tx.amount).toLocaleString()} {tx.currency}</span>
                <Badge variant={tx.status === "completed" ? "success" : tx.status === "pending" ? "warn" : "neutral"} className="mt-1">{tx.status}</Badge>
              </span>
            </Link>
          ))}
          {!items.length && <p className="py-8 text-center text-sm text-[#758078]">No wallet activity is available yet.</p>}
        </div>
      </Card>
    </div>
  );
}

function ReceiptIcon() {
  return <WalletCards className="h-4 w-4" />;
}

function Detail({ label, value, copyable }: { label: string; value: string; copyable?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#EDF1EE] pb-4 last:border-0">
      <div className="min-w-0">
        <p className="text-xs text-[#758078]">{label}</p>
        <p className="mt-1 truncate font-mono text-sm font-semibold text-[#202823]">{value}</p>
      </div>
      {copyable && value !== "Unavailable" && (
        <button type="button" onClick={() => navigator.clipboard?.writeText(value)} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[#DDE6DF] text-[#758078] hover:bg-[#F5F7F5] hover:text-[#124B38]" aria-label={`Copy ${label}`}>
          <Copy className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
