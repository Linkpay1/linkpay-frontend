"use client";

import type { StellarTransaction } from "@/lib/api";
import { StatusPill } from "@/components/stellar/StatusPill";
import { CopyButton } from "@/components/ui/CopyButton";
import { EmptyState } from "@/components/ui/EmptyState";

export function shortHash(hash: string, n = 8) {
  if (!hash) return "—";
  return hash.length <= n * 2 + 1 ? hash : `${hash.slice(0, n)}…${hash.slice(-n)}`;
}

export function shortAddress(addr: string, n = 4) {
  if (!addr) return "—";
  return addr.length <= n * 2 + 1 ? addr : `${addr.slice(0, n)}…${addr.slice(-n)}`;
}

export function fmtAmount(amount: string) {
  const num = Number(amount);
  if (Number.isNaN(num)) return amount;
  return num.toLocaleString(undefined, { maximumFractionDigits: 7 });
}

export function fmtDate(iso: string | null) {
  if (!iso) return { date: "—", time: "" };
  const d = new Date(iso);
  return { date: d.toLocaleDateString(), time: d.toLocaleTimeString() };
}

export function relativeTime(iso: string | null) {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const sec = Math.round(diff / 1000);
  if (sec < 60) return `${Math.max(sec, 0)}s ago`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.round(hr / 24);
  if (day < 30) return `${day}d ago`;
  return new Date(iso).toLocaleDateString();
}

function AssetChip({ code }: { code: string }) {
  return (
    <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-inset ring-slate-200">
      {code}
    </span>
  );
}

function Party({ label, address, align = "left" }: { label: string; address: string; align?: "left" | "right" }) {
  return (
    <div className={`min-w-0 ${align === "right" ? "text-right" : ""}`}>
      <p className="truncate text-sm font-medium text-charcoal-800" title={label}>{label || shortAddress(address)}</p>
      <p className={`flex items-center gap-1 font-mono text-[11px] text-slate-400 ${align === "right" ? "justify-end" : ""}`}>
        <span className="truncate" title={address}>{shortAddress(address, 4)}</span>
        {address && <CopyButton value={address} label="address" className="px-1" />}
      </p>
    </div>
  );
}

export function StellarTransactionList({ transactions }: { transactions: StellarTransaction[] }) {
  if (!transactions.length) {
    return (
      <div className="rounded-2xl border border-border bg-white shadow-sm">
        <EmptyState icon="⇄" title="No transactions yet" description="Once testnet payments are made they will appear here." />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Mobile cards */}
      <div className="space-y-3 sm:hidden">
        {transactions.map((t) => {
          const { date, time } = fmtDate(t.submitted_at || t.created_at);
          return (
            <article key={t.id} className="rounded-2xl border border-border bg-white p-4 shadow-sm transition-shadow hover:shadow-md">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-slate-400">{t.internal_reference}</span>
                <StatusPill status={t.status} />
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <p className="text-lg font-bold tabular-nums text-charcoal-800">
                  {fmtAmount(t.amount)} <span className="text-xs font-semibold text-slate-500">{t.asset_code}</span>
                </p>
                <AssetChip code={t.asset_code} />
              </div>

              <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-surface-2 p-2.5">
                <Party label={t.source_label} address={t.source_account} />
                <span className="shrink-0 text-slate-400" aria-hidden="true">→</span>
                <Party label={t.destination_label} address={t.destination_account} align="right" />
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                <span>{date} · {time}</span>
              </div>

              {t.stellar_hash && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <span className="min-w-0 truncate font-mono text-[11px] text-slate-500" title={t.stellar_hash}>
                    {shortHash(t.stellar_hash)}
                  </span>
                  <div className="flex items-center gap-2">
                    <CopyButton value={t.stellar_hash} label="hash" />
                    <a
                      href={t.explorer_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md bg-info-soft px-2 py-0.5 text-[11px] font-semibold text-info hover:underline"
                    >
                      Explorer ↗
                    </a>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-2xl border border-border bg-white shadow-sm sm:block">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Amount</th>
                <th className="px-4 py-3 font-semibold">Asset</th>
                <th className="px-4 py-3 font-semibold">From → To</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Date / Time</th>
                <th className="px-4 py-3 font-semibold">Tx hash</th>
                <th className="px-4 py-3 text-right font-semibold">Evidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.map((t) => {
                const { date, time } = fmtDate(t.submitted_at || t.created_at);
                return (
                  <tr key={t.id} className="transition-colors hover:bg-surface-2">
                    <td className="px-4 py-3 font-semibold tabular-nums text-charcoal-800">{fmtAmount(t.amount)}</td>
                    <td className="px-4 py-3"><AssetChip code={t.asset_code} /></td>
                    <td className="max-w-[260px] px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Party label={t.source_label} address={t.source_account} />
                        <span className="shrink-0 text-slate-400" aria-hidden="true">→</span>
                        <Party label={t.destination_label} address={t.destination_account} align="right" />
                      </div>
                    </td>
                    <td className="px-4 py-3"><StatusPill status={t.status} /></td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                      <div>{date}</div>
                      <div className="text-slate-400">{time}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <span title={t.stellar_hash}>{shortHash(t.stellar_hash)}</span>
                        {t.stellar_hash && <CopyButton value={t.stellar_hash} label="hash" className="px-1" />}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {t.explorer_url ? (
                        <a
                          href={t.explorer_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-semibold text-info transition-colors hover:bg-info-soft hover:underline"
                        >
                          Explorer ↗
                        </a>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
