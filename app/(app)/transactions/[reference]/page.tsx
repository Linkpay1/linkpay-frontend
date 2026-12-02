"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { transactions } from "@/lib/api";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Check, Copy, Printer } from "lucide-react";

type TransactionReceipt = {
  id: string | number;
  reference: string;
  status: string;
  amount: string | number;
  currency: string;
  transaction_type?: string;
  sender_name?: string;
  sender_username?: string;
  recipient_name?: string;
  recipient_username?: string;
  sender?: string | number;
  recipient?: string | number;
  created_at: string;
  invoice_reference?: string;
  description?: string;
  fee?: string | number | null;
  fee_currency?: string;
};

export default function TransactionDetailPage() {
  const router = useRouter();
  const params = useParams<{ reference: string }>();
  const ref = params.reference;
  const [t, setT] = useState<TransactionReceipt | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const transaction = await transactions.byRef(ref);
        if (active) setT(transaction);
      } catch (cause: unknown) {
        if (active) setError(cause instanceof Error ? cause.message : "Unable to load transaction details.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [ref]);

  if (loading) return <p className="text-muted">Loading receipt…</p>;
  if (error) return <p className="text-red-600">{error}</p>;
  if (!t) return <p className="text-slate-500">Transaction not found.</p>;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <button type="button" onClick={() => router.back()} className="text-sm font-semibold text-info hover:underline">← Back</button>
      <Card className="p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#758078]">LinkPay demo ledger</p>
            <h1 className="mt-1 text-2xl font-bold text-[#202823]">Payment receipt</h1>
            <p className="mt-1 font-mono text-sm text-[#758078]">{t.reference}</p>
          </div>
          <Badge variant={t.status === "completed" ? "success" : t.status === "pending" ? "warn" : t.status === "failed" ? "danger" : "neutral"}>{t.status}</Badge>
        </div>

        <div className="mt-6 rounded-2xl bg-[#E8F3EC] p-5 text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#526158]">Transfer amount</p>
          <p className="mt-1 text-3xl font-bold tracking-tight text-[#124B38] tabular-nums">
            {Number(t.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-lg font-semibold">{t.currency}</span>
          </p>
        </div>

        <dl className="mt-6 divide-y divide-[#EDF1EE] text-sm">
          {([
            ["Type", t.transaction_type?.replaceAll("_", " ") || "Payment"],
            ["Sender", `${t.sender_name || "Sender"}${t.sender_username ? ` (@${t.sender_username})` : ""}`],
            ["Recipient", `${t.recipient_name || "Recipient"}${t.recipient_username ? ` (@${t.recipient_username})` : ""}`],
            ["Date", new Date(t.created_at).toLocaleString()],
            ...(t.invoice_reference ? [["Related request", t.invoice_reference]] : []),
            ...(t.description ? [["Description", t.description]] : []),
          ] as [string, string][]).map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-3">
              <dt className="text-[#758078]">{k}</dt>
              <dd className="text-right font-medium text-[#202823]">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(t.reference); setCopied(true); setCopyError(""); window.setTimeout(() => setCopied(false), 1500); } catch { setCopyError("Could not copy the transaction reference."); } }} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border-strong px-3 text-xs font-semibold text-charcoal-700 hover:bg-surface-2">
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? "Reference copied" : "Copy reference"}
          </button>
          <button type="button" onClick={() => window.print()} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border-strong px-3 text-xs font-semibold text-charcoal-700 hover:bg-surface-2"><Printer className="h-4 w-4" />Print receipt</button>
        </div>
        {copyError && <p role="alert" className="mt-2 text-xs text-red-700">{copyError}</p>}
        <p className="mt-4 rounded-xl bg-[#F5F7F5] px-4 py-3 text-xs leading-5 text-[#758078]">This receipt reflects LinkPay application activity. Stellar Testnet transfers have separate transaction hashes and are available in the Stellar explorer.</p>
        {t.fee != null && <p className="mt-3 text-xs text-[#758078]">Backend-reported fee: {t.fee}{t.fee_currency ? ` ${t.fee_currency}` : ""}</p>}
      </Card>
      <div className="text-center">
        <button
          onClick={async () => {
            const reason = prompt("Reason for report?");
            if (!reason) return;
            const otherId = t.recipient_username !== localStorage.getItem("me_username") ? t.recipient : t.sender;
            try {
              await (await import("@/lib/api")).reports.create({ reported_user: otherId, transaction: t.id, reason });
              alert("Report submitted");
            } catch (cause: unknown) { alert(cause instanceof Error ? cause.message : "Unable to submit the report."); }
          }}
          className="text-sm font-semibold text-red-600 hover:underline"
        >
          Report this transaction
        </button>
      </div>
    </div>
  );
}
