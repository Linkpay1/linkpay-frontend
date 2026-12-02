"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Check, Copy, Eye, EyeOff, WalletCards } from "lucide-react";
import { transactions, wallet } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

type WalletOverview = {
  balance?: number | string | null;
  currency?: string;
  username?: string;
  public_id?: string;
};

type WalletTransaction = {
  id: string | number;
  reference: string;
  description?: string;
  transaction_type?: string;
  amount: number | string;
  currency?: string;
  status: string;
  created_at: string;
  sender_username?: string;
  recipient_username?: string;
};

export default function WalletPage() {
  const [walletData, setWalletData] = useState<WalletOverview | null>(null);
  const [items, setItems] = useState<WalletTransaction[]>([]);
  const [visible, setVisible] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");

  useEffect(() => {
    Promise.all([wallet.overview(), transactions.list()])
      .then(([w, txs]) => { setWalletData(w as WalletOverview); setItems(Array.isArray(txs) ? txs as WalletTransaction[] : []); })
      .catch((e) => setError(e.message));
  }, []);

  const balance = walletData?.balance;
  const currency = walletData?.currency || "KES";

  async function copy(value: string) {
    try {
      if (!navigator.clipboard) throw new Error("Clipboard access is unavailable in this browser.");
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setCopyError("");
      window.setTimeout(() => setCopied(false), 1600);
    } catch (cause) {
      setCopyError(cause instanceof Error ? cause.message : "Could not copy the wallet identifier.");
    }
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
                  {visible ? balance == null ? "Unavailable" : `${currency} ${Number(balance).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "••••••••"}
                </p>
                <button type="button" onClick={() => setVisible((v) => !v)} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white hover:bg-white/15" aria-label={visible ? "Hide balance" : "Show balance"}>
                  {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <WalletCards className="h-7 w-7 text-[#D4AF62]" />
          </div>
          <p className="mt-6 text-xs text-[#CDE2D4]">LinkPay demo wallet balance from the API. This is separate from Stellar Testnet XLM.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/send" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#D4AF62] px-5 py-3 text-sm font-bold text-[#202823] hover:bg-[#E4C886]"><ArrowUpRight className="h-4 w-4" />Send money</Link>
            <Link href="/receive" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold text-white hover:bg-white/15"><ArrowDownLeft className="h-4 w-4" />Receive</Link>
          </div>
        </div>

        <Card variant="elevated" className="p-6">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#758078]">Wallet details</p>
          <div className="mt-5 space-y-4">
            <Detail label="LinkPay ID" value={walletData?.public_id || "Unavailable"} copyable copied={copied} onCopy={() => copy(walletData?.public_id || "")} />
            <Detail label="Username" value={walletData?.username ? `@${walletData.username}` : "Unavailable"} />
            <Detail label="Currency" value={currency} />
          </div>
          {copyError && <p role="alert" className="mt-3 text-xs text-red-700">{copyError}</p>}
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
          {items.slice(0, 8).map((tx) => {
            const incoming = tx.recipient_username === walletData?.username;
            const FlowIcon = incoming ? ArrowDownLeft : ArrowUpRight;
            return (
              <Link key={tx.id} href={`/transactions/${tx.reference}`} className="flex items-center gap-3 py-3">
                <span className={`grid h-9 w-9 place-items-center rounded-full ${incoming ? "bg-[#E8F3EC] text-[#1D7654]" : "bg-[#F5F7F5] text-[#526158]"}`}><FlowIcon className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-[#202823]">{tx.description || tx.transaction_type || "Payment"}</span>
                  <span className="text-xs text-[#758078]">{new Date(tx.created_at).toLocaleDateString()} · {tx.reference}</span>
                </span>
                <span className="text-right">
                  <span className={`block text-sm font-bold ${incoming ? "text-[#1D7654]" : "text-[#202823]"}`}>{incoming ? "+" : "−"}{Number(tx.amount).toLocaleString()} {tx.currency}</span>
                  <Badge variant={tx.status === "completed" ? "success" : tx.status === "pending" ? "warn" : "neutral"} className="mt-1">{tx.status}</Badge>
                </span>
              </Link>
            );
          })}
          {!items.length && <p className="py-8 text-center text-sm text-[#758078]">No wallet activity is available yet.</p>}
        </div>
      </Card>
    </div>
  );
}

function Detail({ label, value, copyable, copied, onCopy }: { label: string; value: string; copyable?: boolean; copied?: boolean; onCopy?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#EDF1EE] pb-4 last:border-0">
      <div className="min-w-0">
        <p className="text-xs text-[#758078]">{label}</p>
        <p className="mt-1 truncate font-mono text-sm font-semibold text-[#202823]">{value}</p>
      </div>
      {copyable && value !== "Unavailable" && (
        <button type="button" onClick={onCopy} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[#DDE6DF] text-[#758078] hover:bg-[#F5F7F5] hover:text-[#124B38]" aria-label={`Copy ${label}`}>
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        </button>
      )}
    </div>
  );
}
