// Die beiden Lavaschwimmer der Lava-Welt (#137 Aufgabe 5 „Acht Feuerwesen“) – rein, ohne DOM: Lavawal und
// Glutseepferdchen leben in der Lava, kommen nie an Land und folgen nicht. Es gibt kein Tier von ihnen, das umherläuft
// (`herd` 0 in `REGIONS`); ihr Paket zeichnet sie (mitwachsen-lava-schwimmer-look.ts) und meldet, wann das Kind sie
// trifft. Getroffen gilt die Kennung des ersten Tiers ihrer Art (`animalId`), wie bei den Tieren an Land: So zeigen
// Leiste und Album sie farbig.
// - Glutseepferdchen: wippt in der Glutpfütze am Kachelofen-Bett. Kommt die Figur an die Pfütze (ein Feld daneben, auch
//   schräg, oder sie läuft gegen die Lava), ist es getroffen (`wesen`, gleich gespeichert): Es hüpft aus der Lava und
//   plumpst zurück, ein Kranz aus Glutfunken, sein „plipp-plipp“. Die Pfütze erkennt die Regel an ihrer Größe: höchstens
//   vier Felder Lava ringsum (`smallLava`), der Glutsee und der Rand sind viel größer.
// - Lavawal: schwimmt im Glutsee um die Insel des Kochtopfbergs (`WAL_LOOP`, innen an der Runde des Topfboots). Getroffen
//   vom Topfboot aus: Am ersten Höhepunkt an der Tierinsel taucht er neben dem Boot auf und pustet (`pass` in
//   mitwachsen-topf.ts). Glitzi führt zum Topfboot (`WAL_SIGHT` in mitwachsen-topf.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Tiere)

import { animalId, type Point } from '../../../../data/games/mitwachsen';
import { LAVA } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell } from '../../mitwachsen-cell';
import type { WorldRules } from '../../mitwachsen-pack-types';
import type { Sight } from '../../mitwachsen-sight';
import type { World } from '../../mitwachsen-world';
import { yardOf } from './mitwachsen-lava';
import { lavaField } from './mitwachsen-lava-wetter';

/** Kennung, unter der der Lavawal getroffen ist */
export const WAL = animalId('lava', 'lavawal');
/** Kennung, unter der das Glutseepferdchen getroffen ist */
export const SEEPFERDCHEN = animalId('lava', 'glutseepferdchen');

// ---------- Glutseepferdchen ----------

/** So viele Takte (zu 0,1 s) dauert sein Hüpfer aus der Lava beim Treffen */
export const HOP_TICKS = 14;
/** Takt, zu dem es zuletzt gegrüßt hat (nur Bild, nicht gespeichert) */
let hopped: number | undefined;
/** Vergessen, wann es gegrüßt hat (für Tests) */
export const forgetHop = () => {
  hopped = undefined;
};
/** Wie weit (0 … 1) sein Hüpfer zur Zeit `tick` (plus `frac` eines Takts) ist; null: gerade keiner */
export function hopOf(tick: number, frac = 0): number | null {
  if (hopped === undefined || tick < hopped) return null;
  const p = (tick - hopped + frac) / HOP_TICKS;
  return p >= 0 && p < 1 ? p : null;
}

/** Ein Feld Lava, um das in zwei Feldern ringsum höchstens vier Felder Lava liegen: die Glutpfütze, nicht der See */
export function smallLava(x: number, y: number, cell: (x: number, y: number) => Cell): boolean {
  if (cell(x, y).ground !== 'lava') return false;
  let n = 0;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (cell(x + dx, y + dy).ground === 'lava') n++;
  return n <= 4;
}

/**
 * Die Figur läuft an die Glutpfütze (ein Feld daneben oder gegen die Lava): Ist das Glutseepferdchen noch nicht
 * getroffen, ist es das jetzt (Ereignis `wesen`, x und y das Feld der Pfütze daneben). Erledigt den Zug nie
 */
export const seepferdchenBump: WorldRules['bump'] = (s, c, x, y, events, { cell }) => {
  if (c.region !== 'lava' || s.met.includes(SEEPFERDCHEN)) return false;
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!smallLava(x + dx, y + dy, cell)) continue;
      s.met = [...s.met, SEEPFERDCHEN].sort();
      hopped = s.tick;
      events.push({ type: 'wesen', x: x + dx, y: y + dy, who: SEEPFERDCHEN });
      return false;
    }
  return false;
};

/** Die Felder der Glutpfütze dieser Welt (Lava am Bett); leer ohne Lava-Welt */
export function puddleIn(world: World): Point[] {
  const bed = world.homes.lava?.bed;
  if (!bed || world.realm(...bed) !== 'lava') return [];
  return yardOf(bed).puddle.filter((p) => world.cell(...p).ground === 'lava');
}

// ---------- Lavawal ----------

/**
 * Die Runde des Lavawals um die Insel des Kochtopfbergs [quer, vom Tor weg]: eine Ellipse um die Mitte des Sees, so
 * viel kleiner als die Runde des Topfboots (`inner`), dass er neben dem Boot schwimmt, ohne es zu berühren, und weit
 * genug vom Fuß des Bergs. Ohne Fahrt eine Runde in `lap` ms; fährt das Topfboot, schwimmt er `lead` (Bogenmaß) vor ihm
 * her. In Ruhe (reduzierte Bewegung, „Kamera bewegen: aus“) liegt er an der Stelle `rest`
 */
export const WAL_LOOP = { inner: 0.84, lap: 90_000, lead: 0.5, rest: 0.5 } as const;

/** Punkt der Runde des Wals beim Winkel `a` [quer, vom Tor weg] (0: zur Tierinsel hin, wachsend wie das Boot) */
export function walSpot(a: number): Point {
  const [cu, co] = LAVA.lake.at;
  const { rx, ry } = LAVA.topf.loop;
  return [cu + WAL_LOOP.inner * rx * Math.cos(a), co + WAL_LOOP.inner * ry * Math.sin(a)];
}

/** Winkel auf der Runde (wie `walSpot`) einer Stelle [quer, vom Tor weg] */
export function loopAngle([u, o]: Point): number {
  const [cu, co] = LAVA.lake.at;
  const { rx, ry } = LAVA.topf.loop;
  return Math.atan2((o - co) / ry, (u - cu) / rx);
}

/** Stelle [quer, vom Tor weg] eines Felds der Welt (Umkehrung von `lavaField`); undefined ohne Lava-Welt */
export function fieldOf(world: World): ((x: number, y: number) => Point) | undefined {
  const at = lavaField(world);
  if (!at) return undefined;
  const [o0, e0] = [at(0, 0), at(1, 0)];
  const n0 = at(0, 1);
  const across: Point = [e0[0] - o0[0], e0[1] - o0[1]];
  const out: Point = [n0[0] - o0[0], n0[1] - o0[1]];
  return (x, y) => [across[0] * (x - o0[0]) + across[1] * (y - o0[1]), out[0] * (x - o0[0]) + out[1] * (y - o0[1])];
}

/**
 * Das Feld, über dem am ersten Höhepunkt der Fahrt der Lavawal auftaucht (neben dem Boot, `lead` voraus): dort steigt
 * das Herz auf. Undefined ohne Lava-Welt
 */
export function walCheerCell(world: World): Point | undefined {
  const at = lavaField(world);
  const mark = LAVA.topf.marks[0];
  if (!at || !mark) return undefined;
  const [x, y] = at(...walSpot(loopAngle(mark) + WAL_LOOP.lead));
  return [Math.round(x), Math.round(y)];
}

// ---------- Hinführen ----------

/** Farbe des Zeichens einer Begegnung (es steht nie eins da, `marks` ist leer) */
export const SWIM_MARK = '#ffe9a8';

/**
 * Glitzi führt zu den Lavaschwimmern, bis sie getroffen sind, wie zu den Wesen an Land (`MEET_SIGHTS`): zum
 * Glutseepferdchen an den Krustenrand seiner Pfütze; zum Lavawal ans Topfboot, denn getroffen wird er vom Boot aus
 * (`WAL_SIGHT` in mitwachsen-topf.ts, dort kennt man das Boot). Sie zeigen sich, statt zu rufen: höchstens ein leiser
 * Ruf je Spieltag mit ihrer eigenen Stimme
 */
export const SWIM_SIGHTS: readonly Sight[] = [
  {
    id: 'lava:glutseepferdchen',
    cells: (world) => {
      const bed = world.homes.lava?.bed;
      if (!bed || !puddleIn(world).length) return [];
      return yardOf(bed).rim.filter((p) => world.cell(...p).crust && world.realm(...p) === 'lava');
    },
    once: true,
    done: (s) => s.met.includes(SEEPFERDCHEN),
    call: (_, [x, y]) => ({ type: 'meet', x, y, voice: 'glutseepferdchen' }),
    color: SWIM_MARK,
    marks: () => [],
  },
];
