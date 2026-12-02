"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Send, Users } from "lucide-react";
import { users } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";

export default function BeneficiariesPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (query.trim().length < 2) { setResults([]); return; }
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try { const response = await users.lookup(query.trim()); setResults(response.results || response || []); }
      catch { setResults([]); }
      finally { setLoading(false); }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#1D7654]">Saved people</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#202823] sm:text-3xl">Beneficiaries</h1>
        <p className="mt-2 text-sm text-[#758078]">Find registered LinkPay participants before making a transfer.</p>
      </div>

      <Card>
        <label className="relative block">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#758078]" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search username, name, phone or LinkPay ID" className="h-12 w-full rounded-xl border border-[#C7D5CB] bg-white pl-11 pr-4 text-sm outline-none transition focus:border-[#1D7654] focus:ring-3 focus:ring-[#E8F3EC]" />
        </label>
      </Card>

      {loading && <p className="text-sm text-[#758078]">Searching…</p>}
      {!loading && query.length >= 2 && results.length === 0 && (
        <Card className="py-10 text-center">
          <Users className="mx-auto h-8 w-8 text-[#A4B1A7]" />
          <p className="mt-3 font-semibold text-[#202823]">No participants found</p>
          <p className="mt-1 text-sm text-[#758078]">Try another username or LinkPay identifier.</p>
        </Card>
      )}
      {results.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {results.map((person) => (
            <Card key={person.id || person.username} className="flex items-center gap-3 p-4">
              <Avatar name={person.display_name || person.username} size="md" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[#202823]">{person.display_name || person.username}</p>
                <p className="truncate text-xs text-[#758078]">@{person.username} · {person.account_type || "Participant"}</p>
              </div>
              <Link href={`/send?to=${encodeURIComponent(person.username)}`} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#124B38] text-white hover:bg-[#1D7654]" aria-label={`Send to ${person.username}`}>
                <Send className="h-4 w-4" />
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
