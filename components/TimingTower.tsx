"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import type { Car } from "@/lib/race-types";

/** F1-style timing tower. Rows glide to their new slot when positions swap (FLIP). */
export default function TimingTower({
  cars,
  limit = 10,
  highlight,
  big = false,
}: {
  cars: Car[];
  limit?: number;
  highlight?: string | null;
  big?: boolean;
}) {
  const rows = cars.slice(0, limit);
  const leader = rows[0]?.points ?? 0;
  const refs = useRef(new Map<string, HTMLLIElement>());
  const lastTop = useRef(new Map<string, number>());
  const lastPos = useRef(new Map<string, number>());

  useLayoutEffect(() => {
    refs.current.forEach((el, id) => {
      const top = el.offsetTop;
      const prev = lastTop.current.get(id);
      if (prev !== undefined && prev !== top) {
        el.animate([{ transform: `translateY(${prev - top}px)` }, { transform: "none" }], {
          duration: 600,
          easing: "cubic-bezier(.2,.8,.2,1)",
        });
      }
      lastTop.current.set(id, top);
    });
  });

  // Flash rows that gained a place.
  useEffect(() => {
    rows.forEach((c, i) => {
      const prev = lastPos.current.get(c.id);
      if (prev !== undefined && i < prev) {
        const el = refs.current.get(c.id);
        el?.classList.remove("flash-row");
        void el?.offsetWidth;
        el?.classList.add("flash-row");
      }
      lastPos.current.set(c.id, i);
    });
  });

  if (!rows.length)
    return <p className="py-6 text-center text-white/60">NO CARS ON THE GRID YET. BE FIRST!</p>;

  return (
    <ol className={`relative ${big ? "space-y-1.5" : "space-y-1"}`}>
      {rows.map((c, i) => (
        <li
          key={c.id}
          ref={(el) => {
            if (el) refs.current.set(c.id, el);
            else refs.current.delete(c.id);
          }}
          data-car={c.id}
          className={`grid grid-cols-[auto_6px_1fr_auto] items-center gap-2 border-b-2 border-black bg-[var(--color-tarmac)] pr-2 ${
            highlight === c.id ? "outline-2 outline-[var(--color-neon)]" : ""
          } ${big ? "py-1.5 text-3xl" : "py-1 text-2xl"}`}
        >
          <span
            className={`pixel grid place-items-center ${big ? "w-14 text-base" : "w-10 text-xs"} self-stretch ${
              i === 0 ? "bg-[var(--color-neon)] text-black" : "bg-white text-black"
            }`}
          >
            {i + 1}
          </span>
          <span className="self-stretch" style={{ background: c.color }} />
          <span className="flex min-w-0 items-center gap-2">
            {c.avatar_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={c.avatar_url}
                alt=""
                className={`${big ? "h-9 w-9" : "h-6 w-6"} shrink-0 [image-rendering:pixelated]`}
              />
            )}
            <span className="truncate uppercase">{c.display_name}</span>
          </span>
          <span className="text-right tabular-nums">
            <span className="text-[var(--color-neon)]">{c.points}</span>
            <span className={`ml-2 inline-block text-white/50 ${big ? "w-24" : "w-16"}`}>
              {i === 0 ? "LEADER" : `+${leader - c.points}`}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}
