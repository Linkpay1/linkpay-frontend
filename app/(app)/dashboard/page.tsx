"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { wallet, transactions, requests } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/LayoutUI";
import { Avatar } from "@/components/ui/Avatar";
import { StatCard } from "@/components/ui/StatCard";
import { statusVariant } from "@/lib/status";

const QUICK_ACTIONS = [
  { label: "Send money", href: "/send", icon: "💸", variant: "accent" as const },
  { label: "Receive", href: "/receive", icon: "📥", variant: "secondary" as const },
  { label: "Request", href: "/requests", icon: "📋", variant: "secondary" as const },
  { label: "History", href: "/history", icon: "📜", variant: "ghost" as const },
];

export default function DashboardPage() {
  const router = useRouter();
  const [walletData, setWalletData] = useState<any>(null);
  const [txs, setTxs] = useState<any[]>([]);
  const [pendingReqs, setPendingReqs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [shownWelcome, setShownWelcome] = useState(false);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [w, t, r] = await Promise.all([wallet.overview(), transactions.list(), requests.list()]);
      setWalletData(w);
      setTxs(t || []);
      setPendingReqs((r || []).filter((x: any) => x.status === "pending"));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!localStorage.getItem("access_token")) { router.push("/login"); return; }
    load();
  }, [router]);

  const me = walletData?.username || (typeof window !== "undefined" ? localStorage.getItem("me_username") : null);
  const accountType = walletData?.account_type || localStorage.getItem("me_account_type") || "individual";
  const isBusiness = ["merchant", "freelancer", "service_provider", "supplier"].includes(accountType);

  useEffect(() => {
    if (walletData?.username && typeof window !== "undefined") {
      localStorage.setItem("me_username", walletData.username);
      localStorage.setItem("me_account_type", walletData.account_type);
    }
  }, [walletData?.username, walletData?.account_type]);

  const incoming = txs.filter((t: any) => t.recipient_username === me && t.status === "completed");
  const outgoing = txs.filter((t: any) => t.sender_username === me && t.status === "completed");
  const totalIn = incoming.reduce((s, t) => s + Number(t.amount), 0);
  const totalOut = outgoing.reduce((s, t) => s + Number(t.amount), 0);
  const now = new Date();
  const todayKey = now.toDateString();
  const todayPayments = txs.filter((t: any) => t.status === "completed" && new Date(t.created_at).toDateString() === todayKey).length;
  const monthVolume = txs
    .filter((t: any) => {
      const d = new Date(t.created_at);
      return t.status === "completed" && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((s: number, t: any) => s + Number(t.amount), 0);
  const frequentCustomers = Array.from(new Set(incoming.map((t: any) => t.sender_username))).slice(0, 6);
  const frequentRecipients = Array.from(
    new Map(
      txs
        .filter((t: any) => t.recipient_username && t.recipient_username !== me)
        .map((t: any) => [t.recipient_username, { username: t.recipient_username, name: t.recipient_name, count: 0 }])
    ).values()
  ).slice(0, 6);

  const firstTime = txs.length === 0 && !shownWelcome;

  if (loading) {
    return (
      <div className="py-16 text-center text-muted">
        <div className="mx-auto max-w-xs space-y-3">
          <div className="h-3 rounded bg-slate-200 animate-pulse" />
          <div className="h-3 rounded bg-slate-200 animate-pulse w-2/3 mx-auto" />
        </div>
      </div>
    );
  }
  if (error) return <p className="text-danger p-6 text-center">{error}</p>;

  const welcomeMessage = firstTime
    ? "Welcome to LinkPay! Your wallet is ready — send your first payment or request money from a contact."
    : "Good to see you";

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <Card variant="tinted" className="relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-4 opacity-20 group-hover:opacity-40 transition-opacity">
          <span className="text-6xl">💳</span>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="text-sm text-muted">{welcomeMessage}</p>
            <h1 className="text-2xl font-bold tracking-tight text-charcoal-900">
              {walletData?.display_name}
            </h1>
            <p className="text-sm text-muted flex items-center gap-2">
              <Badge variant="gold">{accountType.replace("_", " ")}</Badge>
              <span>{walletData?.public_id}</span>
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            {QUICK_ACTIONS.map((a) => (
              <Link
                key={a.label}
                href={a.href}
                className={`rounded-xl px-4 py-2.5 text-center text-sm font-semibold transition-all shadow-sm ${
                  a.variant === "accent"
                    ? "bg-gradient-to-b from-gold-500 to-gold-600 text-white hover:brightness-105 hover:shadow-md hover:-translate-y-0.5"
                    : a.variant === "secondary"
                    ? "border border-border-strong bg-surface text-charcoal-700 hover:bg-surface-2 hover:border-charcoal-600"
                    : "bg-transparent text-gold-600 hover:bg-gold-50"
                }`}
              >
                {a.icon} {a.label}
              </Link>
            ))}
          </div>
        </div>
      </Card>

      {/* Balance row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <StatCard
          variant="dark"
          className="lg:col-span-2"
          title="Available balance"
          value={`${walletData?.currency} ${Number(walletData?.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          subtitle="Test balance (simulated). Not real money."
          icon={<div className="text-2xl">💰</div>}
          trend={{ label: "this month", value: `+${monthVolume.toLocaleString()}`, positive: monthVolume > 0 }}
        />
        <StatCard
          title="Received"
          value={`+${totalIn.toLocaleString()}` + ` ${walletData?.currency}`}
          subtitle={`${incoming.length} payments`}
          icon={<div className="text-2xl">↓</div>}
          trend={{ label: "vs last period", value: "+12%", positive: true }}
        />
        <StatCard
          title="Sent"
          value={`-${totalOut.toLocaleString()}` + ` ${walletData?.currency}`}
          subtitle={`${outgoing.length} payments`}
          icon={<div className="text-2xl">↑</div>}
          trend={{ label: "vs last period", value: "-8%", positive: false }}
        />
      </div>

      {isBusiness && (
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-charcoal-900">Business overview</h2>
            <Link href="/merchant" className="text-sm font-semibold text-gold-600 transition hover:text-gold-700">
              Open merchant dashboard →
            </Link>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-surface-2 p-4">
              <p className="text-xs uppercase tracking-wide text-slate-400">Today's payments</p>
              <p className="mt-1 font-bold tabular-nums text-charcoal-900">{todayPayments}</p>
            </div>
            <div className="rounded-xl border border-border bg-surface-2 p-4">
              <p className="text-xs uppercase tracking-wide text-slate-400">Monthly volume</p>
              <p className="mt-1 font-bold tabular-nums text-charcoal-900">{monthVolume.toLocaleString()} {walletData?.currency}</p>
            </div>
            <div className="rounded-xl border border-border bg-surface-2 p-4">
              <p className="text-xs uppercase tracking-wide text-slate-400">Outstanding requests</p>
              <p className="mt-1 font-bold tabular-nums text-charcoal-900">{pendingReqs.length}</p>
            </div>
          </div>
          {frequentCustomers.length > 0 && (
            <div className="mt-5">
              <p className="text-xs uppercase tracking-wide text-slate-400">Frequent customers</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {frequentCustomers.map((c: string) => (
                  <Chip key={c}>
                    <Link href={`/send?to=${encodeURIComponent(c)}`} className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold-100 text-xs font-bold text-gold-700">
                        {c[0]?.toUpperCase()}
                      </span>
                      <span className="font-medium text-charcoal-900">@{c}</span>
                    </Link>
                  </Chip>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}

      {frequentRecipients.length > 0 && (
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-charcoal-900">Frequent recipients</h2>
            <Link href="/send" className="text-sm font-semibold text-gold-600 transition hover:text-gold-700">
              Send to one →
            </Link>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {frequentRecipients.map((r: any) => (
              <Chip key={r.username}>
                <Link href={`/send?to=${encodeURIComponent(r.username)}`} className="flex items-center gap-2">
                  <Avatar name={r.name} username={r.username} size="sm" />
                  <span className="font-medium text-charcoal-900">{r.name}</span>
                  <span className="text-slate-400">@{r.username}</span>
                </Link>
              </Chip>
            ))}
          </div>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-charcoal-900">Recent transactions</h2>
            <Link href="/history" className="text-sm font-semibold text-gold-600 transition hover:text-gold-700">
              View all →
            </Link>
          </div>
          {txs.length === 0 ? (
            <EmptyState
              title="No transactions yet"
              description="Send or receive your first payment to see activity here."
              action={
                <div className="flex flex-col sm:flex-row gap-2 justify-center w-full">
                  <Link href="/send" className="flex-1 sm:flex-initial rounded-xl bg-charcoal-800 px-4 py-2.5 text-center text-sm font-bold text-white hover:bg-charcoal-700">
                    Send money
                  </Link>
                  <Link href="/receive" className="flex-1 sm:flex-initial rounded-xl border border-border-strong px-4 py-2.5 text-center text-sm font-semibold text-charcoal-700 hover:bg-surface-2">
                    Receive
                  </Link>
                </div>
              }
            />
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {txs.slice(0, 6).map((t: any) => (
                <li key={t.id}>
                  <Link
                    href={`/transactions/${t.reference}`}
                    className="flex items-center justify-between gap-3 py-3 -mx-2 px-2 rounded-md hover:bg-surface-2 transition"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${
                          t.recipient_username === me ? "bg-success-soft text-success" : "bg-surface-2 text-charcoal-600"
                        }`}
                      >
                        {t.recipient_username === me ? "↓" : "↑"}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-charcoal-900">{t.transaction_type.replace("_", " ")}</p>
                        <p className="text-xs text-muted">
                          {t.recipient_username === me ? t.sender_name : t.recipient_name} ·{" "}
                          {new Date(t.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className={`text-sm font-semibold tabular-nums ${t.recipient_username === me ? "text-success" : "text-charcoal-900"}`}>
                        {t.recipient_username === me ? "+" : "-"}
                        {Number(t.amount).toLocaleString()} {t.currency}
                      </p>
                      <span className={`inline-block mt-0.5 text-xs ${statusVariant(t.status) === "success" ? "text-success" : "text-muted"}`}>
                        {t.status}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-charcoal-900">Pending payment requests</h2>
            <Link href="/requests" className="text-sm font-semibold text-gold-600 transition hover:text-gold-700">
              Manage →
            </Link>
          </div>
          {pendingReqs.length === 0 ? (
            <EmptyState
              title="No pending requests"
              description="You haven't received any payment requests yet."
              icon={<div className="text-2xl">📭</div>}
              action={
                <div className="flex justify-center w-full">
                  <Link href="/requests" className="rounded-xl border border-border-strong px-4 py-2.5 text-center text-sm font-semibold text-charcoal-700 hover:bg-surface-2">
                    Create request
                  </Link>
                </div>
              }
            />
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {pendingReqs.slice(0, 6).map((r: any) => (
                <li key={r.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-medium text-charcoal-900">{r.reference}</p>
                    <p className="text-xs text-muted">{r.merchant_name} · {r.amount} {r.currency}</p>
                  </div>
                  {r.merchant_username !== me && (
                    <Button
                      size="sm"
                      variant="accent"
                      onClick={async () => {
                        try { await requests.pay(r.reference); } catch {}
                        load();
                      }}
                    >
                      Pay
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card variant="tinted">
        <p className="text-sm text-charcoal-900 flex items-center gap-2">
          <span>🔒</span>
          <strong>Security tip:</strong> verify the recipient name and username before authorizing any payment. Report suspicious activity from the transaction detail page.
        </p>
      </Card>
    </div>
  );
}
