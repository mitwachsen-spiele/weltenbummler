// Treibende Wölkchen über dem Himmel der Wolkenwelt (Umbau U7 #51, Plan docs/games/wolkenwelt.md, Nachtrag „Umbau
// U1–U8“) – rein, ohne DOM und Three.js, gleich für 2D und 3D (Haken `View2D.bodies`). Nur Bild: Je Welt wählt der Seed
// 6 bis 8 Spuren über Himmel in der Fläche (`WOLKEN.drift`); auf jeder treibt ein Wölkchen langsam quer über das Bild
// hin und her (im Raster der Karte, so weht der Wind in allen Lagen gleich). Jedes Feld einer Spur ist Himmel, nicht die
// Schleife der Glitzerblase und `gap` Felder fern von ihr, fern von Inseln, Wulst und Brücken, nie über Mündung und Steg
// (o ≤ 1). Bei reduzierter Bewegung und beim Elternschalter „Kamera bewegen: aus“ (`RideAt.calm`) steht es still.
// Seit #71 dazu der Papierdrache am Pfahl auf der Blütenwolke: Der Pfahl ist ein festes Ding (`'kitepole'`, gesetzt von
// `placeKite`), der Drache selbst ein Körper hoch darüber (im Raster der Karte schräg hinten rechts, an seiner Schnur), der
// im Wind tanzt und mit dem Schwänzchen wackelt; still bei reduzierter Bewegung und `calm`. Nur Kulisse, kein Ton.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Höhe und Himmel)

import { hash } from '../../../../lib/games/rng';
import type { Point } from '../../../../data/games/mitwachsen';
import type { Part } from '../../../../lib/games/front';
import { RAINBOW_SOFT } from '../../../../data/games/mitwachsen-wolken';
import { WOLKEN, WOLKEN_COLORS as C } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import { DRIFT } from '../../../../data/games/worlds/wolken/mitwachsen-ferry-model';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { DrawDeco } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import { wolkenField } from './mitwachsen-ferry';
import { lanePath } from './mitwachsen-wolken';

const { rx, ry } = WOLKEN.shape;

const tracks = new WeakMap<World, readonly Point[]>();

/**
 * Mitten der Spuren der treibenden Wölkchen einer Welt (je Welt einmal), im Raster der Karte; die Spur reicht `swing`
 * Felder links und rechts davon. Leer ohne Wolkenwelt
 */
export function driftTracks(world: World): readonly Point[] {
  const old = tracks.get(world);
  if (old) return old;
  const at = wolkenField(world);
  const out: Point[] = [];
  tracks.set(world, out);
  if (!at) return out;
  const { count, swing, gap, apart } = WOLKEN.drift;
  const lane = lanePath().map(([u, o]) => at(u, o));
  /** Himmel der Wolkenwelt, zwei Felder ringsum nichts, worauf man steht, und `gap` fern der Schleife */
  const open = (x: number, y: number) => {
    if (lane.some(([lx, ly]) => Math.hypot(x - lx, y - ly) < gap)) return false;
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++)
        if (world.cell(x + dx, y + dy).ground !== 'sky' || world.realm(x + dx, y + dy) !== 'wolken') return false;
    return true;
  };
  const span = Math.ceil(swing);
  const spots: Point[] = [];
  // ab o = 2 + `span`: so liegt die Spur in jeder Lage hinter der Mündung (o > 1), auch wenn sie dort vom Tor weg läuft
  for (let o = 2 + span; o <= 2 * ry; o++)
    for (let u = -rx; u <= rx; u++) {
      if ((u / rx) ** 2 + ((o - ry) / ry) ** 2 >= 1) continue; // nur in der Fläche, zwischen den Inseln
      const [x, y] = at(u, o);
      let ok = true;
      for (let dx = -span; dx <= span && ok; dx++) ok = open(x + dx, y);
      if (ok) spots.push([x, y]);
    }
  const seed = world.seed;
  spots.sort((a, b) => hash(seed, ...a, 172) - hash(seed, ...b, 172));
  const want = count[0] + (hash(seed, 0, 0, 173) % (count[1] - count[0] + 1));
  for (const p of spots)
    if (out.length < want && out.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) >= apart)) out.push(p);
  return out;
}

/** Wo das Wölkchen der Spur `i` mit Mitte `p` zur Zeit `now` (ms) steht; `still`: an seiner Mitte */
export function driftAt(p: Point, i: number, now: number, still: boolean): [number, number, number] {
  const { swing, period, z } = WOLKEN.drift;
  if (still) return [p[0], p[1], z];
  const phase = now / period + i * 2.1;
  return [p[0] + Math.sin(phase) * swing, p[1], z + Math.sin(phase * 1.7) * 0.05];
}

/** Körper je Bild: die treibenden Wölkchen, solange die Figur in der Wolkenwelt ist (sonst sieht sie keins) */
export function driftBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  if (world.realm(state.player.x, state.player.y) !== 'wolken') return [];
  const still = at.reduced || !!at.calm;
  return driftTracks(world).map((p, i) => {
    const [x, y, z] = driftAt(p, i, at.now, still);
    return { id: `wolken:drift:${i}`, key: 'wolken:drift', x, y, z, dir: 'e' as const, parts: DRIFT, foot: 0 };
  });
}

/** Pfahl des Papierdrachen: Fuß aus Wolke, Stab aus Holz, oben die Spule mit der Schnur */
export const kitePole: DrawDeco = (_w, c, x, y) => [
  [x + 0.3, y + 0.3, c.h, 0.4, 0.4, 0.14, C.cloud[0], C.cloud[1], undefined, { skin: 'schnee' }],
  [x + 0.46, y + 0.46, c.h + 0.14, 0.08, 0.08, 1.2, C.wood[0], C.wood[1], undefined, { skin: 'holz' }],
  [x + 0.42, y + 0.42, c.h + 1.1, 0.16, 0.16, 0.1, RAINBOW_SOFT[0], RAINBOW_SOFT[0]],
];

/** Wo die Mitte des Drachen über dem Pfahl steht (vorn = +x, rechts = +y im Raster der Karte) und wie hoch */
const KITE = [0.9, -0.6, 2.1] as const;
/** Der Papierdrache an seiner Schnur, `wag`: Schwänzchen zur einen oder anderen Seite */
const kiteParts = (wag: number): Part[] => {
  const [f, r, z] = KITE;
  return [
    // Raute aus fünf Streifen in Pastell, flach zur Kamera
    ...[0.26, 0.6, 0.84, 0.6, 0.26].map((w, i): Part => [
      f - w / 2,
      r,
      z + 0.36 - i * 0.18,
      w,
      0.03,
      0.18,
      RAINBOW_SOFT[i]!,
    ]),
    // Schwänzchen mit Schleifen
    ...[0, 1, 2, 3].map((i): Part => [
      f + (i % 2 ? wag : -wag) - 0.07,
      r,
      z - 0.5 - i * 0.18,
      0.14,
      0.03,
      0.08,
      RAINBOW_SOFT[5 - i]!,
    ]),
    // Schnur von der Spule hinauf, in kleinen Stücken
    ...[1, 2, 3, 4, 5].map((i): Part => {
      const t = i / 6;
      return [f * t - 0.015, r * t, 1.3 + (z - 1.3) * t, 0.03, 0.03, 0.03, C.fluff[0]];
    }),
  ];
};
const KITES = [kiteParts(0.04), kiteParts(-0.04)];

const poles = new WeakMap<World, Point | null>();
/** Der Pfahl des Papierdrachen einer Welt (je Welt einmal), sonst null */
export function kitePoleOf(world: World): Point | null {
  if (!poles.has(world)) {
    const at = wolkenField(world);
    const [mu, mo] = WOLKEN.isles.blueten.at;
    let found: Point | null = null;
    for (let dv = -8; dv <= 8 && at && !found; dv++)
      for (let du = -8; du <= 8 && !found; du++) {
        const p = at(mu + du, mo + dv);
        if (world.cell(...p).deco === 'kitepole') found = p;
      }
    poles.set(world, found);
  }
  return poles.get(world)!;
}

/**
 * Der Papierdrache je Bild, solange die Figur in der Wolkenwelt ist: über seinem Pfahl, er tanzt sanft hin und her und
 * auf und ab, das Schwänzchen wackelt; bei reduzierter Bewegung und `calm` steht er still
 */
export function kiteBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const p = kitePoleOf(world);
  if (!p || world.realm(state.player.x, state.player.y) !== 'wolken') return [];
  const still = at.reduced || !!at.calm;
  const t = still ? 0 : at.now / 900;
  const wag = still ? 0 : Math.floor(at.now / 300) % 2;
  return [
    {
      id: 'wolken:drache',
      key: `wolken:drache:${wag}`,
      x: p[0] + Math.sin(t) * 0.12,
      y: p[1],
      z: world.cell(...p).h + Math.sin(t * 1.6) * 0.08,
      dir: 'e',
      parts: KITES[wag]!,
      foot: 0,
      aloft: true,
    },
  ];
}
