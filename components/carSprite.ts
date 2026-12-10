// Top-down pixel car (facing +x, ~16x10 px) with liveries and decorations.

export interface Look {
  color: string;
  livery?: string;
  decor?: string[];
}

const hsl = (h: number) => `hsl(${((h % 360) + 360) % 360} 100% 55%)`;

export function drawCarSprite(g: CanvasRenderingContext2D, look: Look, now: number) {
  const decor = look.decor ?? [];
  const livery = look.livery ?? "solid";
  let body = look.color;
  if (livery === "chrome") body = "#c9ccd6";
  if (livery === "gold") body = "#f5b800";

  if (decor.includes("underglow")) {
    g.globalAlpha = 0.3 + 0.2 * Math.sin(now / 150);
    g.fillStyle = look.color;
    g.fillRect(-9, -6, 18, 12);
    g.globalAlpha = 1;
  }
  if (decor.includes("fire")) {
    const len = 2 + Math.floor(Math.random() * 4);
    g.fillStyle = "#ff8c00";
    g.fillRect(-9 - len, -1, len, 2);
    g.fillStyle = "#ffe600";
    g.fillRect(-9 - Math.max(1, len - 2), -1, Math.max(1, len - 2), 1);
  }

  // wheels
  g.fillStyle = "#0a0a0a";
  g.fillRect(-6, -5, 3, 2);
  g.fillRect(-6, 3, 3, 2);
  g.fillRect(3, -5, 3, 2);
  g.fillRect(3, 3, 3, 2);

  // body
  if (livery === "rainbow") {
    for (let i = 0; i < 12; i++) {
      g.fillStyle = hsl(i * 30 + now / 4);
      g.fillRect(-6 + i, -2, 1, 4);
    }
  } else {
    g.fillStyle = body;
    g.fillRect(-6, -2, 12, 4);
  }
  g.fillStyle = livery === "rainbow" ? hsl(now / 4) : body;
  g.fillRect(6, -1, 2, 2); // nose

  // livery details
  if (livery === "stripe") {
    g.fillStyle = "#ffffff";
    g.fillRect(-6, 0, 14, 1);
  } else if (livery === "checker") {
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 4; j++)
        if ((i + j) % 2) {
          g.fillStyle = "#000";
          g.fillRect(-6 + i, -2 + j, 1, 1);
        }
  } else if (livery === "flames") {
    g.fillStyle = "#ff8c00";
    g.fillRect(1, -2, 7, 4);
    g.fillStyle = "#ffe600";
    g.fillRect(4, -1, 4, 2);
    g.fillRect(0, -2, 2, 1);
    g.fillRect(0, 1, 2, 1);
    g.fillStyle = "#ff2a2a";
    g.fillRect(-1, -1, 1, 2);
  } else if (livery === "chrome" || livery === "gold") {
    g.fillStyle = livery === "gold" ? "#fff3a0" : "#ffffff";
    g.fillRect(-5, -2, 10, 1);
    if (Math.floor(now / 300) % 5 === 0) g.fillRect(2, 1, 2, 1); // glint
  }

  // rear wing
  const wing = decor.includes("spoiler");
  g.fillStyle = "#222";
  g.fillRect(wing ? -10 : -8, wing ? -5 : -4, 2, wing ? 10 : 8);
  if (wing) {
    g.fillStyle = look.color;
    g.fillRect(-10, -5, 2, 1);
    g.fillRect(-10, 4, 2, 1);
  }
  // front wing
  g.fillStyle = "#222";
  g.fillRect(7, -4, 1, 8);
  // helmet
  g.fillStyle = "#ffe600";
  g.fillRect(-1, -1, 2, 2);

  if (decor.includes("duck")) {
    g.fillStyle = "#ffe600";
    g.fillRect(-5, -2, 3, 3);
    g.fillRect(-3, -3, 2, 2);
    g.fillStyle = "#ff8c00";
    g.fillRect(-1, -3, 1, 1);
  }
}

/** Screen-space crown (drawn unrotated above the car). */
export function drawCrown(g: CanvasRenderingContext2D, x: number, y: number) {
  g.fillStyle = "#000";
  g.fillRect(x - 5, y - 1, 11, 6);
  g.fillStyle = "#ffcc00";
  g.fillRect(x - 4, y + 1, 9, 3);
  g.fillRect(x - 4, y - 1, 1, 2);
  g.fillRect(x, y - 1, 1, 2);
  g.fillRect(x + 4, y - 1, 1, 2);
  g.fillStyle = "#ff2a2a";
  g.fillRect(x, y + 2, 1, 1);
}

export const rainbow = hsl;
