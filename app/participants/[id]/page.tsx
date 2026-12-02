"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { stellar, type StellarParticipant, type StellarTransaction } from "@/lib/api";
import { StellarTransactionList } from "@/components/stellar/StellarTransactionList";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { CopyButton } from "@/components/ui/CopyButton";
import { Skeleton, SkeletonRows } from "@/components/ui/Skeleton";

const ROLE_LABELS: Record<string, string> = {
  individual: "Individual / Customer",
  merchant: "Merchant / Business",
  freelancer: "Freelancer",
  supplier: "Supplier",
  service_provider: "Service provider",
  admin: "Administrator",
};

export default function ParticipantProfilePage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [participant, setParticipant] = useState<StellarParticipant | null>(null);
  const [transactions, setTransactions] = useState<StellarTransaction[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      try {
        const [p, t] = await Promise.all([stellar.participant(id), stellar.participantTransactions(id)]);
        if (cancelled) return;
        setParticipant(p);
        setTransactions(Array.isArray(t) ? t : []);
      } catch {
        try {
          const res = await fetch("/stellar-demo.json", { cache: "no-store" });
          const data = await res.json();
          if (cancelled) return;
          const pid = Number(id);
          const p = (data.participants || []).find((x: StellarParticipant) => x.id === pid);
          if (!p) throw new Error("not found");
          const txs = (data.transactions || []).filter(
            (x: StellarTransaction) => x.source_participant === pid || x.destination_participant === pid
          );
          setParticipant(p);
          setTransactions(txs);
        } catch {
          if (!cancelled) setError("Failed to load participant.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return transactions;
    return transactions.filter((t) =>
      [t.stellar_hash, t.source_label, t.destination_label, t.asset_code, t.memo, t.status].some((v) => String(v || "").toLowerCase().includes(q))
    );
  }, [transactions, query]);

  const totals = useMemo(() => {
    let sent = 0, received = 0;
    const pid = participant?.id;
    for (const t of transactions) {
      if (t.status !== "successful") continue;
      const amt = Number(t.amount) || 0;
      if (t.source_participant === pid) sent += amt;
      if (t.destination_participant === pid) received += amt;
    }
    return { sent, received, net: received - sent };
  }, [transactions, participant]);

  if (loading) return <ProfileSkeleton />;
  if (error) return <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>;
  if (!participant) return <p className="text-sm text-slate-500">Participant not found.</p>;

  const key = participant.stellar_public_key || participant.stellar_account?.public_key || null;
  const role = ROLE_LABELS[participant.role] || participant.role.replace("_", " ");

  return (
    <div className="animate-fade-in-up space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/stellar" className="inline-flex items-center gap-1 text-sm font-medium text-info transition-colors hover:underline">
          ← Back to Stellar demo
        </Link>
        <Link href={`/stellar/pay?recipient=${participant.id}`} className="inline-flex min-h-10 items-center justify-center rounded-xl bg-charcoal-800 px-4 py-2 text-sm font-bold text-white transition hover:bg-charcoal-700">
          Pay this participant →
        </Link>
      </div>

      {/* Profile header */}
      <Card className="relative overflow-hidden p-6">
        <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-gold-100/60 blur-2xl" aria-hidden="true" />
        <div className="relative flex flex-wrap items-center gap-4">
          <Avatar name={participant.name} size="xl" className="ring-4 ring-slate-100" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-charcoal-800">{participant.name}</h1>
            </div>
            <p className="mt-1 text-sm text-slate-500">{role}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 font-mono text-[11px] text-slate-600">
                {participant.linkpay_id}
                <CopyButton value={participant.linkpay_id} label="LinkPay ID" className="border-0 bg-transparent px-1" />
              </span>
              {participant.is_team_test_account && <Badge variant="info">Team test account</Badge>}
              {participant.stellar_account?.is_testnet && <Badge variant="gold">Stellar Testnet</Badge>}
              {participant.stellar_account?.funded && <Badge variant="success">Funded</Badge>}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="relative mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <MiniStat label="On-chain XLM" value={participant.on_chain_balance_xlm != null ? truncateNum(participant.on_chain_balance_xlm) : "—"} />
          <MiniStat label="Transactions" value={String(participant.transaction_count)} />
          <MiniStat label="Network" value="Testnet" />
          <MiniStat label="Role" value={role} capitalize />
        </div>

        <div className="mt-3 grid grid-cols-3 gap-3">
          <MiniStat label="Sent (XLM)" value={fmtNum(totals.sent)} />
          <MiniStat label="Received (XLM)" value={fmtNum(totals.received)} />
          <MiniStat label="Net (XLM)" value={`${totals.net >= 0 ? "+" : ""}${fmtNum(totals.net)}`} />
        </div>

        <dl className="relative mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-2">
          {participant.email && <Field label="Email" value={participant.email} copy />}
          {participant.phone && <Field label="Phone" value={participant.phone} copy />}
        </dl>
      </Card>

      {/* Stellar account */}
      <Card className="p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-charcoal-800">Stellar account</h2>
          {key && (
            <a href={participant.stellar_account?.explorer_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-info hover:underline">
              Explorer ↗
            </a>
          )}
        </div>

        {key ? (
          <div className="mt-4 space-y-4 text-sm">
            <div>
              <p className="mb-1 text-xs uppercase tracking-wide text-slate-500">Public key</p>
              <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-2 px-3 py-2">
                <code className="min-w-0 flex-1 break-all font-mono text-[12px] text-charcoal-800">{key}</code>
                <CopyButton value={key} label="public key" size="md" />
              </div>
            </div>
            <p className="flex items-center gap-2 text-xs text-slate-400">
              <span aria-hidden="true">🔒</span> Private signing key is encrypted server-side and never exposed.
            </p>
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-500">No Stellar account associated.</p>
        )}
      </Card>

      {/* Transaction history */}
      <section aria-labelledby="history-heading">
        <PageHeader
          className="mb-3"
          title="Transaction history"
          description="Amount, asset, sender/recipient, status, date/time, on-chain evidence."
          icon="⇄"
          actions={<span className="text-xs text-slate-500">{filtered.length} of {transactions.length}</span>}
        />

        {transactions.length > 0 && (
          <div className="relative mb-3">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true">🔍</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search hash, party, memo, status…"
              aria-label="Search transactions"
              className="w-full rounded-xl border border-border-strong bg-white py-2.5 pl-9 pr-4 text-sm outline-none transition focus:border-info focus:ring-2 focus:ring-info-soft"
            />
          </div>
        )}

        <StellarTransactionList transactions={filtered} />
      </section>
    </div>
  );
}

function fmtNum(n: number) {
  return n.toLocaleString(undefined, { maximumFractionDigits: 4 });
}

function truncateNum(v: string) {
  const n = Number(v);
  return Number.isNaN(n) ? v : n.toLocaleString(undefined, { maximumFractionDigits: 4 });
}

function MiniStat({ label, value, capitalize }: { label: string; value: string; capitalize?: boolean }) {
  return (
    <div className="rounded-xl border border-border bg-surface-2 px-3 py-2">
      <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-1 truncate text-sm font-bold tabular-nums text-charcoal-800 ${capitalize ? "capitalize" : ""}`} title={value}>{value}</p>
    </div>
  );
}

function Field({ label, value, copy }: { label: string; value: string; copy?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 flex items-center gap-2 truncate text-charcoal-800">
        <span className="truncate">{value}</span>
        {copy && <CopyButton value={value} label={label} className="px-1" />}
      </dd>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-32" />
      <Card className="p-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-16 w-16 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-5 w-1/2" />
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Skeleton className="h-14" /><Skeleton className="h-14" /><Skeleton className="h-14" /><Skeleton className="h-14" />
        </div>
      </Card>
      <SkeletonRows rows={3} />
    </div>
  );
}
