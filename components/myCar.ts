"use client";

import { useEffect, useState } from "react";

// Per-race "my car" + per-car edit key, kept in localStorage.
const carKey = (raceId: string) => `pitwall_car_${raceId}`;
const tokenKey = (carId: string) => `pitwall_token_${carId}`;
const EVT = "pitwall-car";

export function getToken(carId: string) {
  return typeof window === "undefined" ? null : localStorage.getItem(tokenKey(carId));
}

export function setToken(carId: string, token: string) {
  localStorage.setItem(tokenKey(carId), token);
}

export function setMine(raceId: string, carId: string | null, token?: string | null) {
  if (carId) localStorage.setItem(carKey(raceId), carId);
  else localStorage.removeItem(carKey(raceId));
  if (carId && token) setToken(carId, token);
  window.dispatchEvent(new Event(EVT));
}

export function useMyCar(raceId: string) {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setId(localStorage.getItem(carKey(raceId)));
    read();
    window.addEventListener(EVT, read);
    return () => window.removeEventListener(EVT, read);
  }, [raceId]);
  return id;
}
