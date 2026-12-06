// Tiere und Lava-Wesen im Bild (#125 Aufgabe 5, Plan docs/games/lavawelt.md): das warme Becken am See mit Wasserschwein
// und Badeäffchen, die darin sitzen, bis man sie findet; der Schimmer über Wesen, die das Kind noch nicht getroffen hat
// (zeigen sich statt zu rufen, nur einmal ein leiser Ruf); Pünktchen als größerer Hüter am Bett, der sich über jedes neue
// Wesen freut und nie führt. Ganze Welten nur für wenige Seeds (die Wohnorte prüft mitwachsen-lava-tiere.test.ts).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SPECIES, animalId } from '../../../../data/games/mitwachsen';
import { roostOf } from '../../../../data/games/mitwachsen-species';
import {
  LAVA_BATHING,
  LAVA_DRESSED,
  LAVA_FINE_MODELS,
} from '../../../../data/games/worlds/lava/mitwachsen-lava-models';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { LAVA, LAVA_COLORS } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { KEEPER, PUNKT_FINE } from '../../../../data/games/worlds/lava/mitwachsen-puenktchen-model';
import type { Part } from '../../../../lib/games/front';
import { haloCompact } from '../../../../lib/games/shade';
import { addModels } from '../../mitwachsen-packs';
import { labelHeight, roostAt } from '../../mitwachsen-roost';
import { scatter } from '../../mitwachsen-scatter';
import { HEAR, LURE, callOk, sightStep, sightsOf, type Lure, type SightEvent } from '../../mitwachsen-sight';
import { initialState, step, type Cmd, type State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { EIS_PACK, LAVA_PACK, worldOf } from '../../test-worlds';
import { yardOf } from './mitwachsen-lava';
import { MEET_SIGHTS, meetId } from './mitwachsen-lava-tiere';
import {
  Glide,
  RIM_TOP,
  SHIMMER_GLIDE,
  WATER_TOP,
  poolBodies,
  poolCells,
  shimmerBodies,
  unmetOf,
} from './mitwachsen-lava-tiere-look';
import { CHEER_HOP, CHEER_MS, KEEPER_PARTS, PunktCheer, TOCK, dayBodies, metLava } from './mitwachsen-puenktchen-look';
import { view } from './view-2d';
import { pack } from '.';

beforeAll(() => {
  tryLive('lava');
  addModels(pack.models, pack.roosts, pack.solos, pack.outlines, pack.dressed, pack.curls); // wie im Spiel, wenn das Paket ankommt
});
afterAll(() => tryLive('lava', false));

const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken', 'lava'];
const TICK: Cmd = { type: 'tick' };
const AT = { now: 0, frac: 0, reduced: false, lit: false };
const OPENED = { lava: { punkt: { stage: 'offen' }, bett: 'lichtung', platten: 7 } };
const lavaWorld = (seed: number) => worldOf(seed, [EIS_PACK, LAVA_PACK]);
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;

function run(s: State, w: World, cmds: readonly Cmd[]): State {
  for (const c of cmds) s = step(s, w, c, undefined, undefined, [LAVA_PACK]).state;
  return s;
}
/** Wach am Kachelofen-Bett, Pünktchen hat das Lavator geöffnet */
const awake = (w: World): State =>
  run(initialState(w, { openGates: [...OPEN], packs: OPENED, position: [...w.homes.lava.bed] }), w, [
    { type: 'move', dir: 's' },
    TICK,
    TICK,
  ]);

describe('Das warme Becken am See (#125 Aufgabe 5, Tierleben A)', () => {
  it.each([1, 7, 42])(
    'Seed %i: vier Sitzplätze auf freiem, ebenem Boden am Ostufer, begehbar, nicht auf dem Rundweg',
    (seed) => {
      const w = lavaWorld(seed);
      const cells = poolCells(w);
      expect(cells).toHaveLength(LAVA.pool.length);
      for (const p of cells) {
        const c = w.cell(...p);
        expect(c.perch, key(p)).toBe(0);
        expect(c.solid || c.deco !== null || !!c.lane || !!c.trail || !!c.crust || c.ground === 'lava', key(p)).toBe(
          false,
        );
        expect(
          w.spotsOf('lava').some((q) => key(q) === key(p)),
          key(p),
        ).toBe(true); // erreichbar
      }
      // nirgends sonst in der Lava-Welt ein Sitzplatz
      expect(w.spotsOf('lava').filter((p) => w.cell(...p).perch !== undefined)).toHaveLength(cells.length);
    },
  );

  it('nah genug am Bett: Von der Glutpfütze des Glutkleckses lockt Glitzi bis ins Becken (Glitzi führt wie bisher)', () => {
    // höchstens LURE Felder von jedem Feld der Pfütze und ihres Saums bis zum nächsten Platz im Becken, in jeder
    // Richtung des Tors (20 Seeds; gemessen höchstens 22,4)
    for (let seed = 1; seed <= 20; seed++) {
      const w = lavaWorld(seed);
      const cells = poolCells(w);
      const yard = yardOf(w.homes.lava.bed);
      for (const [x, y] of [...yard.puddle, ...yard.rim]) {
        const gap = Math.min(...cells.map(([px, py]) => Math.hypot(px - x, py - y)));
        expect(gap, `Seed ${seed}: ${x},${y}`).toBeLessThanOrEqual(LURE - 2);
      }
    }
  });

  it.each([1, 7])(
    'Seed %i: Wasserschwein und Badeäffchen sitzen darin, jeden Morgen wieder, und laufen nicht fort',
    (seed) => {
      const w = lavaWorld(seed);
      let s: State = { ...initialState(w, { openGates: [...OPEN] }), sleeping: false };
      const inPool = (s: State, id: string) => {
        const a = s.animals.find((t) => t.id === id)!;
        return w.cell(a.x, a.y).perch === 0;
      };
      const firsts = ['wasserschwein', 'badeaeffchen'].map((sp) => animalId('lava', sp as 'wasserschwein'));
      for (const id of firsts) expect(inPool(s, id), id).toBe(true);
      // die anderen beiden Plätze: die zweiten beider Arten (das zweite Wasserschwein mit der Orange)
      const sitting = s.animals.filter((a) => a.mode === 'wander' && w.cell(a.x, a.y).perch === 0).map((a) => a.id);
      expect(sitting.sort()).toEqual([...firsts, 'lava:wasserschwein:2', 'lava:badeaeffchen:2'].sort());
      const before = sitting.map((id) =>
        key([s.animals.find((a) => a.id === id)!.x, s.animals.find((a) => a.id === id)!.y]),
      );
      for (let i = 0; i < 300; i++) s = step(s, w, TICK).state;
      expect(
        sitting.map((id) => key([s.animals.find((a) => a.id === id)!.x, s.animals.find((a) => a.id === id)!.y])),
      ).toEqual(before);
      // ein neuer Morgen: wieder im Becken
      let r = 7919;
      scatter(s, w, () => (r = (r * 48271) % 2147483647) / 2147483647);
      for (const id of firsts) expect(inPool(s, id), id).toBe(true);
    },
  );

  it('im Becken zeigen sie ihr Badebild (Ruhehaltung), das Zeichen steht über dem Kopf; wer folgt, steigt aus', () => {
    const w = lavaWorld(1);
    const s = initialState(w, { openGates: [...OPEN] });
    const a = s.animals.find((t) => t.id === animalId('lava', 'wasserschwein'))!;
    const c = w.cell(a.x, a.y);
    expect(roostAt(a, c)).toBe(0);
    expect(SPECIES.wasserschwein.roost?.length).toBeGreaterThan(0);
    expect(labelHeight(a, c, 0)).toBeCloseTo(1.05 * SPECIES.wasserschwein.scale * 0.75); // über dem Kopf, nicht im Wasser
    expect(roostAt({ ...a, mode: 'follow' }, c)).toBeUndefined();
    expect(roostAt({ ...a, species: 'guerteltier' }, c)).toBeUndefined(); // nur wer badet
  });

  it('das zweite Wasserschwein badet mit seiner Orange: Man sieht sie schon im Becken, bevor man es findet', () => {
    const w = lavaWorld(1);
    const s = initialState(w, { openGates: [...OPEN] });
    const a = s.animals.find((t) => t.id === 'lava:wasserschwein:2')!;
    expect(roostAt(a, w.cell(a.x, a.y))).toBe(0); // es sitzt im Becken
    const sp = SPECIES.wasserschwein;
    const parts = roostOf(a.id, sp)!;
    expect(parts).toBe(LAVA_DRESSED.wasserschwein.roost);
    const orange = LAVA_DRESSED.wasserschwein.parts.slice(LAVA_FINE_MODELS.wasserschwein.length); // Orange, Blättchen
    expect(orange.length).toBeGreaterThanOrEqual(3);
    expect(parts).toHaveLength(LAVA_BATHING.wasserschwein.length + orange.length); // sonst badet es wie die anderen
    const lift = LAVA_BATHING.wasserschwein[0]![2] - LAVA_FINE_MODELS.wasserschwein.find((p) => p[2] > 1e-6)![2];
    for (const p of orange)
      // die Orange sitzt im Badebild genauso auf dem Kopf, nur mit ihm gesenkt
      expect(
        parts.some((q) => q[6] === p[6] && q[0] === p[0] && q[1] === p[1] && Math.abs(q[2] - p[2] - lift) < 1e-9),
      ).toBe(true);
    // die anderen baden ohne sie
    expect(roostOf('lava:wasserschwein', sp)).toBe(sp.roost);
    expect(roostOf('lava:badeaeffchen:2', SPECIES.badeaeffchen)).toBe(SPECIES.badeaeffchen.roost);
  });

  it('Bild: Wasser in hellem Creme (nie Honig) in einem niedrigen Steinrand, zwei weiße Dampffäden; still bei reduzierter Bewegung', () => {
    const w = lavaWorld(1);
    const s = awake(w);
    const bodies = poolBodies(s, w, AT);
    const rows = bodies.filter((b) => b.id.startsWith('lava:becken:reihe:'));
    const cells = poolCells(w);
    const [x0, y0] = [Math.min(...cells.map((p) => p[0])), Math.min(...cells.map((p) => p[1]))];
    // je Reihe ein Stück, genau in seiner Reihe (2D zeichnet es dort vor der Figur und den Tieren darin) und mitten über
    // seinen Feldern (ein Körper steht mit x, y auf der Mitte eines Felds): 2 Felder breit, also ein halbes Feld neben dem
    // ersten (#137 Aufgabe 2: vorher lag es ein halbes Feld daneben, wer hineinlief, stand am Rand, und in 2D lag das
    // Becken über der Figur in der vorderen Reihe)
    expect(rows.map((b) => b.y)).toEqual([y0, y0 + 1]);
    for (const pool of rows) {
      expect(pool.foot).toBe(0);
      expect(pool.x).toBeCloseTo(x0 + 0.5);
      const water = pool.parts.filter((p) => p[6] === LAVA_COLORS.pool.water[0]);
      expect(water).toHaveLength(1);
      expect(water[0]![5]).toBe(WATER_TOP);
      expect(Math.max(...pool.parts.map((p) => p[2] + p[5]))).toBe(RIM_TOP);
      expect(pool.parts.some((p) => p[9]?.halo)).toBe(false); // nichts leuchtet
    }
    // das Wasser geht ohne Rand von Reihe zu Reihe: vorn (Süden, +x im Modell) endet es in der ersten Reihe am Feldrand,
    // hinten in der zweiten ebenso, sonst liegt dort der Rand
    const waterOf = (b: (typeof rows)[number]) => b.parts.find((p) => p[6] === LAVA_COLORS.pool.water[0])!;
    expect(waterOf(rows[0]!)[0] + waterOf(rows[0]!)[3]).toBeCloseTo(0.5);
    expect(waterOf(rows[1]!)[0]).toBeCloseTo(-0.5);
    const wisps = bodies.filter((b) => b.id.startsWith('lava:becken:dampf'));
    expect(wisps).toHaveLength(2);
    for (const b of wisps) for (const p of b.parts) expect(['#ffffff', LAVA_COLORS.steam.shade]).toContain(p[6]);
    const z = (now: number, reduced = false) =>
      poolBodies(s, w, { ...AT, now, reduced }).find((b) => b.id === 'lava:becken:dampf:0')!.z;
    expect(z(0)).not.toBeCloseTo(z(1300), 3);
    expect(z(0, true)).toBeCloseTo(z(1300, true));
    expect(view.bodies?.(s, w, AT).some((b) => b.id === 'lava:becken:reihe:0')).toBe(true);
    // außerhalb der Lava-Welt nichts
    expect(poolBodies({ ...s, player: { ...s.player, x: 0, y: 0 } }, w, AT)).toEqual([]);
  });
});

describe('Die Wesen zeigen sich, statt zu rufen (#125 Aufgabe 5, Begegnung A)', () => {
  it('über jedem Tier einer ungetroffenen Art in Hörweite ein kleiner Schimmer, auch über dem Nebel; getroffen: keiner', () => {
    const w = lavaWorld(1);
    const s = awake(w);
    const bodies = shimmerBodies(s, w, AT);
    expect(bodies.length).toBeGreaterThan(0);
    for (const b of bodies) {
      expect(b.landmark).toBe(true);
      expect(b.foot).toBe(0);
      const id = b.id.replace('lava:schimmer:', '');
      const a = s.animals.find((t) => t.id === id)!;
      expect(Math.hypot(a.x - s.player.x, a.y - s.player.y)).toBeLessThanOrEqual(HEAR);
      expect(b.z).toBeGreaterThan(w.cell(a.x, a.y).h + 0.4); // über dem Kopf, nie am Boden
      for (const p of b.parts) expect(p[9]?.halo && haloCompact(p[3], p[4], p[5])).toBe(true);
    }
    // wer getroffen ist, schimmert nicht mehr
    const sp = bodies[0]!.id.split(':')[3]!;
    const met = { ...s, met: [...s.met, `lava:${sp}:3`] };
    expect(shimmerBodies(met, w, AT).some((b) => b.id.split(':')[3] === sp)).toBe(false);
    expect(unmetOf(met.met).has(sp)).toBe(false);
    // im Schlaf keiner, beim Fahren auch nicht (Topfboot, Kran, Ballon)
    expect(shimmerBodies({ ...s, sleeping: true }, w, AT)).toEqual([]);
    const ride: State['ride'] = {
      id: 'topf',
      phase: 'go',
      at: s.tick,
      pos: 1,
      speed: 0.8,
      to: 'home',
      feast: false,
      jingleAt: 0,
      greeted: [],
    };
    expect(shimmerBodies({ ...s, ride }, w, AT)).toEqual([]);
  });

  it('der Schimmer gleitet mit, wenn das Tier ein Feld weiterläuft; bei reduzierter Bewegung springt er gleich', () => {
    const g = new Glide();
    expect(g.pos('a', [1, 1], 0, false)).toEqual([1, 1]);
    expect(g.pos('a', [2, 1], 1000, false)).toEqual([1, 1]);
    expect(g.pos('a', [2, 1], 1000 + SHIMMER_GLIDE / 2, false)[0]).toBeCloseTo(1.5);
    expect(g.pos('a', [2, 1], 1000 + SHIMMER_GLIDE, false)).toEqual([2, 1]);
    expect(g.pos('a', [3, 1], 5000, true)).toEqual([3, 1]);
  });

  it('der Ruf kommt höchstens einmal je Spieltag, wenn das Kind zum ersten Mal in Hörweite kommt, auch nicht, wenn es näher kommt', () => {
    const l: Lure = { day: 1, tries: {}, callAt: -1000, restUntil: 0 };
    const s = { tick: 2000, still: 0, player: { x: 0, y: 0 } };
    expect(callOk(s, l, 'lava:glutklecks', 10, true)).toBe(true);
    l.calls = { 'lava:glutklecks': { n: 1, gap: 10, at: [10, 0] } };
    expect(callOk({ ...s, tick: 9000, player: { x: 9, y: 0 } }, l, 'lava:glutklecks', 1, true)).toBe(false);
    expect(callOk({ ...s, tick: 9000, player: { x: 9, y: 0 } }, l, 'lava:glutklecks', 1, false)).toBe(true); // ohne `once`: wie bisher
    for (const sight of MEET_SIGHTS) expect(sight.once, sight.id).toBe(true);
  });

  it('zehn Minuten in der Lava-Welt unterwegs: je Art höchstens ein Ruf', () => {
    const w = lavaWorld(1);
    let s: State = { ...awake(w), wokeAt: -1000 };
    const calls = new Map<string, number>();
    const dirs = ['e', 'n', 'w', 's'] as const;
    for (let n = 0; n < 6000; n++) {
      const cmds: Cmd[] = [TICK];
      if (n % 4 === 0) cmds.push({ type: 'move', dir: dirs[Math.floor(n / 120) % 4]! }); // das Kind läuft umher
      for (const c of cmds) {
        const r = step(s, w, c, undefined, undefined, [LAVA_PACK]);
        s = { ...r.state, late: false };
        for (const e of r.events as SightEvent[])
          if (
            e.type === 'sight' &&
            e.what === 'call' &&
            e.id.startsWith('lava:') &&
            MEET_SIGHTS.some((m) => m.id === e.id)
          )
            calls.set(e.id, (calls.get(e.id) ?? 0) + 1);
      }
    }
    for (const [id, n] of calls) expect(n, id).toBeLessThanOrEqual(1);
    expect(meetId('glutklecks')).toBe('lava:glutklecks');
  });

  it('sightStep: Ein Wesen, das schon gerufen hat, ruft am selben Tag nicht wieder', () => {
    const w = lavaWorld(1);
    const s = { ...awake(w), wokeAt: -1000, still: 0, found: ['klangstein'] };
    const id = meetId('glutklecks');
    const only = sightsOf([{ sights: MEET_SIGHTS.filter((x) => x.id === id) }]);
    const events: SightEvent[] = [];
    for (let n = 0; n < 3000; n++) {
      s.tick++;
      s.still = 0;
      sightStep(s, w, 'tick', events, only);
    }
    expect(events.filter((e) => e.what === 'call')).toHaveLength(1);
  });
});

describe('Pünktchen als Hüter am Bett (#125 Aufgabe 5, Begegnung D)', () => {
  it('sitzt größer auf seinem warmen Stein, tags wie im Schlaf; er führt nie', () => {
    const w = lavaWorld(1);
    const s = awake(w);
    const body = dayBodies(s, w, AT)[0]!;
    expect(body.parts).toBe(KEEPER_PARTS);
    const size = (ps: readonly Part[]) => Math.max(...ps.map((p) => p[2] + p[5]));
    expect(size(KEEPER_PARTS)).toBeCloseTo(size(PUNKT_FINE) * KEEPER);
    expect(KEEPER).toBeGreaterThan(1.2);
    expect(s.animals.some((a) => a.id.endsWith('salamander'))).toBe(false); // kein Tier, kein Führer
  });

  it('freut sich einmal je neuem Wesen, wenn das Kind an seinen Stein kommt: Hüpfer und zwei leise Klopfer', () => {
    const w = lavaWorld(1);
    const s = awake(w);
    const [x, y] = yardOf(w.homes.lava.bed).warm;
    const far = { ...s, player: { ...s.player, x: x + 6, y } };
    const near = { ...s, player: { ...s.player, x: x + 1, y } };
    const c = new PunktCheer();
    expect(c.step(near, w, 0)).toEqual([]); // beim Laden Gefundenes gilt als erzählt
    const found = (st: State) => ({ ...st, met: [...st.met, 'lava:bimsschaefchen:2'] });
    expect(c.step(found(far), w, 100)).toEqual([]); // weit weg: noch nicht
    expect(c.step(found(near), w, 200)).toEqual([...TOCK]);
    expect(c.step(found(near), w, 300)).toEqual([]); // nur einmal
    expect(c.hop(200 + CHEER_MS / 4, false)).toBeCloseTo(CHEER_HOP);
    expect(c.hop(200 + CHEER_MS / 4, true)).toBe(0); // reduziert: kein Hüpfer
    expect(c.hop(200 + CHEER_MS + 1, false)).toBe(0);
    for (const t of TOCK) {
      expect(t[0]).toBeLessThan(300); // tief
      expect(t[3]).toBeLessThanOrEqual(0.04); // leise
    }
    expect(metLava(['lava:salamander', 'lava:glutklecks', 'lava:glutklecks:2', 'eis:pinguin'])).toBe(1);
    // ohne geöffnetes Lavator kein Hüter
    expect(new PunktCheer().step({ ...found(near), packs: {} }, w, 0)).toEqual([]);
  });

  it('die Spielseite hört ihn über die Töne der Welt, sein Hüpfer zeigt sich am Stein', () => {
    const w = lavaWorld(1);
    const s = awake(w);
    const [x, y] = yardOf(w.homes.lava.bed).warm;
    const near: State = { ...s, player: { ...s.player, x: x + 1, y } };
    view.ambient?.(w, near, 0, () => true, false); // merkt sich, was schon gefunden ist
    const more = { ...near, met: [...near.met, 'lava:dampfpuffchen'] };
    const out = view.ambient?.(w, more, 1000, () => true, false) ?? [];
    expect(out).toEqual(expect.arrayContaining([...TOCK]));
    const z = (now: number) => dayBodies(more, w, { ...AT, now })[0]!.z;
    expect(z(1000 + CHEER_MS / 4)).toBeGreaterThan(z(1000 + CHEER_MS + 50) + 0.1);
  });
});
