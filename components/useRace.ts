"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { totalPoints, type Car, type FanBoost, type RaceEvent } from "@/lib/race-types";

/** Live race state: cars (sorted), latest events, plus a /api/tick heartbeat every 30s. */
export function useRace({ eventLimit = 30 } = {}) {
  const [cars, setCars] = useState<Car[]>([]);
  const [events, setEvents] = useState<RaceEvent[]>([]);
  const [latest, setLatest] = useState<RaceEvent | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [boost, setBoost] = useState<FanBoost | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [c, e] = await Promise.all([
        supabase.from("cars").select("*"),
        supabase.from("race_events").select("*").order("id", { ascending: false }).limit(eventLimit),
      ]);
      if (!alive) return;
      setCars((c.data ?? []) as Car[]);
      setEvents((e.data ?? []) as RaceEvent[]);
      setLoaded(true);
    })();

    const ch = supabase
      .channel(`race-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "cars" }, (p) => {
        if (p.eventType === "DELETE") {
          setCars((prev) => prev.filter((x) => x.id !== (p.old as Car).id));
          return;
        }
        const row = p.new as Car;
        setCars((prev) => [...prev.filter((x) => x.id !== row.id), row]);
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "race_events" }, (p) => {
        const row = p.new as RaceEvent;
        setEvents((prev) => [row, ...prev.filter((x) => x.id !== row.id)].slice(0, eventLimit));
        setLatest(row);
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "fan_boosts" }, (p) => {
        setBoost(p.new as FanBoost);
      })
      .subscribe();

    const beat = () => fetch("/api/tick", { method: "POST" }).catch(() => {});
    beat();
    const t = setInterval(beat, 30_000);

    return () => {
      alive = false;
      clearInterval(t);
      supabase.removeChannel(ch);
    };
  }, [eventLimit]);

  const sorted = useMemo(
    () => [...cars].sort((a, b) => totalPoints(b) - totalPoints(a) || b.points - a.points || b.commits - a.commits || a.created_at.localeCompare(b.created_at)),
    [cars],
  );

  return { cars: sorted, events, latest, loaded, boost };
}
