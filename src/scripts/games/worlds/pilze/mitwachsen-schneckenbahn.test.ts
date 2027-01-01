// Die Schneckenbahn des Pilzwalds (#352 F5): Eintrag (Schleife mit Halten, vom ersten Besuch an, Glitzi oben auf
// Schnirkels Haus, Tempo des Zugs, keine feste Dauer, eigenes Signal), Grundriss (Runde durch die Wegpunkte auf dem
// gemeinsamen Bogen-Modul, Halbmesser mindestens 3, nur über Moos und Erdpfad, nie ins Zuhause, die vier Sitze je auf
// einem geraden Stück; nie über Karussell, Tanzkreis, Rampe und Hut des Weltenpilzes, Antritt, Hutrutsche und
// Moospolster, Glitzerspur, Tauteich, Erdbeeren, Orte und Lieblingsorte der Tiere; die Halte nah am Ziel: Pilzbett,
// Antritt des Weltenpilzes, Ufer des Tauteichs, Einstieg des Karussells), Lage in jeder Welt (Moosbahn auf jedem Feld der
// Runde, vier Halte, kein Tier wohnt auf ihr, alles zu Fuß erreichbar, kein Riesenpilz darauf), Bild (Schnirkel mit dem
// Blattwägelchen und dem zweiten Blatt auf dem Bogen, Moosbahn auf dem Bogen, kein Rot, Gold nur am Blatt bis zur
// ersten Fahrt, 2D und 3D gleich) und Töne (pentatonisch, die Glocke nie bei jedem Halt). Fahren, Aussteigen per
// Antippen und Glätte Bild für Bild prüft der Kern (mitwachsen-schneckenbahn.test.ts) und der Bogen-Guard.
// Ganze Welten mit allen Paketen: Stichprobe, im tiefen Lauf Seeds 1–20.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { PILZE, PILZE_COLORS } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { SCHNECKE_SCHILD, WAGEN } from '../../../../data/games/worlds/pilze/mitwachsen-schnirkel-model';
import { ROUND, bendFor, tightest } from '../../../../lib/games/bend';
import { cellsAlong, roundPath } from '../../../../lib/games/curve';
import type { RideEvent } from '../../mitwachsen-pack-types';
import { HALT_APART, haltsOf, loopOk } from '../../mitwachsen-ride-kit';
import { withRiddenAlways } from '../../mitwachsen-ride-save';
import type { RideAt } from '../../mitwachsen-ride-view';
import { vehiclesOf } from '../../mitwachsen-rider';
import { goalsOf, sightsOf } from '../../mitwachsen-sight';
import { initialState, type State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import {
  BAHN_PACK,
  BUILT,
  DUG,
  GRUBE_PACK,
  LAVA_PACK,
  PACKS,
  PILZE_PACK,
  SAMPLE_SEEDS,
  SAND_PACK,
  WALD_PACK,
  WASSER_PACK,
  WOLKEN_PACK,
  forgetWorlds,
  reachable,
  seedRange,
  seedsFor,
  worldOf,
} from '../../test-worlds';
import { antrittAt, glitzerSpots, pilzPlan, pondAt, walkable, weltenpilzAt } from './mitwachsen-pilze';
import { pilzField } from './mitwachsen-pilze-feld';
import { rutscheBand } from './mitwachsen-hutrutsche-place';
import { karussellSpots } from './mitwachsen-karussell-place';
import {
  SCHNECKENBAHN,
  SCHNECKE_EASE,
  SCHNECKE_HALTS,
  SCHNECKE_SPEC,
  schneckeExit,
  schneckeRoute,
  schneckeStops,
  schneckenbahn,
} from './mitwachsen-schneckenbahn';
import { bahnBand, bahnGap, bahnSpots } from './mitwachsen-schneckenbahn-place';
import {
  BELL,
  JUMP,
  SCHNECKE_GAUGE,
  SCHNECKE_ID,
  SCHNECKE_TRACK,
  schneckeBodies,
  schneckeFx,
  schneckeRails,
  schneckeScores,
  trackOf,
} from './mitwachsen-schneckenbahn-look';
import { viewWith } from './view-2d';
import { view3d } from './view-3d';
import { schnirkelRoute } from './mitwachsen-schnirkel';
import { pack } from '.';

const LIVE = ['lava', 'wald', 'sand', 'wasser', 'pilze'] as const;
beforeAll(() => LIVE.forEach((g) => tryLive(g)));
afterAll(() => {
  LIVE.forEach((g) => tryLive(g, false));
  forgetWorlds();
});

const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser', 'pilze'];
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: readonly number[], b: readonly number[]) => Math.max(Math.abs(a[0]! - b[0]!), Math.abs(a[1]! - b[1]!));
const PENTA = [0, 2, 4, 7, 9];
const penta = (hz: number) => PENTA.includes(((Math.round(12 * Math.log2(hz / 261.63)) % 12) + 12) % 12);
const OTHERS = [...PACKS, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, WASSER_PACK];
const SAVED = { ...DUG, ...BUILT };
/** Die Welt eines Seeds mit allen Paketen wie im Spiel samt Pilzwald */
const worldFor = (seed: number) => worldOf(seed, [...OTHERS, PILZE_PACK], SAVED);
const SEEDS = seedsFor(seedRange(1, 20), [...SAMPLE_SEEDS, 16]);
/** Gemessene Länge der Runde (Felder, über die die Figur in den Regeln fährt) */
const CELLS = 178;

/** Wach im Pilzwald mitten am Tag, beim ersten Besuch, die Figur auf `at`, alle Tore offen, ohne Tiere */
function standing(w: World, at: readonly [number, number]): State {
  const s = initialState(w);
  return {
    ...s,
    sleeping: false,
    wokeAt: -100,
    openGates: OPEN,
    player: { x: at[0], y: at[1], dir: 's' },
    animals: [],
  };
}

describe('Schneckenbahn: Eintrag', () => {
  it('eine Schleife mit Halten im Pilzwald, vom ersten Besuch an, Glitzi auf Schnirkels Haus; Tempo des Zugs, keine feste Dauer; Signal eindeutig, pentatonisch; im Paket; Glitzi lockt bis zur ersten Fahrt', () => {
    expect(SCHNECKE_SPEC).toMatchObject({
      id: SCHNECKENBAHN,
      gate: 'pilze',
      loop: true,
      always: true,
      perch: true,
      pace: 0.8,
    });
    expect(SCHNECKE_SPEC.pace).toBe(RIDES.find((r) => r.id === 'hoehle')!.pace); // das Tempo des Zugs
    expect(SCHNECKE_SPEC.pace).toBe(RIDES.find((r) => r.id === 'dattelbahn')!.pace);
    expect(SCHNECKE_SPEC.ticks[0]).toBeLessThanOrEqual(20); // keine feste Dauer, die das Tempo erzwingt
    expect(SCHNECKE_SPEC.out ?? SCHNECKE_SPEC.pennant ?? SCHNECKE_SPEC.slide ?? SCHNECKE_SPEC.ferry).toBeUndefined();
    expect(SCHNECKE_SPEC.signal).toEqual([440, 523.25, 587.33]); // A4 → C5 → D5
    expect(SCHNECKE_SPEC.signal.every(penta)).toBe(true);
    const signals = RIDES.map((r) => r.signal.join());
    expect(new Set(signals).size).toBe(signals.length);
    expect(vehiclesOf([pack]).map((v) => v.spec.id)).toContain(SCHNECKENBAHN);
    expect(pack.rules?.more).toContain(schneckenbahn);
    expect(pack.sights!.map((x) => x.id)).toContain(`halt:${SCHNECKENBAHN}`);
    expect('ready' in schneckenbahn).toBe(false); // immer da (`RideSpec.always`), niemand bringt sie
  });
});

describe('Schneckenbahn: Glitzi führt hin', () => {
  it.each([1, 7])(
    'Seed %i: vom Pilzbett aus führt Glitzi zur Schneckenbahn vor Schnirkels Pendel, beide bis zur ersten Fahrt',
    (seed) => {
      const w = worldFor(seed);
      const bed = w.homes.pilze.bed;
      const s = standing(w, [bed[0], bed[1] + 1]);
      const ids = goalsOf(s, w, sightsOf([pack])).map((g) => g.sight.id);
      const [bahn, pendel] = [ids.indexOf(`halt:${SCHNECKENBAHN}`), ids.indexOf('halt:schnirkel')];
      expect(bahn).toBeGreaterThanOrEqual(0);
      expect(pendel).toBeGreaterThanOrEqual(0);
      expect(bahn).toBeLessThan(pendel); // die Reihe macht der Abstand vom Bett (`goalsOf`), nicht die Liste im Paket
      const after = { ...s, packs: withRiddenAlways(s.packs, SCHNECKENBAHN) };
      expect(goalsOf(after, w, sightsOf([pack])).map((g) => g.sight.id)).not.toContain(`halt:${SCHNECKENBAHN}`);
    },
  );
});

describe('Schneckenbahn: Grundriss', () => {
  const plan = pilzPlan();
  const curve = roundPath(PILZE.bahn.loop, PILZE.bahn.bend);
  const { path } = cellsAlong(curve);
  const at = (p: readonly number[]) => plan.get(`${p[0]},${p[1]}`);
  const ring = path.slice(0, -1);

  it(`eine geschlossene Runde von ${CELLS} Feldern auf dem gemeinsamen Bogen-Modul, Halbmesser mindestens 3, ohne sich zu kreuzen`, () => {
    expect(path.length - 1).toBe(CELLS);
    expect(key(bahnSpots()[0]!)).toBe(key(path[0]!));
    expect(key(path[0]!)).toBe(key(path.at(-1)!));
    expect(key(path[0]!)).toBe(key(PILZE.bahn.seats.pilzbett));
    expect(PILZE.bahn.bend.length).toBe(PILZE.bahn.loop.length);
    expect(Math.min(...PILZE.bahn.bend)).toBeGreaterThanOrEqual(ROUND);
    expect(tightest(curve)).toBeGreaterThanOrEqual(ROUND - 0.05);
    const turn = Math.abs(curve.at(curve.length - 1e-6).yaw - curve.at(0).yaw);
    expect(Math.min(turn, 2 * Math.PI - turn)).toBeLessThan(0.01); // ohne Knick am Pilzbett
    expect(new Set(ring.map(key)).size).toBe(ring.length); // kein Feld zweimal: keine Kreuzung
  });

  it('dieselben Felder auf jedem Rechner: Um ein Zehnmillionstel Feld verschoben liegt die Runde auf denselben Feldern (kein Gleichstand an einer Ecke)', () => {
    // Schräg genau durch die Feldmitten träfe der Bogen jede Ecke, dort entschied die letzte Stelle hinter dem Komma:
    // In der Pipeline (x64) lag die Runde auf anderen Feldern als auf arm64
    const cells = (d: readonly [number, number]) =>
      cellsAlong(
        roundPath(
          PILZE.bahn.loop.map(([u, v]) => [u + d[0], v + d[1]] as const),
          PILZE.bahn.bend,
        ),
      ).path.map(key);
    const shifts = [
      [1e-7, 0],
      [-1e-7, 0],
      [0, 1e-7],
      [0, -1e-7],
    ] as const;
    for (const d of shifts) expect(cells(d)).toEqual(path.map(key));
  });

  it('nur über Moos und Erdpfad, nie ins Zuhause; auf der Runde kein kleiner Pilz, kein Stiel näher als `riesen.bahn` an ihrer Mittellinie', () => {
    const bad = ring.filter(
      (p) =>
        !walkable(at(p)) ||
        !['floor', 'path'].includes(at(p)!.kind) ||
        Math.hypot(p[0] - PILZE.bed[0], p[1] - PILZE.bed[1]) <= PILZE.home + 1,
    );
    expect(bad.map(key)).toEqual([]);
    const band = bahnBand();
    expect(band.size).toBe(ring.length);
    for (const p of ring) {
      expect(band.has(key(p))).toBe(true);
      expect(at(p)!.bahn).toBe(true);
      expect(at(p)!.klein).toBeUndefined();
    }
    const stems = [...plan.values()].filter((c) => c.kind === 'riese');
    expect(stems.filter((c) => ring.some((p) => cheb(p, [c.u, c.v]) === 0)).map((c) => key([c.u, c.v]))).toEqual([]);
    // die Mittellinie mindestens `riesen.bahn` vom Stiel, nachgemessen auf dem Bogen
    const gap = (c: { u: number; v: number }) => {
      let d = Infinity;
      for (let t = 0; t <= curve.length; t += 0.02)
        d = Math.min(d, Math.hypot(curve.at(t).x - c.u, curve.at(t).y - c.v));
      return d;
    };
    const near = stems.filter((c) => ring.some((p) => cheb(p, [c.u, c.v]) < 2));
    expect(near.length).toBeGreaterThan(0); // es gibt Stiele dicht an der Bahn (sonst fehlten Riesenpilze)
    for (const c of near) {
      expect(gap(c), key([c.u, c.v])).toBeGreaterThanOrEqual(PILZE.riesen.bahn);
      expect(Math.abs(bahnGap()(c.u, c.v) - gap(c))).toBeLessThan(0.05);
    }
  });

  it('nie über Karussell, Tanzkreis, Weltenpilz samt Rampe und Antritt, Hutrutsche, Glitzerspur, Tauteich, Erdbeeren, Orte und Lieblingsorte der Tiere', () => {
    const on = new Set(ring.map(key));
    const near = (pts: readonly (readonly [number, number])[], d: number) =>
      pts.filter((q) => ring.some((p) => cheb(p, q) <= d)).map(key);
    expect(near(karussellSpots(), 3)).toEqual([]);
    expect(near(PILZE.karussell.exit, 1)).toEqual([]);
    expect(
      ring
        .filter(
          (p) =>
            Math.hypot(p[0] - PILZE.places.tanzkreis.at[0], p[1] - PILZE.places.tanzkreis.at[1]) <=
            PILZE.places.tanzkreis.r + 1,
        )
        .map(key),
    ).toEqual([]);
    expect(ring.filter((p) => weltenpilzAt(...p) || antrittAt(...p)).map(key)).toEqual([]);
    expect(
      ring
        .filter((p) => Math.hypot(p[0] - PILZE.stem.at[0], p[1] - PILZE.stem.at[1]) <= PILZE.places.mitte.r + 1)
        .map(key),
    ).toEqual([]);
    expect([...rutscheBand()].filter((k) => on.has(k))).toEqual([]);
    expect(near(glitzerSpots(), 0)).toEqual([]);
    expect(ring.filter((p) => pondAt(...p)).map(key)).toEqual([]);
    expect(near(PILZE.berries, 1)).toEqual([]);
    expect(near([PILZE.gateStone], 1)).toEqual([]);
    expect(
      near(
        [
          ...PILZE.orte.huepfhuete.map(([u, v]) => [u, v] as const),
          ...PILZE.orte.pustepilze.map(([u, v]) => [u, v] as const),
        ],
        1,
      ),
    ).toEqual([]);
    expect(near([PILZE.orte.stein, ...PILZE.orte.seerosen], 1)).toEqual([]);
    expect(
      near(
        PILZE.animals.map((a) => a.at),
        1,
      ),
    ).toEqual([]);
    expect(near(PILZE.karussell.seats, 1)).toEqual([]);
    for (const place of [
      'moospolster',
      'huepfhuete',
      'pustepilze',
      'tanzkreis',
      'beerenwest',
      'beerenost',
      'halt',
      'hutklappe',
      'mitte',
    ] as const) {
      const { at: c, r } = PILZE.places[place];
      expect(ring.filter((p) => Math.hypot(p[0] - c[0], p[1] - c[1]) < r).map(key), place).toEqual([]);
    }
  });

  it('vier Halte der Reihe nach (Pilzbett, Weltenpilz, Tauteich, Tanzkreis): Sitz auf einem geraden Stück, je mindestens 8 Felder auseinander, nah am Ziel', () => {
    const idx = SCHNECKE_HALTS.map((h) => path.findIndex((p) => key(p) === key(PILZE.bahn.seats[h])));
    expect(idx[0]).toBe(0);
    expect(idx.every((i, k) => k === 0 || i > idx[k - 1]!)).toBe(true);
    for (let k = 1; k <= idx.length; k++) {
      const [a, b] = [idx[k - 1]!, idx[k] ?? path.length - 1];
      expect(b - a).toBeGreaterThanOrEqual(HALT_APART);
    }
    for (const h of SCHNECKE_HALTS) {
      const seat = PILZE.bahn.seats[h];
      const i = path.findIndex((p) => key(p) === key(seat));
      const [prev, next] = [path[(i - 1 + CELLS) % CELLS]!, path[i + 1]!];
      expect(prev[0] + next[0] - 2 * seat[0]).toBe(0);
      expect(prev[1] + next[1] - 2 * seat[1]).toBe(0);
    }
    // nah am Ziel (Felder Luftlinie vom Sitz): ans Pilzbett, an den Antritt, ans Ufer, an den Einstieg des Karussells
    const far = (h: (typeof SCHNECKE_HALTS)[number], to: readonly [number, number]) =>
      Math.hypot(PILZE.bahn.seats[h][0] - to[0], PILZE.bahn.seats[h][1] - to[1]);
    expect(far('pilzbett', PILZE.bed)).toBeLessThanOrEqual(10);
    expect(Math.min(...PILZE.weltenpilz.antritt.map((a) => far('weltenpilz', a)))).toBeLessThanOrEqual(5);
    expect(pondAt(PILZE.bahn.seats.tauteich[0] + 1, PILZE.bahn.seats.tauteich[1])).toBe(true); // gleich am Ufer
    expect(far('tanzkreis', PILZE.karussell.exit[0]!)).toBeLessThanOrEqual(4); // am Scheitel des Ringwegs
    // der Halt am Pilzbett nicht neben Schnirkels Halt und nicht am Hauptweg (dort stiege man beim Vorbeigehen ein)
    expect(far('pilzbett', PILZE.places.halt.at)).toBeGreaterThan(10);
    expect(cheb(PILZE.bahn.seats.pilzbett, PILZE.places.halt.at)).toBeGreaterThanOrEqual(12);
    for (const h of SCHNECKE_HALTS) {
      const [u] = PILZE.bahn.seats[h];
      expect(Math.min(Math.abs(u - PILZE.way.x0), Math.abs(u - PILZE.way.x1))).toBeGreaterThanOrEqual(2);
    }
  });
});

describe.each(SEEDS)('Schneckenbahn in der Welt, Seed %i', (seed) => {
  it('die Moosbahn liegt auf jedem Feld der Runde, vier Halte, Form einer Schleife mit Halten; niemand wohnt auf ihr', () => {
    const w = worldFor(seed);
    const r = schneckeRoute(w)!;
    expect(r).toBeDefined();
    expect(r.path.length - 1).toBe(CELLS);
    expect(loopOk(r)).toBe(true);
    expect(r.path.every((p) => w.cell(...p).ride === SCHNECKENBAHN && w.realm(...p) === 'pilze')).toBe(true);
    expect(r.path.every((p) => !w.cell(...p).solid && !w.cell(...p).deco)).toBe(true);
    const stops = schneckeStops(w);
    expect(stops.map((s) => s.halt)).toEqual([...SCHNECKE_HALTS]);
    expect(haltsOf(r)).toEqual(stops.map((s) => s.at));
    const field = pilzField(w)!;
    for (const s of stops) {
      expect(key(r.path[s.at]!)).toBe(key(s.seat));
      expect(key(s.seat)).toBe(key(field(...PILZE.bahn.seats[s.halt])));
      const exit = schneckeExit(w, s.at);
      expect(exit.length).toBeGreaterThan(0);
      expect(cheb(exit[0]!, s.seat)).toBe(1); // gleich neben dem Sitz
      expect(r.on.has(key(exit[0]!))).toBe(false);
    }
    // aussteigen am Ziel (#352 F5, Rückmeldung: Am Tanzkreis sah man das Karussell nicht): vom Halteplatz höchstens vier
    // Felder zum Trittpilz vor dem Karussell und zum Antritt des Weltenpilzes, so liegt das Ziel im Bild
    const exitOf = (h: (typeof SCHNECKE_HALTS)[number]) => schneckeExit(w, stops.find((s) => s.halt === h)!.at)[0]!;
    expect(cheb(exitOf('tanzkreis'), field(...PILZE.karussell.exit[0]!))).toBeLessThanOrEqual(4);
    expect(cheb(exitOf('weltenpilz'), field(...PILZE.bahn.toward.weltenpilz))).toBeLessThanOrEqual(4);
    expect(antrittAt(...PILZE.bahn.toward.weltenpilz)).toBe(true);
    // ihr Halt am Pilzbett weit weg von Schnirkels Halt für das Pendel: zwei Halteplätze, die man nicht verwechselt
    const pendel = schnirkelRoute(w)!;
    const home = pendel.path.find((p) => w.realm(...p) === 'pilze')!;
    expect(cheb(home, r.path[0]!)).toBeGreaterThanOrEqual(12);
    expect(cheb(home, exitOf('pilzbett'))).toBeGreaterThanOrEqual(12);
    expect(r.seats.home.length).toBeGreaterThanOrEqual(4);
    expect(r.seats.home.some((p) => r.on.has(key(p)))).toBe(false);
    expect(SCHNECKE_EASE).toBeGreaterThan(0);
    // kein Tier wohnt auf der Moosbahn
    for (const a of initialState(w).animals) expect(r.on.has(key([a.x, a.y])), a.id).toBe(false);
  });

  it('nichts wird abgeschnitten: Vom Pilzbett erreicht man zu Fuß jedes Feld der Moosbahn, jeden Halteplatz, den Fuß der Rampe und das Karussell', () => {
    const w = worldFor(seed);
    const r = schneckeRoute(w)!;
    const reach = new Set(reachable(w, OPEN, w.homes.pilze.wake[0]!).map(key));
    expect(r.path.filter((p) => !reach.has(key(p))).map(key)).toEqual([]);
    for (const s of schneckeStops(w)) expect(reach.has(key(schneckeExit(w, s.at)[0]!))).toBe(true);
    const field = pilzField(w)!;
    expect(reach.has(key(field(...PILZE.karussell.exit[0]!)))).toBe(true);
    expect(reach.has(key(field(-1, -7)))).toBe(true); // Antritt
  });
});

describe('Schneckenbahn im Bild', () => {
  it('Schnirkel mit dem Blattwägelchen und das zweite Blatt genau auf dem Bogen; Halteplätze an allen vier Halten; Gold nur am Blatt bis zur ersten Fahrt; 2D und 3D zeichnen dieselben Körper', () => {
    const w = worldFor(1);
    const r = schneckeRoute(w)!;
    const stops = schneckeStops(w);
    const s = standing(w, schneckeExit(w, 0)[0]!);
    const bodies = schneckeBodies(s, w, AT);
    const pads = bodies.filter((b) => b.id.startsWith(`${SCHNECKENBAHN}:platz:`));
    expect(pads.map((b) => b.id.split(':').at(-1))).toEqual([...SCHNECKE_HALTS]);
    for (const [i, b] of pads.entries()) expect(key([b.x, b.y])).toBe(key(schneckeExit(w, stops[i]!.at)[0]!));
    // an jedem Halteplatz ihr Schild (#352 F5: am Pilzbett nicht zu verwechseln mit Schnirkels Halt fürs Pendel, der keins
    // hat): neben dem Blatt, auf der von der Moosbahn abgewandten Seite, nie über ihr
    const signs = bodies.filter((b) => b.id.startsWith(`${SCHNECKENBAHN}:schild:`));
    expect(signs.map((b) => b.id.split(':').at(-1))).toEqual([...SCHNECKE_HALTS]);
    for (const [i, b] of signs.entries()) {
      const pad = pads[i]!;
      expect(b.parts).toBe(SCHNECKE_SCHILD);
      expect(Math.hypot(b.x - pad.x, b.y - pad.y)).toBeLessThan(0.7);
      expect(Math.abs(b.x - pad.x)).toBeGreaterThanOrEqual(0.5); // quer im Bild neben der Figur, verdeckt sie nicht
      const seat = stops[i]!.seat;
      expect(Math.hypot(b.x - seat[0], b.y - seat[1])).toBeGreaterThan(Math.hypot(pad.x - seat[0], pad.y - seat[1]));
      expect(r.on.has(key([Math.round(b.x), Math.round(b.y)]))).toBe(false);
    }
    const pendelBodies = viewWith(null).bodies!(s, w, AT).filter((b) => b.id.startsWith('ride:schnirkel'));
    expect(pendelBodies.some((b) => b.parts === SCHNECKE_SCHILD)).toBe(false);
    const snail = bodies.find((b) => b.id === SCHNECKE_ID)!;
    const wagen = bodies.find((b) => b.id === `${SCHNECKE_ID}:wagen`)!;
    expect(snail).toBeDefined();
    expect(wagen.parts).toBe(WAGEN);
    // auf dem Bogen: beide Körper liegen auf der Mittellinie
    const b = bendFor(r)!;
    const onCurve = (x: number, y: number) => {
      let best = Infinity;
      for (let t = 0; t <= b.curve.length; t += 0.05) {
        const q = b.curve.at(t);
        best = Math.min(best, Math.hypot(q.x - x, q.y - y));
      }
      return best;
    };
    expect(onCurve(snail.x, snail.y)).toBeLessThan(0.05);
    expect(onCurve(wagen.x, wagen.y)).toBeLessThan(0.05);
    // der Sitz (Mitte des Blatts) über dem Sitz am Pilzbett: vor ihm Schnirkel, hinter ihm das zweite Blatt
    const seat = r.path[0]!;
    expect(Math.hypot(snail.x - seat[0], snail.y - seat[1])).toBeGreaterThan(0.3);
    expect(Math.hypot(wagen.x - seat[0], wagen.y - seat[1])).toBeGreaterThan(0.7);
    // Gold nur bis zur ersten Fahrt, nur an Schnirkels Blatt
    const gold = (list: readonly { parts: readonly (readonly unknown[])[] }[]) =>
      list.some((x) => x.parts.some((p) => p[6] === GOLD.side || p[7] === GOLD.top));
    expect(gold([snail])).toBe(true);
    expect(gold([wagen, ...pads, ...signs])).toBe(false);
    const after = schneckeBodies({ ...s, packs: withRiddenAlways(s.packs, SCHNECKENBAHN) }, w, AT);
    expect(gold(after)).toBe(false);
    // 2D und 3D: beide zeichnen die Körper aus `View2D.bodies` und die Moosbahn aus demselben Haken
    const v2 = viewWith(null);
    expect(v2.bodies!(s, w, AT).filter((x) => x.id.startsWith(SCHNECKE_ID)).length).toBe(2);
    expect(v2.rails).toBe(schneckeRails);
    expect(view3d.rails).toBe(schneckeRails);
    expect(JUMP).toBeGreaterThan(0);
  });

  it('die Moosbahn: Blättchen und Moosstränge genau auf dem Bogen, nur auf Feldern der Runde, in Grün und Lila, kein Rot, kein Gold', () => {
    const w = worldFor(1);
    const r = schneckeRoute(w)!;
    const track = trackOf(w);
    expect([...track.keys()].sort()).toEqual(r.path.slice(0, -1).map(key).sort());
    const colors = new Set([...track.values()].flat().map((q) => q[6]));
    expect([...colors].sort()).toEqual([PILZE_COLORS.bahn.blatt[0], PILZE_COLORS.bahn.moos[0]].sort());
    expect(SCHNECKE_TRACK.gauge).toBe(SCHNECKE_GAUGE);
    for (const p of r.path.slice(0, 5))
      expect(schneckeRails(w.cell(...p), p[0], p[1], { packs: {}, reduced: false }, w)).toBe(track.get(key(p)));
    const off = w.homes.pilze.bed;
    expect(schneckeRails(w.cell(...off), off[0], off[1], { packs: {}, reduced: false }, w)).toBeNull();
  });
});

describe('Schneckenbahn: Töne', () => {
  it('pentatonisch und leise; die Glocke nur, wenn das Kind am Halt wartet; Ein- und Aussteigen still mit Herz', () => {
    const all: RideEvent['what'][] = ['go', 'nudge', 'stop', 'leave', 'arrive', 'wave', 'board', 'alight', 'halt'];
    for (const what of all) {
      const e: RideEvent = { type: 'ride', what, id: SCHNECKENBAHN, x: 0, y: 0 };
      for (const [hz, , , gain] of schneckeScores(e, { ride: undefined, player: { x: 0, y: 0 } as never })) {
        expect(penta(hz), `${what} ${hz}`).toBe(true);
        expect(gain).toBeLessThanOrEqual(0.03);
      }
    }
    const halt: RideEvent = { type: 'ride', what: 'halt', id: SCHNECKENBAHN, x: 0, y: 0 };
    expect(schneckeScores(halt, { ride: undefined, player: { x: 1, y: 0 } as never })).toEqual([...BELL]);
    expect(schneckeScores(halt, { ride: undefined, player: { x: 20, y: 0 } as never })).toEqual([]);
    expect(schneckeScores(halt)).toEqual([]);
    const alight = schneckeFx({ type: 'ride', what: 'alight', id: SCHNECKENBAHN, x: 0, y: 0 });
    expect(alight).toMatchObject({ score: [], who: 'player', heart: true });
    expect(schneckeFx({ type: 'ride', what: 'go', id: 'dattelbahn', x: 0, y: 0 })).toBeUndefined();
  });
});
