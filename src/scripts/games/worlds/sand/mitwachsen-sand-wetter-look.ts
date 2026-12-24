// Wetter, Abend und Gute Nacht der Wüstenwelt im Bild und Ton (#217 Aufgabe 12), gleich für 2D und 3D (Körper am Haken
// `View2D.bodies`, „Gute Nacht“ an `View2D.goodNight`, Abendrot an `View2D.dusk`/`duskLow`, der klare Sternenhimmel an
// `View2D.stars`) – rein, ohne DOM und Three.js. Wo und wann sagt mitwachsen-sand-wetter.ts.
// - Sanfter Sandwind (stumm): kleine Klümpchen Sand in Ocker (drei winzige Würfel) hüpfen in flachen Bögen mit dem Wind über den
//   freien Sand und sinken wieder ein; dazwischen ziehen dünne, flache Sandschleier am Boden entlang (durchscheinend).
//   Nichts davon liegt auf einem Weg, auf dem Vorplatz oder dem Eingang der Pyramide, auf einem Ding oder bei der Figur.
// - Am Abend Abendrot in Orange und Rosa (oben Orange, unten Rosa); das Zelt leuchtet von innen: eine Laterne unter dem
//   First, warm mit großem Halo, und darunter ein weicher warmer Lichtschein flach auf dem Zeltboden (durchscheinend,
//   leuchtend), vom Abend die ganze Nacht, ohne Flackern.
// - Nachts ein klarer Himmel mit viel mehr Sternen als anderswo und einmal je Nacht eine stumme Sternschnuppe (Kern).
// - Gute Nacht im Zeltbett (ein Bild, ein Geräusch, ein Satz): das leuchtende Zelt, einmal ein leiser Windhauch in den
//   Palmwedeln, der Fennek rollt sich ein (`curls`). Unter der Kennung des Sandseglers (`GoodNight.id`, er steht am Halt
//   der Oase und schläft nachts ohnehin mit schlaffem Segel); das Zelt leuchtet weiter, die ganze Nacht.
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ keine Körner und keine Schleier. Alles Wetter ist stumm. Kein Rot,
// kein Aktionsgold.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Aufgabe 12)

import type { Part } from '../../../../lib/games/front';
import { dress } from '../../../../data/games/mitwachsen-fine';
import { SAND_COLORS as C } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import type { GoodNight, RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { TENT } from './mitwachsen-sand-oase-look';
import { SEGLER } from './mitwachsen-segler';
import {
  HAUCH,
  SANDWIND,
  asleepInSand,
  grainAt,
  inSand,
  nearFigure,
  openSand,
  sandSky,
  wispAt,
} from './mitwachsen-sand-wetter';

/**
 * Farben: Körner (warmes Ocker, eine Spur tiefer als der Sand, oben wie an der Seite: kein heller Schaft, keine dunkle
 * Spitze), die Schleier (heller Sand wie die Sandfahnen), Laterne im Zelt (an, ihr Schein am Boden: warme Vanille, kein
 * Aktionsgold; Rahmen)
 */
export const WETTER_COLORS = {
  grain: C.fahne[0],
  trail: C.fahne[1],
  lit: '#ffe6a6',
  glow: '#ffd7a0',
  frame: C.palmholz[0],
} as const;
const W = WETTER_COLORS;

/** Abendrot der Wüste: oben Orange, unten Rosa (RGB, `View2D.dusk` und `duskLow`) */
export const DUSK = [255, 132, 70] as const;
export const DUSK_LOW = [236, 120, 150] as const;
/** Klarer Nachthimmel der Wüste: so viele Sterne (überall sonst 46) und einmal je Nacht eine Sternschnuppe */
export const SAND_STARS = { count: 130, shooting: true } as const;

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;

/**
 * Ein Sandkorn im Wind: ein rundliches Klümpchen aus drei winzigen Würfeln in einer Farbe, leicht versetzt und gegen den
 * Wind (vorn ist +x) kleiner werdend – kein Strich, kein Schweif länger als das Korn selbst (#217 Aufgabe 12, Review:
 * Korn mit hellem Schaft und dunkler Spitze las man als Streichholz). Zwei Größen im Wechsel
 */
const clump = (k: number): readonly Part[] =>
  [
    [-0.04, -0.04, 0, 0.08, 0.08, 0.07],
    [-0.09, 0.0, 0.01, 0.06, 0.06, 0.05],
    [-0.06, -0.075, 0.015, 0.05, 0.05, 0.04],
  ].map(([x, y, z, l, b, h]) => [x! * k, y! * k, z! * k, l! * k, b! * k, h! * k, W.grain, W.grain] as const);
const GRAINS: readonly (readonly Part[])[] = [clump(1), clump(0.8)];

/** Ein Sandschleier: ein dünnes, flaches Band längs zum Wind (vorn ist +x), nach hinten schmaler und versetzt */
const WISP: readonly Part[] = [
  [-0.5, -0.06, 0.02, 0.75, 0.1, 0.014, W.grain, W.trail],
  [-0.95, -0.02, 0.02, 0.45, 0.07, 0.014, W.trail, W.trail],
  [-1.25, 0.02, 0.02, 0.3, 0.05, 0.014, W.trail, W.trail],
];

/** Körner im Sandwind, so viele, wie er gerade weht; nur über freiem Sand, nie bei der Figur; keine bei reduzierter Bewegung */
function grainBodies(world: World, s: State, wind: number, at: RideAt): RideBody[] {
  if (wind <= 0 || still(at)) return [];
  const { x: px, y: py } = s.player;
  const out: RideBody[] = [];
  for (let i = 0; i < Math.round(SANDWIND.grains * wind); i++) {
    const g = grainAt(i, at.now, px, py);
    const [cx, cy] = [Math.round(g.x), Math.round(g.y)];
    if (g.fade <= 0.05 || nearFigure(cx, cy, px, py) || !openSand(world, cx, cy)) continue;
    out.push({
      id: `sand:korn:${i}`,
      key: `sand:korn:${i % 2}`,
      x: g.x,
      y: g.y,
      z: world.cell(cx, cy).h + g.lift,
      dir: 'e', // die kleineren Würfel liegen gegen den Wind
      parts: GRAINS[i % 2]!,
      foot: 0,
    });
  }
  return out;
}

/** Flache Sandschleier am Boden (durchscheinend), so viele, wie der Wind weht; nur über freiem Sand, nie bei der Figur */
function wispBodies(world: World, s: State, wind: number, at: RideAt): RideBody[] {
  if (wind <= 0 || still(at)) return [];
  const { x: px, y: py } = s.player;
  const out: RideBody[] = [];
  for (let i = 0; i < Math.round(SANDWIND.wisps * wind); i++) {
    const w = wispAt(i, at.now, px, py);
    const [cx, cy] = [Math.round(w.x), Math.round(w.y)];
    if (w.fade <= 0.2 || nearFigure(cx, cy, px, py) || !openSand(world, cx, cy)) continue;
    out.push({
      id: `sand:schleier:${i}`,
      key: 'sand:schleier',
      x: w.x,
      y: w.y,
      z: world.cell(cx, cy).h,
      dir: 'e',
      parts: WISP,
      foot: 0,
      sheer: true,
      veil: true, // etwas deckender: auch auf hellem Sand zu sehen
    });
  }
  return out;
}

/**
 * Die Laterne im Zelt: ein Rahmen aus Palmholz mit warmem Licht (großer Halo), unter dem First zwischen Zeltstange und
 * Bett, hoch über der Figur
 */
const LANTERN: readonly Part[] = dress(
  [
    [-0.04, -0.04, 0.32, 0.08, 0.08, 0.12, W.frame, W.frame], // Bügel
    [-0.17, -0.17, 0.3, 0.34, 0.34, 0.03, W.frame, W.frame], // Deckel
    [-0.15, -0.15, 0, 0.3, 0.3, 0.3, W.lit, W.lit], // warmes Licht
    [-0.17, -0.17, -0.03, 0.34, 0.34, 0.03, W.frame, W.frame], // Boden
  ],
  { [W.lit]: { halo: true } },
);

/**
 * Der Lichtschein auf dem Zeltboden: flache Flecken je so groß (Felder), wo sie liegen (rechts, vorn von der Laterne
 * aus); nach hinten zur Zeltstange, nicht übers Bett, damit die schlafende Figur gut zu sehen bleibt
 */
export const SCHEIN = {
  size: 0.55,
  at: [
    [0, 0],
    [-0.55, 0.1],
    [0.55, 0.1],
    [0, -0.5],
  ],
} as const;

/**
 * Der Lichtschein der Laterne auf dem Zeltboden: flache warme Flecken, durchscheinend, jeder leuchtet weich (Halo),
 * zusammen ein großer warmer Fleck unter dem First; ohne Schatten, flach am Boden (die Figur geht darüber)
 */
const GLOW: readonly Part[] = SCHEIN.at.map(([x, y]): Part => [
  y - SCHEIN.size / 2,
  x - SCHEIN.size / 2,
  0,
  SCHEIN.size,
  SCHEIN.size,
  0.02,
  W.glow,
  W.glow,
  undefined,
  { plain: true, noShadow: true, halo: true },
]);

/** Wo die Laterne hängt (Mitte, in Feldern wie die Körper) und wie hoch (Blöcke): unter dem First, hinter dem Bett */
export function lanternAt(world: World): { x: number; y: number; z: number } | null {
  const home = world.homes.sand;
  if (!home) return null;
  const { x0, x1, y0 } = home.shelter;
  const [, by] = home.bed;
  const h = world.cell(...home.bed).h;
  return { x: (x0 + x1) / 2, y: (y0 + by) / 2 - 0.2, z: h + TENT.eave - 0.5 };
}

/**
 * Das Zelt leuchtet von innen: am Abend (`RideAt.lit`) und die ganze Nacht, auch nach der guten Nacht; am Tag nichts.
 * Die Laterne und darunter ihr Schein auf dem Zeltboden (in Höhe des Betts), beide still
 */
function tentLight(world: World, s: State, at: RideAt): RideBody[] {
  const p = lanternAt(world);
  if (!p || !(at.lit || s.sleeping)) return [];
  const floor = world.cell(...world.homes.sand.bed).h;
  return [
    {
      id: 'sand:zelt:licht',
      key: 'sand:zelt:licht',
      x: p.x,
      y: p.y,
      z: p.z,
      dir: 's',
      parts: LANTERN,
      foot: 0,
      glow: true,
    },
    {
      id: 'sand:zelt:schein',
      key: 'sand:zelt:schein',
      x: p.x,
      y: p.y,
      z: floor + 0.01,
      dir: 's',
      parts: GLOW,
      foot: 0,
      glow: true,
      sheer: true,
    },
  ];
}

/**
 * Körper je Bild in der Wüste: Körner und Schleier im sanften Sandwind, das Licht im Zelt am Abend und nachts. Außerhalb
 * der Wüste nichts
 */
export function wetterBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  if (!inSand(world, state)) return [];
  const wind = sandSky(world, state, at.night ?? 0)?.wind ?? 0;
  return [
    ...grainBodies(world, state, wind, at),
    ...wispBodies(world, state, wind, at),
    ...tentLight(world, state, at),
  ];
}

/**
 * Gute Nacht im Zeltbett (`View2D.goodNight`): Schläft die Figur im Zeltbett, weht nach dem Schlaflied einmal ein leiser
 * Windhauch durch die Palmwedel (`HAUCH`), unter der Kennung des Sandseglers am Halt der Oase. Sonst undefined
 */
export function sandNight(state: State, world: World): GoodNight | undefined {
  return asleepInSand(world, state) ? { id: SEGLER, score: HAUCH } : undefined;
}
