"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { requests, getToken } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusPill } from "@/components/stellar/StatusPill";
import { PRIMARY_FIAT } from "@/lib/assets";

type PaymentRequest = {
  reference: string;
  merchant_name?: string;
  merchant_username?: string;
  customer_username?: string | null;
  amount: string | number;
  currency?: string;
  description?: string;
  status: string;
  is_paid?: boolean;
  paid_transaction?: number | null;
};

const DEMO_REFERENCE = "PR-DEMO00001";
const DEMO_REQUEST: PaymentRequest = {
  reference: DEMO_REFERENCE,
  merchant_name: "Green Basket Shop",
  merchant_username: "greenbasket",
  amount: "1500.00",
  currency: "KES",
  description: "Green Basket Shop — groceries",
  status: "pending",
};

function MerchantPaymentInner() {
  const params = useSearchParams();
  const reference = params?.get("ref") || DEMO_REFERENCE;

  const [req, setReq] = useState<PaymentRequest>(DEMO_REQUEST);
  const [authed, setAuthed] = useState(false);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<{ reference?: string; status?: string } | null>(null);

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const payLink = `${origin}/merchant-payment?ref=${req.reference}`;
  const currency = req.currency || PRIMARY_FIAT.code;

  async function load() {
    setError("");
    const token = getToken();
    setAuthed(!!token);
    if (token) {
      try {
        const data = await requests.byRef(reference);
        if (data) { setReq(data); setLive(true); }
      } catch {
        try {
          const list = await requests.list();
          const found = Array.isArray(list) ? list.find((x: PaymentRequest) => x.reference === reference) : null;
          if (found) { setReq(found); setLive(true); }
        } catch { /* keep demo */ }
      }
    }
    setLoading(false);
  }

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [reference]);

  async function pay() {
    setPaying(true); setError(""); setReceipt(null);
    try {
      const res: any = await requests.pay(req.reference);
      setReceipt(res?.transaction || null);
      if (res?.payment_request) setReq(res.payment_request);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Payment failed.");
    } finally { setPaying(false); }
  }

  const paid = req.status === "paid" || req.is_paid;

  return (
    <div className="animate-fade-in-up space-y-6">
      <PageHeader
        badge={<Badge variant="info">Merchant payment</Badge>}
        title="Merchant Payment Demo"
        description="SRS §9.4 · FR-10/FR-11/FR-14 — merchant creates a request → customer pays → merchant confirmation + receipt. KES · testnet · simulated."
        icon="🏪"
        actions={<Badge variant="gold">Stellar/KES testnet</Badge>}
      />

      <div className="rounded-xl border border-border bg-surface-2 px-4 py-3 text-xs leading-5 text-slate-600">
        <strong className="text-charcoal-800">Test environment:</strong> simulated funds; not real money. This demonstrates the merchant-payment flow on the internal ledger. {live ? "Live data from your backend." : "Showing seeded demo data; log in as the customer + seed `seed_merchant_demo` for live."}
      </div>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        {/* Payment request */}
        <Card className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-50 text-xl" aria-hidden="true">🏪</span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-gold-700">Merchant</p>
                <p className="font-bold text-charcoal-800">{req.merchant_name || req.merchant_username || "Green Basket Shop"}</p>
                {req.merchant_username && <p className="text-xs text-slate-500">@{req.merchant_username}</p>}
              </div>
            </div>
            <StatusPill status={paid ? "successful" : req.status || "pending"} />
          </div>

          <div className="mt-5 rounded-2xl border border-border bg-surface-2 p-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Amount due</p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-charcoal-800">
              {Number(req.amount).toLocaleString()} <span className="text-base text-slate-500">{currency}</span>
            </p>
            {req.description && <p className="mt-2 text-sm text-slate-600">{req.description}</p>}
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span>Reference</span>
              <span className="flex items-center gap-1.5 font-mono text-charcoal-800">
                {req.reference}
                <CopyButton value={req.reference} label="reference" className="px-1" />
              </span>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {paid ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                <p className="font-bold">✓ Paid — merchant confirmed</p>
                <p className="mt-1">Transaction {receipt?.reference || "recorded"} · status {receipt?.status || "completed"} · KES {Number(req.amount).toLocaleString()}</p>
              </div>
            ) : (
              <Button onClick={pay} disabled={!authed || paying || loading} className="w-full">
                {paying ? "Processing…" : authed ? `Pay ${Number(req.amount).toLocaleString()} ${currency}` : "Log in as customer to pay"}
              </Button>
            )}
            {!authed && (
              <p className="text-center text-xs text-slate-500">
                <Link href={`/login?next=/merchant-payment?ref=${req.reference}`} className="font-semibold text-info hover:underline">Log in</Link> as the customer, or seed demo + use customer credentials.
              </p>
            )}
          </div>
        </Card>

        {/* QR + share */}
        <Card className="p-6">
          <h3 className="font-bold text-charcoal-800">QR payment (FR-11)</h3>
          <p className="mt-1 text-xs text-slate-500">Scan to open this merchant checkout. QR does not authorize payment; the customer still confirms.</p>
          <div className="mt-4 flex flex-col items-center">
            <div className="rounded-2xl border border-border bg-white p-4 shadow-sm">
              <QRCodeSVG value={payLink} size={176} fgColor="#102f5e" level="M" />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <CopyButton value={payLink} label="payment link" size="md" />
            </div>
            <p className="mt-2 max-w-xs truncate font-mono text-[10px] text-slate-400" title={payLink}>{payLink}</p>
          </div>
        </Card>
      </div>

      {/* Workflow steps */}
      <Card className="p-6">
        <h3 className="font-bold text-charcoal-800">Merchant payment workflow (SRS §9.4)</h3>
        <ol className="mt-3 grid gap-3 sm:grid-cols-4">
          {["Merchant creates payment request / QR", "Customer scans & reviews merchant + amount", "Customer authorizes payment", "Merchant confirmation + receipt"].map((s, i) => (
            <li key={s} className="rounded-xl border border-border bg-surface-2 p-3 text-xs text-slate-600">
              <span className="mb-1 block text-sm font-bold text-gold-600">{i + 1}</span>{s}
            </li>
          ))}
        </ol>
        <p className="mt-4 text-xs text-slate-500">
          Endpoints: <code>POST /api/payment-requests/</code> (merchant) · <code>GET /api/payment-requests/{"{ref}"}/</code> · <code>POST /api/payment-requests/{"{ref}"}/pay/</code> (customer) · receipt <code>GET /api/transactions/{"{ref}"}/</code>. Type <code>merchant_payment</code>, KES. Seed: <code>python manage.py seed_merchant_demo</code>.
        </p>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Link href="/merchant"><Button variant="secondary">Merchant dashboard</Button></Link>
        <Link href="/requests"><Button variant="secondary">Payment requests</Button></Link>
        <Link href="/stellar"><Button variant="secondary">Stellar demo</Button></Link>
      </div>
    </div>
  );
}

export default function MerchantPaymentPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Loading merchant payment…</p>}>
      <MerchantPaymentInner />
    </Suspense>
  );
}
