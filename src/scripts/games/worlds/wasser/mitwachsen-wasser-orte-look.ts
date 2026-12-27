// Aussehen der festen Teile der Orte der Wasserwelt, die antworten (#235 W6, Regeln in mitwachsen-wasser-orte.ts), gleich
// für 2D und 3D (Quader `Box`, Entwurf „Feine Grafik“) – rein, ohne DOM und Three.js. Nur was still steht; was sich
// bewegt (der Leuchtturm samt Licht und Möwe, der Vorhang des Wasserfalls, die Fische, die oberen Halme des Schilfs, das
// Ohr in der Lagune, die Flaschenpost und ihre Karte) sind Körper in mitwachsen-wasser-orte-bild.ts:
// - Gezeitenbecken und Lagune (`flachwasser`): knöcheltiefes, hell türkises Wasser wie das Planschbecken (mit Saum aus
//   nassem Sand), im Becken ein paar Kiesel und kleine Muscheln am Rand, in der Lagune Seerosenblätter, eins mit einer
//   hellrosa Blüte.
// - Schilf (`reed`, nur in der Wasserwelt): drei Halme unten und zwei Blätter; die oberen Halme und Kolben sind Körper,
//   damit sie sich wiegen.
// Kein Rot, kein Gold (Gold nur für Aktion). Teil des Welt-Pakets der Wasserwelt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Orte)

import type { Fine } from '../../../../lib/games/front';
import { hash } from '../../../../lib/games/rng';
import { WASSER_COLORS as C } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import type { Cell, Deco } from '../../mitwachsen-cell';
import type { Box, DrawDeco } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import { LAGOON } from './mitwachsen-wasser-orte-place';
import { poolBoxes } from './mitwachsen-wasser-rutsche-look';
import { WATER } from './mitwachsen-wasser-rutsche-place';

const STEIN: Fine = {},
  BLATT: Fine = { skin: 'blatt' };
/** Dicke eines Blatts auf dem Wasser */
const LEAF = 0.012;

/** Ein Quader mit Muster */
const q = (
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  [side, top]: readonly [string, string],
  fine?: Fine,
): Box => [x, y, z, w, d, h, side, top, undefined, fine];
const flat = (c: string) => [c, c] as const;

/** Je Feld fest aus seiner Lage: 0 … n − 1 */
const pick = (x: number, y: number, n: number, salt = 0) => hash(2356, x, y, salt) % n;

/** Gezeitenbecken: flaches Wasser, am Rand zwei Kiesel halb aus dem Wasser und eine kleine Muschel */
function poolDecor(c: Cell, x: number, y: number): Box[] {
  const top = c.h + WATER;
  const k = pick(x, y, 4);
  const [a, b] = [0.14 + 0.1 * k, 0.7 - 0.08 * k];
  return [
    q(x + a, y + 0.16, c.h, 0.18, 0.14, WATER + 0.06, C.kiesel, STEIN),
    q(x + b, y + 0.64, c.h, 0.14, 0.12, WATER + 0.04, C.kiesel, STEIN),
    q(x + 0.46, y + 0.3 + 0.08 * (k % 2), top, 0.1, 0.07, 0.02, flat(C.muschel), STEIN),
  ];
}

/** Lagune: flaches Wasser mit zwei Seerosenblättern, auf jedem zweiten Feld eins mit einer hellrosa Blüte */
function lagoonDecor(c: Cell, x: number, y: number): Box[] {
  const top = c.h + WATER;
  const k = pick(x, y, 3);
  const out: Box[] = [
    q(x + 0.14 + 0.06 * k, y + 0.2, top, 0.3, 0.26, LEAF, C.seerose, BLATT),
    q(x + 0.56, y + 0.52 - 0.06 * k, top, 0.26, 0.24, LEAF, C.seerose, BLATT),
  ];
  if ((x + y) % 2 === 0) out.push(q(x + 0.24 + 0.06 * k, y + 0.27, top + LEAF, 0.1, 0.1, 0.06, flat(C.bluete), STEIN));
  return out;
}

/** Wo die drei Halme eines Schilffelds stehen (in seinem Feld), je Feld eine von drei Anordnungen */
export const STALKS: readonly (readonly (readonly [number, number])[])[] = [
  [
    [0.26, 0.34],
    [0.56, 0.22],
    [0.68, 0.62],
  ],
  [
    [0.3, 0.6],
    [0.48, 0.3],
    [0.74, 0.44],
  ],
  [
    [0.22, 0.48],
    [0.52, 0.66],
    [0.62, 0.28],
  ],
];
/** Anordnung der Halme eines Schilffelds */
export const stalksOf = (x: number, y: number) => STALKS[pick(x, y, STALKS.length, 1)]!;
/** Bis zu dieser Höhe über dem Boden stehen die Halme fest; darüber wiegen sie sich (Körper) */
export const REED_BASE = 0.45;
/** Dicke eines Halms */
export const STALK = 0.05;

/** Schilf unten: drei Halme bis `REED_BASE` und zwei schmale Blätter am Fuß */
function reedBase(c: Cell, x: number, y: number): Box[] {
  const out: Box[] = stalksOf(x, y).map(([sx, sy]) =>
    q(x + sx - STALK / 2, y + sy - STALK / 2, c.h, STALK, STALK, REED_BASE, C.halm, BLATT),
  );
  const [[ax, ay], [bx, by]] = stalksOf(x, y) as [readonly [number, number], readonly [number, number]];
  out.push(
    q(x + ax + 0.03, y + ay - 0.02, c.h, 0.12, 0.03, 0.24, C.halm, BLATT),
    q(x + bx - 0.15, y + by + 0.02, c.h, 0.12, 0.03, 0.2, C.halm, BLATT),
  );
  return out;
}

/** Die festen Teile der Orte je Deko-Art (nur in der Wasserwelt), sonst null */
export function orteBoxes(world: World, c: Cell, x: number, y: number): readonly Box[] | null {
  if (c.biome !== 'wasser') return null;
  if (c.deco === 'flachwasser')
    return [...poolBoxes(world, c, x, y), ...(c.note === LAGOON ? lagoonDecor(c, x, y) : poolDecor(c, x, y))];
  if (c.deco === 'reed') return reedBase(c, x, y);
  return null;
}

/** Die festen Teile der Orte als Ding der Wasserwelt (`View2D.decos`, `View3D.decos`): in 2D und 3D dieselben Quader */
export const orteDeco: DrawDeco = (world, c, x, y) => orteBoxes(world, c, x, y);

/** Deko-Arten, die `orteDeco` zeichnet */
export const ORTE_DECOS: readonly Deco[] = ['flachwasser', 'reed'];
