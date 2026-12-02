"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { stellar, type StellarParticipant } from "@/lib/api";
import { connectFreighter, saveLocalStellarTransaction, submitTestnetPayment, type ConnectedWallet, type SubmittedPayment } from "@/lib/stellar-client";

type Phase = "form" | "review" | "pending" | "success" | "error";
type Mode = "participant" | "merchant";

const roles: Record<string, string> = {
  individual: "Individual",
  merchant: "Merchant",
  freelancer: "Freelancer",
  supplier: "Supplier",
  service_provider: "Service provider",
};

export default function StellarPayPage() {
  return <Suspense fallback={<div className="mx-auto max-w-3xl py-12 text-center text-sm text-slate-500">Loading payment flow…</div>}><StellarPayFlow /></Suspense>;
}

function StellarPayFlow() {
  const params = useSearchParams();
  const [participants, setParticipants] = useState<StellarParticipant[]>([]);
  const [loadingParticipants, setLoadingParticipants] = useState(true);
  const [participantsError, setParticipantsError] = useState("");
  const [wallet, setWallet] = useState<ConnectedWallet | null>(null);
  const [mode, setMode] = useState<Mode>("participant");
  const [recipientId, setRecipientId] = useState("");
  const [query, setQuery] = useState("");
  const [amount, setAmount] = useState("10");
  const [memo, setMemo] = useState("LinkPay payment");
  const [phase, setPhase] = useState<Phase>("form");
  const [error, setError] = useState("");
  const [walletBusy, setWalletBusy] = useState(false);
  const [submission, setSubmission] = useState<SubmittedPayment | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let result: StellarParticipant[] = [];
        try {
          const live = await stellar.participants();
          result = Array.isArray(live) ? live : [];
        } catch {
          const response = await fetch("/stellar-demo.json", { cache: "no-store" });
          const snapshot = await response.json();
          result = Array.isArray(snapshot.participants) ? snapshot.participants : [];
        }
        if (cancelled) return;
        setParticipants(result);
        const requested = params.get("recipient");
        const requestedParticipant = result.find((participant) => String(participant.id) === requested);
        const first = result.find((participant) => participant.role !== "individual") || result[0];
        if (params.get("mode") === "merchant") setMode("merchant");
        setRecipientId(String(requestedParticipant?.id || first?.id || ""));
        if (params.get("amount")) setAmount(params.get("amount") || "10");
      } catch {
        if (!cancelled) setParticipantsError("Participant profiles are unavailable right now.");
      } finally {
        if (!cancelled) setLoadingParticipants(false);
      }
    })();
    return () => { cancelled = true; };
  }, [params]);

  const merchants = useMemo(() => participants.filter((participant) => participant.role === "merchant"), [participants]);
  const visibleParticipants = useMemo(() => {
    const source = mode === "merchant" ? merchants : participants;
    const normalized = query.trim().toLowerCase();
    if (!normalized) return source;
    return source.filter((participant) => [participant.name, participant.role, participant.linkpay_id].some((value) => String(value || "").toLowerCase().includes(normalized)));
  }, [merchants, mode, participants, query]);
  const recipient = participants.find((participant) => String(participant.id) === recipientId) || null;

  function chooseMode(nextMode: Mode) {
    setMode(nextMode);
    setQuery("");
    const nextRecipient = nextMode === "merchant" ? merchants[0] : participants[0];
    if (nextRecipient) setRecipientId(String(nextRecipient.id));
  }

  async function connectWallet() {
    setWalletBusy(true);
    setError("");
    try {
      setWallet(await connectFreighter());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to connect Freighter.");
    } finally {
      setWalletBusy(false);
    }
  }

  function reviewPayment() {
    setError("");
    if (!wallet) return setError("Connect a Freighter wallet before reviewing the payment.");
    if (!recipient?.stellar_public_key) return setError("This participant does not have a funded Stellar Testnet account.");
    if (!amount || Number(amount) <= 0) return setError("Enter an amount greater than zero.");
    setPhase("review");
  }

  async function confirmPayment() {
    if (!wallet || !recipient?.stellar_public_key) return;
    setError("");
    setPhase("pending");
    try {
      const result = await submitTestnetPayment({ sender: wallet.address, recipient: recipient.stellar_public_key, amount, memo });
      const now = new Date().toISOString();
      saveLocalStellarTransaction({
        id: Date.now(),
        internal_reference: `LOCAL-${result.hash.slice(0, 10).toUpperCase()}`,
        stellar_hash: result.hash,
        source_account: wallet.address,
        destination_account: recipient.stellar_public_key,
        source_participant: null,
        destination_participant: recipient.id,
        source_label: "Connected Freighter wallet",
        destination_label: recipient.name,
        amount,
        asset_type: "native",
        asset_code: "XLM",
        asset_issuer: "",
        memo,
        description: mode === "merchant" ? "Merchant checkout" : "Participant payment",
        status: "successful",
        ledger: result.ledger,
        fee_charged: result.feeCharged ? Number(result.feeCharged) : null,
        error: "",
        explorer_url: result.explorerUrl,
        horizon_url: result.horizonUrl,
        submitted_at: now,
        created_at: now,
        updated_at: now,
      });
      setSubmission(result);
      setPhase("success");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The Testnet payment could not be submitted.");
      setPhase("error");
    }
  }

  function reset() {
    setPhase("form");
    setSubmission(null);
    setError("");
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><Link href="/stellar" className="text-sm font-semibold text-info hover:underline">← Stellar Testnet</Link><h1 className="mt-3 text-3xl font-bold tracking-tight text-charcoal-900">Make a Testnet payment</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Connect a wallet, choose a LinkPay participant, review the payment, and sign it in Freighter.</p></div>
        <span className="inline-flex items-center gap-2 rounded-full bg-success-soft px-3 py-1.5 text-xs font-bold text-success"><span className="h-2 w-2 rounded-full bg-success" /> Stellar Testnet</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3"><Step number="01" title="Connect wallet" active={!wallet} done={Boolean(wallet)} /><Step number="02" title="Choose recipient" active={Boolean(wallet) && phase === "form"} done={phase === "review" || phase === "pending" || phase === "success"} /><Step number="03" title="Review & sign" active={phase === "review" || phase === "pending"} done={phase === "success"} /></div>

      {error && <div role="alert" className="flex items-start gap-3 rounded-2xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger"><span className="font-bold">!</span><span>{error}</span></div>}
      {participantsError && <div role="alert" className="rounded-2xl border border-warning/20 bg-warning-soft px-4 py-3 text-sm text-warning">{participantsError}</div>}

      {phase === "success" && submission ? (
        <SuccessState submission={submission} recipient={recipient} amount={amount} onReset={reset} />
      ) : phase === "review" || phase === "pending" ? (
        <ReviewState mode={mode} wallet={wallet} recipient={recipient} amount={amount} memo={memo} pending={phase === "pending"} onBack={() => setPhase("form")} onConfirm={confirmPayment} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.15fr_.85fr]">
          <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-info">Wallet onboarding</p><h2 className="mt-2 text-xl font-bold text-charcoal-900">Connect your Testnet wallet</h2><p className="mt-2 text-sm leading-6 text-slate-500">LinkPay never sees your private key. Freighter holds it and asks you to approve the transaction.</p></div>{wallet && <span className="rounded-full bg-success-soft px-2.5 py-1 text-xs font-bold text-success">Connected</span>}</div>
            {wallet ? <div className="mt-6 rounded-2xl bg-surface-2 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Connected address</p><p className="mt-2 break-all font-mono text-xs text-charcoal-800">{wallet.address}</p><div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-500"><span className="rounded-full bg-white px-2.5 py-1 font-semibold text-charcoal-700">{wallet.network || "TESTNET"}</span>{wallet.balance && <span>Balance: <strong className="text-charcoal-800">{Number(wallet.balance).toLocaleString()} XLM</strong></span>}</div></div> : <button type="button" onClick={connectWallet} disabled={walletBusy} className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-charcoal-800 px-4 py-3 text-sm font-bold text-white transition hover:bg-charcoal-700 disabled:cursor-wait disabled:opacity-60">{walletBusy ? "Opening Freighter…" : "Connect Freighter"}<span aria-hidden="true">↗</span></button>}
            <p className="mt-4 text-xs text-slate-400">Need a wallet? Install Freighter, switch it to Testnet, then return here.</p>
          </section>

          <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-gold-700">Payment type</p><h2 className="mt-2 text-xl font-bold text-charcoal-900">Who are you paying?</h2></div><div className="rounded-lg bg-gold-50 px-2.5 py-1 text-xs font-bold text-gold-700">XLM · Testnet</div></div><div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-surface-2 p-1"><button type="button" onClick={() => chooseMode("participant")} className={`rounded-lg px-3 py-2.5 text-xs font-bold transition ${mode === "participant" ? "bg-white text-charcoal-900 shadow-sm" : "text-slate-500"}`}>Participant payment</button><button type="button" onClick={() => chooseMode("merchant")} className={`rounded-lg px-3 py-2.5 text-xs font-bold transition ${mode === "merchant" ? "bg-white text-charcoal-900 shadow-sm" : "text-slate-500"}`}>Merchant checkout</button></div><label className="mt-5 block text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor="participant-search">Search profiles</label><input id="participant-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={mode === "merchant" ? "Search merchants" : "Name, role, or LinkPay ID"} className="mt-2 w-full rounded-xl border border-border-strong px-3 py-2.5 text-sm outline-none focus:border-info focus:ring-2 focus:ring-info-soft" />{loadingParticipants ? <p className="mt-4 text-sm text-slate-500">Loading participant profiles…</p> : <div className="mt-3 max-h-56 space-y-2 overflow-y-auto">{visibleParticipants.map((participant) => <button type="button" key={participant.id} onClick={() => setRecipientId(String(participant.id))} className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${recipientId === String(participant.id) ? "border-info bg-info-soft/50" : "border-border bg-white hover:bg-surface-2"}`}><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-charcoal-800 text-xs font-bold text-gold-300">{participant.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold text-charcoal-900">{participant.name}</span><span className="mt-0.5 block truncate text-xs text-slate-500">{roles[participant.role] || participant.role} · {participant.linkpay_id}</span></span><span className="text-xs text-info">{recipientId === String(participant.id) ? "Selected" : "Select"}</span></button>)}{!visibleParticipants.length && <p className="py-4 text-sm text-slate-500">No matching profiles.</p>}</div>}{recipient && <Link href={`/participants/${recipient.id}`} className="mt-3 inline-flex text-xs font-semibold text-info hover:underline">View {recipient.name}&apos;s participant profile ↗</Link>}</section>

          <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6 lg:col-span-2"><div className="grid gap-5 md:grid-cols-[.8fr_1.2fr] md:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-gold-700">Payment details</p><h2 className="mt-2 text-xl font-bold text-charcoal-900">Set the amount and purpose</h2></div><div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-semibold text-charcoal-800">Amount<span className="mt-2 flex items-center rounded-xl border border-border-strong bg-white px-3 focus-within:border-info focus-within:ring-2 focus-within:ring-info-soft"><span className="text-xs font-bold text-slate-400">XLM</span><input type="number" min="0.0000001" step="0.0000001" value={amount} onChange={(event) => setAmount(event.target.value)} className="w-full border-0 px-3 py-3 text-right text-lg font-bold outline-none" /></span></label><label className="block text-sm font-semibold text-charcoal-800">Memo / request reference<input value={memo} onChange={(event) => setMemo(event.target.value.slice(0, 28))} maxLength={28} placeholder="e.g. Order LP-31D4AC" className="mt-2 w-full rounded-xl border border-border-strong px-3 py-3 text-sm outline-none focus:border-info focus:ring-2 focus:ring-info-soft" /><span className="mt-1 block text-right text-[10px] font-normal text-slate-400">{memo.length}/28 characters</span></label></div></div><div className="mt-6 flex flex-col justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center"><div className="flex flex-wrap gap-2 text-xs text-slate-500"><span className="rounded-full bg-surface-2 px-3 py-1.5">Asset: <strong className="text-charcoal-800">XLM</strong></span><span className="rounded-full bg-surface-2 px-3 py-1.5">Network: <strong className="text-charcoal-800">Stellar Testnet</strong></span></div><button type="button" onClick={reviewPayment} disabled={!wallet || !recipient || !recipient.stellar_public_key} className="min-h-11 rounded-xl bg-gold-500 px-5 py-3 text-sm font-bold text-charcoal-950 transition hover:bg-gold-400 disabled:cursor-not-allowed disabled:opacity-50">Review payment <span aria-hidden="true">→</span></button></div></section>
        </div>
      )}
    </div>
  );
}

function Step({ number, title, active, done }: { number: string; title: string; active: boolean; done: boolean }) {
  return <div className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${done ? "border-success/30 bg-success-soft/50" : active ? "border-info/30 bg-info-soft/50" : "border-border bg-white"}`}><span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${done ? "bg-success text-white" : active ? "bg-info text-white" : "bg-slate-100 text-slate-400"}`}>{done ? "✓" : number}</span><span className={`text-xs font-bold ${done ? "text-success" : active ? "text-info" : "text-slate-500"}`}>{title}</span></div>;
}

function ReviewState({ mode, wallet, recipient, amount, memo, pending, onBack, onConfirm }: { mode: Mode; wallet: ConnectedWallet | null; recipient: StellarParticipant | null; amount: string; memo: string; pending: boolean; onBack: () => void; onConfirm: () => void }) {
  return (
    <section className="mx-auto max-w-2xl rounded-2xl border border-border bg-white p-6 shadow-sm sm:p-8">
      <div className="text-center">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-info">{mode === "merchant" ? "Merchant checkout · Testnet demo" : "Participant payment · Testnet demo"}</p>
        <h2 className="mt-3 text-2xl font-bold text-charcoal-900">Review before signing</h2>
        <p className="mt-2 text-sm text-slate-500">Freighter will open next so you can approve this Stellar Testnet transaction. This is not real-money processing.</p>
      </div>
      <div className="mt-7 divide-y divide-slate-100 rounded-2xl border border-border bg-surface-2 px-4">
        <ReviewRow label="From" value={wallet?.address || "Not connected"} mono />
        <ReviewRow label="To" value={`${recipient?.name || "Unknown"} · ${recipient?.linkpay_id || ""}`} />
        <ReviewRow label="Recipient receives" value={`${amount} XLM`} strong />
        <ReviewRow label="Network fee" value="Not provided by the current Testnet submission response" />
        <ReviewRow label="Total debit" value="Unavailable until the network fee is known" strong />
        <ReviewRow label="Asset / network" value="XLM · Stellar Testnet" />
        <ReviewRow label="Memo" value={memo || "LinkPay payment"} />
      </div>
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
        <button type="button" onClick={onBack} disabled={pending} className="min-h-11 flex-1 rounded-xl border border-border-strong px-4 py-3 text-sm font-bold text-charcoal-700 hover:bg-surface-2 disabled:opacity-50">Back</button>
        <button type="button" onClick={onConfirm} disabled={pending} className="min-h-11 flex-1 rounded-xl bg-charcoal-800 px-4 py-3 text-sm font-bold text-white hover:bg-charcoal-700 disabled:cursor-wait disabled:opacity-60">{pending ? "Waiting for Testnet confirmation…" : "Confirm & sign in Freighter"}</button>
      </div>
      <p className="mt-4 text-center text-xs text-slate-400">Private keys stay inside your wallet. LinkPay only receives the signed transaction for submission.</p>
    </section>
  );
}

function ReviewRow({ label, value, mono, strong }: { label: string; value: string; mono?: boolean; strong?: boolean }) {
  return <div className="flex items-center justify-between gap-4 py-3 text-sm"><dt className="text-slate-500">{label}</dt><dd className={`max-w-[70%] break-all text-right ${mono ? "font-mono text-xs" : ""} ${strong ? "font-bold text-lg text-charcoal-900" : "font-medium text-charcoal-800"}`}>{value}</dd></div>;
}

function SuccessState({ submission, recipient, amount, onReset }: { submission: SubmittedPayment; recipient: StellarParticipant | null; amount: string; onReset: () => void }) {
  const feeInXlm = submission.feeCharged == null ? null : Number(submission.feeCharged) / 10_000_000;
  const fee = feeInXlm !== null && Number.isFinite(feeInXlm) ? feeInXlm : null;
  const totalDebit = fee === null ? null : Number(amount) + fee;

  return (
    <section className="mx-auto max-w-2xl rounded-2xl border border-success/25 bg-white p-6 text-center shadow-sm sm:p-8">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success-soft text-2xl text-success">✓</span>
      <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-success">Stellar Testnet · Submitted</p>
      <h2 className="mt-2 text-2xl font-bold text-charcoal-900">Testnet payment submitted</h2>
      <p className="mt-2 text-sm text-slate-500">{amount} XLM sent to {recipient?.name || "the selected participant"}. This is a test-network transaction, not real-money processing.</p>
      <div className="mt-6 rounded-2xl bg-surface-2 p-4 text-left">
        <div className="flex items-center justify-between gap-4"><span className="text-xs text-slate-500">Recipient amount</span><span className="text-right text-xs font-semibold text-charcoal-800">{amount} XLM</span></div>
        <div className="mt-3 flex items-center justify-between gap-4"><span className="text-xs text-slate-500">Network fee</span><span className="text-right text-xs font-semibold text-charcoal-800">{fee === null ? "Not returned by Testnet response" : `${fee.toFixed(7)} XLM`}</span></div>
        <div className="mt-3 flex items-center justify-between gap-4"><span className="text-xs text-slate-500">Total debit</span><span className="text-right text-xs font-semibold text-charcoal-800">{totalDebit === null ? "Unavailable (fee not returned)" : `${totalDebit.toFixed(7)} XLM`}</span></div>
        <div className="mt-4 border-t border-border pt-3">
          <div className="flex items-center justify-between gap-4"><span className="text-xs text-slate-500">Transaction hash</span><span className="max-w-[65%] break-all text-right font-mono text-xs font-semibold text-charcoal-800">{submission.hash}</span></div>
          {submission.ledger && <div className="mt-3 flex items-center justify-between text-xs"><span className="text-slate-500">Ledger</span><span className="font-bold text-charcoal-800">{submission.ledger}</span></div>}
        </div>
      </div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <a href={submission.explorerUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-charcoal-800 px-4 py-3 text-sm font-bold text-white hover:bg-charcoal-700">Open Stellar Expert ↗</a>
        <Link href="/stellar" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border-strong px-4 py-3 text-sm font-bold text-charcoal-700 hover:bg-surface-2">View transaction list</Link>
        <button type="button" onClick={onReset} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border-strong px-4 py-3 text-sm font-bold text-charcoal-700 hover:bg-surface-2">Make another payment</button>
      </div>
    </section>
  );
}
