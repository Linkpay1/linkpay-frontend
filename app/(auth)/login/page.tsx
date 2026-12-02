"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { auth, setTokens } from "@/lib/api";
import { FormField, PasswordInput } from "@/components/ui/FormField";

const inputCls = "mt-1 w-full rounded-xl border border-border-strong bg-white px-4 py-3 outline-none transition focus:border-info focus:ring-2 focus:ring-info-soft";

function Logo() {
  return <Link href="/" className="inline-flex items-center gap-2"><span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-charcoal-900 text-sm font-extrabold text-gold-400">LP</span><span className="text-xl font-bold text-charcoal-900">LinkPay</span></Link>;
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await auth.login({ email: email.trim(), password });
      setTokens(response.access, response.refresh);
      if (response.user?.username) localStorage.setItem("me_username", response.user.username);
      if (response.user?.account_type) localStorage.setItem("me_account_type", response.user.account_type);
      router.push("/dashboard");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[28px] border border-border bg-white shadow-xl shadow-charcoal-900/10 lg:grid-cols-[.82fr_1.18fr]"><aside className="relative hidden overflow-hidden bg-gradient-to-br from-charcoal-950 via-charcoal-900 to-charcoal-700 p-10 text-white lg:flex lg:min-h-[620px] lg:flex-col lg:justify-between"><div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-info/25 blur-3xl" aria-hidden="true" /><div className="absolute -bottom-32 -left-20 h-72 w-72 rounded-full bg-gold-500/15 blur-3xl" aria-hidden="true" /><div className="relative"><div className="flex items-center gap-2"><span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-sm font-extrabold text-gold-300">LP</span><span className="text-xl font-bold">LinkPay</span></div><p className="mt-20 text-[10px] font-bold uppercase tracking-[0.2em] text-gold-300">Pay without limits</p><h1 className="mt-4 max-w-sm text-4xl font-bold leading-[1.02] tracking-[-0.06em]">Your payments, in one clear place.</h1><p className="mt-5 max-w-xs text-sm leading-6 text-blue-100/65">Send, receive, request, and follow every payment with less noise.</p></div><div className="relative rounded-2xl border border-white/10 bg-white/[0.08] p-4"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-300/15 text-emerald-300">✓</span><div><p className="text-sm font-bold">Testnet ready</p><p className="mt-1 text-xs text-blue-100/60">Balances are simulated. Stellar payments use Testnet.</p></div></div></div></aside><section className="p-6 sm:p-10 lg:p-12"><div className="flex items-center justify-between gap-3"><div className="lg:hidden"><Logo /></div><span className="ml-auto rounded-full bg-info-soft px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-info">Sign in</span></div><div className="mx-auto mt-10 max-w-md lg:mt-16"><h2 className="text-3xl font-bold tracking-[-0.05em] text-charcoal-900">Welcome back.</h2><p className="mt-2 text-sm text-slate-500">Enter your details to open your wallet.</p><form onSubmit={submit} className="mt-8 space-y-5" noValidate><FormField label="Email" required><input type="email" autoComplete="email" className={inputCls} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></FormField><FormField label="Password" required><PasswordInput value={password} onChange={(event) => setPassword(event.target.value)} showPassword={showPassword} setShowPassword={setShowPassword} /></FormField><div className="flex justify-end"><Link href="/forgot-password" className="text-xs font-semibold text-info hover:underline">Forgot password?</Link></div>{error && <p role="alert" className="flex items-start gap-2 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger"><span aria-hidden="true">!</span>{error}</p>}<button type="submit" disabled={loading} className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-charcoal-800 px-4 py-3 text-sm font-bold text-white transition hover:bg-charcoal-700 hover:shadow-lg disabled:cursor-wait disabled:opacity-60">{loading ? "Signing in…" : "Sign in"}</button></form><div className="mt-8 border-t border-border pt-6 text-center text-sm text-slate-500">New to LinkPay? <Link href="/register" className="font-bold text-info hover:underline">Create an account</Link></div><p className="mt-6 text-center text-[11px] leading-5 text-slate-400">Test environment · no real money is moved.</p></div></section></div>;
}
