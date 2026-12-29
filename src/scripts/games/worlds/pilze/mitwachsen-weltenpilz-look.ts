// Aussehen des Weltenpilzes in der Mitte des Pilzwalds (#298 PZ5; Konzept „Pilzwelt öffnen“ Nr. 3 und Skizze 3: „ein
// sehr großer Pilz mit hellem Stiel und lila Hut, eine Rampe führt außen um den Stiel hinauf. Auf dem Hut acht Flecken“),
// gleich für 2D und 3D (Quader `Box`, je Feld des Huts nur in seinem eigenen Feld):
// - Hut: rund um die Mitte des Stiels (`weltenpilzOf`), oben eben auf seiner Höhe (dort läuft die Figur), in hellem
//   Lila, darunter etwas kleiner die cremeweißen Lamellen; über den Feldern der Kuppe eine Stufe höher die Kuppe, noch
//   heller. Rund wirkt er, weil jedes Feld nur die Viertel-Stücke zeichnet, die in seinem Kreis liegen (`disc`). Unter
//   dem Rand des Huts ist Luft, man sieht den Stiel.
// - Stiel: hell wie die Stiele, aber glatt (ohne Muster `haar`: Es kostete in 3D am Weltenpilz gut 3 Bilder je s), dick
//   (Review: so bleibt zwischen Rampe und Hut ein Streifen Stiel im Bild, von vorn wie von der freien Seite), unten eine
//   Knolle, tief am Fuß ein Ring.
// - Nur, was man sehen kann (Review, Bildrate): Der Hut ist ein Quader je Stück (nicht Decke und Hut übereinander), die
//   Kuppe ebenso; der Stiel ist eine dünne Wand (`wand`) wie ein Rohr, Lamellen, Ring und Knolle liegen nur außen um
//   sie (`disc` mit innerem Halbmesser). Unter dem Hut verdeckte Flächen kosteten in 3D sonst je Lage das ganze Bild
//   des Huts noch einmal: am Weltenpilz 17,9 statt 29 Bilder je s (Zeltbett), so 29,6 (docs/games/pilzwelt.md, PZ5).
// - Flecken: acht matte Flecken oben auf dem Hut, je auf dem Feld mit seinem Fleck (`Cell.note`, Stelle in `FLECKEN`), in
//   der Farbe ihrer Welt (die Blumen der Welten, `MEADOW_FLOWERS`) halb im Lila des Huts: noch ohne Rückblick (PZ13).
// Alles ist `see` wie an den Hüten der Riesenpilze: Steht die Figur oder ein Tier dahinter, scheint es durch (2D
// `View2D.crowns`, 3D der Durchblick des Shaders; im Bild geprüft: hinter dem Hut war die Figur in 3D sonst ganz weg).
// Steht die Figur oben, bleibt der Boden unter ihr ganz: Der Shader lässt für sie erst ab 0,2 über ihrem Fuß weg
// (`SEE.below` unter dem Ziel 0,9 über dem Fuß), Hut und Flecken enden auf ihrer Höhe. Die Rampe ist Erdpfad im
// Gelände (Kern).
// Kein Gold (Gold nur für Aktion), kein Rot. Rein (ohne DOM und Three.js), Teil des Welt-Pakets des Pilzwalds.
// Muster: Hüte der Riesenpilze (mitwachsen-pilze-riesen-look.ts, PZ4); Säule nur bis zum Fuß wie die Dünen der Wüste
// (`Cell.swell`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, PZ5)

import type { Fine } from '../../../../lib/games/front';
import { MEADOW_FLOWERS } from '../../../../data/games/mitwachsen-abbau';
import { FLECKEN, PILZE, PILZE_COLORS as C } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import type { Cell } from '../../mitwachsen-cell';
import type { Box } from '../../mitwachsen-view';
import { mix, type World } from '../../mitwachsen-world';
import { rounded } from './mitwachsen-pilze-home-look';
import { weltenpilzOf } from './mitwachsen-weltenpilz';

type Tone = readonly [string, string];
/**
 * Nichts am Weltenpilz wirft in 3D einen echten Schatten (wie die Hüte der Riesenpilze, Bildrate): Hut, Kuppe und
 * Flecken nicht, und der Stiel steht unter dem Hut ohnehin im Schatten (gemessen: ohne seinen Schatten etwas schneller)
 */
const OHNE_SCHATTEN: Fine = { noShadow: true };
/** Der Stiel ringsum im hellen Ton seiner Oberseite: Unter dem Hut wirkte er mit der Seitenfarbe in 3D grau, nicht hell */
const STIEL: Tone = [C.stem[1], C.stem[1]];

/**
 * Maße im Bild (Felder und Blöcke, Halbmesser um die Mitte des Stiels): der Rand des Huts (`rand`, etwas über die Felder
 * des Huts hinaus, so liegt jede Feldmitte sicher darauf), seine Dicke (`dick`), die Lamellen darunter (`lamellen`,
 * Halbmesser und Höhe), die Kuppe (`kuppe`), der Stiel (`stiel`) und seine Wand (`wand`, innen ist nichts zu sehen; etwas dicker als die Diagonale eines Stücks, so hat
 * sie keine Lücke), der
 * Ring (`ring`: Halbmesser, Höhe über dem Moos, dick) und die Knolle am Fuß (`knolle`: Halbmesser, hoch); ein Fleck
 * (`fleck`: breit, abgeschnittene Ecke, dick). `grid`: so viele Stücke je Feld und Richtung rechnet `disc`
 */
export const WELTENPILZ_LOOK = {
  rand: 4.75,
  dick: 0.54,
  lamellen: { r: 4.25, h: 0.14 },
  kuppe: 1.95,
  stiel: 3.4,
  wand: 0.36,
  ring: { r: 3.7, z: 0.9, h: 0.2 },
  knolle: { r: 3.75, h: 0.3 },
  fleck: { w: 0.72, cut: 0.2, h: 0.03 },
  grid: 4,
} as const;

/**
 * Die Stücke des Felds (x, y), die im Kreis um `mid` mit Halbmesser `r` liegen (je `grid` × `grid` Stück, gemessen an
 * ihrer Mitte), zu wenigen Quadern zusammengefasst: je Reihe die Läufe, gleiche Läufe untereinander zu einem. Ein Feld
 * ganz im Kreis ist ein Quader. Mit `inner` nur die Stücke im Ring ab diesem Halbmesser (innen frei)
 */
export function disc(
  x: number,
  y: number,
  mid: readonly [number, number],
  r: number,
  z: number,
  h: number,
  tone: Tone,
  kind?: 'see',
  fine?: Fine,
  inner = 0,
): Box[] {
  const n = WELTENPILZ_LOOK.grid;
  const runs: [number, number, number, number][] = []; // i0, i1, j0, j1 (Stücke, ohne Ende)
  for (let j = 0; j < n; j++) {
    let i = 0;
    while (i < n) {
      const inside = (k: number) => {
        const d = Math.hypot(x + (k + 0.5) / n - mid[0], y + (j + 0.5) / n - mid[1]);
        return d < r && d >= inner;
      };
      if (!inside(i)) {
        i++;
        continue;
      }
      let e = i;
      while (e < n && inside(e)) e++;
      const above = runs.find((q) => q[0] === i && q[1] === e && q[3] === j);
      if (above) above[3] = j + 1;
      else runs.push([i, e, j, j + 1]);
      i = e;
    }
  }
  return runs.map(([i0, i1, j0, j1]): Box => [
    x + i0 / n,
    y + j0 / n,
    z,
    (i1 - i0) / n,
    (j1 - j0) / n,
    h,
    ...tone,
    kind,
    fine,
  ]);
}

/** Farbe eines matten Flecks (Stelle in `FLECKEN`): die Farbe seiner Welt zur Hälfte im Lila des Huts, Seite und oben */
export function fleckTone(i: number): Tone {
  const g = FLECKEN[i] ?? 'pilze';
  const welt = MEADOW_FLOWERS[g][0];
  const [side, top] = C.weltenpilz.hut;
  return [mix(welt, side, C.weltenpilz.matt), mix(welt, top, C.weltenpilz.matt)];
}

/**
 * Ein Fleck mitten auf dem Feld (x, y) auf Höhe `z`: flach, mit abgeschnittenen Ecken (rund wirkend), `see`; gebaut wie
 * eine Lage des Schirmpilzes und die Hüte der Riesenpilze (`rounded`)
 */
function fleckBoxes(x: number, y: number, z: number, tone: Tone): Box[] {
  const { w, cut, h } = WELTENPILZ_LOOK.fleck;
  return rounded(x + (1 - w) / 2, y + (1 - w) / 2, z, w, w, h, [cut, cut], tone, OHNE_SCHATTEN);
}

/**
 * Ein Feld des Weltenpilzes (Deko `weltenpilz`, ein Feld des Huts) auf (x, y): von unten die Wand des Stiels samt
 * Knolle und Ring, die Lamellen außen um sie, der Hut, über der Kuppe die Kuppe, auf dem Feld seines Flecks der Fleck.
 * Ohne Weltenpilz in der Welt nichts
 */
export function weltenpilzBoxes(world: World, c: Cell, x: number, y: number): Box[] {
  const pilz = weltenpilzOf(world);
  if (!pilz || c.deco !== 'weltenpilz') return [];
  const { mid } = pilz;
  const L = WELTENPILZ_LOOK;
  const top = PILZE.weltenpilz.hut.top;
  const foot = PILZE.floor;
  const W = C.weltenpilz;
  const under = top - L.dick; // Unterseite des Huts
  const hole = L.stiel - L.wand; // innen im Stiel: nichts
  const out: Box[] = [
    // Stiel: Knolle am Fuß, die Wand bis unter den Hut, der Ring tief am Fuß
    ...disc(x, y, mid, L.knolle.r, foot, L.knolle.h, C.riese.knolle, 'see', OHNE_SCHATTEN, hole),
    ...disc(x, y, mid, L.stiel, foot + L.knolle.h, under - foot - L.knolle.h, STIEL, 'see', OHNE_SCHATTEN, hole),
    ...disc(x, y, mid, L.ring.r, foot + L.ring.z, L.ring.h, W.ring, 'see', OHNE_SCHATTEN, L.stiel),
    // Hut: Lamellen außen um den Stiel, der Hut
    ...disc(
      x,
      y,
      mid,
      L.lamellen.r,
      under - L.lamellen.h,
      L.lamellen.h,
      C.riese.lamellen,
      'see',
      OHNE_SCHATTEN,
      L.stiel,
    ),
    ...disc(x, y, mid, L.rand, under, L.dick, W.hut, 'see', OHNE_SCHATTEN),
  ];
  // die Kuppe eine Stufe höher
  if (c.h > top) out.push(...disc(x, y, mid, L.kuppe, top, c.h - top, W.kuppe, 'see', OHNE_SCHATTEN));
  if (c.note !== undefined && c.note >= 0 && c.note < FLECKEN.length)
    out.push(...fleckBoxes(x, y, c.h, fleckTone(c.note)));
  return out;
}
