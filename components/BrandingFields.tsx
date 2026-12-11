"use client";

import { useState } from "react";

export interface SponsorDraft {
  name: string;
  logo_url: string | null;
}

const MAX = 6;

/** Banner text + up to 6 sponsors (name + optional uploaded logo). Used by the create form and race control. */
export default function BrandingFields({
  banner,
  setBanner,
  sponsors,
  setSponsors,
  bannerPlaceholder,
}: {
  banner: string;
  setBanner: (s: string) => void;
  sponsors: SponsorDraft[];
  setSponsors: (s: SponsorDraft[]) => void;
  bannerPlaceholder: string;
}) {
  const [uploading, setUploading] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const update = (i: number, patch: Partial<SponsorDraft>) => setSponsors(sponsors.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  async function upload(i: number, file: File) {
    setError(null);
    if (file.size > 300 * 1024) return setError("Logo must be 300 KB or less");
    setUploading(i);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/logo", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      update(i, { logo_url: json.url });
    } catch (e: any) {
      setError(e.message);
    } finally {
      setUploading(null);
    }
  }

  return (
    <div className="space-y-4">
      <label className="block">
        <span className="pixel text-[10px] text-white/70">BANNER TEXT · OPTIONAL</span>
        <input
          value={banner}
          onChange={(e) => setBanner(e.target.value)}
          maxLength={40}
          placeholder={bannerPlaceholder}
          className="mt-2 w-full border-4 border-white bg-black px-3 py-2 text-2xl text-[var(--color-neon)] uppercase outline-none placeholder:normal-case placeholder:text-white/30 focus:border-[var(--color-neon)]"
        />
        <span className="mt-1 block text-lg text-white/40">Shown on the start/finish gantry. Defaults to the race name.</span>
      </label>

      <div>
        <span className="pixel text-[10px] text-white/70">SPONSORS · {sponsors.length}/{MAX}</span>
        <div className="mt-2 space-y-2">
          {sponsors.map((s, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                value={s.name}
                onChange={(e) => update(i, { name: e.target.value })}
                maxLength={20}
                placeholder="Sponsor name"
                className="min-w-0 flex-1 border-4 border-white/60 bg-black px-2 py-1.5 text-2xl text-white outline-none focus:border-[var(--color-neon)]"
              />
              {s.logo_url ? (
                <button type="button" onClick={() => update(i, { logo_url: null })} title="Remove logo" className="h-11 w-14 shrink-0 border-4 border-white bg-white p-0.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.logo_url} alt="" className="h-full w-full object-contain" />
                </button>
              ) : (
                <label className="pixel shrink-0 cursor-pointer border-4 border-white/60 px-2 py-2.5 text-[9px] text-white/80 hover:border-white">
                  {uploading === i ? "…" : "LOGO"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && upload(i, e.target.files[0])}
                  />
                </label>
              )}
              <button
                type="button"
                onClick={() => setSponsors(sponsors.filter((_, j) => j !== i))}
                className="pixel shrink-0 border-4 border-[var(--color-hot)] px-2 py-2.5 text-[9px] text-[var(--color-hot)]"
                aria-label="Remove sponsor"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
        {sponsors.length < MAX && (
          <button
            type="button"
            onClick={() => setSponsors([...sponsors, { name: "", logo_url: null }])}
            className="pixel mt-2 w-full border-4 border-dashed border-white/50 py-2.5 text-[10px] text-white/70 hover:border-white hover:text-white"
          >
            + ADD SPONSOR
          </button>
        )}
        <span className="mt-1 block text-lg text-white/40">Trackside boards on the big screen. Logos: PNG, JPG or WebP, max 300 KB.</span>
        {error && <p className="mt-1 text-xl text-[var(--color-hot)]">{error}</p>}
      </div>
    </div>
  );
}
