"use client";

import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import BrandingFields, { type SponsorDraft } from "./BrandingFields";
import { clientSiteUrl } from "@/lib/site-client";

const DURATIONS = [10, 30, 60, 90, 120, 180, 240];

function CopyRow({ label, url, warn }: { label: string; url: string; warn?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className={`border-4 p-3 ${warn ? "border-[var(--color-hot)]" : "border-white"} bg-black`}>
      <div className="pixel text-[10px] text-[var(--color-neon)]">{label}</div>
      <div className="mt-2 flex items-center gap-2">
        <a href={url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-xl text-[var(--color-cyan)] underline">
          {url}
        </a>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="pixel shrink-0 border-2 border-white px-2 py-1.5 text-[9px] hover:bg-white hover:text-black"
        >
          {copied ? "COPIED" : "COPY"}
        </button>
      </div>
      {warn && <p className="mt-2 text-xl text-[var(--color-hot)]">⚠ Save this, it&apos;s your only admin access.</p>}
    </div>
  );
}

export default function CreateRace() {
  const [name, setName] = useState("");
  const [when, setWhen] = useState<"now" | "later">("now");
  const [at, setAt] = useState("");
  const [duration, setDuration] = useState(90);
  const [banner, setBanner] = useState("");
  const [sponsors, setSponsors] = useState<SponsorDraft[]>([]);
  const [branding, setBranding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ slug: string; adminKey: string; name: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const start = when === "now" ? "now" : at ? new Date(at).toISOString() : "";
      if (!start) throw new Error("Pick a start date and time");
      const res = await fetch("/api/races", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, start, duration, title_banner: banner, sponsors: sponsors.filter((s) => s.name.trim()) }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setCreated(json);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (created) {
    const origin = clientSiteUrl();
    const join = `${origin}/r/${created.slug}`;
    return (
      <div className="pixel-box bg-[var(--color-tarmac)] p-4 sm:p-6">
        <h3 className="pixel glow-neon text-lg">RACE CREATED!</h3>
        <p className="mt-1 text-2xl text-white/80">{created.name}</p>
        <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
          <div className="shrink-0 bg-white p-2">
            <QRCodeSVG value={join} size={140} level="M" />
          </div>
          <div className="w-full space-y-2">
            <CopyRow label="JOIN LINK · SHARE WITH RACERS" url={join} />
            <CopyRow label="PROJECTOR · BIG SCREEN" url={`${join}/live`} />
          </div>
        </div>
        <div className="mt-2">
          <CopyRow label="ORGANISER · RACE CONTROL" url={`${join}/admin?key=${created.adminKey}`} warn />
        </div>
        <a href={join} className="btn-arcade mt-5 block px-4 py-4 text-center text-sm">GO TO THE GRID ►</a>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="pixel-box space-y-4 bg-[var(--color-tarmac)] p-4 sm:p-6">
      <label className="block">
        <span className="pixel text-[10px] text-white/70">RACE NAME</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          placeholder="Friday Hack Night GP"
          className="mt-2 w-full border-4 border-white bg-black px-3 py-2 text-3xl text-[var(--color-cyan)] outline-none placeholder:text-white/30 focus:border-[var(--color-neon)]"
        />
      </label>

      <div>
        <span className="pixel text-[10px] text-white/70">LIGHTS OUT</span>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(["now", "later"] as const).map((w) => (
            <button
              type="button"
              key={w}
              onClick={() => setWhen(w)}
              className={`pixel border-4 py-2.5 text-[10px] ${when === w ? "border-[var(--color-neon)] bg-[var(--color-neon)] text-black" : "border-white/40 text-white/70"}`}
            >
              {w === "now" ? "RIGHT NOW" : "PICK A TIME"}
            </button>
          ))}
        </div>
        {when === "later" && (
          <input
            type="datetime-local"
            value={at}
            onChange={(e) => setAt(e.target.value)}
            className="mt-2 w-full border-4 border-white bg-black px-3 py-2 text-2xl text-white [color-scheme:dark]"
          />
        )}
      </div>

      <div>
        <span className="pixel text-[10px] text-white/70">RACE LENGTH · {duration} MIN = {duration} LAPS</span>
        <div className="mt-2 grid grid-cols-4 gap-1.5 sm:grid-cols-7">
          {DURATIONS.map((d) => (
            <button
              type="button"
              key={d}
              onClick={() => setDuration(d)}
              className={`border-4 py-1.5 text-2xl ${duration === d ? "border-[var(--color-neon)] bg-[var(--color-neon)] text-black" : "border-white/30 text-white/80"}`}
            >
              {d < 60 ? `${d}m` : `${d / 60}h`}
            </button>
          ))}
        </div>
      </div>

      {branding ? (
        <div className="border-t-4 border-dashed border-white/20 pt-4">
          <BrandingFields
            banner={banner}
            setBanner={setBanner}
            sponsors={sponsors}
            setSponsors={setSponsors}
            bannerPlaceholder={name || "Friday Hack Night GP"}
          />
        </div>
      ) : (
        <button type="button" onClick={() => setBranding(true)} className="pixel w-full border-4 border-white/40 py-2.5 text-[10px] text-white/80 hover:border-white">
          + TRACKSIDE BRANDING (BANNER, SPONSORS)
        </button>
      )}

      <button disabled={busy} className="btn-arcade w-full px-4 py-4 text-sm sm:text-base">
        {busy ? "BUILDING THE TRACK…" : "START A RACE ►"}
      </button>
      {error && <p className="text-center text-2xl text-[var(--color-hot)]">{error}</p>}
    </form>
  );
}
