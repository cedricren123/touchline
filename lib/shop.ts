// Garage catalog, shared by client (UI) and server (validation).

export interface Item {
  id: string;
  name: string;
  price: number;
  blurb: string;
}

export const LIVERIES: Item[] = [
  { id: "solid", name: "SOLID", price: 0, blurb: "Classic one-colour paint" },
  { id: "stripe", name: "RACING STRIPE", price: 15, blurb: "White stripe nose to tail" },
  { id: "checker", name: "CHEQUERED", price: 30, blurb: "Born to win" },
  { id: "flames", name: "FLAMES", price: 50, blurb: "Hot-rod flames on the nose" },
  { id: "chrome", name: "CHROME", price: 80, blurb: "Mirror-polished silver" },
  { id: "rainbow", name: "RAINBOW", price: 120, blurb: "Animated colour cycle" },
  { id: "gold", name: "24K GOLD", price: 200, blurb: "For the true champions" },
];

export const DECOR: Item[] = [
  { id: "spoiler", name: "BIG SPOILER", price: 20, blurb: "Maximum downforce" },
  { id: "underglow", name: "NEON UNDERGLOW", price: 30, blurb: "Glows in your colour" },
  { id: "fire", name: "FIRE EXHAUST", price: 45, blurb: "Flames out the back" },
  { id: "duck", name: "RUBBER DUCK", price: 60, blurb: "Your debugging co-driver" },
  { id: "rainbow_trail", name: "RAINBOW TRAIL", price: 90, blurb: "Leave a rainbow behind you" },
  { id: "crown", name: "CROWN", price: 150, blurb: "Royalty on the grid" },
];

export const MAX_DECOR = 3;

export const COLORS = [
  "#ff2a2a", "#ff5c8a", "#ff00d4", "#7c4dff", "#4dd2ff", "#00e5ff", "#00ffa3", "#39ff14",
  "#c6ff00", "#ffe600", "#ff8c00", "#ffffff", "#9e9e9e", "#8d6e63", "#1e88e5", "#43a047",
];

export const ALL_ITEMS = new Map([...LIVERIES, ...DECOR].map((i) => [i.id, i]));

export function balance(car: { coins: number; spent: number }) {
  return Math.max(0, car.coins - car.spent);
}
