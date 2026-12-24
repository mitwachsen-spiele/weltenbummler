// Wetter, Abend und Gute Nacht der Wüstenwelt im Bild und Ton (#217 Aufgabe 12), gleich für 2D und 3D (Körper am Haken
// `View2D.bodies`, „Gute Nacht“ an `View2D.goodNight`, Abendrot an `View2D.dusk`/`duskLow`, der klare Sternenhimmel an
// `View2D.stars`) – rein, ohne DOM und Three.js. Wo und wann sagt mitwachsen-sand-wetter.ts.
// - Sanfter Sandwind (stumm): kleine Sandkörner in Ocker und hellem Sand hüpfen in flachen Bögen mit dem Wind über den
//   freien Sand und sinken wieder ein; dazwischen ziehen dünne, flache Sandschleier am Boden entlang (durchscheinend).
//   Nichts davon liegt auf einem Weg, auf dem Vorplatz oder dem Eingang der Pyramide, auf einem Ding oder bei der Figur.
// - Am Abend Abendrot in Orange und Rosa (oben Orange, unten Rosa); das Zelt leuchtet von innen: eine Laterne unter dem
//   First, warm mit Halo, vom Abend die ganze Nacht.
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
 * Farben: Körner (warmes Ocker, eine Spur tiefer als der Sand, mit heller Oberseite), ihr Schweif und die Schleier
 * (heller Sand wie die Sandfahnen), Laterne im Zelt (an, Rahmen)
 */
export const WETTER_COLORS = {
  grain: ['#c4894b', C.fahne[1]] as const,
  trail: C.fahne[1],
  lit: '#ffe6a6',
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
 * Ein Sandkorn mit kurzem, hellem Schweif gegen den Wind (vorn ist +x, der Wind weht nach rechts): ein winziger Würfel
 * in Ocker mit heller Oberseite, zwei Größen im Wechsel
 */
const GRAINS: readonly (readonly Part[])[] = [
  [
    [-0.04, -0.04, 0, 0.08, 0.08, 0.07, W.grain[0], W.grain[1]],
    [-0.3, -0.02, 0.02, 0.26, 0.04, 0.03, W.trail, W.trail],
  ],
  [
    [-0.035, -0.035, 0, 0.07, 0.07, 0.06, W.grain[0], W.grain[1]],
    [-0.22, -0.015, 0.02, 0.18, 0.03, 0.025, W.trail, W.trail],
  ],
];

/** Ein Sandschleier: ein dünnes, flaches Band längs zum Wind (vorn ist +x), nach hinten schmaler und versetzt */
const WISP: readonly Part[] = [
  [-0.5, -0.06, 0.02, 0.75, 0.1, 0.014, W.grain[0], W.trail],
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
      dir: 'e', // der Schweif zeigt gegen den Wind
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
 * Die Laterne im Zelt: ein kleiner Rahmen aus Palmholz mit warmem Licht (Halo), unter dem First zwischen Zeltstange und
 * Bett, hoch über der Figur
 */
const LANTERN: readonly Part[] = dress(
  [
    [-0.03, -0.03, 0.22, 0.06, 0.06, 0.12, W.frame, W.frame], // Bügel
    [-0.12, -0.12, 0.2, 0.24, 0.24, 0.03, W.frame, W.frame], // Deckel
    [-0.1, -0.1, 0, 0.2, 0.2, 0.2, W.lit, W.lit], // warmes Licht
    [-0.12, -0.12, -0.03, 0.24, 0.24, 0.03, W.frame, W.frame], // Boden
  ],
  { [W.lit]: { halo: true } },
);

/** Wo die Laterne hängt (Mitte, in Feldern wie die Körper) und wie hoch (Blöcke): unter dem First, hinter dem Bett */
export function lanternAt(world: World): { x: number; y: number; z: number } | null {
  const home = world.homes.sand;
  if (!home) return null;
  const { x0, x1, y0 } = home.shelter;
  const [, by] = home.bed;
  const h = world.cell(...home.bed).h;
  return { x: (x0 + x1) / 2, y: (y0 + by) / 2 - 0.2, z: h + TENT.eave - 0.45 };
}

/** Das Zelt leuchtet von innen: am Abend (`RideAt.lit`) und die ganze Nacht, auch nach der guten Nacht; am Tag nichts */
function tentLight(world: World, s: State, at: RideAt): RideBody[] {
  const p = lanternAt(world);
  if (!p || !(at.lit || s.sleeping)) return [];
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
