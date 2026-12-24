// Pyramide von innen – Wegweiser vor jeder Kammer (#234 P8; Issue: „Hieroglyphen auf jeden Fall … Sie sind Schmuck und
// Wegweiser zugleich: Vor jeder Kammer zeigen sie, was darin wartet. Gebaut als feines Muster in P7, gesetzt in P6/P8, in
// 2D und 3D gleich“). Am Eingang jeder Kammer hängt an der Wand ein gemaltes Feld im Fries: ein heller Rahmen, darin ein
// eigenes, einfaches Bild von dem, was dort wartet. Dasselbe Bild liegt als Platte im Boden davor: Von oben sieht man
// nur Wände, die nach Süden schauen, so ist es in jeder Lage der Wüste zu sehen. Was wo wartet, steht schon in den Plänen aus P4 (`FINDS` am Ende der
// Sackgassen: Krug, Mumie, Schatz, Bild; das Bett der Bettkammer; der Sarkophag in der Grabkammer). Die Felder sind Teile
// wie die kleinen Dinge (`InsideLook3D.things`), so zeichnen über der Schulter und von oben dieselben (eine Engine). Kein
// Rot, kein Gold (Gold nur für Aktionen), keine echten Hieroglyphen, nichts Gruseliges: die Mumie döst mit Punktaugen.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Ansicht von oben drinnen (#234 P8)“)

import type { Point } from '../../../../data/games/mitwachsen';
import type { Dir, Part } from '../../../../lib/games/front';
import { CLOCK } from '../../mitwachsen-inside-turn';
import { FRIEZE, STEP, type LookGrid } from '../../mitwachsen-inside-look';
import type { InsideWay } from '../../mitwachsen-pack-types';
import type { World } from '../../mitwachsen-world';
import { HALLE, PYRAMIDE_DOOR, PYRAMIDE_PLANS } from './mitwachsen-pyramide';

/** Was ein Wegweiser zeigt */
export type SignWhat = 'krug' | 'mumie' | 'schatz' | 'bild' | 'bett' | 'sarkophag';

/** Zeichen im Plan je Bild (die Funde aus `FINDS`, das Bett, der Sarkophag) */
export const SIGN_CH: Readonly<Record<SignWhat, string>> = {
  krug: 'K',
  mumie: 'M',
  schatz: 'X',
  bild: 'W',
  bett: 'B',
  sarkophag: 'Z',
};

/** Ein Wegweiser im Plan: Etage, Feld davor (Spalte, Zeile wie im Text), die Wand daneben, an der er hängt, und sein Bild */
export type SignPlan = {
  readonly floor: string;
  readonly at: readonly [number, number];
  readonly wall: readonly [number, number];
  readonly what: SignWhat;
};

/**
 * Die Wegweiser (P8), je am Eingang der Kammer an der Wand daneben, zum Gang hin: im Irrgarten an den vier Sackgassen
 * (Krug und Schatz oben, Mumie und Bild unten), in der Vorkammer der Grabkammer an den beiden Nischen (Mumie, Schatz) und
 * im mittleren Weg hinauf der Sarkophag, in der Halle neben dem Eingang der Bettkammer das Bett
 */
export const SIGNS: readonly SignPlan[] = [
  { floor: 'halle', at: [12, 19], wall: [13, 19], what: 'bett' },
  { floor: 'irrgarten', at: [4, 10], wall: [4, 9], what: 'krug' },
  { floor: 'irrgarten', at: [29, 10], wall: [29, 9], what: 'schatz' },
  { floor: 'irrgarten', at: [8, 24], wall: [8, 23], what: 'mumie' },
  { floor: 'irrgarten', at: [25, 24], wall: [25, 23], what: 'bild' },
  { floor: 'grabkammer', at: [9, 19], wall: [9, 18], what: 'mumie' },
  { floor: 'grabkammer', at: [14, 19], wall: [14, 18], what: 'schatz' },
  { floor: 'grabkammer', at: [11, 17], wall: [10, 17], what: 'sarkophag' },
];

/** Lage eines Felds im Plan in den gemeinsamen Lagen aller Etagen (quer, nach Norden; wie `floorSpots`) */
const planUV = (floorId: string, c: number, r: number): [number, number] | null => {
  const f = PYRAMIDE_PLANS.find((p) => p.id === floorId);
  return f ? [f.at[0] + c, f.at[1] + (f.rows.length - 1 - r)] : null;
};

/**
 * Vom Plan auf die Karte: Die freie Stelle der Wüste legt die Etagen gedreht oder gespiegelt (`InsideSlot.at`), der Weg
 * drinnen (`InsideWay`) kennt die Felder der Tür auf der Karte. Aus der Tür im Plan (Zeichen `T`, quer von links nach
 * rechts wie `inner`) und dem Feld davor (`landing`) ergeben sich Ursprung und beide Achsen; null, wenn das nicht geht
 */
export function planToMap(
  way: Pick<InsideWay, 'inner' | 'landing'>,
): ((floor: string, c: number, r: number) => Point) | null {
  const doors: [number, number][] = [];
  HALLE.rows.forEach((row, r) => [...row].forEach((ch, c) => ch === PYRAMIDE_DOOR.ch && doors.push([c, r])));
  doors.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const [d0, d1] = doors;
  const [i0, i1] = way.inner;
  const l0 = way.landing[0];
  if (!d0 || !d1 || !i0 || !i1 || !l0 || d0[1] !== d1[1]) return null;
  // das Feld vor der Tür im Plan: über oder unter ihr, wo Boden ist
  const below = HALLE.rows[d0[1] + 1]?.[d0[0]];
  const dv = below !== undefined && below !== '#' ? -1 : 1; // eine Zeile höher im Text heißt nach Norden (+1)
  const a: Point = [(i1[0] - i0[0]) / (d1[0] - d0[0]), (i1[1] - i0[1]) / (d1[0] - d0[0])];
  const b: Point = [(l0[0] - i0[0]) / dv, (l0[1] - i0[1]) / dv];
  const [u0, v0] = planUV(HALLE.id, d0[0], d0[1])!; // die Halle ist da
  return (floor, c, r) => {
    const [u, v] = planUV(floor, c, r) ?? [u0, v0];
    return [i0[0] + (u - u0) * a[0] + (v - v0) * b[0], i0[1] + (u - u0) * a[1] + (v - v0) * b[1]];
  };
}

/** Ein Wegweiser auf der Karte: Feld davor, Wand in Richtung `to`, Bild */
export type SignSpot = { x: number; y: number; to: Dir; what: SignWhat };

/** Die Wegweiser der gebauten Pyramide auf der Karte (ohne Innenraum keine) */
export function signSpots(world: Pick<World, 'insides'>): SignSpot[] {
  const way = world.insides?.get('pyramide');
  const map = way && planToMap(way);
  if (!map) return [];
  return SIGNS.flatMap((s) => {
    const [x, y] = map(s.floor, ...s.at);
    const [wx, wy] = map(s.floor, ...s.wall);
    const to = CLOCK.find((d) => STEP[d][0] === wx - x && STEP[d][1] === wy - y);
    return to ? [{ x, y, to, what: s.what }] : [];
  });
}

/** Farben der Wegweiser: Rahmen und Feld wie heller Kalkstein, Tinte warm dunkel, dazu leise Farben je Bild */
export const SIGN_COLORS = {
  frame: '#8a6a44',
  panel: '#efdcb4',
  ink: '#5a4630',
  clay: '#b5794a',
  clayDark: '#8e5c37',
  linen: '#f6efdc',
  linenLine: '#b8a27c',
  wood: '#9a6a40',
  woodDark: '#6e4a2c',
  gem: '#4fa3a0',
  sky: '#a9cce0',
  hill: '#7fa86a',
  sun: '#eba47a',
  blanket: '#7fa6c9',
  lapis: '#5a78b4',
  skin: '#d9b68c',
} as const;

/**
 * Wie weit vor der Wand die Schichten liegen (Fries 0,03): Rahmen, Feld, Bild; und wo im Fries (Mitte, Breite, Höhe):
 * etwas größer als der Fries, damit es zwischen den Bildzeichen als eigenes Feld steht
 */
export const SIGN_AT = { frame: 0.05, panel: 0.056, ink: 0.064, width: 0.62, z: FRIEZE.z - 0.08, h: FRIEZE.h + 0.16 };

/**
 * Ein Bild in Lagen des Felds: `s` quer von links nach rechts, wie man davor steht (0 … 1), `t` hoch (0 … 1), je als
 * Rechteck [s0, s1, t0, t1, Farbe]
 */
type Stroke = readonly [number, number, number, number, string];

const C = SIGN_COLORS;
/** Die Bilder: einfach, freundlich, ohne echte Hieroglyphen */
export const SIGN_PICTURES: Readonly<Record<SignWhat, readonly Stroke[]>> = {
  krug: [
    [0.34, 0.66, 0.12, 0.52, C.clay],
    [0.4, 0.6, 0.52, 0.62, C.clay],
    [0.44, 0.56, 0.62, 0.76, C.clay],
    [0.38, 0.62, 0.76, 0.84, C.clayDark],
    [0.34, 0.66, 0.3, 0.36, C.clayDark],
  ],
  mumie: [
    [0.36, 0.64, 0.1, 0.86, C.linen],
    [0.36, 0.64, 0.26, 0.3, C.linenLine],
    [0.36, 0.64, 0.42, 0.46, C.linenLine],
    [0.36, 0.64, 0.58, 0.62, C.linenLine],
    [0.42, 0.47, 0.7, 0.76, C.ink],
    [0.53, 0.58, 0.7, 0.76, C.ink],
  ],
  schatz: [
    [0.24, 0.76, 0.12, 0.46, C.wood],
    [0.24, 0.76, 0.46, 0.62, C.woodDark],
    [0.46, 0.54, 0.38, 0.54, C.panel],
    [0.42, 0.58, 0.68, 0.84, C.gem],
  ],
  bild: [
    [0.22, 0.78, 0.14, 0.86, C.woodDark],
    [0.28, 0.72, 0.2, 0.8, C.sky],
    [0.28, 0.72, 0.2, 0.38, C.hill],
    [0.52, 0.64, 0.56, 0.7, C.sun],
  ],
  bett: [
    [0.16, 0.22, 0.16, 0.6, C.wood],
    [0.16, 0.84, 0.26, 0.38, C.wood],
    [0.78, 0.84, 0.16, 0.3, C.wood],
    [0.22, 0.38, 0.38, 0.5, C.linen],
    [0.38, 0.84, 0.38, 0.48, C.blanket],
  ],
  sarkophag: [
    [0.36, 0.64, 0.1, 0.9, C.lapis],
    [0.42, 0.58, 0.56, 0.8, C.skin],
    [0.45, 0.49, 0.68, 0.72, C.ink],
    [0.51, 0.55, 0.68, 0.72, C.ink],
    [0.36, 0.64, 0.8, 0.9, C.panel],
    [0.4, 0.6, 0.24, 0.3, C.panel],
  ],
};

/**
 * Teile eines Wegweisers an der Wand `to` des Felds (x, y) auf Bodenhöhe h: Rahmen, helles Feld, Bild. Flach an der
 * Wand wie der Fries (`faceBox`), etwas davor, quer so, wie man davor steht (links bleibt links)
 */
export function signParts(x: number, y: number, h: number, to: Dir, what: SignWhat): Part[] {
  const { width, z, h: tall } = SIGN_AT;
  const m = (1 - width) / 2;
  /** Rechteck s0 … s1 quer (0 … 1 im Feld, von links), t0 … t1 hoch, `depth` vor der Wand */
  const rect = (s0: number, s1: number, t0: number, t1: number, depth: number, color: string): Part => {
    const [zz, hh] = [h + t0, t1 - t0];
    if (to === 'n') return [x + s0, y, zz, s1 - s0, depth, hh, color];
    if (to === 's') return [x + 1 - s1, y + 1 - depth, zz, s1 - s0, depth, hh, color];
    if (to === 'e') return [x + 1 - depth, y + s0, zz, depth, s1 - s0, hh, color];
    return [x, y + 1 - s1, zz, depth, s1 - s0, hh, color];
  };
  const pad = 0.04;
  const [p0, p1, q0, q1] = [m + pad, 1 - m - pad, z + pad, z + tall - pad];
  return [
    rect(m, 1 - m, z, z + tall, SIGN_AT.frame, C.frame),
    rect(p0, p1, q0, q1, SIGN_AT.panel, C.panel),
    ...SIGN_PICTURES[what].map(([s0, s1, t0, t1, color]) =>
      rect(p0 + s0 * (p1 - p0), p0 + s1 * (p1 - p0), q0 + t0 * (q1 - q0), q0 + t1 * (q1 - q0), SIGN_AT.ink, color),
    ),
  ];
}

/** Die Platte im Boden: wie weit vom Rand des Felds, und wie hoch die Schichten über dem Boden liegen */
export const SIGN_FLOOR = { margin: 0.16, frame: 0.014, panel: 0.02, ink: 0.026 } as const;

/**
 * Dasselbe Bild als eingelegte Platte im Boden vor dem Wegweiser (Review P8): Von oben sieht man eine Wand nur von Süden,
 * so zeigt sich das Bild in jeder Lage der Wüste, in 2D und in 3D gleich. Oben im Bild ist Norden, wie die Karte und
 * beide Ansichten von oben
 */
export function signFloorParts(x: number, y: number, h: number, what: SignWhat): Part[] {
  const { margin: m, frame, panel, ink } = SIGN_FLOOR;
  const rect = (s0: number, s1: number, t0: number, t1: number, tall: number, color: string): Part => [
    x + s0,
    y + 1 - t1,
    h,
    s1 - s0,
    t1 - t0,
    tall,
    color,
  ];
  const pad = 0.05;
  const [p0, p1] = [m + pad, 1 - m - pad];
  return [
    rect(m, 1 - m, m, 1 - m, frame, C.frame),
    rect(p0, p1, p0, p1, panel, C.panel),
    ...SIGN_PICTURES[what].map(([s0, s1, t0, t1, color]) =>
      rect(p0 + s0 * (p1 - p0), p0 + s1 * (p1 - p0), p0 + t0 * (p1 - p0), p0 + t1 * (p1 - p0), ink, color),
    ),
  ];
}

/** Alle Wegweiser der gebauten Pyramide als Teile: an der Wand und als Platte im Boden davor (nicht auf Rampen) */
export const pyramideSigns = (world: World, grid: LookGrid): Part[] =>
  signSpots(world).flatMap((s) => {
    const c = grid.cell(s.x, s.y);
    return [...signParts(s.x, s.y, c.h, s.to, s.what), ...(c.ramp ? [] : signFloorParts(s.x, s.y, c.h, s.what))];
  });
