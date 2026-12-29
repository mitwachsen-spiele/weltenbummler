// Die Lava-Welt neben allen anderen Welten (#96, Aufgabe 1 „Grundriss“), wie der Entwickler-Schalter sie zeigt: mit
// Schalter (`tryLive('lava')`) zusammen mit Eis-Welt, Grotte, Fahrt, Wolkenwelt und ganz gebautem Gleis der Bahn (wie
// mitwachsen-glide.test.ts für die Wolkenwelt). Die Wolkenwelt weicht späteren Gegenden aus, die Grotte wandert in
// manchen Seeds, das Gleis liegt auf Lichtung und Grotte: Keins davon nimmt dem Grundriss ein Feld, kein Feld der
// Lava-Welt gehört einer anderen Gegend oder trägt Gleis, und jedes Bett (Lava, Grotte, Wolken) bleibt von seinem Platz
// beim Aufwachen aus zu Fuß erreichbar. Ganze Welten mit allen Paketen: im tiefen Lauf Seeds 1–20 (Regel „Welten bauen
// ~20 Seeds tief“), geteilt in zwei Bereiche (je ein Test je Seed), damit kein Test lange läuft.
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { RegionId } from '../../../../data/games/mitwachsen';
import { LAVA } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { kesselPlace, type World } from '../../mitwachsen-world';
import {
  BUILT,
  doorAt,
  LAVA_PACK,
  PACKS,
  WOLKEN_PACK,
  forgetWorlds,
  reachable,
  seedRange,
  seedsFor,
  worldOf,
} from '../../test-worlds';
import { lanePath, lavaPlan, onStegOf, type placeLava } from './mitwachsen-lava';
import { organSpots } from './mitwachsen-lava-spielorte-place';

beforeAll(() => tryLive('lava'));
afterAll(() => tryLive('lava', false));
// jede Welt mit allen Paketen braucht nur ihr Test (keine andere Datei baut sie): danach gleich vergessen, das spart Speicher
afterEach(() => forgetWorlds());

const key = (x: number, y: number) => `${x},${y}`;
/** Die Welt eines Seeds mit allen Paketen, Wolkenwelt und Lava-Welt, das Gleis ganz gebaut (nur mit Schalter: `beforeAll`) */
const allWorld = (seed: number) => worldOf(seed, [...PACKS, WOLKEN_PACK, LAVA_PACK], BUILT);
const placeOf = (seed: number) => kesselPlace(seed, LAVA_PACK) as ReturnType<typeof placeLava>;
/** Die Säulen der Säulenorgel [quer, vom Tor weg]: Der Bau setzt sie über den Grundriss (Aufgabe 10) */
const ORGAN = new Set(organSpots().steps.map((s) => `${s.at[0]},${s.at[1]}`));
const BEDS: readonly RegionId[] = ['lava', 'hoehle', 'wolken'];

/** Was am Grundriss in der Welt mit allen Paketen nicht stimmt (leer: alles gut) */
function planFaults(w: World, seed: number): string[] {
  const { at, bed } = placeOf(seed);
  const onSteg = onStegOf(placeOf(seed));
  expect(w.homes.lava.bed).toEqual(bed);
  const bad: string[] = [];
  const home = new Set<string>();
  for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) home.add(key(bed[0] + dx, bed[1] + dy));
  for (const c of lavaPlan().values()) {
    const p = at(c.u, c.o);
    if (home.has(key(...p)) || onSteg(c.u, c.o)) continue; // das Zuhause liegt im Raster der Karte
    if (ORGAN.has(`${c.u},${c.o}`)) continue; // die Säulen der Orgel stehen höher (Aufgabe 10, eigener Test)
    if (doorAt(w, ...p)) continue; // #327: die Ofenklappe steht von Anfang an (Vater, 28.12.2026), eigener Test
    const cell = w.cell(...p);
    const kind =
      cell.ground === 'lava'
        ? 'lava'
        : cell.deco === 'dampfbank'
          ? 'steam'
          : cell.region === 'border'
            ? 'cliff'
            : 'walk';
    const want =
      c.kind === 'isle' ? 'cliff' : c.kind === 'lava' || c.kind === 'steam' || c.kind === 'cliff' ? c.kind : 'walk'; // die Tierinsel ist fest wie die Insel
    if (kind !== want || (want !== 'cliff' && cell.h !== c.h))
      bad.push(`${c.u},${c.o}: ${kind} ${cell.h} statt ${want} ${c.h}`);
  }
  return bad;
}

/**
 * Was an den Feldern der Lava-Welt (`realm` `lava`, im Rechteck um den Grundriss) nicht stimmt: jedes gehört der Gegend
 * `lava` oder ihrer Klippe und trägt nie Gleis, Halt oder Schuppen eines Fahrzeugs (leer: alles gut)
 */
function realmFaults(w: World, seed: number): string[] {
  const { at } = placeOf(seed);
  const spots = [...lavaPlan().values()].map((c) => at(c.u, c.o));
  const [xs, ys] = [spots.map((p) => p[0]), spots.map((p) => p[1])];
  const bad: string[] = [];
  let inside = 0;
  for (let y = Math.min(...ys); y <= Math.max(...ys); y++)
    for (let x = Math.min(...xs); x <= Math.max(...xs); x++) {
      if (w.realm(x, y) !== 'lava') continue;
      inside++;
      const c = w.cell(x, y);
      if (c.region !== 'lava' && c.region !== 'border') bad.push(`${key(x, y)}: Gegend ${c.region}`);
      if (c.ride || c.rail || c.stop || c.shed) bad.push(`${key(x, y)}: Strecke ${c.ride ?? c.stop ?? c.shed}`);
    }
  if (inside < spots.length / 2) bad.push(`nur ${inside} Felder der Lava-Welt`);
  return bad;
}

/** Was in der Welt mit allen Paketen zu Fuß nicht erreichbar ist (leer: alles gut) */
function reachFaults(w: World, seed: number): string[] {
  const { at } = placeOf(seed);
  const bad: string[] = [];
  for (const r of BEDS) {
    const home = w.homes[r];
    const reach = new Set(reachable(w, [], home.wake[0]!).map(([x, y]) => key(x, y)));
    const [bx, by] = home.bed;
    const beside = [
      [bx + 1, by],
      [bx - 1, by],
      [bx, by + 1],
      [bx, by - 1],
    ].some(([x, y]) => reach.has(key(x!, y!)));
    if (!beside) bad.push(`Bett ${r}`);
    if (r !== 'lava') continue;
    for (const k of reach) {
      const [x, y] = k.split(',').map(Number) as [number, number];
      if (w.cell(x, y).ground === 'lava') bad.push(`auf Lava ${k}`);
    }
    for (const [name, [u, o]] of [
      ['Mündung', [0, 1]],
      ['Bucht', LAVA.zones.bucht.at],
      ['am Gipfel', [LAVA.nest[0] + 1, LAVA.nest[1]]], // auf dem Gipfel steht der große Glutbaum
      ['Säulenfeld', LAVA.zones.saeulen.at],
      ['Hebekran unten', LAVA.crane.halt], // seine Halte (der Mast ist fest, #125 Aufgabe 3)
      ['Hebekran oben', LAVA.crane.top],
      ['Ballon', LAVA.balloon.at],
    ] as const)
      if (!reach.has(key(...at(u, o)))) bad.push(name);
    for (const [u, o] of lanePath()) if (!reach.has(key(...at(u, o)))) bad.push(`Ring ${u},${o}`);
  }
  return bad;
}

const SEEDS = seedsFor(seedRange(1, 20));
/** Zwei Bereiche der Seeds (je ein Test je Seed): untere und obere Hälfte */
const PARTS = [SEEDS.filter((s) => s <= 10), SEEDS.filter((s) => s > 10)] as const;

describe.each(PARTS.map((seeds, i) => ({ seeds, part: i + 1 })))(
  'Lava-Welt neben allen Welten, Bereich $part',
  ({ seeds }) => {
    it.each(seeds)(
      'Seed %i: Grundriss unversehrt (keine Grotte, kein Gleis, keine Wolkenbrücke darin), jedes Bett erreichbar',
      (seed) => {
        const w = allWorld(seed);
        expect(w.worlds).toEqual(expect.arrayContaining(['lava', 'hoehle', 'wolken']));
        expect(planFaults(w, seed), `Seed ${seed}`).toEqual([]);
        expect(realmFaults(w, seed), `Seed ${seed}`).toEqual([]);
        expect(reachFaults(w, seed), `Seed ${seed}`).toEqual([]);
      },
    );
  },
);
