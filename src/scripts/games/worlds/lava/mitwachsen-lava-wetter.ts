// Wetter und Licht der Lava-Welt (Aufgabe 9 des Plans docs/games/lavawelt.md, #96) – rein, ohne DOM und Three.js. Wann
// Dampfzeit ist, sagt der Kern (`weatherLook` mit der Gegend `lava`, mitwachsen-weather.ts: Sonne 75 %, Dampfzeit 25 %,
// nie Regen); hier steht der ruhige, vorhersagbare Takt der Welt: Die drei Geysirsteine im Dampftal pusten in der
// Dampfzeit nacheinander (eins, zwei, drei), Hineinlaufen lässt einen nach 1 s pusten (`geyserBump`, Ereignis `geysir`);
// der Kochtopfberg hinter der oberen Klippe pustet am Tag alle 30 bis 40 s einen weißen Dampfring, am Abend langsamer,
// nachts schläft er; der Glutsee atmet mit langsamen Blasen, der Blubberschlamm im Säulenfeld blubbert. Am Abend gehen
// die Glutbäume einer nach dem anderen an, von der Bucht zum Bett; zur Bettzeit und nachts kühlt die Lava ab wie eine
// Herdplatte (`coolOf`). Lagen [quer, vom Tor weg] wie im Grundriss (mitwachsen-lava.ts), Felder über `lavaField`.
// Teil des Welt-Pakets der Lava-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Wetter und Licht)

import { hash } from '../../../../lib/games/rng';
import type { Point } from '../../../../data/games/mitwachsen';
import { LAVA, LAVA_TIMES as T, type Spot } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { RULE_TICK_MS } from '../../mitwachsen-turn-pace';
import type { Sight } from '../../mitwachsen-sight';
import type { WorldRules } from '../../mitwachsen-pack-types';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { lavaPlan } from './mitwachsen-lava';

/** Feld der Lava-Welt [quer, vom Tor weg] dieser Welt (aus dem Bett im Dampftal); undefined ohne Lava-Welt */
export function lavaField(world: World): ((u: number, o: number) => Point) | undefined {
  const g = world.gates.get('lava');
  const bed = world.homes.lava?.bed;
  if (!g || !bed || world.realm(...bed) !== 'lava') return undefined;
  const across: Point = g.out[0] ? [0, 1] : [1, 0]; // wie das Raster des Gangs (mitwachsen-world.ts)
  const [bu, bo] = LAVA.bed;
  return (u, o) => [
    bed[0] + across[0] * (u - bu) + g.out[0] * (o - bo),
    bed[1] + across[1] * (u - bu) + g.out[1] * (o - bo),
  ];
}

/** Felder einer Liste von Lagen in dieser Welt (je Welt und Liste einmal), leer ohne Lava-Welt */
const spotsOf = new WeakMap<World, Map<readonly Spot[], readonly Point[]>>();
export function fieldsOf(world: World, list: readonly Spot[]): readonly Point[] {
  let known = spotsOf.get(world);
  if (!known) spotsOf.set(world, (known = new Map<readonly Spot[], readonly Point[]>()));
  let out = known.get(list);
  if (!out) {
    const at = lavaField(world);
    known.set(list, (out = at ? list.map(([u, o]) => at(u, o)) : []));
  }
  return out;
}

/** Wie weit eine Wolke des Geysirs `k` (0 … 2) im Takt der Dampfzeit gerade ist (0 … 1), null: gerade keine */
export function geyserPuff(k: number, now: number): number | null {
  const phase = (((now - k * T.step) % T.geyser) + T.geyser) % T.geyser;
  return phase < T.puff ? phase / T.puff : null;
}

/** Takt, in dem jeder Geysirstein zuletzt angestoßen wurde (je Ziffer; nur Bild und Ton, nicht gespeichert) */
const bumps = new Map<number, number>();
/** Nach so vielen ms pustet ein angestoßener Geysir */
export const BUMP_DELAY = 1000;

/** Wie weit die Wolke eines angestoßenen Geysirs (Ziffer `n`) beim Takt `tick` ist (0 … 1), null: keine */
export function bumpPuff(n: number, tick: number): number | null {
  const at = bumps.get(n);
  if (at === undefined || tick < at) return null;
  const ms = (tick - at) * RULE_TICK_MS - BUMP_DELAY;
  return ms >= 0 && ms < T.puff ? ms / T.puff : null;
}

/**
 * Hineinlaufen in einen Geysirstein: Er pustet nach `BUMP_DELAY` eine weiße Wolke und klingt zugleich mit seinem Ton
 * (Ereignis `geysir` mit `bumped`, bei jedem Wetter); kein Anstoßen
 */
export const geyserBump: WorldRules['bump'] = (s, c, x, y, events) => {
  if (c.deco !== 'geysir') return false;
  const n = c.note ?? 1;
  bumps.set(n, s.tick);
  events.push({ type: 'geysir', x, y, n, bumped: true });
  return true;
};

/** Glitzi führt zu den Geysirsteinen (zum Stein 1), bis einer angestoßen ist */
export const GEYSER_SIGHT: Sight = {
  id: 'lava:geysire',
  cells: (world) => fieldsOf(world, LAVA.geysers).slice(0, 1),
  call: (_, [x, y]) => ({ type: 'geysir', x, y, n: 1 }),
  color: '#fff3c4',
};

/**
 * Dampfring des Kochtopfbergs zur Zeit `now` (ms): wie weit er gestiegen ist (0 … 1), null: gerade keiner. Am Tag
 * beginnt in jedem Fenster von 30 s einer, 0 bis 10 s nach seinem Anfang (so alle 30 bis 40 s); `slow` streckt den Takt
 * (am Abend `LAVA_TIMES.evening`)
 */
export function ringAt(now: number, slow = 1): number | null {
  const span = T.ring[0] * slow;
  const w = Math.floor(now / span);
  const into = now - (w * span + (hash(w, 96, 9) % (T.ring[1] * slow)));
  return into >= 0 && into < T.rise ? into / T.rise : null;
}

/** So viele Blasen atmen im Glutsee */
export const BUBBLES = 4;
/** Eine Blase wächst so lange (ms), dann platzt sie so lange */
export const SWELL = 1500;
export const POP = 300;

/**
 * Stufe einer Blase mit dem Takt `period` und Versatz `shift` zur Zeit `now`: 1 … 3 wächst sie, 4 platzt sie, 0 nichts;
 * dazu die Runde (für den Ton: je Runde einmal)
 */
export function bubbleStage(now: number, period: number, shift: number): { stage: number; round: number } {
  const t = now + shift;
  const phase = ((t % period) + period) % period;
  const stage = phase < SWELL ? 1 + Math.floor((phase / SWELL) * 3) : phase < SWELL + POP ? 4 : 0;
  return { stage, round: Math.floor(t / period) };
}

/** Takt der Blase `i` im Glutsee: alle 7 bis 10 s, jede mit eigenem Versatz */
export const lakeBeat = (i: number) => ({
  period: T.bubble[0] + (hash(i, 96, 11) % T.bubble[1]),
  shift: hash(i, 96, 12) % 10_000,
});

const lakes = new WeakMap<World, readonly Point[]>();
/**
 * Stellen der Blasen im Glutsee (je Welt einmal): Lava des Sees (nicht Fluss, Pfütze, Insel, Brücke oder Platte), ringsum
 * nur Lava (ein Feld vom Saum und von den Platten), gut verteilt; leer ohne Lava-Welt
 */
export function lakeBubbles(world: World): readonly Point[] {
  const had = lakes.get(world);
  if (had) return had;
  const at = lavaField(world);
  const out: Point[] = [];
  lakes.set(world, out);
  if (!at) return out;
  const { lake } = LAVA;
  const plan = lavaPlan();
  // Lava im Plan und in der gebauten Welt: Die Platten zur Ofenklappe der Glutküche (#255 X4b) bleiben im Plan Lava,
  // liegen in der Welt aber als Weg darüber; dort steigt keine Blase auf. Ohne Schalter ist die Welt der Plan
  const glut = (u: number, o: number) =>
    plan.get(`${u},${o}`)?.kind === 'lava' && world.cell(...at(u, o)).ground === 'lava';
  const inner = [...plan.values()].filter((c) => {
    if (((c.u - lake.at[0]) / lake.rx) ** 2 + ((c.o - lake.at[1]) / lake.ry) ** 2 >= 1) return false;
    for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) if (!glut(c.u + du, c.o + dv)) return false;
    return true;
  });
  inner.sort((a, b) => hash(world.seed, a.u, a.o, 96) - hash(world.seed, b.u, b.o, 96));
  for (const c of inner) {
    const p = at(c.u, c.o);
    if (out.length < BUBBLES && out.every(([x, y]) => Math.hypot(p[0] - x, p[1] - y) >= 3)) out.push(p);
  }
  return out;
}

/**
 * Herdplatte: wie weit die Lava gerade abgekühlt ist (0 hell wie am Tag … 1 tiefer Bernstein). Ab der Bettzeit (Abend
 * 0,6 bei 25 min) wird sie langsam dunkler, ganz bei Abend 1 (35 min) und in der Nacht (Nacht der Lava-Welt höchstens
 * 0,75, `Region.night`)
 */
export function coolOf(evening = 0, night = 0): number {
  return Math.min(1, Math.max(0, (evening - 0.6) / 0.4, night / 0.75));
}

/** Seit wann (ms des Bilds) der Abend da ist: Die Glutbäume gehen von da an nacheinander an (das Bild merkt es sich) */
let dusk: number | undefined;

/**
 * Wie viele Glutbäume gerade leuchten (von der Bucht zum Bett, `LAVA.trees`): am Tag keiner; ab dem goldenen Abend und
 * nachts (`warm`) einer nach dem anderen je `LAVA_TIMES.tree` ms, bei reduzierter Bewegung gleich alle
 */
export function treesLit(warm: boolean, now: number, reduced: boolean): number {
  if (!warm) return (void (dusk = undefined), 0);
  dusk ??= now;
  return reduced ? LAVA.trees.length : Math.min(LAVA.trees.length, 1 + Math.floor((now - dusk) / T.tree));
}

/** Ist die Figur in der Lava-Welt? */
export const inLava = (world: World, s: Pick<State, 'player'>) =>
  world.realm(Math.round(s.player.x), Math.round(s.player.y)) === 'lava';
