"use client";

import { useEffect, useState } from "react";
import { Building2, Save } from "lucide-react";
import { wallet } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export default function MerchantSettingsPage() {
  const [profile, setProfile] = useState({ name: "", description: "", email: "", phone: "" });
  const [notice, setNotice] = useState("");

  useEffect(() => {
    wallet.overview().then((w) => setProfile({
      name: w.display_name || w.business_name || "",
      description: w.description || "",
      email: w.email || "",
      phone: w.phone || "",
    })).catch(() => {});
  }, []);

  function update(field: keyof typeof profile, value: string) {
    setProfile((current) => ({ ...current, [field]: value }));
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#1D7654]">Merchant account</p>
        <h1 className="mt-1 text-2xl font-bold text-[#202823] sm:text-3xl">Business settings</h1>
      </div>
      <Card>
        <form onSubmit={(event) => { event.preventDefault(); setNotice("Changes are kept as a local preview only. A business profile update endpoint is required."); }} className="space-y-5">
          <div className="grid h-16 w-16 place-items-center rounded-2xl bg-[#E8F3EC] text-[#124B38]"><Building2 className="h-7 w-7" /></div>
          <Field label="Business name" value={profile.name} onChange={(v) => update("name", v)} />
          <Field label="Business description" value={profile.description} onChange={(v) => update("description", v)} textarea />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Contact email" type="email" value={profile.email} onChange={(v) => update("email", v)} />
            <Field label="Contact phone" type="tel" value={profile.phone} onChange={(v) => update("phone", v)} />
          </div>
          {notice && <p role="status" className="rounded-xl bg-[#F5F7F5] px-4 py-3 text-sm text-[#758078]">{notice}</p>}
          <Button type="submit" variant="primary"><Save className="h-4 w-4" />Save preview</Button>
        </form>
      </Card>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", textarea = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; textarea?: boolean }) {
  const classes = "mt-2 w-full rounded-xl border border-[#C7D5CB] px-4 text-sm outline-none transition focus:border-[#1D7654] focus:ring-3 focus:ring-[#E8F3EC]";
  return (
    <label className="block text-sm font-semibold text-[#202823]">
      {label}
      {textarea ? <textarea value={value} onChange={(event) => onChange(event.target.value)} className={`${classes} min-h-24 py-3`} /> : <input type={type} value={value} onChange={(event) => onChange(event.target.value)} className={`${classes} h-12`} />}
    </label>
  );
}
