"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { totalPoints, type Car, type FanBoost, type RaceEvent } from "@/lib/race-types";
import type { Race } from "@/lib/race-status";

/** Live state for one race: cars (sorted), latest events, fan boosts, plus a /api/tick heartbeat. */
export function useRace(initialRace: Race, { eventLimit = 30, tick = true } = {}) {
  const [race, setRace] = useState<Race>(initialRace);
  const [cars, setCars] = useState<Car[]>([]);
  const [events, setEvents] = useState<RaceEvent[]>([]);
  const [latest, setLatest] = useState<RaceEvent | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [boost, setBoost] = useState<FanBoost | null>(null);
  const carIds = useRef(new Set<string>());
  const raceId = initialRace.id;
  const slug = initialRace.slug;

  useEffect(() => {
    carIds.current = new Set(cars.map((c) => c.id));
  }, [cars]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const c = await supabase.from("cars").select("*").eq("race_id", raceId);
      const list = (c.data ?? []) as Car[];
      const ids = list.map((x) => x.id);
      const e = ids.length
        ? await supabase.from("race_events").select("*").in("car_id", ids).order("id", { ascending: false }).limit(eventLimit)
        : { data: [] };
      if (!alive) return;
      carIds.current = new Set(ids);
      setCars(list);
      setEvents((e.data ?? []) as RaceEvent[]);
      setLoaded(true);
    })();

    const ch = supabase
      .channel(`race-${raceId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "cars", filter: `race_id=eq.${raceId}` }, (p) => {
        if (p.eventType === "DELETE") {
          setCars((prev) => prev.filter((x) => x.id !== (p.old as Car).id));
          return;
        }
        const row = p.new as Car;
        carIds.current.add(row.id);
        setCars((prev) => [...prev.filter((x) => x.id !== row.id), row]);
      })
      // DELETEs on cars don't carry race_id, so also listen unfiltered for removals of our cars.
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "cars" }, (p) => {
        const id = (p.old as Car).id;
        if (carIds.current.has(id)) setCars((prev) => prev.filter((x) => x.id !== id));
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "race_events" }, (p) => {
        const row = p.new as RaceEvent;
        if (!carIds.current.has(row.car_id)) return;
        setEvents((prev) => [row, ...prev.filter((x) => x.id !== row.id)].slice(0, eventLimit));
        setLatest(row);
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "fan_boosts", filter: `race_id=eq.${raceId}` }, (p) => {
        setBoost(p.new as FanBoost);
      })
      .subscribe();

    // Heartbeat: ticks this race (server no-ops unless live) and refreshes race times (e.g. ended early).
    const beat = () =>
      fetch("/api/tick", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ race: slug }) })
        .then((r) => r.json())
        .then((j) => j.race && alive && setRace(j.race))
        .catch(() => {});
    let t: ReturnType<typeof setInterval> | undefined;
    if (tick) {
      beat();
      t = setInterval(beat, 30_000);
    }

    return () => {
      alive = false;
      if (t) clearInterval(t);
      supabase.removeChannel(ch);
    };
  }, [raceId, slug, eventLimit, tick]);

  const sorted = useMemo(
    () =>
      [...cars].sort(
        (a, b) =>
          totalPoints(b) - totalPoints(a) || b.points - a.points || b.commits - a.commits || a.created_at.localeCompare(b.created_at),
      ),
    [cars],
  );

  return { race, cars: sorted, events, latest, loaded, boost };
}
