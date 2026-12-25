// Die Echsen im Sand der Wüstenwelt (#217 Review der Wüste, Vorschlag 8 „Kleine Dinge zwischen den Orten“, vom Vater
// nach dem Feinschliff gewünscht) – rein, ohne DOM und Three.js: wo sie liegen und was sie gerade tun. Zwischen den Orten
// lagen weite, flache Sandflächen ohne Lohn. Dort sonnen sich jetzt `ECHSEN` Sandskinks, je einer mitten im freien Sand
// (ringsum `CLEAR` Felder nur freier Sand, weg vom Zeltbett, weit auseinander); kommt die Figur nah (`NEAR`), gräbt sich
// der Skink zappelnd ein (`DIG_MS`), ein kleiner Sandbuckel bleibt. Ist sie wieder weit genug weg (`FAR`), taucht er nach
// einer Weile wieder auf (`WAIT_MS` und Streuung je Echse und Mal, nie im Takt). Abends gräbt er sich ein, morgens kommt
// er wieder. Stumm, nur Bild: nichts wird gespeichert, keine Regel ändert sich, das Kind kann nichts falsch machen, und
// Glitzi führt nicht hin (was nur schön anzusehen ist, bekommt keine Sehenswürdigkeit). Bild:
// mitwachsen-sand-echse-look.ts. Teil des Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Echse)

import type { Point } from '../../../../data/games/mitwachsen';
import { hash } from '../../../../lib/games/rng';
import type { World } from '../../mitwachsen-world';
import { soft } from './mitwachsen-sand-spuren';
import { openSand } from './mitwachsen-sand-wetter';

/** So viele Echsen je Wüste (höchstens; so viele, wie freie Plätze weit genug auseinander liegen) */
export const ECHSEN = 4;
/** So viele Felder ringsum (Schachbrett) liegt nur freier Sand: Sie liegt zwischen den Orten, nie an einem Weg */
export const CLEAR = 2;
/** So weit (Luftlinie, Felder) liegen zwei Echsen mindestens auseinander, und so weit liegt jede vom Zeltbett */
export const APART = 10;
export const FROM_BED = 8;
/** Kommt die Figur so nah (Luftlinie, Felder), gräbt sie sich ein; erst wenn sie weiter als `FAR` weg ist, kommt sie wieder */
export const NEAR = 2.5;
export const FAR = 4.5;
/** So lange (ms) gräbt sie sich ein und taucht sie wieder auf */
export const DIG_MS = 700;
export const RISE_MS = 900;
/** So lange (ms) bleibt sie mindestens im Sand, nachdem die Figur weg ist, dazu je Echse und Mal bis `WAIT_SPREAD` */
export const WAIT_MS = 6000;
export const WAIT_SPREAD = 8000;
/** Ab so viel Nacht (`RideAt.night`, 0 … 1) gräbt sie sich ein, bis zum Morgen */
export const DUSK = 0.3;

/** Was eine Echse gerade tut: in der Sonne, eingraben, im Sand, auftauchen; seit `since` (ms) */
export type EchsePhase = 'sonnt' | 'graebt' | 'weg' | 'taucht';
export type EchseMem = { readonly phase: EchsePhase; readonly since: number };

/** Eine Echse: Nummer, Feld, Kurs (Bogenmaß; ungefähr nach Osten oder Westen, so sieht man sie in 2D von der Seite) */
export type Echse = {
  readonly i: number;
  readonly at: Point;
  readonly yaw: number;
  readonly dx: number;
  readonly dy: number;
};

const key = (x: number, y: number) => `${x},${y}`;
/** Freier Sand für eine Echse: frei (kein Ding, kein Weg, kein Gleis, keine Düne, nicht die Wiese ums Bett) */
const free = (world: World, x: number, y: number) => {
  const c = world.cell(x, y);
  return openSand(world, x, y) && soft(c) && !c.trail && !c.ride && !c.garden;
};

const placed = new WeakMap<World, readonly Echse[]>();
/**
 * Die Echsen dieser Welt (je Welt einmal): Felder der Wüste, die man vom Zeltbett erreicht, mit nur freiem Sand ringsum
 * (`CLEAR`), mindestens `FROM_BED` vom Zeltbett; in fester Reihenfolge nach Seed und Feld, jede mindestens `APART` von
 * den anderen. Leer ohne Wüste
 */
export function echsenOf(world: World): readonly Echse[] {
  let out = placed.get(world);
  if (out) return out;
  const bed = world.homes.sand?.bed;
  const list: Echse[] = [];
  if (bed) {
    const ok = new Set<string>();
    const spots = world.spotsOf('sand').filter(([x, y]) => {
      if (Math.hypot(x - bed[0], y - bed[1]) < FROM_BED) return false;
      for (let dy = -CLEAR; dy <= CLEAR; dy++)
        for (let dx = -CLEAR; dx <= CLEAR; dx++) if (!free(world, x + dx, y + dy)) return false;
      ok.add(key(x, y));
      return true;
    });
    const order = spots
      .map((p) => ({ p, h: hash(world.seed, p[0] * 7919 + p[1], 801) }))
      .sort((a, b) => a.h - b.h || a.p[0] - b.p[0] || a.p[1] - b.p[1]);
    for (const { p } of order) {
      if (list.length >= ECHSEN) break;
      if (list.some((e) => Math.hypot(e.at[0] - p[0], e.at[1] - p[1]) < APART)) continue;
      const i = list.length;
      const h = hash(world.seed, i, 802);
      const yaw = (h % 2 ? 0 : Math.PI) + (((h >>> 3) % 61) - 30) / 100; // nach Osten oder Westen, etwas schräg
      // nicht genau mitten im Feld: etwas versetzt, wie hingelaufen
      const [dx, dy] = [(((h >>> 9) % 41) - 20) / 100, (((h >>> 15) % 31) - 15) / 100];
      list.push({ i, at: p, yaw, dx, dy });
    }
  }
  out = list;
  placed.set(world, out);
  return out;
}

/** Wie lange (ms) Echse `i` nach dem Eingraben `since` mindestens im Sand bleibt: je Echse und Mal verschieden */
export const waitOf = (i: number, since: number) => WAIT_MS + (hash(i, Math.floor(since), 803) % WAIT_SPREAD);

/**
 * Der nächste Zustand einer Echse zur Zeit `now` (ms): `d` Abstand der Figur (Felder), `dark` ob Abend oder Nacht ist.
 * In der Sonne gräbt sie sich ein, sobald die Figur nah ist oder es dunkel wird; im Sand bleibt sie, solange die Figur
 * nicht weit genug weg ist (dann zählt die Wartezeit von vorn) oder es dunkel ist, dann taucht sie auf; kommt die Figur
 * beim Auftauchen nah, gräbt sie sich gleich wieder ein (vom halben Weg an, ohne Sprung)
 */
export function echseNext(i: number, mem: EchseMem, d: number, dark: boolean, now: number): EchseMem {
  const t = now - mem.since;
  switch (mem.phase) {
    case 'sonnt':
      return d <= NEAR || dark ? { phase: 'graebt', since: now } : mem;
    case 'graebt':
      return t >= DIG_MS ? { phase: 'weg', since: now } : mem;
    case 'weg':
      if (d <= FAR || dark) return { phase: 'weg', since: now };
      return t >= waitOf(i, mem.since) ? { phase: 'taucht', since: now } : mem;
    case 'taucht': {
      if (d <= NEAR || dark) {
        const up = Math.min(1, t / RISE_MS); // schon so weit oben: von dort aus wieder hinein
        return { phase: 'graebt', since: now - (1 - up) * DIG_MS };
      }
      return t >= RISE_MS ? { phase: 'sonnt', since: now } : mem;
    }
  }
}

/** Erster Zustand, wenn die Echse zum ersten Mal gefragt wird: in der Sonne, außer die Figur ist schon nah oder es ist dunkel */
export const echseFirst = (d: number, dark: boolean, now: number): EchseMem =>
  d <= NEAR || dark ? { phase: 'weg', since: now } : { phase: 'sonnt', since: now };

/**
 * Wie tief die Echse gerade im Sand ist (0 ganz draußen … 1 ganz drin) und wie sehr sie zappelt (0 … 1); bei
 * reduzierter Bewegung (oder „Kamera bewegen: aus“) ohne Zwischenschritte: draußen oder drin, nie zappelnd
 */
export function echseDepth(mem: EchseMem, now: number, still: boolean): { depth: number; wiggle: number } {
  const t = Math.max(0, now - mem.since);
  if (mem.phase === 'sonnt') return { depth: 0, wiggle: 0 };
  if (mem.phase === 'weg') return { depth: 1, wiggle: 0 };
  if (still) return { depth: mem.phase === 'graebt' ? 1 : 0, wiggle: 0 };
  if (mem.phase === 'graebt') {
    const q = Math.min(1, t / DIG_MS);
    return { depth: q * q * (3 - 2 * q), wiggle: 1 - q };
  }
  const q = Math.min(1, t / RISE_MS);
  return { depth: 1 - q * q * (3 - 2 * q), wiggle: 0.4 * (1 - q) };
}

/**
 * Hebt die Echse in der Sonne gerade den Kopf? Je Echse in Abschnitten von 4 s einmal für 0,8 s an einer anderen Stelle,
 * in jedem dritten Abschnitt gar nicht: nie im Takt
 */
export function headUp(i: number, now: number): boolean {
  const block = Math.floor(now / 4000);
  const h = hash(i, block, 804);
  if (h % 3 === 0) return false;
  const at = (h >>> 2) % 3000;
  const t = now - block * 4000;
  return t >= at && t < at + 800;
}
