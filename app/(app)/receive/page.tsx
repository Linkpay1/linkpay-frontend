"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, Share2, Check } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { wallet, transactions } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

type WalletOverview = {
  username?: string;
  public_id?: string;
  display_name?: string;
};

type WalletTransaction = {
  id: string | number;
  reference: string;
  recipient_username?: string;
  sender_name?: string;
  sender_username?: string;
  amount: number | string;
  currency?: string;
  status: string;
  created_at: string;
};

export default function ReceivePage() {
  const [walletData, setWalletData] = useState<WalletOverview | null>(null);
  const [items, setItems] = useState<WalletTransaction[]>([]);
  const [copied, setCopied] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([wallet.overview(), transactions.list()])
      .then(([w, txs]) => { setWalletData(w); setItems(Array.isArray(txs) ? txs : []); })
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Unable to load receive details."));
  }, []);

  const username = walletData?.username || "";
  const publicId = walletData?.public_id || "";
  const paymentValue = publicId || username;
  const me = typeof window !== "undefined" ? localStorage.getItem("me_username") : username;
  const incoming = items.filter((tx) => tx.recipient_username === (me || username));

  async function copy(value: string, key: string) {
    try {
      if (!navigator.clipboard) throw new Error("Clipboard access is unavailable in this browser.");
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.setTimeout(() => setCopied(""), 1600);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to copy the account detail.");
    }
  }

  async function share() {
    const text = `Pay ${walletData?.display_name || username} on LinkPay${username ? ` (@${username})` : ""}${publicId ? ` · ${publicId}` : ""}`;
    try {
      if (navigator.share) await navigator.share({ title: "My LinkPay details", text });
      else await copy(text, "share");
    } catch (cause) {
      if (cause instanceof Error && cause.name === "AbortError") return;
      setError(cause instanceof Error ? cause.message : "Unable to share these account details.");
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#1D7654]">Receive</p>
        <h1 className="mt-1 text-2xl font-bold text-[#202823] sm:text-3xl">Receive money</h1>
        <p className="mt-2 text-sm text-[#758078]">Share your account details or create a request for a specific amount.</p>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <div className="grid gap-5 lg:grid-cols-[.8fr_1.2fr]">
        <Card variant="elevated" className="flex flex-col items-center p-6 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#758078]">LinkPay ID QR</p>
          <div className="mt-4 rounded-2xl border border-[#DDE6DF] bg-white p-4 shadow-sm">
            {paymentValue ? <QRCodeSVG value={paymentValue} size={176} fgColor="#124B38" level="M" /> : <div className="grid h-44 w-44 place-items-center text-xs text-[#758078]">Wallet details unavailable</div>}
          </div>
          <p className="mt-4 text-sm font-bold text-[#202823]">{walletData?.display_name || username || "LinkPay account"}</p>
          {username && <p className="mt-1 text-xs text-[#758078]">@{username}</p>}
          <p className="mt-3 max-w-xs text-xs leading-5 text-[#758078]">This QR encodes your LinkPay ID for identification. Scannable merchant checkout links and QR payments are planned, not active yet.</p>
        </Card>

        <Card variant="elevated" className="p-5 sm:p-6">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#758078]">Account details</p>
          <div className="mt-4 space-y-3">
            <Detail label="Username" value={username ? `@${username}` : "Unavailable"} onCopy={() => copy(username, "username")} copied={copied === "username"} />
            <Detail label="LinkPay ID" value={publicId || "Unavailable"} onCopy={() => copy(publicId, "publicId")} copied={copied === "publicId"} />
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={share} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#C7D5CB] bg-white text-sm font-bold text-[#202823] hover:border-[#1D7654] hover:bg-[#F5F7F5]"><Share2 className="h-4 w-4" />Share details</button>
            <Link href="/requests" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#124B38] text-sm font-bold text-white hover:bg-[#1D7654]">Create payment request</Link>
          </div>
        </Card>
      </div>

      <Card>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#758078]">Activity</p>
          <h2 className="mt-1 text-lg font-bold text-[#202823]">Recent incoming payments</h2>
        </div>
        <div className="mt-4 divide-y divide-[#EDF1EE]">
          {incoming.slice(0, 8).map((tx) => (
            <Link key={tx.id} href={`/transactions/${tx.reference}`} className="flex items-center gap-3 py-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[#E8F3EC] text-sm font-bold text-[#1D7654]">↓</span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-[#202823]">{tx.sender_name || tx.sender_username}</span><span className="text-xs text-[#758078]">{new Date(tx.created_at).toLocaleDateString()} · {tx.reference}</span></span>
              <span className="text-right"><span className="block text-sm font-bold text-[#1D7654]">+{Number(tx.amount).toLocaleString()} {tx.currency}</span><Badge variant={tx.status === "completed" ? "success" : "neutral"} className="mt-1">{tx.status}</Badge></span>
            </Link>
          ))}
          {!incoming.length && <p className="py-10 text-center text-sm text-[#758078]">No incoming payments are available yet.</p>}
        </div>
      </Card>
    </div>
  );
}

function Detail({ label, value, onCopy, copied }: { label: string; value: string; onCopy: () => void; copied: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-[#DDE6DF] bg-[#F8FAF8] px-4 py-3">
      <div className="min-w-0"><p className="text-xs text-[#758078]">{label}</p><p className="mt-1 truncate font-mono text-sm font-bold text-[#202823]">{value}</p></div>
      {value !== "Unavailable" && <button type="button" onClick={onCopy} className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#DDE6DF] bg-white px-3 text-xs font-bold text-[#124B38] hover:bg-[#E8F3EC]" aria-label={`Copy ${label}`}>{copied ? <><Check className="h-3.5 w-3.5" />Copied</> : <><Copy className="h-3.5 w-3.5" />Copy</>}</button>}
    </div>
  );
}
