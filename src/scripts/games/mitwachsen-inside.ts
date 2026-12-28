// Innenräume – rein, nur für Welt-Pakete: eine Gegend in einer Gegend (#234 P3, Bau-Notiz in
// docs/games/pyramide-innen.md). Ein Innenraum liegt in der freien Stelle einer äußeren Welt (`InsideSlot`, die Wüste
// meldet sie mit `Kessel.inside`) und besteht aus Etagen als Text-Plänen; jede Etage ist eine eigene Karte, Treppen
// verbinden sie als Paare in einer Tabelle (`InsideStair`, P4). Neutral: In den Typen kommt kein bestimmter Ort vor; die
// Pyramide von innen (worlds/pyramide/) ist der erste Nutzer, der Unterwasser-Teil der Wasserwelt (#235) der zweite. Nur
// Wände, Wesen und Karten bleiben im Paket des Orts.
// Nur Welt-Pakete, der Test-Gang (gang/, nur mit Entwickler-Schalter) und Tests importieren dieses Modul
// (Architektur-Regel `inside-is-for-packs`), so landet es nie im Kern der Spielseite. Seit P4 dazu die reinen Prüfungen
// der Pläne (Gangbreite, Sackgassen, Rückweg, Höhen, Treppen-Paare), die die Tests jedes Pakets über seine Etagen laufen
// lassen. Seit P5 liefert `buildInside` den Weg durch die Tür (`InsideWay`: Tür, Ankunft, Treppen); die Regeln drinnen
// dazu stehen in mitwachsen-inside-rules.ts (gleiche Architektur-Regel).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Pyramide innen: Gegend (#234 P3)“, „Etagen-Karten (#234 P4)“ und
// „Regeln drinnen (#234 P5)“)

import type { Point } from '../../data/games/mitwachsen';
import type { Dir } from '../../lib/games/front';
import type { Cell } from './mitwachsen-cell';
import { dirTo } from './mitwachsen-free';
import type { InsideBuilt, InsideSlot, InsideWay } from './mitwachsen-pack-types';

/** Die vier Nachbarn */
const NEAR = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const cellKey = (c: number, r: number) => `${c},${r}`;
const key = (p: Point) => `${p[0]},${p[1]}`;

/**
 * Eine Etage als Text-Plan: `rows` von oben (fern der Tür, größtes „nach Norden“) nach unten, Zeichen von links nach
 * rechts (quer); alle Zeilen gleich lang. `at`: Lage ihrer linken unteren Ecke [quer, nach Norden] relativ zur linken
 * unteren Ecke der freien Stelle. Die Bedeutung der Zeichen legt das Paket fest (`cellOf`); nur `BED` und `VOID` kennt
 * dieses Modul. `levels` (P4, wahlweise): Höhe je Feld als Ziffer, gleich groß wie `rows`; wo keine Ziffer steht oder
 * `levels` fehlt, ist die Höhe 0 (Rampen: je Schritt höchstens eine Stufe, `levelProblems`)
 */
export type InsideFloor = {
  id: string;
  at: readonly [number, number];
  rows: readonly string[];
  levels?: readonly string[];
};

/** Ein Feld einer Etage: [Spalte, Reihe von unten], wie `reachInFloor` */
export type FloorCell = readonly [number, number];

/**
 * Ein Treppen-Paar (P4): Das Zeichen `ch` steht in genau den beiden Etagen `floors`, die erste liegt näher an der Tür.
 * Wer auf die Treppe tritt, steht nach kurzem Abblenden (P5) am Absatz der Treppe in der anderen Etage (`stairLanding`)
 */
export type InsideStair = { ch: string; floors: readonly [string, string] };

/** Ein Feld eines Plans: Lage [quer, nach Norden] in der freien Stelle (wie `InsideSlot.area`) und sein Zeichen */
export type PlanSpot = { u: number; v: number; ch: string };

/** Das Bett des Innenraums (genau eins über alle Etagen, seit #255 K1 wahlweise keins): Hier wacht die Figur auf */
export const BED = 'B';
/** Kein Feld der Etage (außerhalb ihres Umrisses): Dort bleibt die Füllung der freien Stelle */
export const VOID = ' ';

/** Das Zeichen einer Etage an [Spalte, Reihe von unten]; außerhalb `VOID` */
export function planAt(floor: InsideFloor, c: number, r: number): string {
  return floor.rows[floor.rows.length - 1 - r]?.[c] ?? VOID;
}

/** Die Höhe eines Felds (Ziffer in `levels`, sonst 0) */
export function levelAt(floor: InsideFloor, c: number, r: number): number {
  const d = floor.levels?.[floor.rows.length - 1 - r]?.[c];
  return d !== undefined && d >= '0' && d <= '9' ? Number(d) : 0;
}

/** Höhe einer Wand: die höchste ihrer begehbaren Nachbarn (auch schräg), ohne Nachbarn 0 */
export function wallLevel(floor: InsideFloor, c: number, r: number, walk: (ch: string) => boolean): number {
  let top = 0;
  for (let dc = -1; dc <= 1; dc++)
    for (let dr = -1; dr <= 1; dr++)
      if (walk(planAt(floor, c + dc, r + dr))) top = Math.max(top, levelAt(floor, c + dc, r + dr));
  return top;
}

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
 * (`fitProblems` mit `gap`), und es gibt genau ein Bett (`BED`); seit #255 K1 mit `bed: 'draussen'` keins (Riff, Garten
 * oben: geschlafen wird im Bett der Welt draußen, `InsideBuilt.bed` fehlt). `cellOf` bekommt die Höhe des Felds (`levelAt`); eine
 * Wand bekommt die höchste ihrer begehbaren Nachbarn (`wallLevel`), so steht sie überall gleich hoch über dem Boden.
 * Ändert kein Feld außerhalb der Stelle
 */
export function buildInside(
  slot: InsideSlot,
  floors: readonly InsideFloor[],
  map: Map<string, Cell>,
  look: {
    fill: Cell;
    /** `floor`: die Kennung der Zone (#255 X5c: im Wolkenschloss ist eine Wand an den Wegen Wolke, im Schloss Mauer) */
    cellOf: (ch: string, level: number, floor: string) => Cell;
    walk: (ch: string) => boolean;
    gap: number;
    /** P5: Zeichen der Tür drinnen und die Treppen-Paare; damit liefert `buildInside` den Weg durch die Tür (`way`) */
    door?: string;
    stairs?: readonly InsideStair[];
    /** #255 K1: das Bett drinnen (genau eins, wie bisher) oder draußen in der Welt mit der Tür (keins drinnen) */
    bed?: 'drinnen' | 'draussen';
  },
): InsideBuilt {
  const bad = fitProblems(slot.area, floors, look.gap);
  if (bad.length) throw new Error(`Innenraum passt nicht: ${bad.join(', ')}`);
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
      const [c, r] = [u - slot.area.x0 - f.at[0], v - slot.area.y0 - f.at[1]];
      map.set(key(p), look.cellOf(ch, look.walk(ch) ? levelAt(f, c, r) : wallLevel(f, c, r, look.walk), f.id));
      if (ch === BED) beds.push(p);
      else if (look.walk(ch)) spots.push(p);
    }
  const outside = look.bed === 'draussen';
  if (beds.length !== (outside ? 0 : 1))
    throw new Error(`Innenraum: ${beds.length} Betten statt ${outside ? 'keinem (Bett draußen)' : 'einem'}`);
  const built: InsideBuilt = { ...(beds[0] && { bed: beds[0] }), realm, spots, spawns: new Map() };
  return look.door ? { ...built, way: wayOf(slot, floors, look.door, look.stairs ?? [], look.walk) } : built;
}

/** Die vier Nachbarn, quer zuerst: davor und dahinter einer Tür oder Treppe, die quer liegt */
const ACROSS = [NEAR[2], NEAR[3], NEAR[0], NEAR[1]] as const;

/**
 * Felder mit dem Zeichen `ch` in einer Etage, quer von links nach rechts (dann nach Norden), je mit dem Feld davor: dem
 * ersten begehbaren Nachbarn, der selbst kein `ch` und nicht das Bett ist (Ankunft an der Tür, Absatz einer Treppe), zuerst quer zur
 * Reihe der Zeichen (eine Tür von 2 Feldern quer: das Feld davor, nicht daneben)
 */
function marks(floor: InsideFloor, ch: string, walk: (ch: string) => boolean) {
  const out: { at: FloorCell; front: FloorCell }[] = [];
  const { w, h } = floorSize(floor);
  for (let c = 0; c < w; c++)
    for (let r = 0; r < h; r++) {
      if (planAt(floor, c, r) !== ch) continue;
      const along = planAt(floor, c + 1, r) === ch || planAt(floor, c - 1, r) === ch;
      const near = (along ? ACROSS : NEAR)
        .map(([dc, dr]) => [c + dc, r + dr] as const)
        .find(
          ([nc, nr]) => walk(planAt(floor, nc, nr)) && planAt(floor, nc, nr) !== ch && planAt(floor, nc, nr) !== BED,
        );
      if (near) out.push({ at: [c, r], front: near });
    }
  return out;
}

/**
 * Der Weg durch die Tür (P5, `InsideWay` ohne `region`): Tür und Ankunft drinnen (Zeichen `door`, je Feld die Ankunft
 * davor in derselben Reihe wie die Tür draußen), Blick hinein und hinaus, und je Feld einer Treppe die Ankunft am
 * Absatz der anderen Etage (das Feld gleicher Reihe, sonst das letzte). Alles in Feldern der Karte (`slot.at`)
 */
function wayOf(
  slot: InsideSlot,
  floors: readonly InsideFloor[],
  door: string,
  stairs: readonly InsideStair[],
  walk: (ch: string) => boolean,
): Omit<InsideWay, 'region'> {
  const on = (f: InsideFloor, [c, r]: FloorCell): Point =>
    slot.at(slot.area.x0 + f.at[0] + c, slot.area.y0 + f.at[1] + r);
  const look = (from: Point, to: Point): Dir => dirTo(to[0] - from[0], to[1] - from[1]);
  const home = floors.find((f) => marks(f, door, walk).length);
  const doors = home ? marks(home, door, walk) : [];
  if (!home || !doors.length || !slot.gate.length) throw new Error('Innenraum: keine Tür');
  const inner = doors.map((d) => on(home, d.at));
  const landing = doors.map((d) => on(home, d.front));
  const out = new Map<string, { to: Point; dir: Dir }>();
  for (const { ch, floors: pair } of stairs) {
    const [a, b] = pair.map((id) => floors.find((f) => f.id === id));
    if (!a || !b) continue;
    for (const [from, to] of [
      [a, b],
      [b, a],
    ] as const) {
      const there = marks(to, ch, walk);
      marks(from, ch, walk).forEach((m, i) => {
        const t = there[Math.min(i, there.length - 1)];
        if (t) out.set(key(on(from, m.at)), { to: on(to, t.front), dir: look(on(to, t.at), on(to, t.front)) });
      });
    }
  }
  return {
    gate: slot.gate,
    porch: slot.porch,
    outward: look(slot.gate[0]!, slot.porch[0]!),
    open: slot.open,
    inner,
    landing,
    inward: look(inner[0]!, landing[0]!),
    stairs: out,
  };
}

/**
 * Felder einer Etage, die man von `from` aus zu Fuß erreicht (vier Nachbarn, nur über `walk`), als "u,v" in Lagen der
 * Etage (Spalte, Reihe von unten). Für die Tests der Pläne (P4: alles erreichbar, Sackgassen, Rückweg)
 */
export function reachInFloor(floor: InsideFloor, from: readonly [number, number], walk: (ch: string) => boolean) {
  const { w, h } = floorSize(floor);
  const at = (c: number, r: number) => planAt(floor, c, r);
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

// Prüfungen der Pläne (P4). Rein und schnell; die Tests jedes Pakets lassen sie über seine Etagen laufen.

/** Alle begehbaren Felder einer Etage als "c,r" */
function walkable(floor: InsideFloor, walk: (ch: string) => boolean): Set<string> {
  const { w, h } = floorSize(floor);
  const out = new Set<string>();
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) if (walk(planAt(floor, c, r))) out.add(cellKey(c, r));
  return out;
}

/** "c,r" → [c, r] */
const parseKey = (k: string): [number, number] => {
  const [c, r] = k.split(',').map(Number);
  return [c ?? 0, r ?? 0];
};

/** Die vier Felder eines Quadrats 2 × 2 mit linker unterer Ecke [c, r] */
const squareCells = (c: number, r: number) => [
  cellKey(c, r),
  cellKey(c + 1, r),
  cellKey(c, r + 1),
  cellKey(c + 1, r + 1),
];

/**
 * Begehbare Felder, die in keinem Quadrat 2 × 2 aus begehbaren Feldern liegen: Dort wäre ein Gang nur 1 Feld breit
 * (leer heißt: alle Gänge mindestens 2 breit)
 */
export function narrowSpots(floor: InsideFloor, walk: (ch: string) => boolean): FloorCell[] {
  const ok = walkable(floor, walk);
  const covered = new Set<string>();
  for (const k of ok) {
    const [c, r] = parseKey(k);
    const cells = squareCells(c, r);
    if (cells.every((x) => ok.has(x))) for (const x of cells) covered.add(x);
  }
  return [...ok].filter((k) => !covered.has(k)).map(parseKey);
}

/**
 * Schritte von den Feldern mit einem Zeichen aus `from` (Ziel, etwa die Tür oder die Treppe zurück) zu jedem begehbaren
 * Feld, über die vier Nachbarn (Breitensuche); nicht erreichbare Felder fehlen
 */
export function stepsFrom(floor: InsideFloor, from: (ch: string) => boolean, walk: (ch: string) => boolean) {
  const ok = walkable(floor, walk);
  const dist = new Map<string, number>();
  for (const k of ok) if (from(planAt(floor, ...parseKey(k)))) dist.set(k, 0);
  const todo = [...dist.keys()];
  for (let i = 0; i < todo.length; i++) {
    const k = todo[i]!; // i < Länge
    const [c, r] = parseKey(k);
    for (const [dc, dr] of NEAR) {
      const n = cellKey(c + dc, r + dr);
      if (ok.has(n) && !dist.has(n)) {
        dist.set(n, dist.get(k)! + 1); // k hat schon eine Weite
        todo.push(n);
      }
    }
  }
  return dist;
}

/** Eine Sackgasse: ihre Felder ("c,r") und wie tief sie ist (Schritte vom letzten Feld davor bis zu ihrem Ende) */
export type Pocket = { cells: readonly string[]; depth: number };

/** Brücken eines Graphen (Kanten, ohne die er zerfällt), nach Tarjan; als Paare [Elternteil, Kind] */
function bridgesOf(adj: ReadonlyMap<string, readonly string[]>): [string, string][] {
  const tin = new Map<string, number>();
  const low = new Map<string, number>();
  const out: [string, string][] = [];
  const visit = (u: string, parent: string | null) => {
    tin.set(u, tin.size);
    low.set(u, tin.get(u)!); // eben gesetzt
    for (const v of adj.get(u) ?? []) {
      if (v === parent) continue;
      if (tin.has(v)) {
        low.set(u, Math.min(low.get(u)!, tin.get(v)!)); // beide besucht
        continue;
      }
      visit(v, u);
      low.set(u, Math.min(low.get(u)!, low.get(v)!)); // beide besucht
      if (low.get(v)! > tin.get(u)!) out.push([u, v]);
    }
  };
  for (const u of adj.keys()) if (!tin.has(u)) visit(u, null);
  return out;
}

/** Die Seite eines Graphen ohne die Kante `cut`, die `start` enthält */
function sideOf(adj: ReadonlyMap<string, readonly string[]>, start: string, cut: readonly [string, string]) {
  const seen = new Set([start]);
  const todo = [start];
  while (todo.length) {
    const u = todo.pop()!; // nicht leer
    for (const v of adj.get(u) ?? [])
      if (!seen.has(v) && !(cut.includes(u) && cut.includes(v))) {
        seen.add(v);
        todo.push(v);
      }
  }
  return seen;
}

/** Wie tief die Felder `pocket` reichen: Schritte von den Feldern davor (`outside`) bis zu ihrem fernsten Feld */
function depthOf(pocket: ReadonlySet<string>, outside: ReadonlySet<string>): number {
  const dist = new Map<string, number>();
  for (const k of pocket) {
    const [c, r] = parseKey(k);
    if (NEAR.some(([dc, dr]) => outside.has(cellKey(c + dc, r + dr)))) dist.set(k, 1);
  }
  const todo = [...dist.keys()];
  for (let i = 0; i < todo.length; i++) {
    const k = todo[i]!; // i < Länge
    const [c, r] = parseKey(k);
    for (const [dc, dr] of NEAR) {
      const n = cellKey(c + dc, r + dr);
      if (pocket.has(n) && !dist.has(n)) {
        dist.set(n, dist.get(k)! + 1); // k hat schon eine Weite
        todo.push(n);
      }
    }
  }
  return Math.max(0, ...dist.values());
}

/**
 * Die Sackgassen einer Etage: Teile hinter einem Gang von 2 Feldern Breite, in denen kein Ziel liegt (`goal`: Tür,
 * Treppe, Bett, ein Ziel der Geschichte). Gezählt wird über die Quadrate 2 × 2 aus begehbaren Feldern: Ein Gang von
 * 2 Feldern ist eine Kette solcher Quadrate, ein Raum ein Gitter mit Schleifen. Jede Kante der Kette, ohne die das Netz
 * zerfällt (Brücke), trennt eine Seite ab; liegt auf ihren eigenen Feldern kein Ziel, ist sie eine Sackgasse. Geliefert
 * wird jede, auch die inneren einer längeren: Soll jede mit etwas enden, muss das am Ende liegen. Breitere Gänge (3 und
 * mehr) gelten als Raum, darum prüft der Rückweg (`stepsFrom`) zusätzlich, dass nichts weit weg liegt
 */
export function pockets(floor: InsideFloor, walk: (ch: string) => boolean, goal: (ch: string) => boolean): Pocket[] {
  const ok = walkable(floor, walk);
  const squares = new Set<string>();
  for (const k of ok) if (squareCells(...parseKey(k)).every((x) => ok.has(x))) squares.add(k);
  const adj = new Map<string, string[]>();
  for (const k of squares) {
    const [c, r] = parseKey(k);
    adj.set(
      k,
      NEAR.map(([dc, dr]) => cellKey(c + dc, r + dr)).filter((n) => squares.has(n)),
    );
  }
  const cellsOf = (side: Iterable<string>) => new Set([...side].flatMap((k) => squareCells(...parseKey(k))));
  const out: Pocket[] = [];
  for (const cut of bridgesOf(adj))
    for (const start of cut) {
      const side = sideOf(adj, start, cut);
      const rest = cellsOf([...squares].filter((k) => !side.has(k)));
      const own = new Set([...cellsOf(side)].filter((k) => !rest.has(k)));
      if ([...own].some((k) => goal(planAt(floor, ...parseKey(k))))) continue;
      out.push({ cells: [...own].sort(), depth: depthOf(own, rest) });
    }
  return out;
}

/**
 * Was an den Höhen einer Etage nicht stimmt (leer: alles gut): `levels` gleich groß wie der Plan, keine Höhe über `max`,
 * und zwischen zwei begehbaren Nachbarn höchstens eine Stufe. So geht es nur über Rampen hinauf, und an jeder höheren
 * Kante steht eine Wand: Es gibt kein Herunterfallen
 */
export function levelProblems(floor: InsideFloor, walk: (ch: string) => boolean, max: number): string[] {
  const out: string[] = [];
  const { w, h } = floorSize(floor);
  if (floor.levels && (floor.levels.length !== h || floor.levels.some((l) => l.length !== w)))
    out.push(`${floor.id}: Höhen nicht so groß wie der Plan`);
  for (const k of walkable(floor, walk)) {
    const [c, r] = parseKey(k);
    const here = levelAt(floor, c, r);
    if (here > max) out.push(`${floor.id} ${k}: Höhe ${here} über ${max}`);
    for (const [dc, dr] of [NEAR[0], NEAR[2]])
      if (walk(planAt(floor, c + dc, r + dr)) && Math.abs(levelAt(floor, c + dc, r + dr) - here) > 1)
        out.push(`${floor.id} ${k}: Kante zu ${cellKey(c + dc, r + dr)}`);
  }
  return out;
}

/** Der Absatz einer Treppe: die begehbaren Felder neben ihren Feldern (`ch`), die selbst keine Treppe sind */
export function stairLanding(floor: InsideFloor, ch: string, walk: (ch: string) => boolean): FloorCell[] {
  const ok = walkable(floor, walk);
  const out = new Set<string>();
  for (const k of ok) {
    const [c, r] = parseKey(k);
    if (planAt(floor, c, r) !== ch) continue;
    for (const [dc, dr] of NEAR) {
      const n = cellKey(c + dc, r + dr);
      if (ok.has(n) && planAt(floor, c + dc, r + dr) !== ch) out.add(n);
    }
  }
  return [...out].sort().map(parseKey);
}

/** Wie oft das Zeichen `ch` in einer Etage steht */
const countOf = (floor: InsideFloor, ch: string) => floor.rows.join('').split(ch).length - 1;

/**
 * Was an den Treppen-Paaren nicht stimmt (leer: alles gut): Jedes Zeichen gehört zu höchstens einem Paar und nicht der
 * Tür; es steht in genau seinen beiden Etagen, dort gleich oft und mindestens `width` mal (so breit wie ein Gang), mit
 * einem Absatz von mindestens `width` Feldern. Die Tür (`door.ch`) steht nur in ihrer Etage. Von der Etage der Tür aus
 * erreicht man über die Treppen jede Etage, und die erste Etage jedes Paars liegt näher an der Tür als die zweite
 */
export function stairProblems(
  floors: readonly InsideFloor[],
  stairs: readonly InsideStair[],
  door: { floor: string; ch: string },
  walk: (ch: string) => boolean,
  width = 2,
): string[] {
  const out: string[] = [];
  const chars = stairs.map((s) => s.ch);
  if (new Set(chars).size !== chars.length || chars.includes(door.ch)) out.push('Zeichen doppelt');
  for (const f of floors) if (f.id !== door.floor && countOf(f, door.ch)) out.push(`Tür in ${f.id}`);
  for (const s of stairs) out.push(...pairProblems(floors, s, walk, width));
  const far = floorSteps(stairs, door.floor);
  for (const f of floors) if (!far.has(f.id)) out.push(`${f.id} nicht über Treppen erreichbar`);
  for (const { ch, floors: pair } of stairs) {
    const [a, b] = pair.map((id) => far.get(id));
    if (a !== undefined && b !== undefined && a >= b) out.push(`Treppe ${ch}: falsch herum`);
  }
  return out;
}

/** Was an einem Treppen-Paar selbst nicht stimmt: wo es steht, wie breit, mit Absatz (`stairProblems`) */
function pairProblems(floors: readonly InsideFloor[], s: InsideStair, walk: (ch: string) => boolean, width: number) {
  const out: string[] = [];
  for (const f of floors) {
    const n = countOf(f, s.ch);
    const mine = s.floors.includes(f.id);
    if (!mine) {
      if (n) out.push(`Treppe ${s.ch} auch in ${f.id}`);
      continue;
    }
    if (n < width) out.push(`Treppe ${s.ch} in ${f.id} zu schmal`);
    if (stairLanding(f, s.ch, walk).length < width) out.push(`Treppe ${s.ch} in ${f.id} ohne Absatz`);
  }
  const [a, b] = s.floors.map((id) => floors.find((f) => f.id === id));
  if (!a || !b) out.push(`Treppe ${s.ch}: Etage fehlt`);
  else if (countOf(a, s.ch) !== countOf(b, s.ch)) out.push(`Treppe ${s.ch}: ungleich breit`);
  return out;
}

/** Wie viele Treppen jede Etage von der Etage der Tür trennt, nur in Richtung der Paare (erste → zweite) */
function floorSteps(stairs: readonly InsideStair[], doorFloor: string): Map<string, number> {
  const far = new Map([[doorFloor, 0]]);
  for (let round = 0; round < stairs.length; round++)
    for (const { floors: pair } of stairs) {
      const near = far.get(pair[0]);
      if (near !== undefined && !far.has(pair[1])) far.set(pair[1], near + 1);
    }
  return far;
}

/**
 * Das Zeichen des Wegs zurück zur Tür aus einer Etage: in der Etage der Tür die Tür, sonst die Treppe, deren Paar die
 * Etage als zweite (fernere) nennt. Für den Rückweg (`stepsFrom`) und später den Wegweiser
 */
export function wayBack(floorId: string, stairs: readonly InsideStair[], door: { floor: string; ch: string }) {
  return floorId === door.floor ? door.ch : stairs.find((s) => s.floors[1] === floorId)?.ch;
}
