"use client";

import { useState } from "react";
import { Building2, Upload, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { BusinessProfile } from "./types";

const INITIAL: BusinessProfile = {
  name: "BarberX Indonesia",
  tagline: "Premium Barbershop & Grooming",
  address: "Jl. Sudirman No. 123, Jakarta Selatan",
  phone: "+62 812 3456 7890",
  email: "info@barberx.id",
  npwp: "12.345.678.9-012.000",
  website: "https://barberx.id",
};

function Field({ label, value, onChange, placeholder, type = "text" }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-[11px]">{label}</Label>
      <Input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="h-10" />
    </div>
  );
}

export function BusinessProfileTab() {
  const [form, setForm] = useState<BusinessProfile>(INITIAL);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);

  const set = <K extends keyof BusinessProfile>(key: K, val: BusinessProfile[K]) =>
    setForm((p) => ({ ...p, [key]: val }));

  const handleFile = (type: "logo" | "banner", file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      if (type === "logo") setLogoPreview(e.target?.result as string);
      else setBannerPreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-5">
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Branding Bisnis</h3>
        <div className="flex flex-col sm:flex-row gap-4">
          <UploadBox label="Logo Bisnis" preview={logoPreview} type="logo" onFile={handleFile} onClear={() => setLogoPreview(null)} size="square" />
          <UploadBox label="Banner / Cover" preview={bannerPreview} type="banner" onFile={handleFile} onClear={() => setBannerPreview(null)} size="wide" />
        </div>
      </section>
      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <Building2 className="h-4 w-4 text-violet-500" /> Informasi Bisnis
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Nama Bisnis" value={form.name} onChange={(v) => set("name", v)} placeholder="Nama bisnis Anda" />
          <Field label="Tagline" value={form.tagline} onChange={(v) => set("tagline", v)} placeholder="Slogan bisnis" />
          <Field label="No. Telepon" value={form.phone} onChange={(v) => set("phone", v)} placeholder="+62 812 ..." type="tel" />
          <Field label="Email" value={form.email} onChange={(v) => set("email", v)} placeholder="email@bisnis.com" type="email" />
          <Field label="NPWP" value={form.npwp} onChange={(v) => set("npwp", v)} placeholder="00.000.000.0-000.000" />
          <Field label="Website" value={form.website} onChange={(v) => set("website", v)} placeholder="https://..." />
        </div>
        <div className="space-y-1.5">
          <Label className="text-[11px]">Alamat Pusat</Label>
          <textarea
            value={form.address}
            onChange={(e) => set("address", e.target.value)}
            rows={2}
            placeholder="Alamat lengkap pusat bisnis"
            className="glass-input flex w-full rounded-xl px-4 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-500 dark:text-white dark:placeholder:text-slate-400"
          />
        </div>
      </section>
    </div>
  );
}

function UploadBox({ label, preview, type, onFile, onClear, size }: {
  label: string; preview: string | null; type: "logo" | "banner"; onFile: (t: "logo" | "banner", f: File | null) => void; onClear: () => void; size: "square" | "wide";
}) {
  return (
    <div className="space-y-2">
      <Label className="text-[11px]">{label}</Label>
      <label className={`group relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-white/20 bg-white/5 transition-colors hover:border-cyan-400/50 hover:bg-white/10 dark:bg-black/20 ${size === "square" ? "h-24 w-24 sm:h-32 sm:w-32" : "h-24 w-full sm:h-32"}`}>
        {preview ? (
          <>
            <img src={preview} alt={label} className={`h-full w-full rounded-xl ${size === "square" ? "object-contain" : "object-cover"}`} />
            <button type="button" onClick={(e) => { e.preventDefault(); onClear(); }} className="absolute -right-1 -top-1 z-10 grid h-5 w-5 place-items-center rounded-full bg-red-500 text-white shadow-md opacity-0 group-hover:opacity-100 transition-opacity"><X className="h-3 w-3" /></button>
          </>
        ) : (
          <>
            <Upload className="h-6 w-6 text-slate-400 transition-colors group-hover:text-cyan-400" />
            <span className="mt-1 text-[10px] text-slate-500">Unggah</span>
          </>
        )}
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(type, e.target.files?.[0] ?? null)} />
      </label>
    </div>
  );
}
