"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { requests, stellar, transactions, wallet, type StellarParticipant, type StellarTransaction } from "@/lib/api";
import { connectFreighter, readLocalStellarTransactions, type ConnectedWallet } from "@/lib/stellar-client";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/LayoutUI";
import { StatusPill } from "@/components/stellar/StatusPill";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "sent", label: "Sent" },
  { key: "received", label: "Received" },
  { key: "pending", label: "Pending" },
];

const BUSINESS_TYPES = ["merchant", "freelancer", "service_provider", "supplier"];

type WalletData = {
  username?: string;
  display_name?: string;
  public_id?: string;
  account_type?: string;
  currency?: string;
  balance?: string | number;
  is_verified?: boolean;
};

type LedgerTransaction = {
  id: string | number;
  reference: string;
  status: string;
  amount: string | number;
  currency?: string;
  created_at: string;
  transaction_type?: string;
  sender_username?: string;
  sender_name?: string;
  recipient_username?: string;
  recipient_name?: string;
};

type PaymentRequest = {
  id: string | number;
  reference: string;
  status: string;
  amount: string | number;
  currency?: string;
  merchant_name?: string;
  merchant_username?: string;
};

function Icon({ name, className = "h-5 w-5" }: { name: string; className?: string }) {
  const props = { className, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (name) {
    case "send":
      return <svg {...props}><path d="M22 2 11 13" /><path d="m22 2-7 20-4-9-9-4 20-7Z" /></svg>;
    case "receive":
      return <svg {...props}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5M12 15V3" /></svg>;
    case "request":
      return <svg {...props}><path d="M8 3h8l3 3v15H5V3h3Z" /><path d="M8 12h8M8 16h5M14 3v4h5" /></svg>;
    case "wallet":
      return <svg {...props}><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H19v16H6.5A2.5 2.5 0 0 1 4 17.5v-11Z" /><path d="M4 7h15M16 12h3" /><circle cx="16" cy="12" r=".7" fill="currentColor" stroke="none" /></svg>;
    case "spark":
      return <svg {...props}><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 17l.7 2.3L22 20l-2.3.7L19 23l-.7-2.3L16 20l2.3-.7L19 17Z" /></svg>;
    case "arrow":
      return <svg {...props}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
    case "link":
      return <svg {...props}><path d="M10 13a5 5 0 0 0 7.1.1l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1" /><path d="M14 11a5 5 0 0 0-7.1-.1l-2 2A5 5 0 0 0 12 20l1.1-1.1" /></svg>;
    default:
      return <svg {...props}><circle cx="12" cy="12" r="8" /></svg>;
  }
}

function shortAddress(address: string) {
  return address.length > 16 ? `${address.slice(0, 8)}…${address.slice(-6)}` : address;
}

function amount(value: unknown, currency = "KES") {
  const number = Number(value || 0);
  return `${number.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function SectionHeading({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div>
        {eyebrow && <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-info">{eyebrow}</p>}
        <h2 className="mt-1 text-lg font-bold tracking-tight text-charcoal-900 sm:text-xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}

function WalletSummary({ walletData, stellarWallet, walletBusy, walletError, onConnect }: { walletData: WalletData | null; stellarWallet: ConnectedWallet | null; walletBusy: boolean; walletError: string; onConnect: () => void }) {
  const [showBalance, setShowBalance] = useState(true);
  const formattedBalance = walletData?.balance == null
    ? "Unavailable"
    : `${walletData.currency || "KES"} ${Number(walletData.balance).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return (
    <section className="relative overflow-hidden rounded-[24px] bg-charcoal-900 p-5 text-white shadow-xl shadow-charcoal-900/15 sm:p-7">
      <div className="relative grid gap-7 lg:grid-cols-[1.2fr_.8fr] lg:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white ring-1 ring-inset ring-white/15"><span className="h-1.5 w-1.5 rounded-full bg-gold-400" /> LinkPay demo</span>
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-white/75">Separate from Stellar Testnet</span>
          </div>
          <p className="mt-7 text-xs font-semibold uppercase tracking-[0.18em] text-blue-100/55">Available balance</p>
          <div className="mt-2 flex flex-wrap items-center gap-3"><p className="text-[clamp(2.1rem,7vw,3.6rem)] font-bold leading-none tracking-[-0.07em]">{showBalance ? formattedBalance : "••••••••"}</p><button type="button" onClick={() => setShowBalance((visible) => !visible)} className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-blue-100/75 transition hover:bg-white/15" aria-label={showBalance ? "Hide balance" : "Show balance"}>{showBalance ? "Hide" : "Show"}</button></div>
          <p className="mt-3 max-w-md text-xs leading-5 text-white/70">Internal LinkPay demo balance from the API. Stellar wallet balances and payments use XLM on Testnet and are shown separately.</p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row"><Link href="/send" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gold-500 px-4 py-3 text-sm font-bold text-charcoal-950 transition hover:bg-gold-400"><Icon name="send" className="h-4 w-4" /> Send money</Link><Link href="/receive" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-bold text-white transition hover:bg-white/15"><Icon name="receive" className="h-4 w-4" /> Receive</Link></div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.08] p-4 backdrop-blur-sm">
          <div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-100/55">Wallet onboarding</p><h3 className="mt-2 text-base font-bold">{stellarWallet ? "Wallet connected" : "Connect to pay on-chain"}</h3></div><span className={`rounded-full px-2 py-1 text-[10px] font-bold ${stellarWallet ? "bg-emerald-300/15 text-emerald-300" : "bg-gold-300/15 text-gold-300"}`}>{stellarWallet ? "Ready" : "1 step"}</span></div>
          {stellarWallet ? <div className="mt-4"><p className="font-mono text-xs text-blue-100/75">{shortAddress(stellarWallet.address)}</p><div className="mt-3 flex flex-wrap gap-2 text-[11px] text-blue-100/65"><span className="rounded-full bg-white/10 px-2.5 py-1">{stellarWallet.network || "TESTNET"}</span>{stellarWallet.balance && <span className="rounded-full bg-white/10 px-2.5 py-1">{Number(stellarWallet.balance).toLocaleString()} XLM</span>}</div><Link href="/stellar/pay" className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-gold-300 hover:text-gold-200">Make a Testnet payment <Icon name="arrow" className="h-3.5 w-3.5" /></Link></div> : <><p className="mt-3 text-xs leading-5 text-blue-100/60">Freighter keeps your private key and asks you to approve each XLM payment.</p><button type="button" onClick={onConnect} disabled={walletBusy} className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-white px-3 py-2.5 text-xs font-bold text-charcoal-900 transition hover:bg-blue-50 disabled:cursor-wait disabled:opacity-60">{walletBusy ? "Opening Freighter…" : "Connect Freighter"}<Icon name="wallet" className="h-4 w-4" /></button></>}
          {walletError && <p role="alert" className="mt-3 rounded-lg bg-red-400/15 px-3 py-2 text-xs leading-5 text-red-200">{walletError}</p>}
        </div>
      </div>
    </section>
  );
}

function QuickActions() {
  const actions = [
    { href: "/stellar/pay", title: "Pay a participant", description: "Choose a profile, review, and sign on Testnet.", icon: "send", tone: "bg-info-soft text-info" },
    { href: "/stellar/pay?mode=merchant", title: "Merchant checkout", description: "Pay a merchant with amount, memo, and network label.", icon: "link", tone: "bg-gold-100 text-gold-700" },
    { href: "/requests", title: "Request payment", description: "Create a clear payment request for a customer.", icon: "request", tone: "bg-success-soft text-success" },
  ];
  return <div className="grid gap-3 sm:grid-cols-3">{actions.map((action) => <Link key={action.title} href={action.href} className="group rounded-2xl border border-border bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-info/40 hover:shadow-md sm:p-5"><span className={`flex h-10 w-10 items-center justify-center rounded-xl ${action.tone}`}><Icon name={action.icon} className="h-5 w-5" /></span><div className="mt-4 flex items-start justify-between gap-2"><h3 className="text-sm font-bold text-charcoal-900">{action.title}</h3><Icon name="arrow" className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1" /></div><p className="mt-1.5 text-xs leading-5 text-slate-500">{action.description}</p></Link>)}</div>;
}

function StatTile({ label, value, detail, tone }: { label: string; value: string; detail: string; tone: string }) {
  return <div className="rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-5"><div className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold ${tone}`}>{label === "Received" ? "↓" : label === "Sent" ? "↑" : "!"}</div><p className="mt-4 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">{label}</p><p className="mt-1 text-xl font-bold tracking-tight text-charcoal-900 sm:text-2xl">{value}</p><p className="mt-1 text-xs text-slate-500">{detail}</p></div>;
}

function ParticipantsCard({ participants, query, setQuery }: { participants: StellarParticipant[]; query: string; setQuery: (value: string) => void }) {
  const filtered = useMemo(() => { const normalized = query.trim().toLowerCase(); return participants.filter((participant) => !normalized || [participant.name, participant.role, participant.linkpay_id].some((value) => String(value || "").toLowerCase().includes(normalized))).slice(0, 6); }, [participants, query]);
  return <Card className="min-w-0"><SectionHeading eyebrow="Participant profiles" title="Choose who to pay" action={<Link href="/stellar/pay" className="text-xs font-bold text-info hover:underline">Open payment flow →</Link>} /><div className="relative"><span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, role, or LinkPay ID" aria-label="Search participant profiles" className="w-full rounded-xl border border-border-strong bg-surface-2 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-info focus:ring-2 focus:ring-info-soft" /></div><div className="mt-3 flex gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-3">{filtered.map((participant) => { const isMerchant = participant.role === "merchant"; return <Link key={participant.id} href={`/stellar/pay?recipient=${participant.id}${isMerchant ? "&mode=merchant" : ""}`} className="group min-w-[190px] rounded-xl border border-border bg-white p-3 transition hover:-translate-y-0.5 hover:border-info/40 hover:shadow-sm sm:min-w-0"><div className="flex items-center gap-2.5"><Avatar name={participant.name} size="sm" /><div className="min-w-0"><p className="truncate text-xs font-bold text-charcoal-900">{participant.name}</p><p className="truncate text-[10px] capitalize text-slate-500">{isMerchant ? "Merchant checkout" : participant.role.replace("_", " ")}</p></div></div><div className="mt-3 flex items-center justify-between gap-2"><span className="truncate rounded bg-surface-2 px-1.5 py-1 font-mono text-[9px] text-slate-500">{participant.linkpay_id}</span><span className="text-[10px] font-bold text-info opacity-0 transition group-hover:opacity-100">Pay →</span></div></Link>; })}{!filtered.length && <p className="py-5 text-sm text-slate-500">No matching participant profiles.</p>}</div></Card>;
}

function OnChainActivity({ stellarTransactions }: { stellarTransactions: StellarTransaction[] }) {
  return <Card className="min-w-0 bg-gradient-to-br from-info-soft/60 to-white"><SectionHeading eyebrow="On-chain activity" title="Stellar Testnet" action={<Link href="/stellar" className="text-xs font-bold text-info hover:underline">Open explorer →</Link>} />{stellarTransactions.length ? <div className="divide-y divide-slate-100 rounded-2xl border border-info/15 bg-white/80 px-4"><p className="py-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Latest verifiable payments</p>{stellarTransactions.slice(0, 3).map((transaction) => <div key={transaction.id} className="flex min-w-0 items-center gap-3 py-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-info-soft text-xs font-bold text-info">↗</span><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-charcoal-900">{transaction.destination_label || "Stellar participant"}</p><p className="mt-0.5 truncate text-[10px] text-slate-500">{transaction.source_label || "Connected wallet"} · {formatDate(transaction.submitted_at || transaction.created_at)}</p></div><div className="shrink-0 text-right"><p className="text-xs font-bold tabular-nums text-charcoal-900">{transaction.amount} {transaction.asset_code}</p><StatusPill status={transaction.status} className="mt-1 text-[9px]" />{transaction.explorer_url && <a href={transaction.explorer_url} target="_blank" rel="noopener noreferrer" className="mt-1 block text-[10px] font-semibold text-info hover:underline">Hash ↗</a>}</div></div>)}</div> : <div className="rounded-2xl border border-info/15 bg-white/80 p-4"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-info text-white"><Icon name="spark" className="h-5 w-5" /></span><div><p className="text-sm font-bold text-charcoal-900">Pay with XLM</p><p className="mt-1 text-xs text-slate-500">Use a recipient profile and sign securely in Freighter.</p></div></div><div className="mt-4 grid grid-cols-2 gap-2 text-xs"><div className="rounded-xl bg-surface-2 p-3"><p className="text-slate-400">Asset</p><p className="mt-1 font-bold text-charcoal-900">XLM</p></div><div className="rounded-xl bg-surface-2 p-3"><p className="text-slate-400">Network</p><p className="mt-1 font-bold text-charcoal-900">Testnet</p></div></div><Link href="/stellar/pay" className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-charcoal-800 px-4 py-2.5 text-xs font-bold text-white hover:bg-charcoal-700">Start a Testnet payment <Icon name="arrow" className="h-4 w-4" /></Link></div>}</Card>;
}

function WeeklyActivity({ txs, me }: { txs: LedgerTransaction[]; me: string | null }) {
  const days = useMemo(() => { const labels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]; return Array.from({ length: 7 }, (_, index) => { const date = new Date(); date.setDate(date.getDate() - (6 - index)); const key = date.toDateString(); const incoming = txs.filter((tx) => tx.status === "completed" && tx.recipient_username === me && new Date(tx.created_at).toDateString() === key).reduce((sum, tx) => sum + Number(tx.amount), 0); const outgoing = txs.filter((tx) => tx.status === "completed" && tx.sender_username === me && new Date(tx.created_at).toDateString() === key).reduce((sum, tx) => sum + Number(tx.amount), 0); return { label: labels[date.getDay()], incoming, outgoing }; }); }, [txs, me]);
  const max = Math.max(...days.flatMap((day) => [day.incoming, day.outgoing]), 1);
  return <Card className="min-w-0"><SectionHeading title="Weekly activity" action={<span className="flex items-center gap-3 text-[10px] text-slate-500"><span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-success" /> In</span><span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-charcoal-800" /> Out</span></span>} /><div className="flex h-40 items-end justify-between gap-1.5 sm:gap-3">{days.map((day) => <div key={day.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><div className="flex h-[118px] w-full max-w-8 items-end justify-center gap-1"><span className="w-1/2 rounded-t-md bg-success/70 transition-all" style={{ height: `${Math.max((day.incoming / max) * 100, 4)}%` }} /><span className="w-1/2 rounded-t-md bg-charcoal-800/80 transition-all" style={{ height: `${Math.max((day.outgoing / max) * 100, 4)}%` }} /></div><span className="text-[10px] text-slate-400">{day.label}</span></div>)}</div></Card>;
}

function TransactionsCard({ txs, me, filter, setFilter }: { txs: LedgerTransaction[]; me: string | null; filter: string; setFilter: (value: string) => void }) {
  const filtered = useMemo(() => txs.filter((tx) => filter === "all" || (filter === "sent" && tx.sender_username === me) || (filter === "received" && tx.recipient_username === me) || (filter === "pending" && tx.status === "pending")), [txs, me, filter]);
  return <Card className="min-w-0"><SectionHeading title="Recent transactions" action={<Link href="/history" className="text-xs font-bold text-info hover:underline">View history →</Link>} /><div className="mb-3 flex gap-1 overflow-x-auto pb-1">{FILTERS.map((item) => <button key={item.key} type="button" onClick={() => setFilter(item.key)} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-bold transition ${filter === item.key ? "bg-charcoal-800 text-white" : "bg-surface-2 text-slate-500 hover:bg-slate-100"}`}>{item.label}{item.key === "pending" && txs.filter((tx) => tx.status === "pending").length > 0 ? ` (${txs.filter((tx) => tx.status === "pending").length})` : ""}</button>)}</div>{filtered.length === 0 ? <EmptyState title="No matching activity" description="Your payment activity will appear here." icon={<Icon name="spark" className="h-7 w-7" />} /> : <ul className="divide-y divide-border">{filtered.slice(0, 7).map((tx) => { const incoming = tx.recipient_username === me; const other = incoming ? tx.sender_name || tx.sender_username : tx.recipient_name || tx.recipient_username; return <li key={tx.id}><Link href={`/transactions/${tx.reference}`} className="flex min-w-0 items-center gap-3 py-3 transition hover:bg-surface-2 sm:px-2"><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${incoming ? "bg-success-soft text-success" : "bg-info-soft text-info"}`}>{incoming ? "↓" : "↑"}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-charcoal-900">{other || "LinkPay participant"}</span><span className="mt-0.5 block truncate text-[11px] text-slate-500">{tx.transaction_type?.replace("_", " ") || "Payment"} · {formatDate(tx.created_at)}</span></span><span className="shrink-0 text-right"><span className={`block text-sm font-bold tabular-nums ${incoming ? "text-success" : "text-charcoal-900"}`}>{incoming ? "+" : "-"}{amount(tx.amount, tx.currency)}</span><StatusPill status={tx.status} className="mt-1 text-[10px]" /></span></Link></li>; })}</ul>}</Card>;
}

function RequestsCard({ requestsList, me, onPaid }: { requestsList: PaymentRequest[]; me: string | null; onPaid: () => void }) {
  const [paying, setPaying] = useState<string | null>(null);
  async function pay(reference: string) { setPaying(reference); try { await requests.pay(reference); onPaid(); } catch {} finally { setPaying(null); } }
  return <Card className="min-w-0"><SectionHeading title="Payment requests" action={<Link href="/requests" className="text-xs font-bold text-info hover:underline">Manage →</Link>} />{!requestsList.length ? <EmptyState title="Nothing waiting" description="Create or receive a payment request to keep the next action clear." action={<Link href="/requests" className="rounded-xl border border-border-strong px-4 py-2.5 text-center text-xs font-bold text-charcoal-700 hover:bg-surface-2">Create request</Link>} /> : <ul className="divide-y divide-border">{requestsList.slice(0, 5).map((request) => <li key={request.id} className="flex min-w-0 items-center gap-3 py-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-100 text-sm text-gold-700">$</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-charcoal-900">{request.merchant_name || request.reference}</p><p className="mt-0.5 truncate text-[11px] text-slate-500">{request.reference} · {amount(request.amount, request.currency)}</p></div>{request.merchant_username !== me && <button type="button" onClick={() => pay(request.reference)} disabled={paying === request.reference} className="shrink-0 rounded-lg bg-gold-500 px-3 py-2 text-xs font-bold text-charcoal-950 hover:bg-gold-400 disabled:opacity-50">{paying === request.reference ? "Paying…" : "Pay"}</button>}</li>)}</ul>}</Card>;
}

export default function DashboardPage() {
  const router = useRouter();
  const [walletData, setWalletData] = useState<WalletData | null>(null);
  const [txs, setTxs] = useState<LedgerTransaction[]>([]);
  const [pendingReqs, setPendingReqs] = useState<PaymentRequest[]>([]);
  const [participants, setParticipants] = useState<StellarParticipant[]>([]);
  const [stellarTransactions, setStellarTransactions] = useState<StellarTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [participantError, setParticipantError] = useState("");
  const [filter, setFilter] = useState("all");
  const [participantQuery, setParticipantQuery] = useState("");
  const [stellarWallet, setStellarWallet] = useState<ConnectedWallet | null>(null);
  const [walletBusy, setWalletBusy] = useState(false);
  const [walletError, setWalletError] = useState("");

  async function loadDashboard() {
    setLoading(true); setError("");
    try {
      const [overview, transactionList, requestList] = await Promise.all([wallet.overview(), transactions.list(), requests.list()]);
      setWalletData(overview as WalletData);
      setTxs(Array.isArray(transactionList) ? transactionList as LedgerTransaction[] : []);
      setPendingReqs((Array.isArray(requestList) ? requestList as PaymentRequest[] : []).filter((request) => request.status === "pending"));
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Unable to load your dashboard.");
    } finally { setLoading(false); }
  }

  useEffect(() => {
    if (!localStorage.getItem("access_token")) { router.replace("/login"); return; }
    // Dashboard data is an external request; start it after the auth check.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDashboard();
    (async () => {
      try {
        const [participantResponse, transactionResponse] = await Promise.all([stellar.participants(), stellar.transactions()]);
        setParticipants(Array.isArray(participantResponse) ? participantResponse : []);
        setStellarTransactions([...readLocalStellarTransactions(), ...(Array.isArray(transactionResponse) ? transactionResponse : [])].slice(0, 6));
      } catch {
        try {
          const response = await fetch("/stellar-demo.json", { cache: "no-store" });
          const snapshot = await response.json();
          setParticipants(Array.isArray(snapshot.participants) ? snapshot.participants : []);
          setStellarTransactions([...readLocalStellarTransactions(), ...(Array.isArray(snapshot.transactions) ? snapshot.transactions : [])].slice(0, 6));
        } catch { setParticipantError("Participant profiles are unavailable right now."); }
      }
    })();
  }, [router]);

  async function connectWallet() { setWalletBusy(true); setWalletError(""); try { setStellarWallet(await connectFreighter()); } catch (cause) { setWalletError(cause instanceof Error ? cause.message : "Unable to connect Freighter."); } finally { setWalletBusy(false); } }

  const me = walletData?.username || (typeof window !== "undefined" ? localStorage.getItem("me_username") : null);
  const accountType = walletData?.account_type || (typeof window !== "undefined" ? localStorage.getItem("me_account_type") : null) || "individual";
  const isBusiness = BUSINESS_TYPES.includes(accountType);
  const incoming = txs.filter((tx) => tx.recipient_username === me && tx.status === "completed");
  const outgoing = txs.filter((tx) => tx.sender_username === me && tx.status === "completed");
  const totalIn = incoming.reduce((sum, tx) => sum + Number(tx.amount), 0);
  const totalOut = outgoing.reduce((sum, tx) => sum + Number(tx.amount), 0);
  const monthVolume = txs.filter((tx) => { const date = new Date(tx.created_at); const now = new Date(); return tx.status === "completed" && date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear(); }).reduce((sum, tx) => sum + Number(tx.amount), 0);
  const todayPayments = txs.filter((tx) => tx.status === "completed" && new Date(tx.created_at).toDateString() === new Date().toDateString()).length;

  if (loading) return <div className="space-y-5"><div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200" /><div className="h-72 animate-pulse rounded-[24px] bg-slate-200" /><div className="grid gap-3 sm:grid-cols-3"><div className="h-32 animate-pulse rounded-2xl bg-slate-200" /><div className="h-32 animate-pulse rounded-2xl bg-slate-200" /><div className="h-32 animate-pulse rounded-2xl bg-slate-200" /></div></div>;
  if (error) return <div className="rounded-2xl border border-danger/20 bg-danger-soft p-5 text-sm text-danger"><p>{error}</p><button type="button" onClick={loadDashboard} className="mt-3 rounded-lg bg-white px-3 py-2 font-bold text-danger">Try again</button></div>;

  return <div className="space-y-6 pb-4 sm:space-y-8">
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-info">Your workspace</p><h1 className="mt-2 text-2xl font-bold tracking-[-0.04em] text-charcoal-900 sm:text-3xl">Good to see you, {walletData?.display_name || walletData?.username || "there"}.</h1><p className="mt-2 text-sm text-slate-500">Move money, pay participants, and keep every transaction visible.</p></div><div className="flex items-center gap-2"><Badge variant={walletData?.is_verified ? "success" : "warn"}>{walletData?.is_verified ? "Verified account" : "Complete verification"}</Badge><span className="hidden text-xs text-slate-400 sm:inline">{walletData?.public_id}</span></div></header>
    <WalletSummary walletData={walletData} stellarWallet={stellarWallet} walletBusy={walletBusy} walletError={walletError} onConnect={connectWallet} />
    <div className="rounded-xl border border-border bg-surface px-4 py-3 text-xs leading-5 text-slate-600">
      <strong className="text-charcoal-800">Available in this demo:</strong> P2P transfers, merchant-style activity, request creation and transaction history.
      <span className="ml-1">Stellar transfers are a separate Testnet demonstration in XLM. Shareable invoices, checkout links/QR and pre-transfer fee quotes are planned.</span>
    </div>
    <QuickActions />
    <section className="grid gap-3 sm:grid-cols-3"><StatTile label="Received" value={`+${amount(totalIn, walletData?.currency || "KES")}`} detail={`${incoming.length} completed payments`} tone="bg-success-soft text-success" /><StatTile label="Sent" value={`-${amount(totalOut, walletData?.currency || "KES")}`} detail={`${outgoing.length} completed payments`} tone="bg-info-soft text-info" /><StatTile label="Pending" value={`${pendingReqs.length}`} detail="Payment requests waiting" tone="bg-gold-100 text-gold-700" /></section>
    <div className="grid gap-6 xl:grid-cols-[1.15fr_.85fr]"><ParticipantsCard participants={participants} query={participantQuery} setQuery={setParticipantQuery} /><div><OnChainActivity stellarTransactions={stellarTransactions} />{participantError && <p className="mt-3 text-xs text-warning">{participantError}</p>}</div></div>
    <div className="grid gap-6 xl:grid-cols-[.85fr_1.15fr]"><WeeklyActivity txs={txs} me={me} /><Card className="min-w-0"><SectionHeading title="Account snapshot" /><div className="grid gap-2 sm:grid-cols-2"><div className="rounded-xl bg-surface-2 p-3"><p className="text-[10px] uppercase tracking-wide text-slate-400">Account type</p><p className="mt-1 text-sm font-bold capitalize text-charcoal-900">{accountType.replace("_", " ")}</p></div><div className="rounded-xl bg-surface-2 p-3"><p className="text-[10px] uppercase tracking-wide text-slate-400">Currency</p><p className="mt-1 text-sm font-bold text-charcoal-900">{walletData?.currency || "KES"}</p></div><div className="rounded-xl bg-surface-2 p-3"><p className="text-[10px] uppercase tracking-wide text-slate-400">Account activity</p><p className="mt-1 text-sm font-bold text-charcoal-900">{todayPayments} payments today</p></div><div className="rounded-xl bg-surface-2 p-3"><p className="text-[10px] uppercase tracking-wide text-slate-400">This month</p><p className="mt-1 text-sm font-bold text-charcoal-900">{amount(monthVolume, walletData?.currency || "KES")}</p></div></div>{isBusiness && <Link href="/merchant" className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-info hover:underline">Open merchant dashboard <Icon name="arrow" className="h-3.5 w-3.5" /></Link>}</Card></div>
    <div className="grid gap-6 xl:grid-cols-[1.15fr_.85fr]"><TransactionsCard txs={txs} me={me} filter={filter} setFilter={setFilter} /><RequestsCard requestsList={pendingReqs} me={me} onPaid={loadDashboard} /></div>
    {isBusiness && <Card className="border-gold-200 bg-gradient-to-r from-gold-50 to-white"><SectionHeading eyebrow="For your business" title="Keep checkout moving" action={<Link href="/merchant" className="text-xs font-bold text-gold-700 hover:underline">Merchant dashboard →</Link>} /><div className="grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-white p-4 shadow-sm"><p className="text-xs text-slate-500">Today&apos;s payments</p><p className="mt-1 text-2xl font-bold text-charcoal-900">{todayPayments}</p></div><div className="rounded-xl bg-white p-4 shadow-sm"><p className="text-xs text-slate-500">Monthly volume</p><p className="mt-1 text-2xl font-bold text-charcoal-900">{amount(monthVolume, walletData?.currency || "KES")}</p></div><div className="rounded-xl bg-white p-4 shadow-sm"><p className="text-xs text-slate-500">Open requests</p><p className="mt-1 text-2xl font-bold text-charcoal-900">{pendingReqs.length}</p></div></div></Card>}
    <div className="flex items-start gap-3 rounded-2xl border border-border bg-surface-2 p-4 text-xs leading-5 text-slate-500"><Icon name="wallet" className="mt-0.5 h-4 w-4 shrink-0 text-info" /><p><strong className="text-charcoal-700">Security reminder:</strong> verify the recipient name and LinkPay ID before approving a payment. Stellar transaction hashes and explorer links appear after a successful Testnet submission.</p></div>
  </div>;
}
