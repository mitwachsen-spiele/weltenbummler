// Wetter, Abend und Gute Nacht der Wald-Welt „Der Baumwald“ (#147 Aufgabe 8, Entwurf E „Wetter des Waldes“ und „Abend,
// Medienzeit, Gute Nacht“) – rein, ohne DOM und Three.js: wo und wann. Welches Wetter gerade ist, sagt der Kern
// (`weatherLook` mit der Gegend `wald`, mitwachsen-weather.ts: Sonnenflecken 50 %, Blätterwind 25 %, Herbstregen 25 %);
// hier steht, wo die Sonnenflecken liegen und wie sie langsam wandern, wo Blätter wehen und Tropfen fallen, wo nach dem
// Regen Pfützen glänzen, wie weit der Laubhaufen im Blätterwind wächst, dass sich am Abend die jungen Spechte in ihre
// Löcher ducken, und wie zur guten Nacht am Waldbett ein einzelnes Blatt auf die Bettdecke segelt. Alles stumm, bis auf
// das „hu-hu“ des Waldkauzes zur guten Nacht (`HUHU`, gespielt über `waldNight` in mitwachsen-wald-wetter-look.ts). Nur Bild, nichts wird gespeichert; gleiche
// Welt, gleicher Tag, gleiche Zeit: gleiches Bild. Teil des Welt-Pakets der Wald-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Wetter, Abend und Gute Nacht)

import { hash } from '../../../../lib/games/rng';
import { bedtime } from '../../mitwachsen-bedtime';
import type { Point } from '../../../../data/games/mitwachsen';
import type { State } from '../../mitwachsen-state';
import { weatherLook, type WeatherLook } from '../../mitwachsen-weather';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';

/**
 * Maße des Wetters: Sonnenflecken bis `reach` Felder um die Figur, höchstens `most`, auf jedem `every`-ten freien Feld,
 * eine Runde ihres Wanderns dauert `wander` ms und führt höchstens `drift` Felder weit; Blätter und Tropfen bis `fly`
 * Felder um die Figur (höchstens `leaves` bzw. `drops`, sie fallen aus `from` Blöcken Höhe, der Kronenhöhe); Pfützen auf
 * jedem `puddle`-ten freien Feld bis `reach`; der Laubhaufen wächst bis `heap` Lagen
 */
export const WETTER = {
  reach: 7,
  most: 14,
  every: 6,
  wander: 24_000,
  drift: 0.35,
  fly: 6,
  leaves: 12,
  drops: 22,
  from: 3.4,
  puddle: 13,
  heap: 3,
} as const;

/** Wetter der Wald-Welt dort, wo die Figur ist (je 0 … 1, Sonnenflecken als Rest); null: Sie ist nicht im Wald */
export type WaldSky = { flecks: number; leaves: number; drizzle: number; puddle: number };

/** Steht die Figur in der Wald-Welt? */
export const inWald = (world: World, s: Pick<State, 'player'>) =>
  world.realm(Math.round(s.player.x), Math.round(s.player.y)) === 'wald';

/**
 * Wie das Wetter im Wald gerade aussieht: Blätterwind, Herbstregen und Pfützen nach ihm aus dem Kern, die Sonnenflecken
 * scheinen, wo weder Wind noch Regen sind (weich überblendet), nachts nicht. Null außerhalb des Walds
 */
export function waldSky(
  world: World,
  s: Pick<State, 'player' | 'tick' | 'dayStart' | 'day'>,
  night = 0,
): WaldSky | null {
  if (!inWald(world, s)) return null;
  const look: WeatherLook = weatherLook(world.seed, s.day, s.tick - s.dayStart, 'wald');
  const leaves = look.leaves ?? 0;
  const drizzle = look.drizzle ?? 0;
  const day = Math.max(0, 1 - night / 0.6); // in der Dämmerung blassen sie aus, nachts keine
  return { flecks: Math.max(0, 1 - leaves - drizzle) * day, leaves, drizzle, puddle: look.puddle ?? 0 };
}

/** Freier Waldboden: Gras oder Weg der Wald-Welt, nichts darauf, nicht unter dem Dach, kein Wasser, kein Tor */
export function openFloor(world: World, x: number, y: number): boolean {
  const c = world.cell(x, y);
  return (
    world.realm(x, y) === 'wald' &&
    !c.solid &&
    !c.deco &&
    !c.roof &&
    !c.gate &&
    !c.portal &&
    (c.ground === 'grass' || c.ground === 'path')
  );
}

/** Ein Sonnenfleck: Feld, Lage im Feld (wandernd), Größe (0 … 2) */
export type Fleck = { x: number; y: number; z: number; size: number };

/**
 * Der Sonnenfleck, der auf Feld (x, y) liegen kann, fest je Welt und Feld (ob er gerade scheint, sagen erst `amount` und
 * `openFloor` in `flecksNear`): Schlüssel `h`, Größe (0 … 2) und Halbmesser seiner Runde (`round` Felder quer, längs das
 * 0,6-Fache). Null: Auf diesem Feld liegt nie einer
 */
export function fleckOn(seed: number, x: number, y: number): { h: number; size: number; round: number } | null {
  const h = hash(seed, x, y, 147);
  if (h % WETTER.every !== 0) return null;
  return { h, size: (h >>> 12) % 3, round: WETTER.drift * (0.5 + ((h >>> 4) % 5) / 10) };
}

/**
 * Sonnenflecken um die Figur (x, y): auf jedem `WETTER.every`-ten freien Feld (fest je Welt und Feld), so viele, wie sie
 * gerade scheinen (`amount`); jeder wandert langsam in einer kleinen Runde (`WETTER.wander`, höchstens `WETTER.drift`
 * Felder), bei reduzierter Bewegung (`still`) steht er. Die nächsten zuerst, höchstens `WETTER.most`
 */
export function flecksNear(world: World, px: number, py: number, amount: number, now: number, still: boolean): Fleck[] {
  if (amount <= 0) return [];
  const [cx, cy] = [Math.round(px), Math.round(py)];
  const out: (Fleck & { d: number })[] = [];
  const R = WETTER.reach;
  for (let y = cy - R; y <= cy + R; y++)
    for (let x = cx - R; x <= cx + R; x++) {
      const f = fleckOn(world.seed, x, y);
      if (!f || (f.h >>> 8) % 100 >= amount * 100 || !openFloor(world, x, y)) continue;
      const a = still ? 0 : ((now + (f.h % WETTER.wander)) / WETTER.wander) * 2 * Math.PI;
      out.push({
        x: x + Math.cos(a) * f.round,
        y: y + Math.sin(a) * f.round * 0.6,
        z: world.cell(x, y).h,
        size: f.size,
        d: Math.max(Math.abs(x - cx), Math.abs(y - cy)),
      });
    }
  return out
    .sort((a, b) => a.d - b.d)
    .slice(0, WETTER.most)
    .map(({ x, y, z, size }) => ({ x, y, z, size }));
}

/**
 * Wo Blatt `i` im Blätterwind gerade ist (Feld, Höhe über dem Boden 0 … `WETTER.from`): Es löst sich aus der Krone, weht
 * mit dem Wind nach rechts (gut drei Felder) und pendelt sinkend zu Boden; jede Runde fällt es woanders
 */
export function leafAt(i: number, now: number, px: number, py: number): { x: number; y: number; fall: number } {
  const period = 3600 + (hash(i, 41, 7) % 1400);
  const t = now + (hash(i, 42, 7) % period);
  const round = Math.floor(t / period);
  const q = (t % period) / period;
  const span = 2 * WETTER.fly + 1;
  const x = px - WETTER.fly - 2 + (hash(i, round, 43) % span) + q * 3.2;
  const y = py - WETTER.fly + (hash(i, round, 44) % span) + 0.3 * Math.sin(q * 9 + i);
  return { x, y, fall: WETTER.from * (1 - q) };
}

/** Wo Tropfen `i` im Herbstregen gerade ist (Feld, Höhe über dem Boden): Er fällt senkrecht aus den Kronen */
export function dropAt(i: number, now: number, px: number, py: number): { x: number; y: number; fall: number } {
  const period = 800 + (hash(i, 51, 7) % 500);
  const t = now + (hash(i, 52, 7) % period);
  const round = Math.floor(t / period);
  const span = 2 * WETTER.fly + 1;
  const x = px - WETTER.fly + (hash(i, round, 53) % span);
  const y = py - WETTER.fly + (hash(i, round, 54) % span);
  return { x, y, fall: WETTER.from * (1 - (t % period) / period) };
}

/** Pfützen um die Figur (fest je Welt und Feld, auf jedem `WETTER.puddle`-ten freien Feld bis `WETTER.reach`) */
export function puddlesNear(world: World, px: number, py: number): Point[] {
  const [cx, cy] = [Math.round(px), Math.round(py)];
  const out: Point[] = [];
  const R = WETTER.reach;
  for (let y = cy - R; y <= cy + R; y++)
    for (let x = cx - R; x <= cx + R; x++)
      if (hash(world.seed, x, y, 149) % WETTER.puddle === 0 && openFloor(world, x, y)) out.push([x, y]);
  return out;
}

/** So viele Lagen Laub liegen im Blätterwind obenauf dem Laubhaufen (0 … `WETTER.heap`): Er wächst mit dem Wind */
export const heapGrowth = (leaves: number) => Math.round(Math.max(0, Math.min(1, leaves)) * WETTER.heap);

/**
 * Abend im Wald, wie das Bild ihn zuletzt sah (`setDusk`, je Bild aus den Körpern): Ab dem goldenen Abend, nachts und
 * im Schlaf ducken sich die jungen Spechte in ihre Löcher (`View2D.away`). Nur Bild
 */
let dusk = false;
/** Merkt sich, ob es im Wald gerade Abend oder Nacht ist (die Figur im Wald, warmes Licht oder Schlaf) */
export const setDusk = (on: boolean) => void (dusk = on);
/**
 * Ist der Sitzplatz (x, y) der eines jungen Spechts im Riesenbaum, der sich gerade in sein Loch duckt? Am Abend (seit
 * `setDusk`) jeder Sitzplatz der Wald-Welt mit Blickrichtung (`Cell.perchDir`, nur die Spechtlöcher)
 */
export function duckedAt(world: World, x: number, y: number): boolean {
  if (!dusk) return false;
  const c = world.cell(x, y);
  return c.perch !== undefined && !!c.perchDir && c.region === 'wald';
}

/** „hu-hu“ des Waldkauzes zur guten Nacht am Waldbett: E4, dann C4, leise und weich, ganz leicht abwärts gleitend */
export const HUHU: readonly Scored[] = [
  [329.63, 0.32, 'sine', 0.035, 0.97, 0],
  [261.63, 0.5, 'sine', 0.03, 0.97, 0.48],
];

/** Kleine Pause (ms), nachdem das Licht im Baumhaus aus ist, bevor sich das Blatt löst */
const LEAF_PAUSE = 300;

/**
 * Gute Nacht am Waldbett: Das Blatt löst sich so lange (ms) nach dem Einschlafen und segelt so lange (ms). Der Beginn
 * kommt aus dem Plan der guten Nacht (`bedtime`, mitwachsen-bedtime.ts): Erst ruft der Kauz, mit seinem letzten Ton geht
 * das Licht im Baumhaus aus, nach einer kleinen Pause löst sich das Blatt
 */
export const LEAF_FALL = {
  from: Math.round((bedtime([{ id: 'traktor', score: HUHU }]).off.traktor ?? 0) * 1000) + LEAF_PAUSE,
  ms: 3200,
} as const;

/** Wann die Figur im Waldbett eingeschlafen ist (das Bild merkt es sich, nicht der Spielstand) */
let dozed: number | undefined;

/** Schläft die Figur im Waldbett? */
export const asleepInWald = (world: World, s: Pick<State, 'sleeping' | 'player'>) =>
  s.sleeping && inWald(world, s) && !!world.homes.wald;

/**
 * Wie weit das Blatt der guten Nacht gesegelt ist (0 an der Krone des hohlen Baums … 1 auf der Bettdecke), null: keins
 * (die Figur schläft nicht im Waldbett oder es hat sich noch nicht gelöst). Bei reduzierter Bewegung liegt es gleich da
 */
export function nightLeaf(
  world: World,
  s: Pick<State, 'sleeping' | 'player'>,
  now: number,
  still: boolean,
): number | null {
  if (!asleepInWald(world, s)) return (void (dozed = undefined), null);
  dozed ??= now;
  if (still) return 1;
  const t = now - dozed - LEAF_FALL.from;
  return t < 0 ? null : Math.min(1, t / LEAF_FALL.ms);
}

/** Vergisst, wann die Figur eingeschlafen ist (für Tests) */
export const forgetNight = () => {
  dozed = undefined;
  dusk = false;
};
