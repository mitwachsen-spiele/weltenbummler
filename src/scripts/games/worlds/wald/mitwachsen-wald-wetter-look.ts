// Wetter, Abend und Gute Nacht der Wald-Welt im Bild und Ton (#147 Aufgabe 8), gleich für 2D und 3D (Körper am Haken
// `View2D.bodies`, „Gute Nacht“ an `View2D.goodNight`, die Spechte im Loch an `View2D.away`) – rein, ohne DOM und
// Three.js. Wo und wann sagt mitwachsen-wald-wetter.ts.
// - Sonnenflecken (der Normalzustand): blasse, warme Lichtflecken wandern langsam über den Waldboden; am goldenen Abend
//   werden sie golden und lang, als fiele das Licht schräg durch die Kronen; nachts keine.
// - Blätterwind: Blätter in Gold, Bernstein und Grün wehen aus den Kronen und sinken pendelnd zu Boden, der Laubhaufen
//   bekommt obenauf neue Lagen.
// - Herbstregen: Tropfen fallen senkrecht von den Blättern; danach glänzen eine Weile Pfützen.
// - Am Abend und nachts leuchten Fenster und Laterne am Baumhaus warm (Halo); die jungen Spechte ducken sich in ihre
//   Löcher, das Rehkitz legt sich ins Farn (`Species.lies`, das Modell `REH_LIES` aus den Modellen der Wald-Welt).
// - Gute Nacht am Waldbett (ein Geräusch, ein Bild): einmal das leise „hu-hu“ des Waldkauzes (E4, C4), danach werden
//   Fenster und Laterne dunkel, und ein einzelnes goldenes Blatt segelt von der Krone auf die Bettdecke. Unter der
//   Kennung des Traktors, der am Waldbett steht (`GoodNight.id`): Sein „Licht aus“ ist das des Baumhauses.
//   Der Satz dazu („Gute Nacht, Riesenbaum.“) steht zum Vorlesen in src/data/games/worlds/wald/mitwachsen-wald-saetze.ts.
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ keine Teilchen (keine Blätter, keine Tropfen), die Sonnenflecken
// stehen still, das Blatt liegt gleich auf der Decke. Alles Wetter ist stumm. Kein Rot, kein Aktionsgold.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Wetter, Abend und Gute Nacht)

import type { Part } from '../../../../lib/games/front';
import { dress } from '../../../../data/games/mitwachsen-fine';
import { WALD_COLORS as C } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import type { GoodNight, RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { decoCells } from './mitwachsen-wald-orte';
import { leafParts } from './mitwachsen-wald-orte-look';
import { TRAKTOR } from './mitwachsen-traktor';
import {
  HUHU,
  WETTER,
  asleepInWald,
  dropAt,
  fleckOn,
  flecksNear,
  heapGrowth,
  inWald,
  leafAt,
  nightLeaf,
  openFloor,
  puddlesNear,
  setDusk,
  waldSky,
} from './mitwachsen-wald-wetter';

/** Farben des Wetters: Licht am Tag und am Abend, Tropfen, Pfütze, Licht im Baumhaus an und aus */
export const WETTER_COLORS = {
  fleck: '#fff2a8',
  dusk: '#f0cc5a',
  drop: ['#cfe3ec', '#ffffff'] as const,
  puddle: ['#8fb3c4', '#e6f4fb'] as const,
  lit: '#ffe9a0',
  off: '#5e5038',
  wind: [C.gold[1], C.gold[2], C.orange[1], C.homeCrown[1], C.gold[0]] as const,
} as const;
const W = WETTER_COLORS;

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;
/** Ein Sonnenfleck: zwei flache Plättchen übereinander (abgerundet); am Abend lang und golden (schräges Licht) */
const FLECKS = new Map<string, readonly Part[]>();
export function fleckParts(size: number, gold: boolean): readonly Part[] {
  const k = `${size}:${gold}`;
  let p = FLECKS.get(k);
  if (!p) {
    const r = 0.22 + size * 0.07;
    const [a, b] = gold ? [r * 2.4, r * 0.8] : [r * 2, r * 1.4];
    const c = gold ? W.dusk : W.fleck;
    FLECKS.set(
      k,
      (p = [
        [-a / 2, -b / 2, 0.02, a, b, 0.01, c, c],
        [(-a * 0.75) / 2, -(b + (a - b) * 0.35) / 2, 0.02, a * 0.75, b + (a - b) * 0.35, 0.01, c, c],
      ]),
    );
  }
  return p;
}

/**
 * Wie weit das Licht des Sonnenflecks auf Feld (x, y) höchstens von der Mitte des Felds reicht (Felder; `x` quer, `y`
 * längs): über seine ganze Runde, am Tag und am goldenen Abend (dann länger). Null: Dort liegt nie einer. Der Körper
 * steht wie jeder in der Mitte seines Felds (`drawRide` und 3D rücken um ein halbes Feld), lang quer (`dir` 'e')
 */
export function fleckReach(seed: number, x: number, y: number): { x: number; y: number } | null {
  const f = fleckOn(seed, x, y);
  if (!f) return null;
  const parts = [...fleckParts(f.size, false), ...fleckParts(f.size, true)];
  const far = (a: number, len: number) => Math.max(Math.abs(a), Math.abs(a + len));
  return {
    x: f.round + Math.max(...parts.map((p) => far(p[0], p[3]))),
    y: f.round * 0.6 + Math.max(...parts.map((p) => far(p[1], p[4]))),
  };
}

/**
 * Kann ein Sonnenfleck je ins Rechteck mit halber Kante `half` (Felder: quer, längs) um die Mitte von Feld (x, y)
 * leuchten, wann auch immer und wie viele auch gerade scheinen? Gefragt sind die Felder ringsum, so weit ein Fleck reicht
 * (weniger als ein Feld über sein eigenes hinaus). Einer aus einer anderen Reihe auf anderer Höhe zählt, sobald er quer
 * hinreicht: Im Bild steht er höher oder tiefer. Für Messungen im Bild, die das Licht der Flecken meiden (Browser-Test
 * „Rand der Wald-Welt“, #239)
 */
export function fleckNear(
  world: { seed: number; cell(x: number, y: number): { h: number } },
  x: number,
  y: number,
  half: readonly [number, number],
): boolean {
  const h = world.cell(x, y).h;
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      const r = fleckReach(world.seed, x + dx, y + dy);
      if (!r || Math.abs(dx) - r.x >= half[0]) continue;
      if (Math.abs(dy) - r.y < half[1] || world.cell(x + dx, y + dy).h !== h) return true;
    }
  return false;
}

/** Sonnenflecken um die Figur, durchscheinend auf dem Boden */
function fleckBodies(world: World, s: State, amount: number, at: RideAt): RideBody[] {
  const gold = (at.evening ?? 0) >= 0.3;
  return flecksNear(world, s.player.x, s.player.y, amount, at.now, still(at)).map((f, i) => ({
    id: `wald:fleck:${i}`,
    key: `wald:fleck:${f.size}:${gold}`,
    x: f.x,
    y: f.y,
    z: f.z,
    dir: 'e', // lang quer im Bild (vorn ist +x)
    parts: fleckParts(f.size, gold),
    foot: 0,
    sheer: true,
  }));
}

/** Blätter im Blätterwind, so viele, wie er gerade weht; nur über Waldboden; keine bei reduzierter Bewegung */
function windBodies(world: World, s: State, leaves: number, at: RideAt): RideBody[] {
  if (leaves <= 0 || still(at)) return [];
  const [px, py] = [Math.round(s.player.x), Math.round(s.player.y)];
  const out: RideBody[] = [];
  for (let i = 0; i < Math.round(WETTER.leaves * leaves); i++) {
    const { x, y, fall } = leafAt(i, at.now, px, py);
    const [cx, cy] = [Math.round(x), Math.round(y)];
    if (world.realm(cx, cy) !== 'wald' || world.cell(cx, cy).solid) continue;
    const k = i % W.wind.length;
    out.push({
      id: `wald:wind:${i}`,
      key: `wald:wind:${k}`,
      x,
      y,
      z: world.cell(cx, cy).h + fall,
      dir: 's',
      parts: leafParts(W.wind[k]!),
      foot: 0,
    });
  }
  return out;
}

/** Ein Tropfen: hellblau mit hellem Kopf */
const DROP: readonly Part[] = [[-0.04, -0.04, 0, 0.08, 0.08, 0.26, W.drop[0], W.drop[1]]];

/** Tropfen im Herbstregen, so viele, wie es gerade regnet; nur über freiem Waldboden; keine bei reduzierter Bewegung */
function dropBodies(world: World, s: State, drizzle: number, at: RideAt): RideBody[] {
  if (drizzle <= 0 || still(at)) return [];
  const [px, py] = [Math.round(s.player.x), Math.round(s.player.y)];
  const out: RideBody[] = [];
  for (let i = 0; i < Math.round(WETTER.drops * drizzle); i++) {
    const { x, y, fall } = dropAt(i, at.now, px, py);
    if (!openFloor(world, x, y)) continue;
    out.push({
      id: `wald:tropfen:${i}`,
      key: 'wald:tropfen',
      x,
      y,
      z: world.cell(x, y).h + fall,
      dir: 's',
      parts: DROP,
      foot: 0,
    });
  }
  return out;
}

/** Eine Pfütze: flach, hellblau, mit einem Glanzstreifen */
const PUDDLE: readonly Part[] = [
  [-0.36, -0.28, 0.015, 0.72, 0.56, 0.01, W.puddle[0], W.puddle[0]],
  [-0.2, -0.36, 0.015, 0.4, 0.72, 0.01, W.puddle[0], W.puddle[0]],
  [-0.18, -0.04, 0.026, 0.3, 0.08, 0.005, W.puddle[1], W.puddle[1]],
];

/** Pfützen glänzen nach dem Herbstregen (durchscheinend, fest an ihrem Feld) */
function puddleBodies(world: World, s: State, puddle: number): RideBody[] {
  if (puddle <= 0.05) return [];
  return puddlesNear(world, s.player.x, s.player.y).map(([x, y]) => ({
    id: `wald:pfuetze:${x},${y}`,
    key: 'wald:pfuetze',
    x,
    y,
    z: world.cell(x, y).h,
    dir: 's',
    parts: PUDDLE,
    foot: 0,
    sheer: true,
  }));
}

/** Neue Lagen Laub obenauf dem Laubhaufen (`n` 1 … `WETTER.heap`), nach oben kleiner */
const HEAPS = new Map<number, readonly Part[]>();
export function heapParts(n: number): readonly Part[] {
  let p = HEAPS.get(n);
  if (!p) {
    const out: Part[] = [];
    for (let k = 0; k < n; k++) {
      const w = 0.36 - k * 0.08;
      const c = W.wind[k % W.wind.length]!;
      out.push([-w / 2, -w / 2, 0.4 + k * 0.08, w, w, 0.08, c, c]);
    }
    HEAPS.set(n, (p = out));
  }
  return p;
}

/** Der Laubhaufen wächst im Blätterwind (nur die Haufen bis 14 Felder um die Figur) */
function heapBodies(world: World, s: State, leaves: number): RideBody[] {
  const n = heapGrowth(leaves);
  if (!n) return [];
  return decoCells(world, 'laubhaufen')
    .filter(([x, y]) => Math.max(Math.abs(x - s.player.x), Math.abs(y - s.player.y)) <= 14)
    .map(([x, y]) => ({
      id: `wald:haufen:${x},${y}`,
      key: `wald:haufen:${n}`,
      x,
      y,
      z: world.cell(x, y).h,
      dir: 's',
      parts: heapParts(n),
      foot: 0,
    }));
}

/**
 * Licht im Baumhaus: über Fenster und Laterne des hohlen Baums (mitwachsen-wald-baum-look.ts, `homeTreeBoxes`) je ein
 * Plättchen knapp davor, warm leuchtend (Halo) am Abend und nachts, dunkel, sobald zur guten Nacht das Licht aus ist.
 * Lage in den Maßen des Körpers am Bett (Blick nach Osten: vorn ist +x, rechts +y)
 */
const lightsOf = (color: string, glow: boolean, z: number): Part[] => {
  const parts: Part[] = [
    [0.18 - 0.5, -1.38 - 0.5, z + 2.08, 0.64, 0.02, 0.59, color, color], // Fenster (knapp davor)
    [0.34 - 0.5, -0.17 - 0.5, 1.64, 0.32, 0.2, 0.32, color, color], // Laterne (rundum etwas größer)
  ];
  return glow ? dress(parts, { [color]: { halo: true } }) : parts;
};
const LIGHTS = new Map<string, readonly Part[]>();
const lightParts = (on: boolean) => {
  const k = `${on}`;
  let p = LIGHTS.get(k);
  if (!p) LIGHTS.set(k, (p = lightsOf(on ? W.lit : W.off, on, 2.35)));
  return p;
};

/** Ist das Licht im Baumhaus aus (nach dem „hu-hu“ der guten Nacht, `RideAt.asleep` mit der Kennung des Traktors)? */
export const lightsOut = (at: RideAt) => !!at.asleep?.includes(TRAKTOR);

/** Fenster und Laterne am Abend und nachts warm, nach der guten Nacht dunkel; am Tag nichts (wie gebaut) */
function homeLights(world: World, s: State, at: RideAt): RideBody[] {
  const home = world.homes.wald;
  if (!home) return [];
  const off = s.sleeping && lightsOut(at);
  if (!off && !at.lit) return [];
  const [bx, by] = home.bed;
  return [
    {
      id: 'wald:baumhaus:licht',
      key: `wald:baumhaus:licht:${!off}`,
      x: bx,
      y: by,
      z: world.cell(...home.shelterStem).h,
      dir: 'e',
      parts: lightParts(!off),
      foot: 0,
      ...(!off && { glow: true as const }),
    },
  ];
}

/** Das Blatt der guten Nacht in vier Lagen des Pendelns */
const NIGHT_LEAF = leafParts(C.gold[2]);

/** Ein einzelnes goldenes Blatt segelt von der Krone des hohlen Baums pendelnd auf die Bettdecke und bleibt dort liegen */
function nightLeafBody(world: World, s: State, at: RideAt): RideBody[] {
  const p = nightLeaf(world, s, at.now, still(at));
  const home = world.homes.wald;
  if (p === null || !home) return [];
  const [bx, by] = home.bed;
  const h = world.cell(bx, by).h;
  const sway = 0.35 * Math.sin(p * Math.PI * 3) * (1 - p);
  return [
    {
      id: 'wald:nachtblatt',
      key: 'wald:nachtblatt',
      x: bx + sway,
      y: by - 0.1,
      z: h + 0.45 + 2.2 * (1 - p),
      dir: 's',
      parts: NIGHT_LEAF,
      foot: 0,
    },
  ];
}

/**
 * Körper je Bild in der Wald-Welt: Sonnenflecken, Blätter und Laubhaufen im Blätterwind, Tropfen und Pfützen, das Licht
 * im Baumhaus, das Blatt der guten Nacht. Merkt sich dabei, ob es im Wald Abend ist (die Spechte ducken sich)
 */
export function wetterBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const here = inWald(world, state);
  setDusk(here && (!!at.warm || state.sleeping));
  if (!here) return [];
  const sky = waldSky(world, state, at.night ?? 0);
  const weather = sky
    ? [
        ...fleckBodies(world, state, sky.flecks, at),
        ...windBodies(world, state, sky.leaves, at),
        ...heapBodies(world, state, sky.leaves),
        ...dropBodies(world, state, sky.drizzle, at),
        ...puddleBodies(world, state, sky.puddle),
      ]
    : [];
  return [...weather, ...homeLights(world, state, at), ...nightLeafBody(world, state, at)];
}

/**
 * Gute Nacht am Waldbett (`View2D.goodNight`): Schläft die Figur im Waldbett, ruft nach dem Schlaflied einmal der
 * Waldkauz „hu-hu“ (`HUHU`, mitwachsen-wald-wetter.ts); danach ist das Licht im Baumhaus aus (Kennung des Traktors am
 * Waldbett). Sonst undefined
 */
export function waldNight(state: State, world: World): GoodNight | undefined {
  return asleepInWald(world, state) ? { id: TRAKTOR, score: HUHU } : undefined;
}
