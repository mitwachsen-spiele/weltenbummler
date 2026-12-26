// Wasserbild der Wasserwelt (W3 des Plans docs/games/wasserwelt.md, #235; Konzept „Wasserbild“): Der See glänzt ruhig.
// In 2D wechseln je Feld drei Glanzbilder nur etwa alle halbe Sekunde (jedes Feld mit eigenem Takt zwischen 0,44 und
// 0,6 s und eigener Phase: nie alle zugleich, nichts im Gleichschritt), eines davon ohne Glanz; am Ufer liegt ein heller
// Schaumstreifen, der in vier Stufen langsam ein Stück aufläuft und sich zurückzieht, mit ein paar Bläschen. In 3D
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
 * Schaum in `stufen` Stufen zu `foamMs` (ebenfalls je Feld versetzt), so breit wie `foam` je Stufe (Anteil des Felds);
 * in 3D liegt er so breit wie in Ruhe (`rest`)
 */
export const BILD = {
  bilder: 3,
  stepMs: 440,
  spreadMs: 160,
  foamMs: 700,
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

/**
 * Stufe zur Zeit `now` (ms) in einem Kreis von `n` Stufen: je Feld ein eigener Takt (`base` bis `base + spread` ms) und
 * eine eigene Phase, beides fest aus der Lage (`salt` trennt Glanz und Schaum); `still`: immer die erste Stufe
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
  const h = hash(salt, x, y);
  const step = base + (h % (spread + 1));
  return (Math.floor((now + ((h >>> 8) % step)) / step) + (h >>> 20)) % n;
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

/** 2D (`View2D.waves`): Glanzbild und Schaum eines Wasserfelds zur Zeit `now` */
export function waves(world: Pick<World, 'cell'>, x: number, y: number, now: number, still: boolean): WaterMark[] {
  const frame = stageAt(x, y, now, still, BILD.bilder, BILD.stepMs, BILD.spreadMs, 47);
  const stage = stageAt(x, y, now, still, BILD.stufen, BILD.foamMs, BILD.spreadMs, 53);
  return [...glanzMarks(x, y, frame), ...schaumMarks(x, y, shoreOf(world, x, y), stage)];
}

/** 3D (`View3D.shimmer`): fester Schaumstreifen am Ufer (in Ruhe so breit wie `rest`, in voller Farbe des Riffs) */
export const shimmerMarks = (world: Pick<World, 'cell'>, x: number, y: number): WaterMark[] =>
  strips(shoreOf(world, x, y), BILD.rest, WASSER_COLORS.schaum, FRONT_HIDE);
