"use client";

import { useEffect, useMemo, useState } from "react";
import { BarChart3 } from "lucide-react";
import { transactions, wallet } from "@/lib/api";
import { Card } from "@/components/ui/Card";

type SalesTransaction = {
  recipient_username?: string;
  status: string;
  created_at: string;
  amount: string | number;
};

export default function MerchantAnalyticsPage() {
  const [items, setItems] = useState<SalesTransaction[]>([]);
  const [me, setMe] = useState("");
  const [currency, setCurrency] = useState("KES");
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([wallet.overview(), transactions.list()])
      .then(([w, txs]) => { setMe(w.username || ""); setCurrency(w.currency || "KES"); setItems(Array.isArray(txs) ? txs : []); })
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Analytics data is unavailable."));
  }, []);

  const sales = useMemo(() => items.filter((tx) => tx.recipient_username === me && tx.status === "completed"), [items, me]);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    const total = sales
      .filter((tx) => new Date(tx.created_at).toDateString() === date.toDateString())
      .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
    return { label: date.toLocaleDateString(undefined, { weekday: "short" }), total };
  });
  const values = days.map((day) => day.total);
  const weeklySales = values.reduce((sum, value) => sum + value, 0);
  const max = Math.max(...values, 1);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#1D7654]">Performance</p>
        <h1 className="mt-1 text-2xl font-bold text-[#202823] sm:text-3xl">Analytics</h1>
      </div>
      <p className="rounded-xl border border-[#DDE6DF] bg-[#F5F7F5] px-4 py-3 text-sm leading-5 text-[#526158]">This chart is derived from completed LinkPay demo transactions, not a dedicated analytics endpoint. It is not real-money settlement data.</p>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <Card>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[#758078]">Weekly sales</p>
            <h2 className="mt-1 text-lg font-bold text-[#202823]">{weeklySales.toLocaleString()} {currency}</h2>
          </div>
          <BarChart3 className="h-5 w-5 text-[#1D7654]" />
        </div>
        <div className="mt-8 flex h-52 items-end gap-2 sm:gap-4">
          {days.map((day) => (
            <div key={day.label} className="flex h-full flex-1 flex-col justify-end gap-2 text-center">
              <div className="rounded-t-lg bg-[#1D7654] transition-all" style={{ height: day.total > 0 ? `${Math.max((day.total / max) * 82, 4)}%` : "0%" }} />
              <span className="text-[10px] text-[#758078]">{day.label}</span>
            </div>
          ))}
        </div>
        {weeklySales === 0 && <p className="mt-4 text-center text-sm text-[#758078]">No completed sales in the last seven days.</p>}
      </Card>
      <p className="text-xs leading-5 text-[#758078]">Daily, weekly and monthly analytics endpoints are not yet exposed by the backend.</p>
    </div>
  );
}
