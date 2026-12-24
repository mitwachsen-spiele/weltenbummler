// Test-Gang der Pyramide (#234 P0) – Aussehen, rein, ohne DOM und Three.js: Boden, Wände (2 Blöcke hoch), Decke,
// Rampe und Laternen als Teile (`Part`, wie die Modelle der Wesen), daraus baut die Ansicht ihre Geometrie mit dem
// Zeichner des Spiels (`modelGeometry`, mitwachsen-3d.ts). Wände und Böden sind Dinge mit feinen Mustern (Skins aus
// src/lib/games/skins.ts, wie Jonas, Glitzi und die Tiere), keine Geländekacheln: Das Gelände draußen bleibt aus Blöcken.
// Zum Vergleich gibt es dieselben Teile ohne Muster (einfache Farbe). Warme Sandtöne, nirgends Rot und nichts Grelles.
// Koordinaten der Teile: vorn = x des Feldes (Osten), rechts = y (Süden), unten = Höhe; ein Feld reicht von x bis x + 1.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Test-Gang der Pyramide“)

import type { Fine, Part } from '../../../lib/games/front';
import type { Skin } from '../../../lib/games/skins';
import { cellAt, ceilingOf, type GangPlan, type Lantern } from './gang-plan';
import {
  BAND_Z,
  LAMP_Z,
  bandParts as insideBand,
  floorParts as insideFloor,
  lanternParts as insideLantern,
  poolOf as insidePool,
  wallParts as insideWalls,
  type InsideLook,
  type LookGrid,
  type Pool,
} from '../mitwachsen-inside-look';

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

/**
 * Muster der feinen Flächen: seit #234 P7 die Muster der Pyramide, Wände und Decke aus Sandsteinziegeln, der Boden aus
 * Platten (vorher große Steinblöcke und Gewebe); so misst der Test-Gang, was drinnen wirklich gezeichnet wird
 */
export const GANG_SKINS: { wall: Skin; floor: Skin; ceiling: Skin } = {
  wall: 'sandstein',
  floor: 'platte',
  ceiling: 'sandstein',
};

/** Oberkante der Decke (über ihr nichts mehr); Höhe der Wände über ihrem Boden */
export const CEIL_TOP = 3.4;
export const WALL_H = 2;
/** Höhe der Laternen und des gemalten Bands über dem Boden (neutral, seit P6 in mitwachsen-inside-look.ts) */
export { BAND_Z, LAMP_Z, type Pool };

const fineOf = (fine: boolean, skin: Skin): Fine | undefined => (fine ? { skin } : undefined);

/** Ist neben (x, y) (auch schräg) ein Boden-Feld? Nur solche Wände sind zu sehen */
const nearFloor = (p: GangPlan, x: number, y: number) => {
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!cellAt(p, x + dx, y + dy).wall) return true;
  return false;
};

/** Höchster Boden neben einer Wand (die Rampe zählt mit ihrem hohen Ende) */
export const floorNear = (p: GangPlan, x: number, y: number) => {
  let h = 0;
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const c = cellAt(p, x + dx, y + dy);
      if (!c.wall) h = Math.max(h, c.ramp ? 1 : c.h);
    }
  return h;
};

/** Farben und Muster des Test-Gangs für das neutrale Aussehen (mitwachsen-inside-look.ts); Unterkante knapp unter 0 */
export const GANG_LOOK: InsideLook = { colors: GANG_COLORS, skins: GANG_SKINS, bottom: -0.2 };

const GRIDS = new WeakMap<GangPlan, LookGrid>();

/** Der Test-Gang als Gitter für das Aussehen: Boden-Felder Zeile für Zeile, Wände 2 über dem höchsten Boden daneben */
export function gangLook(p: GangPlan): LookGrid {
  let grid = GRIDS.get(p);
  if (!grid) {
    const floors: [number, number][] = [];
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (!cellAt(p, x, y).wall) floors.push([x, y]);
    grid = {
      floors,
      cell: (x, y) => {
        const c = cellAt(p, x, y);
        if (c.wall) return { wall: true, h: nearFloor(p, x, y) ? floorNear(p, x, y) + WALL_H : WALL_H };
        return c;
      },
    };
    GRIDS.set(p, grid);
  }
  return grid;
}

/** Boden: ein Block je Feld bis zu seiner Höhe, die Rampe als Schräge */
export const floorParts = (p: GangPlan, fine: boolean): Part[] => insideFloor(gangLook(p), GANG_LOOK, fine);

/** Wände: ein Block je Wand-Feld neben dem Gang, 2 Blöcke über dem höchsten Boden daneben */
export const wallParts = (p: GangPlan, fine: boolean): Part[] => insideWalls(gangLook(p), GANG_LOOK, fine);

/** Gemaltes Band an den Wänden zum Gang: ein warmer Streifen mit hellen Punkten (eigene Bilder, keine Hieroglyphen) */
export const bandParts = (p: GangPlan): Part[] => insideBand(gangLook(p), GANG_LOOK);

/** Laterne an der Wand: Arm und Dach (dunkel), Leuchtkörper darunter (leuchtet aus sich selbst) */
export const lanternParts = (p: GangPlan, l: Lantern) => insideLantern(gangLook(p), GANG_LOOK, l);

/** Lichtfleck vor einer Laterne auf dem Boden (Mitte x, y in Feldern, Höhe, Radius) */
export const poolOf = (p: GangPlan, l: Lantern): Pool => insidePool(gangLook(p), l);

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
