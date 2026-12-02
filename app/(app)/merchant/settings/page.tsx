"use client";

import { useEffect, useState } from "react";
import { Building2 } from "lucide-react";
import { wallet } from "@/lib/api";
import { Card } from "@/components/ui/Card";

export default function MerchantSettingsPage() {
  const [profile, setProfile] = useState({ name: "", description: "", email: "", phone: "" });
  const [error, setError] = useState("");

  useEffect(() => {
    wallet.overview().then((w) => setProfile({
      name: w.display_name || w.business_name || "",
      description: w.description || "",
      email: w.email || "",
      phone: w.phone || "",
    })).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Unable to load business information."));
  }, []);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#1D7654]">Merchant account</p>
        <h1 className="mt-1 text-2xl font-bold text-[#202823] sm:text-3xl">Business settings</h1>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <Card>
        <div className="space-y-5">
          <div className="grid h-16 w-16 place-items-center rounded-2xl bg-[#E8F3EC] text-[#124B38]"><Building2 className="h-7 w-7" /></div>
          <Field label="Business name" value={profile.name} />
          <Field label="Business description" value={profile.description} textarea />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Contact email" type="email" value={profile.email} />
            <Field label="Contact phone" type="tel" value={profile.phone} />
          </div>
          <p className="rounded-xl bg-[#F5F7F5] px-4 py-3 text-sm leading-5 text-[#758078]">Business profile editing, logos and payment destination details need a dedicated backend update endpoint. This page currently displays available account information only.</p>
        </div>
      </Card>
    </div>
  );
}

function Field({ label, value, type = "text", textarea = false }: { label: string; value: string; type?: string; textarea?: boolean }) {
  const classes = "mt-2 w-full rounded-xl border border-[#C7D5CB] px-4 text-sm outline-none transition focus:border-[#1D7654] focus:ring-3 focus:ring-[#E8F3EC]";
  return (
    <label className="block text-sm font-semibold text-[#202823]">
      {label}
      {textarea ? <textarea value={value} readOnly className={`${classes} min-h-24 bg-[#F5F7F5] py-3 text-[#758078]`} /> : <input type={type} value={value} readOnly className={`${classes} h-12 bg-[#F5F7F5] text-[#758078]`} />}
    </label>
  );
}
