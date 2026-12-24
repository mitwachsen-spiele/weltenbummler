// Innenräume – rein, nur für Welt-Pakete: eine Gegend in einer Gegend (#234 P3, Bau-Notiz in
// docs/games/pyramide-innen.md). Ein Innenraum liegt in der freien Stelle einer äußeren Welt (`InsideSlot`, die Wüste
// meldet sie mit `Kessel.inside`) und besteht aus Etagen als Text-Plänen; jede Etage ist eine eigene Karte, Treppen
// verbinden sie später mit kurzem Abblenden (P4/P5). Neutral: In den Typen kommt kein bestimmter Ort vor; die Pyramide
// von innen (worlds/pyramide/) ist der erste Nutzer, der Unterwasser-Teil der Wasserwelt (#235) der zweite. Nur Wände,
// Wesen und Karten bleiben im Paket des Orts. Was mit P5/P6 dazukommt (Tür-Ereignis hinein und hinaus, Schulter-Ansicht,
// Vierteldrehungen, Raus-Knopf, Neustart in der Bettkammer, Stufen-Sperre), zieht ebenfalls hierher.
// Nur Welt-Pakete und Tests importieren dieses Modul (Architektur-Regel `inside-is-for-packs`), so landet es nie im
// Kern der Spielseite.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Pyramide innen: Gegend (#234 P3)“)

import type { Point } from '../../data/games/mitwachsen';
import type { Cell } from './mitwachsen-cell';
import type { InsideBuilt, InsideSlot } from './mitwachsen-pack-types';

/**
 * Eine Etage als Text-Plan: `rows` von oben (fern der Tür, größtes „nach Norden“) nach unten, Zeichen von links nach
 * rechts (quer); alle Zeilen gleich lang. `at`: Lage ihrer linken unteren Ecke [quer, nach Norden] relativ zur linken
 * unteren Ecke der freien Stelle. Die Bedeutung der Zeichen legt das Paket fest (`cellOf`); nur `BED` und `VOID` kennt
 * dieses Modul
 */
export type InsideFloor = { id: string; at: readonly [number, number]; rows: readonly string[] };

/** Ein Feld eines Plans: Lage [quer, nach Norden] in der freien Stelle (wie `InsideSlot.area`) und sein Zeichen */
export type PlanSpot = { u: number; v: number; ch: string };

/** Das Bett des Innenraums (genau eins über alle Etagen): Hier wacht die Figur auf */
export const BED = 'B';
/** Kein Feld der Etage (außerhalb ihres Umrisses): Dort bleibt die Füllung der freien Stelle */
export const VOID = ' ';

/** Breite und Höhe einer Etage in Feldern; wirft, wenn ihre Zeilen nicht gleich lang sind */
export function floorSize(floor: InsideFloor): { w: number; h: number } {
  const w = floor.rows[0]?.length ?? 0;
  if (floor.rows.some((r) => r.length !== w)) throw new Error(`Etage ${floor.id}: Zeilen ungleich lang`);
  return { w, h: floor.rows.length };
}

/** Die Felder einer Etage in Lagen der freien Stelle (ohne `VOID`), Zeile für Zeile von unten */
export function floorSpots(floor: InsideFloor, area: InsideSlot['area']): PlanSpot[] {
  const { h } = floorSize(floor);
  const out: PlanSpot[] = [];
  for (let row = h - 1; row >= 0; row--) {
    const line = floor.rows[row]!; // row < h
    for (let col = 0; col < line.length; col++) {
      const ch = line[col]!;
      if (ch !== VOID) out.push({ u: area.x0 + floor.at[0] + col, v: area.y0 + floor.at[1] + (h - 1 - row), ch });
    }
  }
  return out;
}

/**
 * Was an der Lage der Etagen nicht stimmt (leer: alles gut): Jede liegt ganz in der freien Stelle, und je zwei halten
 * mindestens `gap` Felder Abstand (dazwischen bleibt Füllung, keine Etage sieht in die andere)
 */
export function fitProblems(area: InsideSlot['area'], floors: readonly InsideFloor[], gap: number): string[] {
  const out: string[] = [];
  const rects = floors.map((f) => {
    const { w, h } = floorSize(f);
    const [u0, v0] = [area.x0 + f.at[0], area.y0 + f.at[1]];
    return { id: f.id, u0, v0, u1: u0 + w - 1, v1: v0 + h - 1 };
  });
  for (const r of rects)
    if (r.u0 < area.x0 || r.v0 < area.y0 || r.u1 > area.x1 || r.v1 > area.y1) out.push(`${r.id} ragt hinaus`);
  for (const [i, a] of rects.entries())
    for (const b of rects.slice(i + 1)) {
      const du = Math.max(b.u0 - a.u1, a.u0 - b.u1) - 1; // freie Felder dazwischen (negativ: überlappt)
      const dv = Math.max(b.v0 - a.v1, a.v0 - b.v1) - 1;
      if (Math.max(du, dv) < gap) out.push(`${a.id} und ${b.id} zu nah`);
    }
  return out;
}

/**
 * Den Innenraum in die freie Stelle `slot` bauen: zuerst jedes Feld der Stelle mit der Füllung (`fill`, fest: Hier ist
 * Mauerwerk, keine Landschaft), dann die Etagen Feld für Feld (`cellOf` je Zeichen; `walk`: darf hier ein Tier wohnen,
 * also ein Wohnplatz). Alle Felder der Stelle gehören zur Gegend (`realm`), die Etagen müssen hineinpassen
 * (`fitProblems` mit `gap`), und es gibt genau ein Bett (`BED`). Ändert kein Feld außerhalb der Stelle
 */
export function buildInside(
  slot: InsideSlot,
  floors: readonly InsideFloor[],
  map: Map<string, Cell>,
  look: { fill: Cell; cellOf: (ch: string) => Cell; walk: (ch: string) => boolean; gap: number },
): InsideBuilt {
  const bad = fitProblems(slot.area, floors, look.gap);
  if (bad.length) throw new Error(`Innenraum passt nicht: ${bad.join(', ')}`);
  const key = (p: Point) => `${p[0]},${p[1]}`;
  const realm = new Set<string>();
  const { x0, y0, x1, y1 } = slot.area;
  for (let v = y0; v <= y1; v++)
    for (let u = x0; u <= x1; u++) {
      const p = slot.at(u, v);
      map.set(key(p), look.fill);
      realm.add(key(p));
    }
  const beds: Point[] = [];
  const spots: Point[] = [];
  for (const f of floors)
    for (const { u, v, ch } of floorSpots(f, slot.area)) {
      const p = slot.at(u, v);
      map.set(key(p), look.cellOf(ch));
      if (ch === BED) beds.push(p);
      else if (look.walk(ch)) spots.push(p);
    }
  if (beds.length !== 1) throw new Error(`Innenraum: ${beds.length} Betten statt einem`);
  return { bed: beds[0]!, realm, spots, spawns: new Map() };
}

/**
 * Felder einer Etage, die man von `from` aus zu Fuß erreicht (vier Nachbarn, nur über `walk`), als "u,v" in Lagen der
 * Etage (Spalte, Reihe von unten). Für die Tests der Pläne (P4: alles erreichbar, Sackgassen, Rückweg)
 */
export function reachInFloor(floor: InsideFloor, from: readonly [number, number], walk: (ch: string) => boolean) {
  const { w, h } = floorSize(floor);
  const at = (c: number, r: number) => floor.rows[h - 1 - r]?.[c] ?? VOID;
  const seen = new Set<string>();
  const todo: [number, number][] = [[from[0], from[1]]];
  while (todo.length) {
    const [c, r] = todo.pop()!; // todo ist nicht leer
    const k = `${c},${r}`;
    if (seen.has(k) || c < 0 || r < 0 || c >= w || r >= h || !walk(at(c, r))) continue;
    seen.add(k);
    todo.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
  }
  return seen;
}
