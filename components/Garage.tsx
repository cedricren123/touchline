"use client";

import { useEffect, useRef, useState } from "react";
import type { Car } from "@/lib/race-types";
import { COLORS, DECOR, LIVERIES, MAX_DECOR, balance, type Item } from "@/lib/shop";
import { drawCarSprite, drawCrown, type Look } from "./carSprite";
import { getToken } from "./myCar";

export function CarPreview({ look, scale = 6 }: { look: Look; scale?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const lookRef = useRef(look);
  lookRef.current = look;
  useEffect(() => {
    const g = ref.current!.getContext("2d")!;
    let raf = 0;
    const draw = (now: number) => {
      g.clearRect(0, 0, 40, 26);
      g.save();
      g.translate(21, 16);
      drawCarSprite(g, lookRef.current, now);
      g.restore();
      if (lookRef.current.decor?.includes("crown")) drawCrown(g, 21, 3);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <canvas
      ref={ref}
      width={40}
      height={26}
      style={{ width: 40 * scale, height: 26 * scale }}
      className="[image-rendering:pixelated]"
    />
  );
}

export default function Garage({ car, onClose }: { car: Car; onClose: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [local, setLocal] = useState<Car>(car);
  const token = getToken();

  // Keep in sync with realtime updates (coins tick up as you push).
  useEffect(() => setLocal(car), [car]);

  const coins = balance(local);

  async function act(action: string, payload: Record<string, string>) {
    setBusy(payload.item ?? payload.color ?? action);
    setMsg(null);
    try {
      const res = await fetch("/api/garage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ carId: car.id, token, action, ...payload }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setLocal(json.car);
      if (action === "buy") setMsg("UNLOCKED!");
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setBusy(null);
    }
  }

  function Tile({ item, kind }: { item: Item; kind: "livery" | "decor" }) {
    const owned = item.price === 0 || local.owned.includes(item.id);
    const equipped = kind === "livery" ? local.livery === item.id : local.decor.includes(item.id);
    const afford = coins >= item.price;
    const preview: Look =
      kind === "livery"
        ? { color: local.color, livery: item.id, decor: [] }
        : { color: local.color, livery: local.livery, decor: [item.id] };
    return (
      <button
        disabled={!!busy || (!owned && !afford)}
        onClick={() => act(owned ? "equip" : "buy", { item: item.id })}
        className={`flex flex-col items-center border-4 p-2 text-center transition ${
          equipped
            ? "border-[var(--color-neon)] bg-[var(--color-neon)]/10"
            : owned
              ? "border-white/40 bg-black hover:border-white"
              : afford
                ? "border-[var(--color-lime)]/60 bg-black hover:border-[var(--color-lime)]"
                : "border-white/10 bg-black opacity-50"
        }`}
      >
        <CarPreview look={preview} scale={2.4} />
        <span className="pixel mt-1 text-[8px] leading-3">{item.name}</span>
        <span className="text-lg leading-5 text-white/60">
          {equipped ? "EQUIPPED" : owned ? (kind === "decor" ? "EQUIP" : "USE") : `🪙 ${item.price}`}
        </span>
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/90 p-3 sm:p-6" onClick={onClose}>
      <div
        className="pixel-box mx-auto max-w-2xl bg-[var(--color-tarmac)] p-4 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="pixel glow-neon text-xl sm:text-2xl">GARAGE</h2>
            <p className="text-xl text-white/60">{local.repo_full_name}</p>
          </div>
          <button onClick={onClose} className="pixel border-4 border-white px-3 py-2 text-xs hover:bg-white hover:text-black">
            ✕
          </button>
        </div>

        {!token ? (
          <p className="mt-6 text-2xl text-[var(--color-hot)]">
            No owner key on this device. Tap “switch repo” and re-join with your repo to claim this car. The first device to claim it owns the garage.
          </p>
        ) : (
          <>
            <div className="mt-4 flex flex-col items-center gap-3 border-4 border-black bg-[#0e3d1f] py-4 sm:flex-row sm:justify-around">
              <CarPreview look={{ color: local.color, livery: local.livery, decor: local.decor }} scale={7} />
              <div className="text-center">
                <div className="text-xl text-white/60">COINS</div>
                <div className="pixel text-3xl text-[var(--color-neon)]">🪙 {coins}</div>
                <div className="mt-1 text-lg text-white/50">+1 coin per point you score</div>
              </div>
            </div>
            <p className="mt-2 h-6 text-center text-2xl text-[var(--color-lime)]">{msg}</p>

            <h3 className="pixel mt-3 text-xs">PAINT · FREE</h3>
            <div className="mt-2 grid grid-cols-8 gap-1.5">
              {COLORS.map((c) => (
                <button
                  key={c}
                  aria-label={`Colour ${c}`}
                  disabled={!!busy}
                  onClick={() => act("color", { color: c })}
                  className={`aspect-square border-4 ${local.color === c ? "border-white" : "border-black"}`}
                  style={{ background: c }}
                />
              ))}
            </div>
            <label className="mt-2 flex items-center gap-2 text-xl text-white/60">
              CUSTOM:
              <input
                type="color"
                value={local.color}
                onChange={(e) => setLocal({ ...local, color: e.target.value })}
                onBlur={(e) => act("color", { color: e.target.value })}
                className="h-8 w-14 border-2 border-white bg-black"
              />
            </label>

            <h3 className="pixel mt-5 text-xs">LIVERY</h3>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {LIVERIES.map((l) => (
                <Tile key={l.id} item={l} kind="livery" />
              ))}
            </div>

            <h3 className="pixel mt-5 text-xs">DECORATIONS · UP TO {MAX_DECOR}</h3>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {DECOR.map((d) => (
                <Tile key={d.id} item={d} kind="decor" />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
