"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { stellar, type StellarParticipant, type StellarTransaction } from "@/lib/api";
import { readLocalStellarTransactions } from "@/lib/stellar-client";
import { StellarTransactionList } from "@/components/stellar/StellarTransactionList";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CopyButton } from "@/components/ui/CopyButton";
import { Skeleton, SkeletonCard, SkeletonRows } from "@/components/ui/Skeleton";

type Status = {
  network: string;
  network_passphrase: string;
  horizon_url: string;
  explorer_base: string;
  participants: number;
  stellar_transactions: number;
  successful_transactions: number;
};

type DemoData = {
  network: string;
  horizon_url: string;
  explorer_base: string;
  successful_transaction_count: number;
  participants: StellarParticipant[];
  transactions: StellarTransaction[];
};

const ROLE_LABELS: Record<string, string> = {
  individual: "Individual / Customer",
  merchant: "Merchant / Business",
  freelancer: "Freelancer",
  supplier: "Supplier",
  service_provider: "Service provider",
  admin: "Administrator",
};

export default function StellarDemoPage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [participants, setParticipants] = useState<StellarParticipant[]>([]);
  const [transactions, setTransactions] = useState<StellarTransaction[]>([]);
  const [error, setError] = useState("");
  const [source, setSource] = useState<"live" | "snapshot">("live");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "successful" | "pending" | "failed">("all");
  const [assetFilter, setAssetFilter] = useState<string>("all");

  const loadLive = useCallback(async () => {
    const [s, p, t] = await Promise.all([stellar.status(), stellar.participants(), stellar.transactions()]);
    const remoteTransactions = Array.isArray(t) ? t : [];
    const localTransactions = readLocalStellarTransactions();
    setStatus(s);
    setParticipants(Array.isArray(p) ? p : []);
    setTransactions(mergeTransactions(localTransactions, remoteTransactions));
    setSource("live");
  }, []);

  const loadSnapshot = useCallback(async () => {
    const res = await fetch("/stellar-demo.json", { cache: "no-store" });
    if (!res.ok) throw new Error("snapshot unavailable");
    const data: DemoData = await res.json();
    setStatus({
      network: data.network || "testnet",
      network_passphrase: "Test SDF Network ; September 2015",
      horizon_url: data.horizon_url,
      explorer_base: data.explorer_base,
      participants: data.participants?.length || 0,
      stellar_transactions: data.transactions?.length || 0,
      successful_transactions: data.successful_transaction_count || 0,
    });
    setParticipants(data.participants || []);
    setTransactions(mergeTransactions(readLocalStellarTransactions(), data.transactions || []));
    setSource("snapshot");
  }, []);

  const load = useCallback(async () => {
    setError("");
    try {
      await loadLive();
    } catch {
      try {
        await loadSnapshot();
      } catch {
        setError("Failed to load Stellar data.");
      }
    }
  }, [loadLive, loadSnapshot]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await loadLive();
      } catch {
        try { await loadSnapshot(); } catch { if (!cancelled) setError("Failed to load Stellar data."); }
      } finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [loadLive, loadSnapshot]);

  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const successful = useMemo(() => transactions.filter((t) => t.status === "successful"), [transactions]);

  const assets = useMemo(() => Array.from(new Set(transactions.map((t) => t.asset_code))), [transactions]);

  const counts = useMemo(() => ({
    all: transactions.length,
    successful: transactions.filter((t) => t.status === "successful").length,
    pending: transactions.filter((t) => t.status === "pending").length,
    failed: transactions.filter((t) => t.status === "failed").length,
  }), [transactions]);

  const filteredTx = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((t) => {
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (assetFilter !== "all" && t.asset_code !== assetFilter) return false;
      if (!q) return true;
      return [t.stellar_hash, t.internal_reference, t.source_label, t.destination_label, t.source_account, t.destination_account, t.asset_code, t.memo, t.status]
        .some((v) => String(v || "").toLowerCase().includes(q));
    });
  }, [transactions, query, statusFilter, assetFilter]);

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="animate-fade-in-up relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-charcoal-900 via-charcoal-800 to-charcoal-700 p-6 text-white shadow-md sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gold-500/20 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-12 -left-8 h-40 w-40 rounded-full bg-info/20 blur-3xl" aria-hidden="true" />

        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-gold-300 ring-1 ring-inset ring-white/15">
              <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-emerald-400" aria-hidden="true" />
              Stellar Testnet
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">LinkPay × Stellar blockchain</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-200">
              Real digital-asset payments on Stellar Testnet. Verifiable on-chain transactions between LinkPay team test
              accounts, each with a transaction hash and explorer evidence. Private signing keys stay server-side and are
              never exposed.
            </p>
          </div>

          <div className="flex flex-col items-end gap-2 text-right">
            <span className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-inset ring-white/15">
              {status?.network || "testnet"}
            </span>
            <span className="text-[11px] text-slate-300">
              Source: {loading ? "…" : source === "live" ? "live API" : "snapshot"}
            </span>
            <div className="flex flex-wrap justify-end gap-2">
              <Link href="/stellar/pay" className="inline-flex items-center justify-center rounded-md bg-gold-500 px-3 py-1.5 text-xs font-bold text-charcoal-950 transition hover:bg-gold-400">Make a Testnet payment →</Link>
              <Button variant="secondary" size="sm" onClick={refresh} disabled={refreshing || loading} className="border-white/20 bg-white/10 text-white hover:bg-white/20">
                {refreshing ? "Refreshing…" : "↻ Refresh"}
              </Button>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="relative mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {loading ? (
            <>
              <Skeleton className="h-[92px] bg-white/10" />
              <Skeleton className="h-[92px] bg-white/10" />
              <Skeleton className="h-[92px] bg-white/10" />
              <Skeleton className="h-[92px] bg-white/10" />
            </>
          ) : (
            <>
              <StatDark icon="👥" label="Participants" value={status?.participants ?? participants.length} />
              <StatDark icon="🔁" label="Total transactions" value={status?.stellar_transactions ?? transactions.length} />
              <StatDark icon="✅" label="Successful" value={status?.successful_transactions ?? successful.length} />
              <StatDark icon="💠" label="Asset" value="XLM" sub="Native Stellar" />
            </>
          )}
        </div>

        {status?.horizon_url && (
          <div className="relative mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
            <a href={status.horizon_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-white hover:underline">Horizon ↗</a>
            <a href={status.explorer_base} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-white hover:underline">Explorer ↗</a>
            <span className="font-mono text-slate-400">{status.network_passphrase}</span>
          </div>
        )}
      </section>

      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>
      )}

      {/* Participants */}
      <section aria-labelledby="participants-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="participants-heading" className="text-lg font-bold text-charcoal-800">Participants</h2>
          <span className="text-xs text-slate-500">{participants.length} team test accounts</span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <SkeletonCard /><SkeletonCard /><SkeletonCard />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {participants.map((p) => (
              <Link
                key={p.id}
                href={`/participants/${p.id}`}
                className="group flex items-center gap-3 rounded-2xl border border-border bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-info hover:shadow-md focus:outline-none focus:ring-2 focus:ring-info-soft"
              >
                <Avatar name={p.name} size="lg" className="ring-2 ring-slate-100 transition-colors group-hover:ring-info-soft" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-charcoal-800">{p.name}</p>
                  <p className="truncate text-xs text-slate-500">{ROLE_LABELS[p.role] || p.role.replace("_", " ")}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">{p.linkpay_id}</span>
                    {p.stellar_account?.funded && <Badge variant="success" className="px-1.5 py-0.5 text-[10px]">Funded</Badge>}
                  </div>
                  <p className="mt-1 truncate font-mono text-[11px] text-info">
                    {p.stellar_public_key ? `${p.stellar_public_key.slice(0, 6)}…${p.stellar_public_key.slice(-6)}` : "no stellar key"}
                  </p>
                </div>
              </Link>
            ))}
            {!participants.length && <p className="text-sm text-slate-500">No participants yet. Run <code className="rounded bg-slate-100 px-1">seed_stellar_demo</code>.</p>}
          </div>
        )}
      </section>

      {/* Transaction list */}
      <section aria-labelledby="transactions-heading">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="transactions-heading" className="text-lg font-bold text-charcoal-800">Transaction list</h2>
            <p className="mt-1 text-sm text-slate-500">Amount, asset, sender/recipient labels, status, date/time and on-chain evidence.</p>
          </div>
          <div className="text-xs text-slate-500">{filteredTx.length} of {transactions.length}</div>
        </div>

        {!loading && transactions.length > 0 && (
          <div className="mb-3 space-y-3">
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true">🔍</span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search hash, party, memo, status…"
                aria-label="Search transactions"
                className="w-full rounded-xl border border-border-strong bg-white py-2.5 pl-9 pr-4 text-sm outline-none transition focus:border-info focus:ring-2 focus:ring-info-soft"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(["all", "successful", "pending", "failed"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setStatusFilter(f)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    statusFilter === f ? "bg-charcoal-800 text-white" : "border border-border-strong bg-white text-slate-600 hover:bg-surface-2"
                  }`}
                >
                  {f === "all" ? `All (${counts.all})` : `${f[0].toUpperCase() + f.slice(1)} (${counts[f]})`}
                </button>
              ))}
              {assets.length > 1 && (
                <select
                  value={assetFilter}
                  onChange={(e) => setAssetFilter(e.target.value)}
                  aria-label="Filter by asset"
                  className="rounded-full border border-border-strong bg-white px-3 py-1 text-xs font-semibold text-slate-600 outline-none focus:ring-2 focus:ring-info-soft"
                >
                  <option value="all">All assets</option>
                  {assets.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              )}
              {(statusFilter !== "all" || assetFilter !== "all" || query) && (
                <button onClick={() => { setStatusFilter("all"); setAssetFilter("all"); setQuery(""); }} className="rounded-full px-3 py-1 text-xs font-medium text-info hover:underline">
                  Clear filters
                </button>
              )}
            </div>
          </div>
        )}

        {loading ? (
          <SkeletonRows rows={4} />
        ) : (
          <StellarTransactionList transactions={filteredTx} />
        )}
      </section>

      {/* Footer note */}
      <Card className="bg-surface-2">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>Blockchain records are kept separate from internal LinkPay ledger entries (SAD §8.5).</span>
          <span className="flex items-center gap-2">
            <CopyButton value={status?.horizon_url || ""} label="Horizon URL" />
          </span>
        </div>
      </Card>
    </div>
  );
}

function mergeTransactions(localTransactions: StellarTransaction[], remoteTransactions: StellarTransaction[]) {
  const seen = new Set<string>();
  return [...localTransactions, ...remoteTransactions].filter((transaction) => {
    const key = transaction.stellar_hash || transaction.internal_reference;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function StatDark({ icon, label, value, sub }: { icon: string; label: string; value: number | string; sub?: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-3 backdrop-blur transition-colors hover:bg-white/10">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-300">{label}</p>
        <span aria-hidden="true" className="text-sm">{icon}</span>
      </div>
      <p className="mt-1 text-xl font-bold tabular-nums text-white sm:text-2xl">{value}</p>
      {sub && <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>}
    </div>
  );
}
