"use client";

import { useState } from "react";
import Link from "next/link";
import { FormField } from "@/components/ui/FormField";

const inputCls = "mt-1 w-full rounded-xl border border-border-strong bg-white px-4 py-3 outline-none transition focus:border-info focus:ring-2 focus:ring-info-soft";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState("");

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setNotice("Password reset delivery is awaiting the backend reset endpoint. No email was sent.");
  }

  return <div className="mx-auto max-w-md animate-fade-in-up"><div className="rounded-[28px] border border-border bg-white p-6 shadow-xl shadow-charcoal-900/10 sm:p-10"><Link href="/" className="inline-flex items-center gap-2"><span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-charcoal-900 text-sm font-extrabold text-gold-400">LP</span><span className="text-xl font-bold text-charcoal-900">LinkPay</span></Link><div className="mt-12"><span className="rounded-full bg-info-soft px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-info">Account recovery</span><h1 className="mt-5 text-3xl font-bold tracking-[-0.05em] text-charcoal-900">Reset your password.</h1><p className="mt-2 text-sm leading-6 text-slate-500">Enter the email attached to your LinkPay account.</p><form onSubmit={submit} className="mt-7 space-y-5"><FormField label="Email" required><input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className={inputCls} /></FormField>{notice && <p role="status" className="rounded-xl border border-info/20 bg-info-soft px-4 py-3 text-sm leading-5 text-info">{notice}</p>}<button type="submit" className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-charcoal-800 px-4 py-3 text-sm font-bold text-white transition hover:bg-charcoal-700">Request reset link</button></form><Link href="/login" className="mt-7 inline-flex text-sm font-bold text-info hover:underline">← Back to sign in</Link></div></div></div>;
}
