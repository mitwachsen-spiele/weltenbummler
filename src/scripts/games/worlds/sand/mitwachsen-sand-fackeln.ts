// Pyramide außen, Stufe 1 (#217 Aufgabe 11, Plan docs/games/wuestenwelt.md; Entwurf Teil D) – rein, ohne DOM: die sechs
// Feuerschalen, die Sturmglocke und die schlafende Tür. Läuft das Kind gegen eine kalte Feuerschale (oder tippt sie
// an), pustet Glitzi einen Funken hinein, und die Flamme springt mit einem weichen „wuff“ auf (`fackel`, je Schale ein
// Ton höher: C4 D4 E4 G4 A4 C5). Sie brennt für immer: gespeichert sofort in `packs.sand.fackeln` (die Nummern der
// brennenden Schalen, nach dem Muster der Brückenschalter der Wolkenwelt), kein neues Format des Spielstands. Läuft es
// gegen eine brennende Schale, bleibt es stehen, und Glitzi hält kurz die Hände warm (`warm`, still). Mit jeder Flamme
// dreht sich die Sturmglocke langsamer, die Haube wird heller; brennt die sechste, zieht der Sturm einmal für immer ab
// (`sturm`, etwa 10 s, `leaving`). „Sturm fort“ folgt aus den Schalen (`stormGone`) und wird nicht doppelt gespeichert.
// Solange der Sturm da ist, schiebt er sanft zurück, wer in die Türnische will (`wind`, ein leises Rauschen einmal je
// Annäherung: Wer gedrückt hält, hört es nur beim ersten Mal, erst nach 1,5 s ohne Drücken wieder); die Felder bleiben dieselben, die Welt wird nicht neu gebaut, nichts rückt. Danach
// liegt die schlafende Tür frei: Sie antwortet wie seit Aufgabe 5 (mitwachsen-sand-orte.ts, tiefes Summen höchstens
// zweimal am Tag). Ist sie wach (#234 P2, `doorAwake`: Stufe 4, `PYRAMIDE_LIVE`, über Schlaf, und seit dieser Aufgabe
// erst, wenn alle sechs Schalen brennen), antwortet sie heller (`doorStage`); wach geht es hinein (#234 P5, `InsideSlot.open` in index.ts).
// Glitzi führt zur nächsten kalten Schale, bis alle brennen (`FACKEL_SIGHT`). Bild und Ton:
// mitwachsen-sand-pyramide-look.ts, mitwachsen-sand-feuer-look.ts und mitwachsen-sand-sturm-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Pyramide außen)

import type { Point } from '../../../../data/games/mitwachsen';
import { SAND, pyramidBlock, type Spot } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import { FEUERSCHALEN as F, STURM } from '../../../../data/games/worlds/sand/mitwachsen-sand-pyramide';
import type { Age } from '../../../../data/games/mitwachsen-stage';
import type { SandortEvent, WorldRules } from '../../mitwachsen-pack-types';
import type { Sight } from '../../mitwachsen-sight';
import { doorAwake } from '../../mitwachsen-stage-door';
import type { World } from '../../mitwachsen-world';
import type { Cell } from '../../mitwachsen-cell';
import { DOOR_NOTE, bowlSpots, doorSpots } from './mitwachsen-sand';
import { sandField } from './mitwachsen-sand-rutsche';

type Packs = Readonly<Record<string, unknown>>;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const key = (x: number, y: number) => `${x},${y}`;

/** Schlüssel im Spielstand der Wüste (`packs.sand.fackeln`): die Nummern der brennenden Feuerschalen */
export const FACKELN_KEY = 'fackeln';

/** Nummern der brennenden Feuerschalen (0 … 5, in `SAND.bowls`: erst die an der Tür, dann die am Weg); kaputt: keine */
export function litOf(packs: Packs): ReadonlySet<number> {
  const sand = packs.sand;
  const list = isRecord(sand) ? sand[FACKELN_KEY] : undefined;
  if (!Array.isArray(list)) return new Set();
  return new Set(list.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < F.count));
}

/** Neuer Spielstand der Pakete mit dieser Schale an (sortiert, ohne doppelte); andere Einträge bleiben */
export function withLit(packs: Packs, n: number): Record<string, unknown> {
  const sand = isRecord(packs.sand) ? packs.sand : {};
  const lit = [...new Set([...litOf(packs), n])].sort((a, b) => a - b);
  return { ...packs, sand: { ...sand, [FACKELN_KEY]: lit } };
}

/** Ist der Sturm fort (alle sechs Schalen brennen)? Folgt aus den Schalen, wird nicht eigens gespeichert */
export const stormGone = (packs: Packs): boolean => litOf(packs).size >= F.count;

/** Die Tür der Pyramide: im Sturm, frei und schlafend, wach (#234 P2: Stufe, Schalter, über Schlaf) */
export type DoorStage = 'sturm' | 'schlaeft' | 'wach';
export function doorStage(packs: Packs, age: Age = 3): DoorStage {
  if (!stormGone(packs)) return 'sturm';
  return doorAwake(packs, 'pyramide', age) ? 'wach' : 'schlaeft';
}

/** Eine Feuerschale in dieser Welt: Feld, Nummer, groß (an der Tür) oder klein (am Weg) */
export type Bowl = { at: Point; n: number; big: boolean };

/**
 * Die Pyramide in dieser Welt (Felder der Karte): jedes Fußfeld mit seinem Abstand zum Rand (`d`, 0 außen … 11 in der
 * Mitte; daraus die Stufe), die Felder der Tür (`door`, hinter der Türnische) und der Türnische (`niche`), die Richtung
 * aus der Tür in die Nische (`face`), die sechs Feuerschalen, die Mitte der Pyramide und der Sturmglocke (Felder,
 * Bruchteile) und die Richtung von der Pyramide zum Tor (`toGate`)
 */
export type Pyramid = {
  cells: ReadonlyMap<string, number>;
  door: readonly Point[];
  niche: readonly Point[];
  face: Point;
  bowls: readonly Bowl[];
  centre: readonly [number, number];
  bell: readonly [number, number];
};

const pyramids = new WeakMap<World, Pyramid | null>();
/** Die Pyramide dieser Welt (je Welt einmal), null ohne Wüste */
export function pyramidOf(world: World): Pyramid | null {
  const known = pyramids.get(world);
  if (known !== undefined) return known;
  const at = sandField(world);
  const g = world.gates.get('sand');
  let out: Pyramid | null = null;
  if (at && g) {
    const { x0, y0, x1, y1 } = pyramidBlock();
    const cells = new Map<string, number>();
    for (let v = y0; v <= y1; v++)
      for (let u = x0; u <= x1; u++) {
        const p = at(u, v);
        if (world.cell(...p).deco === 'pyramide') cells.set(key(...p), Math.min(u - x0, x1 - u, v - y0, y1 - v));
      }
    const door: Point[] = [];
    for (let u = SAND.door.x0; u <= SAND.door.x1; u++) door.push(at(u, y0 + SAND.door.depth));
    const bowls = bowlSpots().map((s: Spot, n): Bowl => ({ at: at(...s), n, big: n < SAND.bowls.door.length }));
    // die Lage ist eine Abbildung ohne Knick (`sandField`): auch Bruchteile liegen richtig
    const [cu, cv] = [(x0 + x1) / 2, (y0 + y1) / 2];
    out = {
      cells,
      door,
      niche: doorSpots().map((s) => at(...s)),
      face: [-g.out[0], -g.out[1]],
      bowls,
      centre: at(cu, cv),
      bell: at(cu, cv + STURM.back),
    };
  }
  pyramids.set(world, out);
  return out;
}

/** Die Feuerschale auf dem Feld (x, y), sonst undefined */
export const bowlAt = (world: World, x: number, y: number): Bowl | undefined =>
  pyramidOf(world)?.bowls.find((b) => b.at[0] === x && b.at[1] === y);

const STRAIGHT: readonly Point[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
/** Ein Feld ohne Ding oder eine Stufe der Treppe vor der Tür (Aufgabe 11c: der Absatz in der Nische ist eine) */
const open = (c: Cell) => !c.deco || c.deco === 'pyramidentreppe';

/**
 * Liegt (x, y) in der Türnische? Ein Feld, das selbst nicht Pyramide ist, ein oder zwei Felder geradeaus vor der Tür
 * (Fußfeld der Pyramide mit `DOOR_NOTE`): so tief ist die Nische (`SAND.door.depth`), die Treppe davor beginnt drei weg.
 * Seit Aufgabe 11c liegt in der Nische der Absatz der Treppe (`pyramidentreppe`), sonst kein Ding
 */
export function inNiche(cell: (x: number, y: number) => Cell, x: number, y: number): boolean {
  if (!open(cell(x, y))) return false;
  return STRAIGHT.some(([dx, dy]) => {
    for (let k = 1; k <= SAND.door.depth; k++) {
      const c = cell(x + dx * k, y + dy * k);
      if (c.deco === 'pyramide' && c.note === DOOR_NOTE) return true;
      if (!open(c)) return false;
    }
    return false;
  });
}

/**
 * Was gerade geschieht (nur Bild und Ton, nicht gespeichert): je Schale der Takt, an dem Glitzi sie anpustete, der Takt,
 * an dem der Sturm abzog, wann zuletzt Glitzi die Hände wärmte und wann zuletzt jemand gegen den Wind drückte
 */
const memo = {
  puffs: new Map<number, number>(),
  left: undefined as number | undefined,
  warm: undefined as { n: number; tick: number } | undefined,
  wind: -Infinity,
};

/** Vergessen, was gerade geschah (für Tests und eine neue Welt) */
export function forgetFackeln() {
  memo.puffs.clear();
  memo.left = undefined;
  memo.warm = undefined;
  memo.wind = -Infinity;
}

/** Eine neue oder gewechselte Welt beginnt wieder bei Takt 0: Einträge aus der Zukunft vergessen */
function forgetLater(tick: number) {
  for (const [n, t] of memo.puffs) if (t > tick) memo.puffs.delete(n);
  if (memo.left !== undefined && memo.left > tick) memo.left = undefined;
  if (memo.warm && memo.warm.tick > tick) memo.warm = undefined;
  if (memo.wind > tick) memo.wind = -Infinity;
}

/**
 * Wie weit Glitzis Funke zur Schale `n` ist (0 … 1 fliegt er, 1 … 1 + grow/puff springt die Flamme auf), undefined:
 * gerade kein Pusten (`frac` der Bruchteil des laufenden Takts)
 */
export function puffAt(n: number, tick: number, frac = 0): number | undefined {
  forgetLater(tick);
  const t = memo.puffs.get(n);
  if (t === undefined) return undefined;
  const p = (tick - t + frac) / F.puff;
  return p >= 0 && p < 1 + F.grow / F.puff ? p : undefined;
}

/** Wie weit der Sturm gerade abzieht (0 … 1 über `STURM.leave` Takte), undefined: gerade nicht */
export function leaving(tick: number, frac = 0): number | undefined {
  forgetLater(tick);
  if (memo.left === undefined) return undefined;
  const p = (tick - memo.left + frac) / STURM.leave;
  return p >= 0 && p < 1 ? p : undefined;
}

/** Hält Glitzi gerade die Hände warm, vor welcher Schale und wie weit (0 … 1)? */
export function warmAt(tick: number, frac = 0): { n: number; p: number } | undefined {
  forgetLater(tick);
  if (!memo.warm) return undefined;
  const p = (tick - memo.warm.tick + frac) / F.warm;
  return p >= 0 && p < 1 ? { n: memo.warm.n, p } : undefined;
}

type Answers = { push(e: SandortEvent): unknown };

/** Glitzi pustet die kalte Schale `n` auf (x, y) an: gespeichert, Ton je Zahl; die sechste weckt den Abzug des Sturms */
function light(s: Parameters<WorldRules['bump']>[0], n: number, x: number, y: number, events: Answers) {
  s.packs = withLit(s.packs, n);
  memo.puffs.set(n, s.tick);
  const lit = litOf(s.packs).size;
  events.push({ type: 'sandort', x, y, ort: 'fackel', n: lit });
  if (lit < F.count) return;
  memo.left = s.tick;
  events.push({ type: 'sandort', x, y, ort: 'sturm' });
}

/**
 * Feuerschalen, Sturm und Tür beim Hineinlaufen oder Antippen: eine kalte Schale wird angezündet, vor einer brennenden
 * wärmt Glitzi die Hände (beides: die Figur bleibt stehen, true); im Sturm schiebt der Wind aus der Türnische zurück
 * (true); sonst nichts (false, dann antworten die Orte wie seit Aufgabe 5)
 */
export const fackelBump: WorldRules['bump'] = (s, c, x, y, events, { walks, cell }) => {
  if (c.region !== 'sand') return false;
  forgetLater(s.tick);
  if (c.deco === 'feuerschale') {
    const n = c.note ?? -1;
    if (n < 0 || n >= F.count) return false;
    if (!litOf(s.packs).has(n)) light(s, n, x, y, events);
    else if (!warmAt(s.tick)) {
      memo.warm = { n, tick: s.tick };
      events.push({ type: 'sandort', x, y, ort: 'warm' });
    }
    return true;
  }
  if (stormGone(s.packs)) return false;
  // im Sturm: Türnische und Tür liegen in der Glocke, der Wind schiebt sanft zurück
  const door = c.deco === 'pyramide' && c.note === DOOR_NOTE;
  if ((walks && inNiche(cell, x, y)) || door) {
    // einmal je Annäherung: still, solange das Kind dagegen drückt (sonst rauschte es beim Halten im Takt)
    if (s.tick - memo.wind >= F.wind) events.push({ type: 'sandort', x, y, ort: 'wind' });
    memo.wind = s.tick;
    return true;
  }
  return false;
};

/**
 * Glitzi führt zur nächsten kalten Feuerschale, bis alle sechs brennen (eine Sehenswürdigkeit für alle Schalen, ihre
 * Felder die noch kalten, gefunden mit der sechsten). Der Ruf ist ein leises „wuff“; kein Gold beim Hinführen, Gold trägt nur der Rand der Schale selbst
 */
export const FACKEL_SIGHT: Sight = {
  id: 'sand:feuerschalen',
  cells: (world, s) => {
    const lit = litOf(s.packs);
    return pyramidOf(world)?.bowls.flatMap((b) => (lit.has(b.n) ? [] : [b.at])) ?? [];
  },
  done: (s) => stormGone(s.packs),
  call: (_, [x, y]) => ({ type: 'sandort', x, y, ort: 'fackel', n: 0 }),
  color: '#f59a34',
};
