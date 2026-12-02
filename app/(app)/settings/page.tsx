"use client";

import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { wallet } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export default function SettingsPage() {
  const [profile, setProfile] = useState({ displayName: "", username: "", email: "", phone: "" });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    wallet.overview().then((w) => setProfile({
      displayName: w.display_name || "",
      username: w.username || "",
      email: w.email || "",
      phone: w.phone || "",
    })).catch(() => {});
  }, []);

  function update(field: keyof typeof profile, value: string) {
    setProfile((current) => ({ ...current, [field]: value }));
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    setSaved(true);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#1D7654]">Account</p>
        <h1 className="mt-1 text-2xl font-bold text-[#202823] sm:text-3xl">Settings</h1>
      </div>
      <Card>
        <form onSubmit={save} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Display name" value={profile.displayName} onChange={(v) => update("displayName", v)} />
            <Field label="Username" value={profile.username} onChange={(v) => update("username", v)} />
            <Field label="Email" type="email" value={profile.email} onChange={(v) => update("email", v)} />
            <Field label="Phone" type="tel" value={profile.phone} onChange={(v) => update("phone", v)} />
          </div>
          <p className="rounded-xl bg-[#F5F7F5] px-4 py-3 text-xs leading-5 text-[#758078]">
            Profile editing requires a dedicated account-update endpoint. This form currently preserves the values shown by the API and does not claim to update the backend.
          </p>
          {saved && <p role="status" className="text-sm font-semibold text-[#1D7654]">Profile review saved for this session. Backend profile update is not yet available.</p>}
          <Button type="submit" variant="primary"><Save className="h-4 w-4" />Review changes</Button>
        </form>
      </Card>
    </div>
  );
}

function Field({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return (
    <label className="block text-sm font-semibold text-[#202823]">
      {label}
      <input type={type} value={value} onChange={(event) => onChange(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-[#C7D5CB] px-4 font-normal outline-none transition focus:border-[#1D7654] focus:ring-3 focus:ring-[#E8F3EC]" />
    </label>
  );
}
