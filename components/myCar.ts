"use client";

import { useEffect, useState } from "react";

const CAR = "pitwall_car";
const TOKEN = "pitwall_token";
const EVT = "pitwall-car";

export function getToken() {
  return typeof window === "undefined" ? null : localStorage.getItem(TOKEN);
}

export function setMine(id: string | null, token?: string | null) {
  if (id) localStorage.setItem(CAR, id);
  else localStorage.removeItem(CAR);
  if (token) localStorage.setItem(TOKEN, token);
  if (!id) localStorage.removeItem(TOKEN);
  window.dispatchEvent(new Event(EVT));
}

export function useMyCar() {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setId(localStorage.getItem(CAR));
    read();
    window.addEventListener(EVT, read);
    return () => window.removeEventListener(EVT, read);
  }, []);
  return id;
}
