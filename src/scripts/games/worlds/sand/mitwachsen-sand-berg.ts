// Höhe der Sandberge am Rand der Wüstenwelt (#217 Aufgabe 2b „Rand Sandberge“, Plan docs/games/wuestenwelt.md, Entwurf
// „Der Rand neu“, Variante 1): ein Wall aus hohen, runden Dünen. Die Felder bleiben, wie der Grundriss sie legt (fest,
// Gegend `border`, Höhe des Bodens); nur ihre Höhe im Bild steht beim Bau in `Cell.note` (Zehntel eines Blocks über dem
// Boden), so zeichnen 2D und 3D dieselben Dünen (mitwachsen-sand-berg-look.ts). Die innerste Reihe liegt mindestens zwei
// über jedem begehbaren Nachbarn (Regel „Kante statt Treppe“), dann steigen sie in einem runden Bogen an, im Süden auf 3
// bis 4 Blöcke, im Norden hinter der Pyramide bis 6, die Kämme geschwungen, nach außen fallen sie wieder ab. Vor einem Feld, auf dem man steht, steigen
// sie zur Kamera hin nur so steil wie die Sichtlinie in 2D (so hoch wie die anderen Ränder vorn), und zwei Nachbarn liegen
// nie mehr als `SAND.berg.step` auseinander: runde Formen, keine Stufen, keine Wand. Rein und deterministisch (hängt
// nur von der Lage in der Wüste ab), Teil des Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Aufgabe 2b)

import { SAND } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import type { Cell } from '../../mitwachsen-cell';

const key = (x: number, y: number) => `${x},${y}`;
const AROUND = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

/** Steht man auf dem Feld (nicht fest, kein Wasser, kein Tor)? */
export const standOn = (c: Cell | undefined): c is Cell => !!c && !c.solid && !c.gate && c.ground !== 'water';

/** Ist das Feld ein Sandberg? */
export const isBerg = (c: Cell | undefined): c is Cell => !!c && c.deco === 'sandberg';

/** Höhe eines Sandbergs über seinem Boden in Blöcken (aus `Cell.note`), sonst 0 */
export const bergHeight = (c: Pick<Cell, 'deco' | 'note'>) => (c.deco === 'sandberg' ? (c.note ?? 0) / 10 : 0);

/**
 * So hoch muss ein Sandberg bei (x, y) mindestens sein (über seinem Boden): zwei über jedem Nachbarn, auf dem man steht
 * (auch schräg; eine Düne der Wüste liegt eine Stufe höher), sonst 0 (tiefer im Wall). `cellAt` liefert nur die Felder
 * der Wüste (die Landschaft draußen hinter dem Wall zählt nicht)
 */
export function needAt(c: Cell, x: number, y: number, cellAt: (x: number, y: number) => Cell | undefined): number {
  let need = 0;
  for (const [dx, dy] of AROUND) {
    const n = cellAt(x + dx, y + dy);
    if (standOn(n)) need = Math.max(need, n.h - c.h + SAND.berg.foot);
  }
  return need;
}

/**
 * Höchste Höhe der Sandberge an der Lage [quer, nach Norden] im Grundriss (`SAND.berg`): im Süden `south`, im Norden
 * `north`, dazwischen weich (glatte Stufe), die Kämme geschwungen (Welle quer und längs, bis `wave` niedriger)
 */
export function crestAt(u: number, v: number): number {
  const { south, north, wave } = SAND.berg;
  const [, cy] = SAND.centre;
  const t = Math.max(0, Math.min(1, (v - (cy - SAND.shape.ry)) / (2 * SAND.shape.ry)));
  const top = south + (north - south) * t * t * (3 - 2 * t);
  const w = 0.5 + 0.5 * Math.sin(u * 0.37 + v * 0.23) * Math.cos(u * 0.19 - v * 0.31);
  return top * (1 - wave * w);
}

/** Die gebaute Wüste: alle Felder (`map`), die Felder der Wüste (`realm`) */
type Built = { map: Map<string, Cell>; realm: ReadonlySet<string> };
const cellIn = ({ map, realm }: Built, x: number, y: number) => (realm.has(key(x, y)) ? map.get(key(x, y)) : undefined);

/**
 * Die Sandberge der Wüste, je Sandberg der Abstand zum nächsten Feld der Wüste, auf dem man steht (`inner`), und der
 * Abstand nach außen, zum nächsten Feld, das nicht mehr zur Wüste gehört (`outer`; Reihen, auch schräg; Breitensuche)
 */
function distances(w: Built): { bergs: [number, number][]; inner: Map<string, number>; outer: Map<string, number> } {
  const bergs: [number, number][] = [];
  const inner: [number, number][] = [];
  const outer: [number, number][] = [];
  for (const k of w.realm) {
    const [x, y] = k.split(',').map(Number) as [number, number];
    const c = w.map.get(k);
    if (isBerg(c)) {
      bergs.push([x, y]);
      if (AROUND.some(([dx, dy]) => !w.realm.has(key(x + dx, y + dy)))) outer.push([x, y]);
    } else if (standOn(c)) inner.push([x, y]);
  }
  return { bergs, inner: spread(w, inner, 0), outer: spread(w, outer, 1) };
}

/** Breitensuche über die Sandberge der Wüste ab `from` (Abstand dort `start`): Abstand je Feld als "x,y" */
function spread(w: Built, from: [number, number][], start: number): Map<string, number> {
  const dist = new Map<string, number>(from.map(([x, y]) => [key(x, y), start]));
  const queue = [...from];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]!;
    const d = dist.get(key(x, y))!; // nur Felder mit Abstand kommen in die Liste
    for (const [dx, dy] of AROUND) {
      const k = key(x + dx, y + dy);
      if (dist.has(k) || !isBerg(cellIn(w, x + dx, y + dy))) continue;
      dist.set(k, d + 1);
      queue.push([x + dx, y + dy]);
    }
  }
  return dist;
}

/**
 * Höhe eines Sandbergs vor dem Glätten: runder Anstieg über `rise` Reihen vom Fuß (`foot`) bis zum Kamm an seiner Lage
 * [quer, nach Norden] im Grundriss, `d` Reihen vom nächsten Feld, auf dem man steht; nach außen (`e` Reihen bis zum
 * Rand der Wüste) fällt er wieder ab, die äußerste Reihe `back` mal so hoch wie der Kamm; vor einem Feld, auf dem man
 * steht (in derselben Spalte nach Norden, `s` Reihen), nur so steil wie die Sichtlinie in 2D
 */
function rawHeight(u: number, v: number, d: number, e: number, s: number | undefined): number {
  const { foot, rise, slope, back } = SAND.berg;
  const crest = Math.max(foot, crestAt(u, v));
  const up = foot + (crest - foot) * Math.sin((Math.PI / 2) * Math.min(1, (d - 1) / rise));
  const h = Math.min(up, crest * (back + (1 - back) * Math.min(1, e - 1)));
  return s === undefined ? h : Math.min(h, foot + slope * (s - 1));
}

/** Reihen bis zum nächsten Feld der Wüste nach Norden in derselben Spalte, auf dem man steht (höchstens 6) */
function frontOf(w: Built, x: number, y: number): number | undefined {
  for (let s = 1; s <= 6; s++) if (standOn(cellIn(w, x, y - s))) return s;
  return undefined;
}

/** Runde Formen: Nachbarn höchstens `step` auseinander (schräg 1,4-mal; das Höhere sinkt), bis nichts mehr sinkt */
function smooth(bergs: readonly [number, number][], heights: Map<string, number>) {
  const { step } = SAND.berg;
  for (let more = true; more;) {
    more = false;
    for (const [x, y] of bergs) {
      const k = key(x, y);
      const was = heights.get(k)!; // jeder Sandberg hat eine Höhe
      let h = was;
      for (const [dx, dy] of AROUND) {
        const n = heights.get(key(x + dx, y + dy));
        if (n !== undefined) h = Math.min(h, n + step * (dx && dy ? 1.4 : 1));
      }
      if (h < was - 1e-9) {
        heights.set(k, h);
        more = true;
      }
    }
  }
}

/**
 * Die Höhen der Sandberge der gebauten Wüste setzen (`map`, Felder `realm`): je Feld Sandberg seine Höhe in `Cell.note`.
 * `planOf` liefert die Lage im Grundriss [quer, nach Norden] (die Sandberge an der Sandspur vom Gang haben keine: dort
 * wie im Süden). Schritte: Abstand zum nächsten Feld der Wüste, auf dem man steht, und nach außen (`distances`); runder
 * Anstieg bis zum Kamm und nach außen wieder ab, zur Kamera hin (Süden im Bild, +y) vor einem Feld, auf dem man steht, höchstens `foot` + `slope` je Reihe
 * (`rawHeight`); dann keine zwei Nachbarn weiter als `step` auseinander (`smooth`); zuletzt die Regel am Rand
 * (`needAt`). Liefert die Zahl der Sandberge
 */
export function bergHeights(
  map: Map<string, Cell>,
  realm: ReadonlySet<string>,
  planOf: (x: number, y: number) => readonly [number, number] | undefined,
): number {
  const w: Built = { map, realm };
  const { bergs, inner, outer } = distances(w);
  const south = SAND.centre[1] - SAND.shape.ry;
  const heights = new Map<string, number>();
  for (const [x, y] of bergs) {
    const [u, v] = planOf(x, y) ?? [0, south];
    const [d, e] = [inner.get(key(x, y)) ?? SAND.berg.rise + 1, outer.get(key(x, y)) ?? 3];
    heights.set(key(x, y), rawHeight(u, v, d, e, frontOf(w, x, y)));
  }
  smooth(bergs, heights);
  for (const [x, y] of bergs) {
    const k = key(x, y);
    const c = map.get(k)!; // ein Sandberg der Liste
    const h = Math.max(
      heights.get(k)!,
      needAt(c, x, y, (px, py) => cellIn(w, px, py)),
      SAND.berg.foot,
    );
    map.set(k, { ...c, note: Math.round(h * 10) });
  }
  return bergs.length;
}
