"use client";

import { useEffect, useMemo, useState } from "react";
import { BarChart3 } from "lucide-react";
import { transactions, wallet } from "@/lib/api";
import { Card } from "@/components/ui/Card";

export default function MerchantAnalyticsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [me, setMe] = useState("");
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    Promise.all([wallet.overview(), transactions.list()])
      .then(([w, txs]) => { setMe(w.username || ""); setItems(txs || []); setDemo(!txs?.length); })
      .catch(() => setDemo(true));
  }, []);

  const sales = useMemo(() => items.filter((tx) => tx.recipient_username === me && tx.status === "completed"), [items, me]);
  const values = sales.length ? Array.from({ length: 7 }, (_, i) => sales.filter((tx) => new Date(tx.created_at).getDay() === i).reduce((sum, tx) => sum + Number(tx.amount || 0), 0)) : [0, 0, 0, 0, 0, 0, 0];
  const max = Math.max(...values, 1);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#1D7654]">Performance</p>
        <h1 className="mt-1 text-2xl font-bold text-[#202823] sm:text-3xl">Analytics</h1>
      </div>
      {demo && <p className="rounded-xl border border-[#E4D7AF] bg-[#FCF8EE] px-4 py-3 text-sm text-[#745926]">No live analytics endpoint or transaction sample is available. The chart below does not represent real business performance.</p>}
      <Card>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[#758078]">Weekly sales</p>
            <h2 className="mt-1 text-lg font-bold text-[#202823]">{sales.reduce((sum, tx) => sum + Number(tx.amount || 0), 0).toLocaleString()} KES</h2>
          </div>
          <BarChart3 className="h-5 w-5 text-[#1D7654]" />
        </div>
        <div className="mt-8 flex h-52 items-end gap-2 sm:gap-4">
          {values.map((value, index) => (
            <div key={index} className="flex h-full flex-1 flex-col justify-end gap-2 text-center">
              <div className="rounded-t-lg bg-[#1D7654] transition-all" style={{ height: `${Math.max((value / max) * 82, 4)}%` }} />
              <span className="text-[10px] text-[#758078]">{["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][index]}</span>
            </div>
          ))}
        </div>
      </Card>
      <p className="text-xs leading-5 text-[#758078]">Daily, weekly and monthly trend endpoints are not yet exposed by the backend. This view currently derives the available transaction data only.</p>
    </div>
  );
}
