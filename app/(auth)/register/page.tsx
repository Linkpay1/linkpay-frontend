"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { auth, setTokens } from "@/lib/api";
import { FormField, PasswordInput, PasswordStrength } from "@/components/ui/FormField";
import { PRIMARY_FIAT } from "@/lib/assets";

const ACCOUNT_TYPES = [
  { value: "individual", label: "Individual", desc: "Pay and receive" },
  { value: "merchant", label: "Merchant", desc: "Accept payments" },
  { value: "freelancer", label: "Freelancer", desc: "Request payment" },
  { value: "service_provider", label: "Service provider", desc: "Get paid for work" },
  { value: "supplier", label: "Supplier", desc: "Manage B2B payments" },
];

const inputCls = "mt-1 w-full rounded-xl border border-border-strong bg-white px-4 py-3 outline-none transition focus:border-info focus:ring-2 focus:ring-info-soft";

function Logo() {
  return <Link href="/" className="inline-flex items-center gap-2"><span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-charcoal-900 text-sm font-extrabold text-gold-400">LP</span><span className="text-xl font-bold text-charcoal-900">LinkPay</span></Link>;
}

function Feature({ mark, title, text }: { mark: string; title: string; text: string }) {
  return <li className="flex items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-sm text-gold-300">{mark}</span><span><strong className="block text-sm text-white">{title}</strong><span className="mt-0.5 block text-xs text-blue-100/60">{text}</span></span></li>;
}

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ username: "", email: "", phone: "", password: "", account_type: "individual", business_name: "" });
  const [confirmPassword, setConfirmPassword] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (form.password.length < 8) return setError("Password must be at least 8 characters.");
    if (form.password !== confirmPassword) return setError("Passwords do not match.");
    if (!termsAccepted) return setError("Please accept the terms to continue.");
    setLoading(true);
    try {
      const response = await auth.register({ username: form.username.trim(), email: form.email.trim(), phone: form.phone.trim(), password: form.password, account_type: form.account_type, business_name: form.business_name.trim() });
      setTokens(response.access, response.refresh);
      if (response.user?.username) localStorage.setItem("me_username", response.user.username);
      localStorage.setItem("me_account_type", form.account_type);
      router.push("/dashboard");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const isBusiness = form.account_type !== "individual";

  return <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[28px] border border-border bg-white shadow-xl shadow-charcoal-900/10 lg:grid-cols-[.82fr_1.18fr]"><aside className="relative hidden overflow-hidden bg-gradient-to-br from-charcoal-950 via-charcoal-900 to-charcoal-700 p-10 text-white lg:flex lg:min-h-[700px] lg:flex-col lg:justify-between"><div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-info/25 blur-3xl" aria-hidden="true" /><div className="relative"><div className="flex items-center gap-2"><span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-sm font-extrabold text-gold-300">LP</span><span className="text-xl font-bold">LinkPay</span></div><p className="mt-20 text-[10px] font-bold uppercase tracking-[0.2em] text-gold-300">Get started</p><h1 className="mt-4 max-w-sm text-4xl font-bold leading-[1.02] tracking-[-0.06em]">A clearer way to move money.</h1><p className="mt-5 max-w-xs text-sm leading-6 text-blue-100/65">Set up your LinkPay identity and start with the flow that fits you.</p><ul className="mt-10 space-y-5"><Feature mark="↔" title="Send and receive" text="For people and businesses." /><Feature mark="⌁" title="Request payment" text="Keep purpose and reference together." /><Feature mark="✓" title="Track the trail" text="See status and history in one place." /></ul></div><div className="relative rounded-2xl border border-white/10 bg-white/[0.08] p-4"><p className="text-sm font-bold">{PRIMARY_FIAT.code} first</p><p className="mt-1 text-xs leading-5 text-blue-100/60">Testnet and simulated balances only.</p></div></aside><section className="p-6 sm:p-10 lg:p-12"><div className="flex items-center justify-between gap-3"><div className="lg:hidden"><Logo /></div><span className="ml-auto rounded-full bg-gold-100 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-gold-700">Create account</span></div><div className="mx-auto mt-8 max-w-xl lg:mt-12"><div className="flex items-end justify-between gap-4"><div><h2 className="text-3xl font-bold tracking-[-0.05em] text-charcoal-900">Start with LinkPay.</h2><p className="mt-2 text-sm text-slate-500">A few details, then your wallet is ready.</p></div><span className="hidden text-xs font-semibold text-slate-400 sm:block">Step 1 of 1</span></div><form onSubmit={submit} className="mt-7 space-y-5" noValidate><div className="grid gap-5 sm:grid-cols-2"><FormField label="Full name" required><input type="text" autoComplete="name" className={inputCls} value={form.username} onChange={(event) => set("username", event.target.value)} placeholder="Jane Wanjiku" required /></FormField><FormField label="Email" required><input type="email" autoComplete="email" className={inputCls} value={form.email} onChange={(event) => set("email", event.target.value)} placeholder="you@example.com" required /></FormField></div><FormField label={`Phone (${PRIMARY_FIAT.country})`} helper="Optional"><input type="tel" autoComplete="tel" className={inputCls} value={form.phone} onChange={(event) => set("phone", event.target.value)} placeholder="+254 700 000000" /></FormField><div className="grid gap-5 sm:grid-cols-2"><FormField label="Password" required><PasswordInput value={form.password} onChange={(event) => set("password", event.target.value)} showPassword={showPassword} setShowPassword={setShowPassword} /><PasswordStrength password={form.password} /></FormField><FormField label="Confirm password" required error={confirmPassword && form.password !== confirmPassword ? "Passwords do not match" : undefined}><PasswordInput value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} showPassword={showPassword} setShowPassword={setShowPassword} /></FormField></div><FormField label="I am joining as" required><select className={inputCls} value={form.account_type} onChange={(event) => set("account_type", event.target.value)}>{ACCOUNT_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label} · {type.desc}</option>)}</select></FormField>{isBusiness && <FormField label="Business name" helper="Optional"><input type="text" className={inputCls} value={form.business_name} onChange={(event) => set("business_name", event.target.value)} placeholder="Your business name" /></FormField>}<label className="flex items-start gap-2.5 text-xs leading-5 text-slate-500"><input type="checkbox" checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} className="mt-0.5 h-4 w-4 rounded border-border-strong text-info focus:ring-info-soft" required /><span>I accept the <Link href="/security" className="font-bold text-info hover:underline">terms and privacy</Link>. Funds are simulated or Testnet only.</span></label>{error && <p role="alert" className="flex items-start gap-2 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger"><span aria-hidden="true">!</span>{error}</p>}<button type="submit" disabled={loading} className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-charcoal-800 px-4 py-3 text-sm font-bold text-white transition hover:bg-charcoal-700 hover:shadow-lg disabled:cursor-wait disabled:opacity-60">{loading ? "Creating account…" : "Create account"}</button></form><div className="mt-7 border-t border-border pt-6 text-center text-sm text-slate-500">Already have an account? <Link href="/login" className="font-bold text-info hover:underline">Sign in</Link></div></div></section></div>;
}
