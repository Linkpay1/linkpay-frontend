"use client";
import { useEffect, useState } from "react";
import { requests } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/LayoutUI";
import { Badge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/ui/PageHeader";
import { Check, Copy, Plus } from "lucide-react";
import { useRouter } from "next/navigation";

type PaymentRequest = {
  id: string | number;
  reference: string;
  description?: string;
  merchant_name?: string;
  merchant_username?: string;
  amount: number | string;
  currency?: string;
  status: string;
};

function errorMessage(cause: unknown) {
  return cause instanceof Error ? cause.message : "The request could not be completed.";
}

export default function RequestsPage() {
  const router = useRouter();
  const [items, setItems] = useState<PaymentRequest[]>([]);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [customer, setCustomer] = useState("");
  const [loading, setLoading] = useState(false);
  const [me, setMe] = useState("");
  const [createdReference, setCreatedReference] = useState("");
  const [copiedReference, setCopiedReference] = useState("");

  async function fetchItems(): Promise<PaymentRequest[]> {
    const response = await requests.list();
    return Array.isArray(response) ? response : [];
  }

  async function load() {
    try {
      setItems(await fetchItems());
      setMe(localStorage.getItem("me_username") || "");
    } catch (cause: unknown) { setError(errorMessage(cause)); }
  }
  useEffect(() => {
    if (!localStorage.getItem("access_token")) {
      router.replace("/login");
      return;
    }
    let active = true;
    fetchItems()
      .then((requestsList) => {
        if (!active) return;
        setItems(requestsList);
        setMe(localStorage.getItem("me_username") || "");
      })
      .catch((cause: unknown) => {
        if (active) setError(errorMessage(cause));
      });
    return () => { active = false; };
  }, [router]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (loading || Number(amount) <= 0) return;
    setLoading(true);
    try {
      const created = await requests.create({ amount, description, customer_username: customer || undefined });
      setCreatedReference(typeof created?.reference === "string" ? created.reference : "");
      setAmount(""); setDescription(""); setCustomer(""); setShowCreate(false);
      await load();
    } catch (cause: unknown) { setError(errorMessage(cause)); }
    finally { setLoading(false); }
  }

  async function pay(ref: string) {
    if (loading) return;
    setLoading(true);
    try {
      await requests.pay(ref);
      await load();
    } catch (cause: unknown) { setError(errorMessage(cause)); }
    finally { setLoading(false); }
  }

  async function copyReference(reference: string) {
    try {
      await navigator.clipboard.writeText(reference);
      setCopiedReference(reference);
      window.setTimeout(() => setCopiedReference(""), 1600);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Could not copy the payment reference.");
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Payment requests"
        description="Create requests and track their status. Every payment remains in the LinkPay demo environment."
        actions={<Button variant="primary" size="sm" onClick={() => setShowCreate(!showCreate)}><Plus className="h-4 w-4" />{showCreate ? "Close form" : "New request"}</Button>}
      />

      <div className="rounded-xl border border-[#DDE6DF] bg-[#F5F7F5] px-4 py-3 text-sm text-[#526158]">
        <span className="font-semibold text-[#202823]">Available:</span> create requests and track statuses.
        <span className="ml-1">Shareable invoice links, checkout QR codes and request cancellation need additional backend support.</span>
      </div>

      {createdReference && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#B8D5C2] bg-[#E8F3EC] px-4 py-3">
          <p className="text-sm text-[#124B38]"><span className="font-semibold">Request created.</span> Reference: <span className="font-mono">{createdReference}</span></p>
          <button type="button" onClick={() => copyReference(createdReference)} className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-[#B8D5C2] bg-white px-3 text-xs font-semibold text-[#124B38] hover:bg-[#F5F7F5]">
            {copiedReference === createdReference ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copiedReference === createdReference ? "Copied" : "Copy reference"}
          </button>
        </div>
      )}

      {error && (
        <p className="rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger flex items-center gap-2">
          <span>⚠</span> {error}
        </p>
      )}

      {showCreate && (
        <Card>
          <form onSubmit={create} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Amount (KES)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="mt-1 h-12 w-full rounded-xl border border-border-strong px-4 outline-none transition-all focus:border-info focus:ring-2 focus:ring-info-soft"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Description</label>
                <input
                  className="mt-1 h-12 w-full rounded-xl border border-border-strong px-4 outline-none transition-all focus:border-info focus:ring-2 focus:ring-info-soft"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Web design deposit"
                />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Customer username (optional)</label>
              <input
                className="mt-1 h-12 w-full rounded-xl border border-border-strong px-4 outline-none transition-all focus:border-info focus:ring-2 focus:ring-info-soft"
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
                placeholder="@johndoe"
              />
            </div>
            <div className="pt-2 flex gap-3">
              <Button type="submit" variant="primary" size="sm" disabled={loading || Number(amount) <= 0}>
                {loading ? "Creating…" : "Create request"}
              </Button>
              <button type="button" onClick={() => setShowCreate(false)} className="min-h-10 rounded-xl border border-border-strong px-4 py-2 text-sm font-medium text-charcoal-700 transition hover:bg-surface-2">
                Cancel
              </button>
            </div>
          </form>
        </Card>
      )}

      <div className="space-y-2">
        {items.length > 0 ? (
          items.map((r) => (
            <div key={r.id} className="rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-2 text-sm font-bold text-charcoal-600">
                    {r.reference?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-charcoal-900">{r.reference}</p>
                    <p className="text-xs text-muted">{r.description} · Merchant: {r.merchant_name}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-charcoal-900 tabular-nums">{r.amount} {r.currency}</p>
                  <Badge className="mt-1" variant={r.status === "pending" ? "warn" : r.status === "paid" || r.status === "completed" ? "success" : r.status === "failed" || r.status === "declined" ? "danger" : "neutral"}>{r.status}</Badge>
                </div>
              </div>
              {r.status === "pending" && r.merchant_username !== me && (
                <div className="mt-3 flex justify-end">
                  <Button variant="primary" size="sm" disabled={loading} onClick={() => pay(r.reference)}>
                    Pay request
                  </Button>
                </div>
              )}
            </div>
          ))
        ) : (
          <EmptyState
            title="No payment requests yet"
            description="Create a payment request to ask someone to pay you, or wait for others to send you requests."
            icon={<div className="text-3xl">📋</div>}
            action={
              <div className="flex justify-center w-full">
                <Button variant="ghost" size="sm" onClick={() => setShowCreate(true)}>
                  Create first request
                </Button>
              </div>
            }
          />
        )}
      </div>
    </div>
  );
}
