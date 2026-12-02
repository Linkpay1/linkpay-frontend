"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, BarChart3, Users } from "lucide-react";
import { wallet, transactions, requests } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

type MerchantTransaction = {
  id: string | number;
  reference: string;
  amount: string | number;
  currency?: string;
  status: string;
  created_at: string;
  sender_username?: string;
  sender_name?: string;
  recipient_username?: string;
};

type MerchantRequest = {
  id: string | number;
  reference: string;
  amount: string | number;
  currency?: string;
  status: string;
  description?: string;
};

type MerchantProfile = {
  username?: string;
  business_name?: string;
  display_name?: string;
  currency?: string;
};

async function getMerchantData() {
  const [profile, txs, requestsList] = await Promise.all([wallet.overview(), transactions.list(), requests.list()]);
  return {
    profile: profile as MerchantProfile,
    txs: Array.isArray(txs) ? txs as MerchantTransaction[] : [],
    requests: Array.isArray(requestsList) ? requestsList as MerchantRequest[] : [],
  };
}

export default function MerchantPage() {
  const [txs, setTxs] = useState<MerchantTransaction[]>([]);
  const [rqs, setRqs] = useState<MerchantRequest[]>([]);
  const [profile, setProfile] = useState<MerchantProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setError("");
    try {
      const data = await getMerchantData();
      setProfile(data.profile);
      setTxs(data.txs);
      setRqs(data.requests);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load the merchant overview.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await getMerchantData();
        if (cancelled) return;
        setProfile(data.profile);
        setTxs(data.txs);
        setRqs(data.requests);
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "Unable to load the merchant overview.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const username = profile?.username || "";
  const sales = useMemo(() => txs.filter((tx) => tx.recipient_username === username && tx.status === "completed"), [txs, username]);
  const totalSales = sales.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  const todaySales = sales.filter((tx) => new Date(tx.created_at).toDateString() === new Date().toDateString());
  const todayTotal = todaySales.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  const pendingRequests = rqs.filter((request) => request.status === "pending");
  const customers = new Set(sales.map((tx) => tx.sender_username).filter(Boolean)).size;
  const currency = profile?.currency || "KES";

  if (loading) return <div className="space-y-5"><div className="h-10 w-64 animate-pulse rounded-lg bg-slate-200" /><div className="h-40 animate-pulse rounded-2xl bg-slate-200" /><div className="h-64 animate-pulse rounded-2xl bg-slate-200" /></div>;

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#1D7654]">Merchant workspace</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#202823] sm:text-3xl">{profile?.business_name || profile?.display_name || "Business overview"}</h1>
          <p className="mt-2 text-sm text-[#758078]">A clear view of your LinkPay payments and requests.</p>
        </div>
        <Link href="/requests" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#124B38] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#1D7654]">Create payment request</Link>
      </header>

      <div className="rounded-xl border border-[#DDE6DF] bg-[#F5F7F5] px-4 py-3 text-xs leading-5 text-[#526158]">
        <strong className="text-[#202823]">LinkPay demo ledger:</strong> sales below are internal application activity, not real-money settlement.
        Stellar payments are a separate Testnet demonstration in XLM. Shareable checkout links, merchant QR checkout and backend fee quotes are planned.
      </div>

      {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"><span>{error}</span><button type="button" onClick={load} className="font-semibold underline">Try again</button></div>}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Completed sales" value={`${totalSales.toLocaleString()} ${currency}`} detail={`${sales.length} completed payments`} icon={<ArrowDownLeft className="h-4 w-4" />} />
        <Metric label="Today's sales" value={`${todayTotal.toLocaleString()} ${currency}`} detail={`${todaySales.length} payments today`} icon={<BarChart3 className="h-4 w-4" />} />
        <Metric label="Pending requests" value={String(pendingRequests.length)} detail="Awaiting payment" icon={<ArrowUpRight className="h-4 w-4" />} />
        <Metric label="Customers" value={String(customers)} detail="Unique completed payers" icon={<Users className="h-4 w-4" />} />
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
        <Card>
          <div className="flex items-center justify-between gap-3">
            <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-[#758078]">Transactions</p><h2 className="mt-1 text-lg font-bold text-[#202823]">Recent payments</h2></div>
            <Link href="/transactions" className="text-sm font-bold text-[#124B38] hover:underline">View history</Link>
          </div>
          <div className="mt-4 divide-y divide-[#EDF1EE]">
            {sales.slice(0, 8).map((tx) => (
              <Link key={tx.id} href={`/transactions/${tx.reference}`} className="flex items-center gap-3 py-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#E8F3EC] text-[#1D7654]"><ArrowDownLeft className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-[#202823]">{tx.sender_name || tx.sender_username || "Customer payment"}</span><span className="text-xs text-[#758078]">{new Date(tx.created_at).toLocaleString()} · {tx.reference}</span></span>
                <span className="text-right"><span className="block text-sm font-bold text-[#1D7654]">+{Number(tx.amount).toLocaleString()} {tx.currency || currency}</span><Badge variant="success" className="mt-1">Completed</Badge></span>
              </Link>
            ))}
            {!sales.length && <p className="py-8 text-center text-sm text-[#758078]">Completed customer payments will appear here.</p>}
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-3">
            <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-[#758078]">Collect</p><h2 className="mt-1 text-lg font-bold text-[#202823]">Payment requests</h2></div>
            <Link href="/requests" className="text-sm font-bold text-[#124B38] hover:underline">Manage</Link>
          </div>
          <div className="mt-4 divide-y divide-[#EDF1EE]">
            {rqs.slice(0, 6).map((request) => (
              <div key={request.id} className="flex items-center gap-3 py-3">
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-[#202823]">{request.description || request.reference}</span><span className="text-xs text-[#758078]">{request.reference}</span></span>
                <span className="text-right"><span className="block text-sm font-bold text-[#202823]">{Number(request.amount).toLocaleString()} {request.currency || currency}</span><Badge variant={request.status === "paid" || request.status === "completed" ? "success" : request.status === "pending" ? "warn" : "neutral"} className="mt-1">{request.status}</Badge></span>
              </div>
            ))}
            {!rqs.length && <p className="py-8 text-center text-sm text-[#758078]">Created requests and their statuses will appear here.</p>}
          </div>
        </Card>
      </section>
    </div>
  );
}

function Metric({ label, value, detail, icon }: { label: string; value: string; detail: string; icon: React.ReactNode }) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center justify-between"><p className="text-xs font-semibold text-[#758078]">{label}</p><span className="grid h-8 w-8 place-items-center rounded-lg bg-[#E8F3EC] text-[#124B38]">{icon}</span></div>
      <p className="mt-4 text-xl font-bold tracking-tight text-[#202823]">{value}</p>
      <p className="mt-1 text-xs text-[#758078]">{detail}</p>
    </Card>
  );
}
