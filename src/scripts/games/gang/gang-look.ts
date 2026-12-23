// Test-Gang der Pyramide (#234 P0) – Aussehen, rein, ohne DOM und Three.js: Boden, Wände (2 Blöcke hoch), Decke,
// Rampe und Laternen als Teile (`Part`, wie die Modelle der Wesen), daraus baut die Ansicht ihre Geometrie mit dem
// Zeichner des Spiels (`modelGeometry`, mitwachsen-3d.ts). Wände und Böden sind Dinge mit feinen Mustern (Skins aus
// src/lib/games/skins.ts, wie Jonas, Glitzi und die Tiere), keine Geländekacheln: Das Gelände draußen bleibt aus Blöcken.
// Zum Vergleich gibt es dieselben Teile ohne Muster (einfache Farbe). Warme Sandtöne, nirgends Rot und nichts Grelles.
// Koordinaten der Teile: vorn = x des Feldes (Osten), rechts = y (Süden), unten = Höhe; ein Feld reicht von x bis x + 1.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Test-Gang der Pyramide“)

import type { Dir, Fine, Part } from '../../../lib/games/front';
import type { Skin } from '../../../lib/games/skins';
import { CLOCK, STEP, cellAt, ceilingOf, type GangPlan, type Lantern } from './gang-plan';

/** Farben: Sandstein, Boden, Decke, Laterne (warm, ohne Rot) */
export const GANG_COLORS = {
  wall: '#d2ad74',
  wallTop: '#e0c18e',
  floor: '#c49b62',
  floorTop: '#d6b47c',
  ceiling: '#9c7c55',
  band: '#c98a4b',
  bandDot: '#f2d27e',
  lamp: '#ffd98a',
  bracket: '#6b4a30',
  dark: '#1c140e',
} as const;

/** Muster der feinen Flächen: Wände und Decke als große Steinblöcke, der Boden ruhig gewebt wie festgetretener Sand */
export const GANG_SKINS: { wall: Skin; floor: Skin; ceiling: Skin } = {
  wall: 'eisblock',
  floor: 'stoff',
  ceiling: 'eisblock',
};

/** Oberkante der Decke (über ihr nichts mehr); Höhe der Wände über ihrem Boden */
export const CEIL_TOP = 3.4;
export const WALL_H = 2;
/** Höhe der Laternen und des gemalten Bands über dem Boden */
export const LAMP_Z = 1.25;
export const BAND_Z = 1.2;

const fineOf = (fine: boolean, skin: Skin): Fine | undefined => (fine ? { skin } : undefined);

/** Ist neben (x, y) (auch schräg) ein Boden-Feld? Nur solche Wände sind zu sehen */
const nearFloor = (p: GangPlan, x: number, y: number) => {
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!cellAt(p, x + dx, y + dy).wall) return true;
  return false;
};

/** Höchster Boden neben einer Wand (die Rampe zählt mit ihrem hohen Ende) */
const floorNear = (p: GangPlan, x: number, y: number) => {
  let h = 0;
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const c = cellAt(p, x + dx, y + dy);
      if (!c.wall) h = Math.max(h, c.ramp ? 1 : c.h);
    }
  return h;
};

/** Rampe als glattes, geneigtes Band (`Ribbon`) von ihrem tiefen Rand (0) zum hohen (1) */
function rampPart(x: number, y: number, up: Dir, color: string, fine: Fine | undefined): Part {
  const [dx, dy] = STEP[up];
  // Anfang und Ende entlang der Steigung, je links und rechts quer dazu (in Feld-Koordinaten relativ zu x, y)
  const at = (s: number, side: number): [number, number, number] => {
    const cx = 0.5 + dx * (s - 0.5) + -dy * (side - 0.5);
    const cy = 0.5 + dy * (s - 0.5) + dx * (side - 0.5);
    return [cx, cy, s];
  };
  const pts = [...at(0, 0), ...at(0, 1), ...at(1, 0), ...at(1, 1)];
  return [x, y, 0, 1, 1, 1, color, null, undefined, fine, { pts, h: 0.02 }];
}

/** Boden: ein Block je Feld bis zu seiner Höhe, die Rampe als Schräge */
export function floorParts(p: GangPlan, fine: boolean): Part[] {
  const out: Part[] = [];
  const f = fineOf(fine, GANG_SKINS.floor);
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      const c = cellAt(p, x, y);
      if (c.wall) continue;
      if (c.ramp) {
        out.push([x, y, -0.2, 1, 1, 0.2, GANG_COLORS.floor, GANG_COLORS.floorTop, undefined, f]);
        out.push(rampPart(x, y, c.ramp, GANG_COLORS.floorTop, f));
      } else out.push([x, y, -0.2, 1, 1, c.h + 0.2, GANG_COLORS.floor, GANG_COLORS.floorTop, undefined, f]);
    }
  return out;
}

/** Wände: ein Block je Wand-Feld neben dem Gang, 2 Blöcke über dem höchsten Boden daneben */
export function wallParts(p: GangPlan, fine: boolean): Part[] {
  const out: Part[] = [];
  const f = fineOf(fine, GANG_SKINS.wall);
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      if (!cellAt(p, x, y).wall || !nearFloor(p, x, y)) continue;
      out.push([
        x,
        y,
        -0.2,
        1,
        1,
        floorNear(p, x, y) + WALL_H + 0.2,
        GANG_COLORS.wall,
        GANG_COLORS.wallTop,
        undefined,
        f,
      ]);
    }
  return out;
}

/** Gemaltes Band an den Wänden zum Gang: ein warmer Streifen mit hellen Punkten (eigene Bilder, keine Hieroglyphen) */
export function bandParts(p: GangPlan): Part[] {
  const out: Part[] = [];
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      const c = cellAt(p, x, y);
      if (c.wall) continue;
      const z = (c.ramp ? 0.5 : c.h) + BAND_Z;
      for (const d of CLOCK) {
        if (!cellAt(p, x + STEP[d][0], y + STEP[d][1]).wall) continue;
        const [bx, by, bw, bd] = faceBox(x, y, d, 0.03);
        out.push([bx, by, z, bw, bd, 0.14, GANG_COLORS.band]);
        const [px, py, pw, pd] = faceBox(x, y, d, 0.045, 0.1);
        out.push([px, py, z + 0.045, pw, pd, 0.05, GANG_COLORS.bandDot]);
      }
    }
  return out;
}

/**
 * Quader flach an der Wand in Richtung `d` vom Feld (x, y) aus: `depth` tief in den Gang, über die ganze Breite des
 * Feldes oder (mit `width`) nur so breit in der Mitte. Liefert vorn, rechts, Länge, Breite
 */
function faceBox(x: number, y: number, d: Dir, depth: number, width = 1): [number, number, number, number] {
  const m = (1 - width) / 2;
  if (d === 'n') return [x + m, y, width, depth];
  if (d === 's') return [x + m, y + 1 - depth, width, depth];
  if (d === 'w') return [x, y + m, depth, width];
  return [x + 1 - depth, y + m, depth, width];
}

/** Decke: über jedem Boden-Feld ein Block von 2 Blöcken über dem Boden bis `CEIL_TOP` (füllt auch die Stufe) */
export function ceilingParts(p: GangPlan, fine: boolean): Part[] {
  const out: Part[] = [];
  const f = fineOf(fine, GANG_SKINS.ceiling);
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      const c = cellAt(p, x, y);
      if (c.wall) continue;
      const z = ceilingOf(c);
      out.push([x, y, z, 1, 1, CEIL_TOP - z, GANG_COLORS.ceiling, null, undefined, f]);
    }
  return out;
}

/** Laterne an der Wand: Arm und Dach (dunkel), Leuchtkörper darunter (leuchtet aus sich selbst) */
export function lanternParts(p: GangPlan, l: Lantern): { bracket: Part[]; lamp: Part[] } {
  const c = cellAt(p, l.x, l.y);
  const z = (c.ramp ? 0.5 : c.h) + LAMP_Z;
  const [ax, ay, aw, ad] = faceBox(l.x, l.y, l.to, 0.36, 0.08);
  const [cx, cy, cw, cd] = faceBox(l.x, l.y, l.to, 0.3, 0.28);
  const [lx, ly, lw, ld] = faceBox(l.x, l.y, l.to, 0.26, 0.22);
  return {
    bracket: [
      [ax, ay, z + 0.27, aw, ad, 0.05, GANG_COLORS.bracket],
      [cx, cy, z + 0.2, cw, cd, 0.07, GANG_COLORS.bracket],
    ],
    lamp: [[lx, ly, z - 0.1, lw, ld, 0.3, GANG_COLORS.lamp]],
  };
}

/** Lichtfleck vor einer Laterne auf dem Boden (Mitte x, y in Feldern, Höhe, Radius) */
export type Pool = { x: number; y: number; z: number; r: number };

export function poolOf(p: GangPlan, l: Lantern): Pool {
  const c = cellAt(p, l.x, l.y);
  const [ox, oy] = STEP[l.to];
  return { x: l.x + 0.5 + ox * 0.25, y: l.y + 0.5 + oy * 0.25, z: (c.ramp ? 0.5 : c.h) + 0.015, r: 1.5 };
}
