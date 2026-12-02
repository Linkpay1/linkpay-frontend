"use client";

import { useEffect, useMemo, useState } from "react";
import { Users } from "lucide-react";
import { transactions, wallet } from "@/lib/api";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";

export default function MerchantCustomersPage() {
  const [items, setItems] = useState<any[]>([]);
  const [me, setMe] = useState("");

  useEffect(() => {
    Promise.all([wallet.overview(), transactions.list()]).then(([w, txs]) => {
      setMe(w.username || "");
      setItems(txs || []);
    }).catch(() => {});
  }, []);

  const customers = useMemo(() => {
    const map = new Map<string, any>();
    items.filter((tx) => tx.recipient_username === me && tx.status === "completed").forEach((tx) => {
      const key = tx.sender_username || tx.sender_name || "Unknown";
      const current = map.get(key) || { username: tx.sender_username, name: tx.sender_name || tx.sender_username, total: 0, count: 0 };
      current.total += Number(tx.amount || 0);
      current.count += 1;
      map.set(key, current);
    });
    return Array.from(map.values());
  }, [items, me]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#1D7654]">Business</p>
        <h1 className="mt-1 text-2xl font-bold text-[#202823] sm:text-3xl">Customers</h1>
      </div>
      {customers.length === 0 ? (
        <Card className="py-12 text-center">
          <Users className="mx-auto h-8 w-8 text-[#A4B1A7]" />
          <p className="mt-3 font-semibold text-[#202823]">No customer payments yet</p>
          <p className="mt-1 text-sm text-[#758078]">Completed payments received by this merchant will appear here.</p>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {customers.map((customer) => (
            <Card key={customer.username} className="p-4">
              <div className="flex items-center gap-3">
                <Avatar name={customer.name} size="md" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#202823]">{customer.name}</p>
                  <p className="truncate text-xs text-[#758078]">@{customer.username}</p>
                </div>
              </div>
              <div className="mt-5 grid grid-cols-2 border-t border-[#E7ECE8] pt-4">
                <div><p className="text-xs text-[#758078]">Payments</p><p className="mt-1 font-bold text-[#202823]">{customer.count}</p></div>
                <div><p className="text-xs text-[#758078]">Total</p><p className="mt-1 font-bold text-[#202823]">{customer.total.toLocaleString()}</p></div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
