// Sonnenregen, kleiner Regenbogen und die kleinen Szenen der Wolkenwelt im Bild und Ton (#28, Lieferung 8 des Plans
// docs/games/wolkenwelt.md, Teil B „Wetter“ und Teil D „Wolkenbett“), gleich für 2D und 3D – rein, ohne DOM und
// Three.js. Wann es regnet, sagt der Kern (`weatherLook` mit der Gegend `wolken`, mitwachsen-weather.ts): ab und zu ein
// kurzer Sonnenregen ohne graue Wolken, danach ein kleiner Regenbogen; die Tiere der Wiese gehen solange unter das
// Regenbogendach (`sheltering`). Hier: Tropfen fallen rings um die Figur auf Wolkenboden, nie auf den Himmel, die
// Schleife der Glitzerblase samt Regenbogenring, Blasenring und Zahlensteine (`dry`); einer von dreien funkelt in der
// Sonne. Beginnt er, kündigt ihn ein leises „tipp-tipp“ an. Hört er auf, niest das Gieß-Wölkchen („Hatschi!“, kleiner
// Glitzerpuff), und über ihm wächst Band für Band ein kleiner Regenbogen in `RAINBOW_SOFT`. Schläft die Figur im
// Wolkenbett, gehen nacheinander die Sterne am Regenbogendach an, und das Bett singt leise „Gute Nacht, Sterne“
// (`View2D.goodNight`, höchstens 4 s). Bei reduzierter Bewegung und `RideAt.calm` fallen keine Tropfen, Regenbogen und
// Sterne stehen gleich ganz still da. Kein Aktionsgold, kein Rot; Töne C-Pentatonik, leiser als die Tiere.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Sonnenregen und kleine Szenen)

import type { Part } from '../../../../lib/games/front';
import { hash } from '../../../../lib/games/rng';
import type { Point } from '../../../../data/games/mitwachsen';
import { dress } from '../../../../data/games/mitwachsen-fine';
import { RAINBOW_SOFT } from '../../../../data/games/mitwachsen-wolken';
import { WOLKEN, WOLKEN_COLORS as C } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import type { RideAt, RideBody, GoodNight } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import { BLOCK, SHOWER, weatherLook } from '../../mitwachsen-weather';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { blaseRoute, lanePath } from './mitwachsen-blase';
import { sneeze } from './mitwachsen-drache-look';
import { wolkenField } from './mitwachsen-ferry';
import { RIDE } from './mitwachsen-drache';
import { ROOF_H } from './mitwachsen-wolken-look';

/** Höchstens so viele Tropfen zugleich, so weit um die Figur (Felder), so hoch fallen sie (über dem Boden) */
export const DROPS = { count: 24, reach: 6, from: 3.2 } as const;
/** So viele Felder um Schleife, Blasenring und Zahlensteine fällt kein Tropfen */
export const DRY = 2;
/** Das Gieß-Wölkchen niest so viele Takte vor dem Ende des Sonnenregens (dann wächst der Regenbogen), Puff so lange */
export const SNEEZE_AT = SHOWER - 50;
const PUFF = 15;
/** So weit (Felder) darf die Figur vom Gieß-Wölkchen weg sein, damit sie es niesen hört */
export const HEAR = 14;

const t0 = (s: Pick<State, 'tick' | 'dayStart'>) => s.tick - s.dayStart;

/** Sonnenregen und kleiner Regenbogen dort, wo die Figur ist (je 0 … 1); null: Sie ist nicht in der Wolkenwelt */
export function skyNow(world: World, s: Pick<State, 'player' | 'tick' | 'dayStart' | 'day'>) {
  if (world.realm(s.player.x, s.player.y) !== 'wolken') return null;
  const look = weatherLook(world.seed, s.day, t0(s), 'wolken');
  return { shower: look.shower ?? 0, bow: look.bow ?? 0 };
}

const clouds = new WeakMap<World, Point | null>();
/** Das Gieß-Wölkchen am Wolkenbett (je Welt einmal gesucht), null ohne Wolkenwelt */
export function rainCloud(world: World): Point | null {
  if (!clouds.has(world)) {
    const [bx, by] = world.homes.wolken.bed;
    let out: Point | null = null;
    for (let y = by - 10; y <= by + 10 && !out; y++)
      for (let x = bx - 10; x <= bx + 10 && !out; x++)
        if (world.realm(x, y) === 'wolken' && world.cell(x, y).deco === 'raincloud') out = [x, y];
    clouds.set(world, out);
  }
  return clouds.get(world) ?? null;
}

const dryOf = new WeakMap<World, Set<string>>();
/**
 * Felder, auf die kein Tropfen fällt (je Welt einmal): `DRY` Felder um die Strecke der Glitzerblase samt Schleife (dort
 * steht auch ihr Regenbogenring), um Blasenring und Zahlensteine; dazu alles, was nicht Wolkenboden der Wolkenwelt ist (geprüft
 * beim Fallen)
 */
export function dry(world: World): ReadonlySet<string> {
  let out = dryOf.get(world);
  if (out) return out;
  out = new Set<string>();
  dryOf.set(world, out);
  const at = wolkenField(world);
  if (!at) return out;
  const { halt, stones } = WOLKEN.blase;
  const spots = [...[...lanePath(), halt, ...stones].map(([u, o]) => at(u, o)), ...(blaseRoute(world)?.path ?? [])];
  for (const [x, y] of spots) {
    for (let dy = -DRY; dy <= DRY; dy++) for (let dx = -DRY; dx <= DRY; dx++) out.add(`${x + dx},${y + dy}`);
  }
  return out;
}

/** Tropfen: hellblau mit hellem Kopf; einer von dreien funkelt in der Sonne (Hellgelb, kein Aktionsgold) */
const DROP: readonly Part[] = [[-0.045, -0.045, 0, 0.09, 0.09, 0.3, C.pond[1], C.shine]];
const GLINT: readonly Part[] = [
  [-0.045, -0.045, 0, 0.09, 0.09, 0.24, C.star[1], C.star[1]],
  [-0.09, -0.09, 0.08, 0.18, 0.18, 0.05, C.star[1], C.star[1]],
];

/** Wo Tropfen `i` gerade ist (Feld, Höhe über dem Boden 0 … `DROPS.from`); jede Runde fällt er woanders */
export function dropAt(i: number, now: number, px: number, py: number): { x: number; y: number; fall: number } {
  const period = 900 + (hash(i, 31, 7) % 400);
  const t = now + (hash(i, 32, 7) % period);
  const round = Math.floor(t / period);
  const span = 2 * DROPS.reach + 1;
  const x = px - DROPS.reach + (hash(i, round, 33) % span);
  const y = py - DROPS.reach + (hash(i, round, 34) % span);
  return { x, y, fall: DROPS.from * (1 - (t % period) / period) };
}

/** Tropfen rings um die Figur, so viele, wie es gerade regnet; keine bei reduzierter Bewegung und `calm` */
function drops(world: World, s: State, shower: number, at: RideAt): RideBody[] {
  if (shower <= 0 || at.reduced || at.calm) return [];
  const keep = dry(world);
  const [px, py] = [Math.round(s.player.x), Math.round(s.player.y)];
  const out: RideBody[] = [];
  for (let i = 0; i < Math.round(DROPS.count * shower); i++) {
    const { x, y, fall } = dropAt(i, at.now, px, py);
    const c = world.cell(x, y);
    if (c.ground !== 'cloud' || world.realm(x, y) !== 'wolken' || keep.has(`${x},${y}`)) continue;
    const glint = i % 3 === 0;
    out.push({
      id: `wolken:regen:${i}`,
      key: glint ? 'wolken:funkel' : 'wolken:tropfen',
      x: x + ((hash(i, 35) % 7) - 3) / 10,
      y: y + ((hash(i, 36) % 7) - 3) / 10,
      z: c.h + fall,
      dir: 's',
      parts: glint ? GLINT : DROP,
      foot: 0,
      aloft: true,
    });
  }
  return out;
}

/**
 * Ein Band des kleinen Regenbogens (0 außen … 5 innen) als Bogen quer zur Kamera: so viele Quader, dass sie sich längs
 * des Bogens und mit dem Nachbarband überlappen (sonst sähe er aus wie ein Fächer aus Strahlen)
 */
const band = (b: number): Part[] => {
  const r = 0.95 - b * 0.1;
  const w = (r * Math.PI) / 16 + 0.06;
  return Array.from({ length: 17 }, (_, k): Part => {
    const a = (Math.PI * k) / 16;
    const color = RAINBOW_SOFT[b]!;
    return [-0.04, r * Math.cos(a) - w / 2, r * Math.sin(a) - 0.07, 0.08, w, 0.14, color, color];
  });
};
const ARCS = new Map<number, Part[]>();
const arc = (bands: number): Part[] => {
  let parts = ARCS.get(bands);
  if (!parts) ARCS.set(bands, (parts = Array.from({ length: bands }, (_, b) => band(b)).flat()));
  return parts;
};

/** Glitzerpuff, wenn das Gieß-Wölkchen niest: Pünktchen fliegen auseinander (`k` 0 … 1) */
const puff = (k: number): Part[] =>
  Array.from({ length: 6 }, (_, i): Part => {
    const a = (Math.PI * 2 * i) / 6;
    const r = 0.2 + 0.6 * k;
    const color = i % 2 ? C.star[1] : C.shine;
    return [-0.04, r * Math.cos(a) - 0.04, 0.3 + r * Math.sin(a) * 0.6, 0.08, 0.08, 0.08, color, color];
  });

/** Kleiner Regenbogen und Glitzerpuff über dem Gieß-Wölkchen */
function bow(world: World, s: State, look: { bow: number }, at: RideAt): RideBody[] {
  const p = rainCloud(world);
  if (!p) return [];
  const z = world.cell(...p).h + 1.45;
  const spot = { x: p[0], y: p[1], dir: 's' as const, foot: 0, aloft: true as const };
  const out: RideBody[] = [];
  const into = (t0(s) % BLOCK) - SNEEZE_AT;
  const still = at.reduced || !!at.calm;
  if (look.bow > 0 && into >= 0 && into < PUFF && !still) {
    const k = Math.round((into / PUFF) * 4) / 4; // vier Stufen: wenige Formen für die 3D-Ansicht
    out.push({ id: 'wolken:niesen', key: `wolken:niesen:${k}`, ...spot, z, parts: puff(k) });
  }
  const bands = still ? RAINBOW_SOFT.length : Math.min(RAINBOW_SOFT.length, Math.ceil(look.bow * RAINBOW_SOFT.length));
  if (look.bow > 0 && bands > 0)
    out.push({ id: 'wolken:bogen', key: `wolken:bogen:${bands}`, ...spot, z, parts: arc(bands) });
  return out;
}

/** Ein Stern am Regenbogendach: vier Zacken um einen hellen Kern, leuchtet weich (Vanille, kein Aktionsgold) */
const STAR: readonly Part[] = dress(
  [
    [-0.03, -0.12, 0, 0.06, 0.24, 0.08, C.star[1], C.star[1]],
    [-0.03, -0.04, -0.08, 0.06, 0.08, 0.24, C.star[1], C.star[1]],
  ],
  { [C.star[1]]: { halo: true } },
);
/** So viele Sterne, je so viele ms nacheinander gehen sie an */
export const STARS = 5;
const STAR_MS = 350;

/** Wann die Figur im Wolkenbett eingeschlafen ist (das Bild merkt es sich, nicht der Spielstand) */
let dozed: number | undefined;

/** Sterne über dem Regenbogendach, solange die Figur im Wolkenbett schläft: nacheinander an (reduziert: gleich alle) */
function stars(world: World, s: State, at: RideAt): RideBody[] {
  if (!s.sleeping || world.realm(s.player.x, s.player.y) !== 'wolken') return (void (dozed = undefined), []);
  dozed ??= at.now;
  const home = world.homes.wolken;
  const { x0, x1, y1 } = home.shelter;
  const z = world.cell(...home.shelterStem).h + ROOF_H + 0.55;
  const lit = at.reduced ? STARS : Math.min(STARS, 1 + Math.floor((at.now - dozed) / STAR_MS));
  return Array.from({ length: lit }, (_, k): RideBody => ({
    id: `wolken:stern:${k}`,
    key: 'wolken:dachstern',
    x: x0 + ((x1 - x0) * k) / (STARS - 1),
    y: y1 + 0.3,
    z: z + (k % 2) * 0.25,
    dir: 's',
    parts: STAR,
    foot: 0,
    aloft: true,
  }));
}

/** Körper je Bild: Tropfen, kleiner Regenbogen samt Niesen, Sterne am Regenbogendach */
export function regenBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const look = skyNow(world, state);
  const night = stars(world, state, at);
  if (!look) return night;
  return [...drops(world, state, look.shower, at), ...bow(world, state, look, at), ...night];
}

/** „tipp-tipp“: der Sonnenregen beginnt (leise Tropfen A5 G5 E5 D5 C5) */
export const DRIP: readonly Scored[] = [880, 783.99, 659.25, 587.33, 523.25].map((f, i): Scored => [
  f,
  0.07,
  'triangle',
  0.025,
  0.9,
  i * 0.18,
]);
/** Der Regenbogen wächst: sechs leise Töne hinauf, einer je Band (nach dem Niesen) */
export const BOW_SCORE: readonly Scored[] = [523.25, 587.33, 659.25, 783.99, 880, 1046.5].map((f, i): Scored => [
  f,
  0.16,
  'sine',
  0.025,
  1,
  0.55 + i * 0.13,
]);
/** „Gute Nacht, Sterne“: fünf leise Töne hinab wie die Silben, der letzte lang */
export const STARS_SCORE: readonly Scored[] = [1318.51, 1046.5, 880, 783.99, 1046.5].map((f, i): Scored => [
  f,
  i === 4 ? 0.8 : 0.22,
  'sine',
  0.025,
  1,
  i * 0.35,
]);

/**
 * Töne des Sonnenregens, je Bild gefragt (`View2D.ambient`, nicht im Menü, nicht im Schlaf): beim Beginn einmal
 * „tipp-tipp“ (auch wer erst im Regen in die Wolkenwelt kommt), beim Niesen des Gieß-Wölkchens einmal „Hatschi!“ und der
 * wachsende Regenbogen, wenn die Figur nah genug ist und das Wölkchen schon kennt
 */
export class ShowerSound {
  private dripped = '';
  private sneezed = '';

  take(world: World, state: State, explored: (x: number, y: number) => boolean): Scored[] {
    const look = skyNow(world, state);
    if (!look) return [];
    const t = t0(state);
    const id = `${state.day}:${Math.floor(t / BLOCK)}`;
    const into = t % BLOCK;
    if (look.shower > 0 && into < SNEEZE_AT && this.dripped !== id) {
      this.dripped = id;
      return [...DRIP];
    }
    if (look.bow <= 0 || into < SNEEZE_AT || this.sneezed === id) return [];
    this.sneezed = id;
    const p = rainCloud(world);
    const near =
      p && explored(...p) && Math.max(Math.abs(p[0] - state.player.x), Math.abs(p[1] - state.player.y)) <= HEAR;
    return near ? [...sneeze(0, [523.25, 659.25]), ...BOW_SCORE] : [];
  }
}

/**
 * „Gute Nacht, Sterne“ (`View2D.goodNight`): Schläft die Figur im Wolkenbett, singt es nach dem Schlaflied leise, und
 * die Sterne am Dach gehen an (im Bild, `regenBodies`); unter Glitzis Kennung, der am Bett liegt. Sonst undefined
 */
export function starsNight(state: State, world: World): GoodNight | undefined {
  return state.sleeping && world.realm(state.player.x, state.player.y) === 'wolken'
    ? { id: RIDE, score: STARS_SCORE }
    : undefined;
}
