"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Check, Loader2, Search, Send as SendIcon } from "lucide-react";
import { transactions, users, wallet } from "@/lib/api";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

type Participant = {
  id: string | number;
  username: string;
  display_name?: string;
  account_type?: string;
  linkpay_id?: string;
};

type WalletSummary = {
  username?: string;
  display_name?: string;
  currency?: string;
};

type TransferResponse = {
  reference?: string;
  amount?: string | number;
  currency?: string;
  status?: string;
};

export default function SendPage() {
  return <Suspense fallback={<p className="py-8 text-center text-sm text-[#758078]">Loading transfer…</p>}><SendForm /></Suspense>;
}

function SendForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [step, setStep] = useState(1);
  const [query, setQuery] = useState(() => params.get("to") || "");
  const [recipient, setRecipient] = useState<Participant | null>(null);
  const [results, setResults] = useState<Participant[]>([]);
  const [lookupError, setLookupError] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [sender, setSender] = useState<WalletSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<TransferResponse | null>(null);
  const [receiptReceivedAt, setReceiptReceivedAt] = useState("");

  useEffect(() => {
    wallet.overview()
      .then(setSender)
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Unable to load your wallet details."));
  }, []);

  useEffect(() => {
    if (query.trim().length < 2 || recipient?.username === query.trim()) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const response = await users.lookup(query.trim());
        if (active) setResults(Array.isArray(response.results) ? response.results : Array.isArray(response) ? response : []);
      } catch (cause: unknown) {
        if (active) {
          setResults([]);
          setLookupError(cause instanceof Error ? cause.message : "Recipient search is unavailable.");
        }
      }
    }, 300);
    return () => { active = false; window.clearTimeout(timer); };
  }, [query, recipient]);

  function selectRecipient(person: Participant) {
    setRecipient(person);
    setQuery(person.username);
    setResults([]);
  }

  async function submit() {
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const response = await transactions.transfer({
        recipient_username: recipient?.username,
        amount,
        description,
      });
      setResult(response);
      setReceiptReceivedAt(new Date().toISOString());
      setStep(5);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "The transfer could not be completed.");
    } finally {
      setLoading(false);
    }
  }

  const numericAmount = Number(amount || 0);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#1D7654]">Transfer</p>
          <h1 className="mt-1 text-2xl font-bold text-[#202823] sm:text-3xl">Send money</h1>
        </div>
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-[#758078] hover:text-[#124B38]"><ArrowLeft className="h-4 w-4" />Overview</Link>
      </div>

      {step < 5 && (
        <div className="grid grid-cols-4 gap-2" aria-label={`Step ${step} of 4`}>
          {[1, 2, 3, 4].map((number) => (
            <div key={number}>
              <div className={`h-1.5 rounded-full ${number <= step ? "bg-[#1D7654]" : "bg-[#DDE6DF]"}`} />
              <p className={`mt-2 text-[11px] font-semibold ${number === step ? "text-[#124B38]" : "text-[#758078]"}`}>Step {number}</p>
            </div>
          ))}
        </div>
      )}

      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {step === 1 && (
        <Card variant="elevated" className="p-5 sm:p-6">
          <h2 className="text-lg font-bold text-[#202823]">Who are you paying?</h2>
          <p className="mt-1 text-sm text-[#758078]">Search by LinkPay ID, username or registered phone number.</p>
          <label className="relative mt-5 block">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#758078]" />
            <input value={query} onChange={(event) => { setQuery(event.target.value); setRecipient(null); setResults([]); setLookupError(""); }} placeholder="Search participant" className="h-12 w-full rounded-xl border border-[#C7D5CB] pl-11 pr-4 text-sm outline-none focus:border-[#1D7654] focus:ring-3 focus:ring-[#E8F3EC]" />
          </label>
            {lookupError && <p role="alert" className="mt-2 text-sm text-red-700">{lookupError}</p>}
          {results.length > 0 && !recipient && (
            <div className="mt-3 divide-y divide-[#EDF1EE] rounded-xl border border-[#DDE6DF]">
              {results.map((person) => (
                <button type="button" key={person.id || person.username} onClick={() => selectRecipient(person)} className="flex w-full items-center gap-3 p-3 text-left transition hover:bg-[#F5F7F5]">
                  <Avatar name={person.display_name || person.username} size="md" />
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold text-[#202823]">{person.display_name || person.username}</span><span className="block truncate text-xs text-[#758078]">@{person.username} · {person.account_type || "Participant"}</span></span>
                </button>
              ))}
            </div>
          )}
          <Button type="button" variant="primary" className="mt-5 w-full" disabled={!recipient} onClick={() => setStep(2)}>Continue</Button>
        </Card>
      )}

      {step === 2 && (
        <Card variant="elevated" className="p-5 sm:p-6">
          <h2 className="text-lg font-bold text-[#202823]">Transfer details</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_120px]">
            <label className="text-sm font-semibold text-[#202823]">Amount
              <input inputMode="decimal" type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" className="mt-2 h-12 w-full rounded-xl border border-[#C7D5CB] px-4 text-lg outline-none focus:border-[#1D7654] focus:ring-3 focus:ring-[#E8F3EC]" />
            </label>
            <label className="text-sm font-semibold text-[#202823]">Currency
              <input value={sender?.currency || "KES"} readOnly className="mt-2 h-12 w-full rounded-xl border border-[#DDE6DF] bg-[#F5F7F5] px-4 outline-none" />
            </label>
          </div>
          <label className="mt-4 block text-sm font-semibold text-[#202823]">Description <span className="font-normal text-[#758078]">(optional)</span>
            <input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What is this payment for?" maxLength={120} className="mt-2 h-12 w-full rounded-xl border border-[#C7D5CB] px-4 font-normal outline-none focus:border-[#1D7654] focus:ring-3 focus:ring-[#E8F3EC]" />
          </label>
          <p className="mt-3 text-xs leading-5 text-[#758078]">The transfer API does not provide a pre-submit fee quote. Fee, total debit and exact recipient amount cannot be confirmed here yet; LinkPay will not estimate them on the frontend.</p>
          <div className="mt-5 flex gap-3"><Button type="button" variant="secondary" onClick={() => setStep(1)}>Back</Button><Button type="button" variant="primary" className="flex-1" disabled={numericAmount <= 0} onClick={() => setStep(3)}>Review payment</Button></div>
        </Card>
      )}

      {step === 3 && (
        <Card variant="elevated" className="p-5 sm:p-6">
          <h2 className="text-lg font-bold text-[#202823]">Review payment</h2>
          <div className="mt-5 space-y-3">
            <Review label="Sender" value={sender?.display_name || sender?.username || "Your wallet"} />
            <Review label="Recipient" value={`${recipient?.display_name || recipient?.username} (@${recipient?.username})`} />
            <Review label="Transfer amount" value={`${numericAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ${sender?.currency || "KES"}`} />
            <Review label="Fee" value="Not quoted before submit" />
            <Review label="Recipient amount" value="Confirmed in backend response" />
            <Review label="Total to debit" value="Not quoted before submit" strong />
          </div>
          {description && <p className="mt-4 rounded-xl bg-[#F5F7F5] px-4 py-3 text-sm text-[#758078]">{description}</p>}
          <div className="mt-5 flex gap-3"><Button type="button" variant="secondary" onClick={() => setStep(2)}>Back</Button><Button type="button" variant="primary" className="flex-1" onClick={() => setStep(4)}>Continue</Button></div>
        </Card>
      )}

      {step === 4 && (
        <Card variant="elevated" className="p-5 text-center sm:p-8">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#E8F3EC] text-[#124B38]"><SendIcon className="h-5 w-5" /></div>
          <h2 className="mt-4 text-lg font-bold text-[#202823]">Confirm and send</h2>
          <p className="mt-2 text-sm text-[#758078]">The transfer is submitted only once and will wait for a response from LinkPay.</p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <Button type="button" variant="secondary" className="sm:flex-1" disabled={loading} onClick={() => setStep(3)}>Back</Button>
            <Button type="button" variant="primary" className="sm:flex-1" disabled={loading} onClick={submit}>{loading ? <><Loader2 className="h-4 w-4 animate-spin" />Submitting…</> : "Confirm & send"}</Button>
          </div>
        </Card>
      )}

      {step === 5 && result && (
        <Card variant="elevated" className="p-5 text-center sm:p-8">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#E8F3EC] text-[#1D7654]"><Check className="h-7 w-7" /></div>
          <h2 className="mt-4 text-xl font-bold text-[#202823]">Payment submitted</h2>
          <p className="mt-2 text-sm text-[#758078]">Success is shown only after the backend accepted the transfer.</p>
          <div className="mt-6 space-y-3 text-left">
            <Review label="Reference" value={result.reference || "Pending"} />
            <Review label="Sender" value={sender?.display_name || sender?.username || "Wallet"} />
            <Review label="Recipient" value={recipient?.display_name || recipient?.username || "Participant"} />
            <Review label="Amount" value={`${result.amount || amount} ${result.currency || sender?.currency || "KES"}`} strong />
            <Review label="Fee" value="Not returned by the transfer API" />
            <Review label="Receipt received" value={new Date(receiptReceivedAt).toLocaleString()} />
            <Review label="Status" value={result.status || "Submitted"} />
          </div>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            {result.reference && <Link href={`/transactions/${result.reference}`} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-[#124B38] px-5 text-sm font-bold text-white hover:bg-[#1D7654]">View receipt</Link>}
            <button type="button" onClick={() => router.push("/dashboard")} className="min-h-11 flex-1 rounded-xl border border-[#C7D5CB] px-5 text-sm font-bold text-[#202823] hover:bg-[#F5F7F5]">Back to overview</button>
          </div>
        </Card>
      )}
    </div>
  );
}

function Review({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#EDF1EE] pb-3 last:border-0">
      <span className="text-sm text-[#758078]">{label}</span>
      <span className={`text-right text-sm text-[#202823] ${strong ? "font-bold" : "font-semibold"}`}>{value}</span>
    </div>
  );
}
