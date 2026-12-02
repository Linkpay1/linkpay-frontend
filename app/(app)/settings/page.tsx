"use client";

import { useEffect, useState } from "react";
import { wallet } from "@/lib/api";
import { Card } from "@/components/ui/Card";

export default function SettingsPage() {
  const [profile, setProfile] = useState({ displayName: "", username: "", email: "", phone: "" });
  const [error, setError] = useState("");

  useEffect(() => {
    wallet.overview().then((w) => setProfile({
      displayName: w.display_name || "",
      username: w.username || "",
      email: w.email || "",
      phone: w.phone || "",
    })).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Unable to load account information."));
  }, []);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#1D7654]">Account</p>
        <h1 className="mt-1 text-2xl font-bold text-[#202823] sm:text-3xl">Account information</h1>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <Card>
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Display name" value={profile.displayName} />
            <Field label="Username" value={profile.username} />
            <Field label="Email" type="email" value={profile.email} />
            <Field label="Phone" type="tel" value={profile.phone} />
          </div>
          <p className="rounded-xl bg-[#F5F7F5] px-4 py-3 text-xs leading-5 text-[#758078]">
            Profile editing is not available yet because the backend does not expose an account-update endpoint.
          </p>
        </div>
      </Card>
    </div>
  );
}

function Field({ label, value, type = "text" }: { label: string; value: string; type?: string }) {
  return (
    <label className="block text-sm font-semibold text-[#202823]">
      {label}
      <input type={type} value={value} readOnly className="mt-2 h-12 w-full rounded-xl border border-[#C7D5CB] bg-[#F5F7F5] px-4 font-normal text-[#758078]" />
    </label>
  );
}
