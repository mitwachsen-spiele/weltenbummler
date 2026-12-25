// Böden der Welten hinter den Toren in der 2D-Ansicht (Schnee, Eis, Basalt, Höhle, Grotte, Wolken, Moos, Ockerboden) als einfache Blöcke in
// ihren Farben, dazu die Eisklippen der Eis-Welt und ihr Schneebett. Die Eis-Welt bringt ihre übrigen Farben mit ihrem
// Welt-Paket (`ICE_COLORS` in src/data/games/worlds/eis/mitwachsen-ice-colors.ts); Klippen und Schneebett braucht der
// Kern auch, solange das Paket lädt (dann steht hinter dem Gang des Eistors eine Eisklippe), darum stehen sie hier.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt Gletscherkessel, „Bild“)

import { RAINBOW_SOFT } from '../../data/games/mitwachsen-wolken';
import type { Projection } from '../../lib/games/front';
import type { Cell } from './mitwachsen-world';

type Colors = readonly [string, string]; // Seite, Oberseite

/** Rahmen des Schneebetts der Eis-Welt (wie `ICE_COLORS.snow` im Welt-Paket, gleich gehalten durch den Test) */
export const BED_SNOW: Colors = ['#d5e4f0', '#f6f9fc'];
/** Eis (wie `ICE_COLORS.ice` im Welt-Paket, gleich gehalten durch den Test) und Schnee obenauf */
const ICE: Colors = ['#9fd6ef', '#d4f1ff'];
const SNOW_TOP = '#f4f8fb';
/**
 * Dampftal der Lava-Welt (Ockerboden: Wiese am Kachelofen-Bett und Tal ringsum; #125 Aufgabe 1, das Stück Bernstein,
 * seit #137 im Farbkonzept „Feuer“ geblieben): dunkles Bernstein wie warme Asche, ohne grüne Polster, Seite warme Erde. Dieselben
 * Farben auf der Karte und in 3D (worlds/lava/view-3d.ts)
 */
export const OCHRE = { side: '#6c5036', top: '#9a7444' } as const;
/**
 * Boden der Lava-Welt und der Lava-Gegend draußen (Basalt; seit #137 Aufgabe 3 Farbkonzept „Feuer“): dunkler Basalt,
 * ein Grau mit einem Hauch Wärme statt des Schokobrauns aus #125 („Schoko und Honig“), so steht das Rot der Lava klar
 * davor. Heller als die Kruste am Saum, dunkler als der Rundweg. Dieselben Farben im Atlas der 3D-Ansicht (`PAL_BASALT`
 * in mitwachsen-geo.ts) und auf der Karte
 */
export const BASALT = { side: '#3a3537', top: '#4a4446', fleck: '#585153' } as const;
/**
 * Krustensaum der Lava-Welt (`Cell.crust`, #125 Aufgabe 1, Ufer A „dunkle Kruste mit Glutfugen“): fast schwarzbraune
 * Krustenblöcke, deutlich dunkler als der Boden (`BASALT`), so bleibt die Lava das Hellste im Bild und der Rand sagt
 * „Stopp“ statt „hier lang“ wie früher der helle Bordstein. In den Fugen glüht hier und da ein kleiner roter Riss
 * (`fuge`, `crustDot` in worlds/lava/mitwachsen-lava-look.ts; seit #137 Aufgabe 3 Rot statt Honig): nur wenige, klein,
 * dunkler als jede Lava. Seit #137 noch etwas dunkler (die rote Lava ist dunkler als der Honig davor; die Lava bleibt
 * das Hellste). In 2D, 3D und auf der Karte gleich. Geprüft in worlds/lava/mitwachsen-lava-orte.test.ts
 */
export const CRUST = { side: '#30251f', top: '#261d19', fuge: '#c23a1a' } as const;
/**
 * Rundweg der Lava-Welt um den Glutsee (`Cell.trail`, #125 Aufgabe 2, Wege C): helle, flache Basaltplatten, deutlich
 * heller als der Boden und ganz anders als die fast schwarze Kruste am Saum, so folgt das Kind ihm einmal herum. In 2D,
 * 3D und auf der Karte gleich
 */
export const TRAIL = { side: '#5e4c40', top: '#8c7766' } as const;
/**
 * Ringweg der Wald-Welt um den Riesenbaum (`Cell.trail` in der Gegend `wald`, #147 Aufgabe 2): eine eigene helle Farbe
 * aus Laub und Sand, deutlich heller als der grüne Waldboden, der braune Waldweg und das fast schwarze Tannendickicht am
 * Rand; auf gut jedem dritten Feld ein Blatt in Gold oder Ocker (`leaf`, `leafDot` in worlds/wald/mitwachsen-wald-rand-look.ts),
 * nie Rot. In 2D, 3D und auf der Karte gleich. Geprüft in worlds/wald/mitwachsen-wald-rand.test.ts
 */
export const WALD_RING = { side: '#9c7f52', top: '#e8d6a2', leaf: ['#e8b04c', '#d49a3e'] } as const;
/**
 * Wege der Wüstenwelt (`Cell.trail` in der Gegend `sand`: Sandspur von der Mündung, Ringweg; #217 Review B, „Spur als
 * heller Pfad“): ein zusammenhängender, heller, festgetretener Pfad aus Creme-Sand, heller als der lockere Sand ringsum
 * (statt der erdigen Flecken des Wegs aus dem Atlas); auf gut jedem dritten Feld ein Kamel-Huf in warmem Sand (`huf`,
 * `hufDot` in worlds/sand/mitwachsen-sand-pfad.ts), nie Gold. In 2D, 3D und auf der Karte gleich. Geprüft in
 * worlds/sand/mitwachsen-sand-duene.test.ts
 */
export const SAND_TRAIL = { side: '#d4bb83', top: '#f1e2b8', huf: '#d8be88' } as const;
/** So weit (Einheiten der Leinwand) reicht die Oberseite des hellen Pfads in einen gleich hohen Nachbarn auf dem Pfad */
export const TRAIL_SEAM = 1;
/**
 * Oberseite eines Felds heller Pfad der Wüste in 2D ohne Fuge (#217 Review B, „ein zusammenhängender heller Pfad“): eben
 * in `SAND_TRAIL.top`, nach rechts und nach vorn um `TRAIL_SEAM` in einen gleich hohen Nachbarn auf dem Pfad hinein. So
 * liegt auf der Kante zweier Felder kein halb gedeckter Bildpunkt (die Seite oder der Himmel schienen dort als Fuge
 * durch, wie zwischen den Platten des Rundwegs der Lava-Welt, die dort Absicht sind); so wie der Sand ringsum
 */
export function trailTop(
  ctx: CanvasRenderingContext2D,
  P: Projection,
  cell: (x: number, y: number) => Cell,
  x: number,
  y: number,
) {
  const c = cell(x, y);
  const same = (n: Cell) => !!n.trail && n.biome === 'sand' && n.ground !== 'water' && n.h === c.h;
  const [ax, ay] = P(x, y, c.h);
  const [bx, by] = P(x + 1, y + 1, c.h);
  const [right, front] = [same(cell(x + 1, y)) ? TRAIL_SEAM : 0, same(cell(x, y + 1)) ? TRAIL_SEAM : 0];
  ctx.fillStyle = SAND_TRAIL.top;
  ctx.fillRect(ax, ay, bx - ax + right, by - ay + front);
}
/**
 * Platte eines Rundwegs: Ringweg der Wald-Welt (Laub und Sand), Weg der Wüste (heller Pfad) oder Rundweg der Lava-Welt
 * (helle Basaltplatten)
 */
export const trailOf = (c: Pick<Cell, 'biome'>) =>
  c.biome === 'wald' ? WALD_RING : c.biome === 'sand' ? SAND_TRAIL : TRAIL;
/** Dampfbank ganz außen am Rand der Lava-Welt auf der Karte (warmweiß wie der Dampf, #125 Aufgabe 2) */
export const BANK_MAP = '#f4ede2';
const FLAT: Partial<Record<Cell['ground'], Colors>> = {
  snow: ['#cfd8de', SNOW_TOP],
  ice: ICE,
  basalt: [BASALT.side, BASALT.top],
  cave: ['#2a2c33', '#3c3f47'],
  cloud: ['#e6eef7', '#ffffff'],
  moss: ['#6a4a3a', '#8a76cc'],
  ochre: [OCHRE.side, OCHRE.top],
  grotto: ['#b4aecb', '#cfc9e0'], // Kristallgrotte: zart lila getöntes Grau wie die Schichten am Höhlentor
};
/** Gefärbtes Eis der Eis-Welt: Klippen und Eisfall, auf dem Boden die Stufen des Eisbergs (`color`) */
const iceWall = (c: Cell) => c.biome === 'eis' && (c.region === 'border' || (c.ground === 'ice' && !!c.color));

/**
 * Farben eines Bodens hinter den Toren, sonst undefined (Gras, Sand, Weg, Stein zeichnet die Ansicht mit Texturen). Eine
 * Eisklippe hat Eis an der Seite und Schnee obenauf; eine Regenbogenbrücke der Wolkenwelt ihr Band (`color`) obenauf; eine gefärbte (`color`: der Eisfall am Talende, die Stufen des
 * Eisbergs) Seiten in ihrer Farbe und glattes Eis obenauf.
 */
export const flatColors = (c: Cell): Colors | undefined =>
  c.crust
    ? [CRUST.side, CRUST.top] // Krustensaum der Lava-Welt: dunkle Kruste, die Glutfuge legt das Paket darauf
    : c.trail
      ? [trailOf(c).side, trailOf(c).top] // Rundweg der Lava-Welt (helle Basaltplatten), Ringweg der Wald-Welt
      : iceWall(c)
        ? c.color
          ? [c.color, ICE[1]]
          : [ICE[0], SNOW_TOP]
        : c.ground === 'rainbow'
          ? [FLAT.cloud![0], c.color ?? RAINBOW_SOFT[0]] // Regenbogenbrücke: ihr Band obenauf, Seiten aus Wolke
          : c.ground === 'ochre'
            ? [OCHRE.side, OCHRE.top] // Dampftal: dunkles Bernstein
            : FLAT[c.ground];
