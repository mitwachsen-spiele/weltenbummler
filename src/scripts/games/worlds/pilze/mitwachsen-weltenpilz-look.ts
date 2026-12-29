// Aussehen des Weltenpilzes in der Mitte des Pilzwalds (#298 PZ5; Konzept „Pilzwelt öffnen“ Nr. 3 und Skizze 3: „ein
// sehr großer Pilz mit hellem Stiel und lila Hut, eine Rampe führt außen um den Stiel hinauf. Auf dem Hut acht Flecken“),
// gleich für 2D und 3D (Quader `Box`, je Feld des Huts nur in seinem eigenen Feld):
// - Hut: rund um die Mitte des Stiels (`weltenpilzOf`), oben eben auf seiner Höhe (dort läuft die Figur), eine dünne,
//   Decke in hellem Lila über dem dickeren Hut, darunter etwas kleiner die cremeweißen Lamellen; über den Feldern
//   der Kuppe eine Stufe höher die Kuppe, noch heller. Rund wirkt er, weil jedes Feld nur die Viertel-Stücke zeichnet,
//   die in seinem Kreis liegen (`disc`). Unter dem Rand des Huts ist Luft, man sieht den Stiel.
// - Stiel: hell wie die Stiele (Muster `haar`), unten eine Knolle, auf halber Höhe ein Ring.
// - Flecken: acht matte Flecken auf der Decke, je auf dem Feld mit seinem Fleck (`Cell.note`, Stelle in `FLECKEN`), in
//   der Farbe ihrer Welt (die Blumen der Welten, `MEADOW_FLOWERS`) halb im Lila des Huts: noch ohne Rückblick (PZ13).
// Alles ist `see` wie an den Hüten der Riesenpilze: Steht die Figur oder ein Tier dahinter, scheint es durch (2D
// `View2D.crowns`, 3D der Durchblick des Shaders; im Bild geprüft: hinter dem Hut war die Figur in 3D sonst ganz weg).
// Steht die Figur oben, bleibt der Boden unter ihr ganz: Der Shader lässt für sie erst ab 0,2 über ihrem Fuß weg
// (`SEE.below` unter dem Ziel 0,9 über dem Fuß), Decke und Flecken enden auf ihrer Höhe. Die Rampe ist Erdpfad im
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
import { weltenpilzOf } from './mitwachsen-weltenpilz';

type Tone = readonly [string, string];
const FASER: Fine = { skin: 'haar' };
/** Hut, Kuppe und Flecken werfen in 3D keinen echten Schatten (wie die Hüte der Riesenpilze, Bildrate); der Stiel schon */
const OHNE_SCHATTEN: Fine = { noShadow: true };

/**
 * Maße im Bild (Felder und Blöcke, Halbmesser um die Mitte des Stiels): der Rand des Huts (`rand`, etwas über die Felder
 * des Huts hinaus, so liegt jede Feldmitte sicher darauf), seine Dicke unter der Decke (`dick`), die Decke obenauf
 * (`decke`), die Lamellen darunter (`lamellen`, Halbmesser und Höhe), die Kuppe (`kuppe`), der Stiel (`stiel`), der Ring
 * (`ring`: Halbmesser, Höhe über dem Moos, dick) und die Knolle am Fuß (`knolle`: Halbmesser, hoch); ein Fleck
 * (`fleck`: breit, abgeschnittene Ecke, dick). `grid`: so viele Stücke je Feld und Richtung rechnet `disc`
 */
export const WELTENPILZ_LOOK = {
  rand: 4.75,
  dick: 0.42,
  decke: 0.12,
  lamellen: { r: 4.25, h: 0.14 },
  kuppe: 1.95,
  stiel: 2.3,
  ring: { r: 2.65, z: 1.9, h: 0.2 },
  knolle: { r: 2.6, h: 0.3 },
  fleck: { w: 0.72, cut: 0.2, h: 0.03 },
  grid: 4,
} as const;

/**
 * Die Stücke des Felds (x, y), die im Kreis um `mid` mit Halbmesser `r` liegen (je `grid` × `grid` Stück, gemessen an
 * ihrer Mitte), zu wenigen Quadern zusammengefasst: je Reihe die Läufe, gleiche Läufe untereinander zu einem. Ein Feld
 * ganz im Kreis ist ein Quader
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
): Box[] {
  const n = WELTENPILZ_LOOK.grid;
  const runs: [number, number, number, number][] = []; // i0, i1, j0, j1 (Stücke, ohne Ende)
  for (let j = 0; j < n; j++) {
    let i = 0;
    while (i < n) {
      const inside = (k: number) => Math.hypot(x + (k + 0.5) / n - mid[0], y + (j + 0.5) / n - mid[1]) < r;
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

/** Ein Fleck mitten auf dem Feld (x, y) auf Höhe `z`: flach, mit abgeschnittenen Ecken (rund wirkend), `see` */
function fleckBoxes(x: number, y: number, z: number, tone: Tone): Box[] {
  const { w, cut, h } = WELTENPILZ_LOOK.fleck;
  const [x0, y0] = [x + (1 - w) / 2, y + (1 - w) / 2];
  const q = (bx: number, by: number, bw: number, bd: number): Box => [
    bx,
    by,
    z,
    bw,
    bd,
    h,
    ...tone,
    'see',
    OHNE_SCHATTEN,
  ];
  return [
    q(x0 + cut, y0, w - 2 * cut, w),
    q(x0, y0 + cut, cut, w - 2 * cut),
    q(x0 + w - cut, y0 + cut, cut, w - 2 * cut),
  ];
}

/**
 * Ein Feld des Weltenpilzes (Deko `weltenpilz`, ein Feld des Huts) auf (x, y): von unten der Stiel samt Knolle und
 * Ring (nur nahe der Mitte), die Lamellen, der Hut, seine Decke obenauf, über der Kuppe die Kuppe, auf dem Feld seines
 * Flecks der Fleck. Ohne Weltenpilz in der Welt nichts
 */
export function weltenpilzBoxes(world: World, c: Cell, x: number, y: number): Box[] {
  const pilz = weltenpilzOf(world);
  if (!pilz || c.deco !== 'weltenpilz') return [];
  const { mid } = pilz;
  const L = WELTENPILZ_LOOK;
  const top = PILZE.weltenpilz.hut.top;
  const foot = PILZE.floor;
  const W = C.weltenpilz;
  const under = top - L.decke - L.dick; // Unterseite des Huts
  const out: Box[] = [
    // Stiel: Knolle am Fuß, Stiel bis unter die Lamellen, der Ring auf halber Höhe
    ...disc(x, y, mid, L.knolle.r, foot, L.knolle.h, C.riese.knolle, 'see', FASER),
    ...disc(x, y, mid, L.stiel, foot + L.knolle.h, under - L.lamellen.h - foot - L.knolle.h, C.stem, 'see', FASER),
    ...disc(x, y, mid, L.ring.r, foot + L.ring.z, L.ring.h, W.ring, 'see', FASER),
    // Hut: Lamellen, Hut, Decke
    ...disc(x, y, mid, L.lamellen.r, under - L.lamellen.h, L.lamellen.h, C.riese.lamellen, 'see', OHNE_SCHATTEN),
    ...disc(x, y, mid, L.rand, under, L.dick, W.hut, 'see', OHNE_SCHATTEN),
    ...disc(x, y, mid, L.rand, top - L.decke, L.decke, W.hut, 'see', OHNE_SCHATTEN),
  ];
  if (c.h > top) {
    // die Kuppe eine Stufe höher: Körper und Decke
    out.push(
      ...disc(x, y, mid, L.kuppe, top, c.h - top - L.decke, W.kuppe, 'see', OHNE_SCHATTEN),
      ...disc(x, y, mid, L.kuppe, c.h - L.decke, L.decke, W.kuppe, 'see', OHNE_SCHATTEN),
    );
  }
  if (c.note !== undefined && c.note >= 0 && c.note < FLECKEN.length)
    out.push(...fleckBoxes(x, y, c.h, fleckTone(c.note)));
  return out;
}
