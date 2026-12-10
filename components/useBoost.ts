"use client";

import { useCallback, useRef, useState } from "react";

function deviceId() {
  let id = localStorage.getItem("pitwall_device");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("pitwall_device", id);
  }
  return id;
}

/** Fan boost: 1 per second per device (server enforces it too). `pops` drives the "+0.2" animation. */
export function useBoost() {
  const last = useRef(0);
  const [pops, setPops] = useState<Record<string, number>>({});
  const [cooling, setCooling] = useState(false);

  const boost = useCallback((carId: string) => {
    const now = Date.now();
    if (now - last.current < 1000) return;
    last.current = now;
    setCooling(true);
    setTimeout(() => setCooling(false), 1000);
    setPops((p) => ({ ...p, [carId]: now }));
    fetch("/api/boost", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ car_id: carId, device_id: deviceId() }),
    }).catch(() => {});
  }, []);

  return { boost, pops, cooling };
}
