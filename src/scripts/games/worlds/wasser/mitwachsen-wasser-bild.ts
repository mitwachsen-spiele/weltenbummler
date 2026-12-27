// Wasserbild der Wasserwelt (W3 des Plans docs/games/wasserwelt.md, #235; Konzept „Wasserbild“): Der See glänzt ruhig.
// In 2D glänzt nur, wo dieselben Wellen wie in 3D das Wasser hell machen (wenige weiche Gruppen, die langsam wandern);
// dort wechseln je Feld drei Glanzbilder nur etwa alle halbe Sekunde (jedes Feld mit eigenem Takt zwischen 0,44 und
// 0,6 s und eigener Phase: nichts im Gleichschritt), eines davon ohne Glanz; am Ufer liegt ein heller Schaumstreifen,
// der in vier Stufen langsam ein Stück aufläuft und sich zurückzieht, als eine ruhige Welle das Ufer entlang, mit ein
// paar Bläschen. In 3D
// schimmert das Wasser über einen Zeitwert im Shader (ohne Spiegelung, ohne Textur, ohne zweiten Durchgang; `shimmer` in
// mitwachsen-fine-3d.ts), der Schaumstreifen liegt fest im Stück und atmet dort nur in seiner Deckkraft. Bei reduzierter
// Bewegung und „Kamera bewegen: aus“ steht alles (das erste Bild, der Schaum in Ruhe). Schaum ist das Weiß des Riffs
// (`WASSER_COLORS.schaum`), der Glanz weiß; nichts ist golden (Gold nur für Aktion). Rein (ohne DOM und Three.js), Teil
// des Welt-Pakets der Wasserwelt: `View2D.waves` (view-2d.ts) und `View3D.shimmer` (view-3d.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“)

import { LEVEL_H, TILE_D } from '../../../../lib/games/front';
import { hash } from '../../../../lib/games/rng';
import { WASSER_COLORS } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import type { WaterMark } from '../../mitwachsen-view';
import { WATER_TOP, type World } from '../../mitwachsen-world';

/**
 * Maße des Wasserbilds: `bilder` Glanzbilder je Feld, eines ohne Glanz; Takt je Feld `stepMs` bis `stepMs + spreadMs`;
 * Schaum in `stufen` Stufen zu `foamMs`, ein Takt für alle Ufer, je Feld um `wave` Stufen (je Schritt in x + y)
 * versetzt; so breit wie `foam` je Stufe (Anteil des Felds); in 3D liegt er so breit wie in Ruhe (`rest`)
 */
export const BILD = {
  bilder: 3,
  stepMs: 440,
  spreadMs: 160,
  foamMs: 800,
  wave: 0.15,
  stufen: 4,
  foam: [0.1, 0.14, 0.18, 0.14] as const,
  rest: 0.12,
} as const;

/** Farben: Glanz weiß und halb durchsichtig, sein Kern heller; Schaum aus dem Weiß des Riffs, Bläschen etwas zarter */
export const BILD_COLORS = {
  glanz: 'rgba(255,255,255,.5)',
  kern: 'rgba(255,255,255,.85)',
  schaum: 'rgba(244,251,251,.85)',
  blase: 'rgba(244,251,251,.6)',
} as const;

/** Seiten eines Wasserfelds, an denen kein Wasser liegt (Ufer, Steg, Riff): Norden, Osten, Süden, Westen */
export type Shore = { readonly n: boolean; readonly e: boolean; readonly s: boolean; readonly w: boolean };

/** Ufer eines Wasserfelds (x, y): jede Seite, deren Nachbar kein Wasser ist */
export function shoreOf(world: Pick<World, 'cell'>, x: number, y: number): Shore {
  const dry = (dx: number, dy: number) => world.cell(x + dx, y + dy).ground !== 'water';
  return { n: dry(0, -1), e: dry(1, 0), s: dry(0, 1), w: dry(-1, 0) };
}

/** Schritt eines Felds zur Zeit `now` (ms): eigener Takt (`base` bis `base + spread` ms) und Phase, fest aus der Lage */
function stepOf(x: number, y: number, now: number, base: number, spread: number, salt: number) {
  const h = hash(salt, x, y);
  const step = base + (h % (spread + 1));
  const phase = (h >>> 8) % step;
  const i = Math.floor((now + phase) / step);
  return { h, i, start: i * step - phase };
}

/**
 * Stufe zur Zeit `now` (ms) in einem Kreis von `n` Stufen: je Feld ein eigener Takt (`base` bis `base + spread` ms) und
 * eine eigene Phase, beides fest aus der Lage (`salt` trennt die Takte); `still`: immer die erste Stufe
 */
export function stageAt(
  x: number,
  y: number,
  now: number,
  still: boolean,
  n: number,
  base: number,
  spread: number,
  salt: number,
): number {
  if (still) return 0;
  const { h, i } = stepOf(x, y, now, base, spread, salt);
  return (i + (h >>> 20)) % n;
}

/**
 * Helligkeit des Wassers an der Stelle (px, py) zur Zeit `t` (s): dieselben drei Wellen wie das Schimmern in 3D
 * (`SHIMMER_FRAGMENT` in mitwachsen-fine-3d.ts, `mwA`), Werte von −3 bis 3; hell ab `GLANZ_HELL`
 */
export const brightAt = (px: number, py: number, t: number) =>
  Math.sin(px * 1.1 + t * 0.55) + Math.sin(py * 1.45 - t * 0.4) + Math.sin((px - py) * 0.7 + t * 0.3);

/** Ab dieser Helligkeit glänzt das Wasser (in 3D beginnt dort das helle Band, `smoothstep(1.4, 2.6, mwA)`) */
export const GLANZ_HELL = 1.4;

/**
 * Zeit (s), zu der ein Feld seine Helligkeit nimmt: der Anfang seines Schritts im Takt des Glanzes (0,44 bis 0,6 s je
 * Feld), so wechselt es nur dann, wenn auch sein Glanzbild wechselt; `still`: 0
 */
export const heldAt = (x: number, y: number, now: number, still: boolean) =>
  still ? 0 : stepOf(x, y, now, BILD.stepMs, BILD.spreadMs, 47).start / 1000;

/**
 * Glanz eines Felds zur Zeit `now`: nur, wo die Wellen von 3D das Wasser hell machen (`brightAt` in der Feldmitte über
 * `GLANZ_HELL`), dort das Glanzbild des Felds. So kommt er in wenigen weichen Gruppen, die langsam wandern wie die
 * hellen Flecken in 3D, statt als Strich auf jedem Feld
 */
export function glanzAt(x: number, y: number, now: number, still: boolean): WaterMark[] {
  if (brightAt(x + 0.5, y + 0.5, heldAt(x, y, now, still)) <= GLANZ_HELL) return [];
  return glanzMarks(x, y, stageAt(x, y, now, still, BILD.bilder, BILD.stepMs, BILD.spreadMs, 47));
}

/**
 * Stufe des Schaums zur Zeit `now` (ms): ein gemeinsamer Takt (`foamMs`) für alle Ufer, die Phase wandert mit der Lage
 * (`wave` je Feld in x + y), so läuft der Schaum als eine ruhige Welle das Ufer entlang; Nachbarn liegen höchstens eine
 * Stufe auseinander. `still`: die erste Stufe
 */
export function foamAt(x: number, y: number, now: number, still: boolean): number {
  if (still) return 0;
  const n = Math.floor(now / BILD.foamMs + (x + y) * BILD.wave) % BILD.stufen;
  return n < 0 ? n + BILD.stufen : n;
}

/** Das Glanzbild eines Felds ohne Glanz (je Feld eins, fest aus der Lage) */
export const darkFrame = (x: number, y: number) => hash(41, x, y) % BILD.bilder;

/**
 * Glanzbild `frame` eines Felds: ein kurzer heller Strich mit hellerem Kern, an einer festen Stelle je Bild; leer im
 * Bild ohne Glanz (`darkFrame`)
 */
export function glanzMarks(x: number, y: number, frame: number): WaterMark[] {
  if (frame % BILD.bilder === darkFrame(x, y)) return [];
  const h = hash(41, x, y, frame);
  const [u, v, w] = [0.08 + (h % 40) / 100, 0.22 + ((h >>> 8) % 50) / 100, 0.3 + ((h >>> 16) % 14) / 100];
  return [
    [u, v, w, 0.09, BILD_COLORS.glanz],
    [u + w * 0.25, v + 0.02, w * 0.4, 0.05, BILD_COLORS.kern],
  ];
}

/**
 * Wie viel vom Wasser eines Felds in 2D hinter dem Land davor (Süden, Höhe `WASSER.floor` = 1) liegt: dessen Oberseite
 * steht 0,2 Ebenen über dem Wasser (`WATER_TOP`) und deckt so viel des Felds. Der Schaum an der Südseite reicht darum
 * vom Rand so weit ins Feld, dass er davor noch so breit zu sehen ist wie an den anderen Seiten (in 3D ebenso)
 */
export const FRONT_HIDE = ((1 - WATER_TOP) * LEVEL_H) / TILE_D;

/** Ein Streifen der Breite `f` an jeder Uferseite (Lage im Feld wie `WaterMark`), im Süden um `hide` breiter */
function strips(shore: Shore, f: number, color: string, hide = 0): WaterMark[] {
  const out: WaterMark[] = [];
  if (shore.n) out.push([0, 0, 1, f, color]);
  if (shore.s) out.push([0, 1 - f - hide, 1, f + hide, color]);
  if (shore.w) out.push([0, 0, f, 1, color]);
  if (shore.e) out.push([1 - f, 0, f, 1, color]);
  return out;
}

/** Schaum am Ufer in Stufe `stage`: der Streifen, beim Auflaufen (Stufe 1 und 2) davor ein, zwei Bläschen */
export function schaumMarks(x: number, y: number, shore: Shore, stage: number): WaterMark[] {
  const f = BILD.foam[stage % BILD.stufen]!;
  const out = strips(shore, f, BILD_COLORS.schaum, FRONT_HIDE);
  if (!out.length || stage % BILD.stufen === 0 || stage % BILD.stufen === 3) return out;
  const h = hash(43, x, y);
  const a = 0.2 + (h % 50) / 100;
  const b = f + 0.04;
  const bubble = (u: number, v: number): WaterMark => [u, v, 0.06, 0.05, BILD_COLORS.blase];
  if (shore.n) out.push(bubble(a, b));
  if (shore.w) out.push(bubble(b, a));
  if (shore.e) out.push(bubble(1 - b - 0.06, 1 - a));
  return out;
}

/** 2D (`View2D.waves`): Glanz und Schaum eines Wasserfelds zur Zeit `now` */
export const waves = (world: Pick<World, 'cell'>, x: number, y: number, now: number, still: boolean): WaterMark[] => [
  ...glanzAt(x, y, now, still),
  ...schaumMarks(x, y, shoreOf(world, x, y), foamAt(x, y, now, still)),
];

/** 3D (`View3D.shimmer`): fester Schaumstreifen am Ufer (in Ruhe so breit wie `rest`, in voller Farbe des Riffs) */
export const shimmerMarks = (world: Pick<World, 'cell'>, x: number, y: number): WaterMark[] =>
  strips(shoreOf(world, x, y), BILD.rest, WASSER_COLORS.schaum, FRONT_HIDE);
