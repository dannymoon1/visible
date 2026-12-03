"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { LogOut } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { BrandHeader, BrandLoading, Panel } from "@/components/brand/BrandParts";
import { LegalLinks, ProfileSwitch, ThemeSwitch } from "@/components/ProfilePreferences";
import { pillButton } from "@/components/ui/AppParts";
import { normalizeContact } from "@/lib/campaignContact";

// Brand Settings (decided 2026-12-03): the business's details, then the same
// profile settings as the profile window: creator / brand switch, privacy and
// terms, Day / Dark theme. Business details are saved on the account
// (metadata: business_name, business_category, business_city,
// business_whatsapp), the fields the planned business onboarding asks for.

const CATEGORIES = [
  "Food and drinks",
  "Fashion and beauty",
  "Shop or supermarket",
  "Phones and electronics",
  "Health and pharmacy",
  "Education",
  "Events and entertainment",
  "Services",
  "Other",
];

type Form = { name: string; category: string; city: string; whatsapp: string };

function formFrom(user: User | null): Form {
  const m = user?.user_metadata ?? {};
  return {
    name: String(m.business_name ?? ""),
    category: String(m.business_category ?? ""),
    city: String(m.business_city ?? ""),
    whatsapp: String(m.business_whatsapp ?? ""),
  };
}

const inputClass =
  "h-11 w-full rounded-xl bg-page px-3.5 text-[0.95rem] text-ink ring-1 ring-line placeholder:text-muted focus-visible:ring-2 focus-visible:ring-ink focus-visible:outline-none";

export default function BrandSettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [form, setForm] = useState<Form>(formFrom(null));
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setForm(formFrom(data.user));
      setLoaded(true);
    });
  }, []);

  const set = (key: keyof Form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) {
      toast.error("Add your business name.");
      return;
    }
    let whatsapp = "";
    if (form.whatsapp.trim()) {
      const cleaned = normalizeContact("whatsapp", form.whatsapp);
      if (cleaned.error !== undefined) {
        toast.error(cleaned.error);
        return;
      }
      whatsapp = cleaned.value;
    }

    setSaving(true);
    const { data, error } = await supabase.auth.updateUser({
      data: {
        business_name: name.slice(0, 80),
        business_category: form.category,
        business_city: form.city.trim().slice(0, 60),
        business_whatsapp: whatsapp,
      },
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setUser(data.user);
    setForm(formFrom(data.user));
    toast.success("Business details saved");
  };

  const signOut = async () => {
    setSigningOut(true);
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  if (!loaded) return <BrandLoading />;

  return (
    <div className="max-w-2xl">
      <BrandHeader title="Settings" description="Your business details, profile and how the app looks." />

      <div className="space-y-6">
        <Panel title="Business details">
          <form onSubmit={save} className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-ink">Business name</span>
              <input className={inputClass} value={form.name} onChange={(e) => set("name")(e.target.value)} maxLength={80} placeholder="e.g. Adiaha's Kitchen" />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-ink">Category</span>
                <select className={inputClass} value={form.category} onChange={(e) => set("category")(e.target.value)}>
                  <option value="">Choose one</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-ink">City</span>
                <input className={inputClass} value={form.city} onChange={(e) => set("city")(e.target.value)} maxLength={60} placeholder="e.g. Uyo" />
              </label>
            </div>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-ink">WhatsApp number</span>
              <input
                className={inputClass}
                value={form.whatsapp}
                onChange={(e) => set("whatsapp")(e.target.value)}
                inputMode="tel"
                placeholder="0801 234 5678"
              />
            </label>
            <button type="submit" disabled={saving} className={pillButton("ink")}>
              {saving ? "Saving..." : "Save details"}
            </button>
          </form>
        </Panel>

        <Panel title="Profile">
          <ProfileSwitch user={user} />
        </Panel>

        <Panel title="Privacy and terms">
          <LegalLinks />
        </Panel>

        <Panel title="Theme">
          <ThemeSwitch />
        </Panel>

        <Panel title="Account">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 truncate text-sm text-muted">
              Signed in as <span className="text-ink">{user?.email}</span>
            </p>
            <button type="button" onClick={signOut} disabled={signingOut} className={pillButton("quiet", "text-error")}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {signingOut ? "Signing out..." : "Log out"}
            </button>
          </div>
        </Panel>
      </div>
    </div>
  );
}
