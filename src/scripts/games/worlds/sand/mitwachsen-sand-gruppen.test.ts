// Tests der Wüste, die nicht mehr eintönig ist (#336 R2, Rückmeldung vom 28.12.2026): Boden lebendiger (Windrippeln,
// Tonpfanne, Kies; nur flach auf freiem Sand, der helle Pfad bleibt der hellste Boden, Fußspuren bleiben sichtbar), die
// festen Gruppen (jedes Stück liegt, in allen vier Lagen der Wüste; weg von Weg, Gleis, Orten, Buddelstellen; Hohes weit
// weg vom Zeltbett; erreichbar; Gäste unter den Akazien und an der Säule), Steppenläufer (nur im Sandwind, nie im Takt,
// hüpft weg) und Sandrose (an manchen Tagen, auf freiem Sand, funkelt beim Finden), Farben ohne Gold, alles stumm.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Boden und Gruppen)

import { describe, expect, it } from 'vitest';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { SAND, SAND_COLORS as C } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import { SAND_TRAIL } from '../../mitwachsen-ground-2d';
import type { RideAt } from '../../mitwachsen-ride-view';
import { initialState, type State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import type { Cell } from '../../mitwachsen-cell';
import { SAND_PACK, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { lum } from '../../test-contrast';
import {
  BED_FREE,
  BUDDEL_FREE,
  bodenAt,
  bodenGround,
  crackMarks,
  floorBoxes,
  pebbleMarks,
  rippleMarks,
} from './mitwachsen-sand-boden';
import { AKAZIE, akazieBoxes, grasBodies, grasOf, gruppenDeco, swayStep, SWAY } from './mitwachsen-sand-gruppen-look';
import {
  HOP,
  ROLL,
  ROSE,
  hopAt,
  laneOf,
  rollAt,
  rollRound,
  rollScale,
  roseOf,
  rosePlaces,
} from './mitwachsen-sand-kleines';
import { kleinesBodies, roseBodies, steppenBodies } from './mitwachsen-sand-kleines-look';
import { sandPlan } from './mitwachsen-sand';
import { openSand } from './mitwachsen-sand-wetter';
import { view } from './view-2d';
import { view3d } from './view-3d';

/** Das Sandtor in allen vier Lagen (Seeds 7, 1, 2, 12), eine Lage neben dem Gang (140); tief dazu 1–20 */
const SEEDS = seedsFor([...seedRange(1, 20), 140], [7, 1, 2, 12, 140]);
const sandWorld = (seed: number) => worldOf(seed, [SAND_PACK]);
const AT: RideAt = { now: 100_000, frac: 0, reduced: false, lit: false };
const stand = (world: World, x: number, y: number): State => ({ ...initialState(world), player: { x, y, dir: 's' } });

const GRUPPEN = ['akazie', 'sandsaeule', 'saeulenkaktus', 'wuestengras', 'rundstein'] as const;
const HOCH = new Set<string>(['akazie', 'sandsaeule', 'saeulenkaktus']);
/** So weit (Felder) bleibt Hohes vom Zeltbett: außerhalb des Bilds am Bett (dort ist die Bildrate am kleinsten) */
const FAR_FROM_BED = 25;
/** Wie viele Stücke jede Gruppe hat (aus `SAND.gruppen`) */
const { akazien, gras, grasAt, steinAt, kaktusAt } = SAND.gruppen;
const COUNT: Record<(typeof GRUPPEN)[number], number> = {
  akazie: akazien.length,
  sandsaeule: 3,
  saeulenkaktus: kaktusAt.length,
  wuestengras: gras.length * grasAt.length,
  rundstein: gras.length * steinAt.length,
};

/** Alle Felder der Wüste einer Welt mit ihrer Zelle */
function desert(w: World) {
  const out: [number, number][] = [];
  const bed = w.homes.sand.bed;
  for (let y = bed[1] - 120; y <= bed[1] + 120; y++)
    for (let x = bed[0] - 120; x <= bed[0] + 120; x++) if (w.realm(x, y) === 'sand') out.push([x, y]);
  return out;
}

const near = ([x, y]: readonly [number, number], r: number, is: (x: number, y: number) => boolean) => {
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (is(x + dx, y + dy)) return true;
  return false;
};

describe('Feste Gruppen (#336 R2, Vorschlag B)', () => {
  it.each(SEEDS)('Seed %i: jedes Stück liegt, frei von Weg, Gleis, Orten und Buddelstellen, erreichbar', (seed) => {
    const w = sandWorld(seed);
    const cells = desert(w);
    const counts = Object.fromEntries(GRUPPEN.map((d) => [d, 0]));
    const reach = new Set(w.spotsOf('sand').map(([x, y]) => `${x},${y}`));
    const bed = w.homes.sand.bed;
    const bad: string[] = [];
    for (const [x, y] of cells) {
      const c = w.cell(x, y);
      if (!c.deco || !(GRUPPEN as readonly string[]).includes(c.deco)) continue;
      counts[c.deco]!++;
      const busy = (X: number, Y: number) => {
        const n = w.cell(X, Y);
        return !!n.trail || !!n.ride || n.ground === 'stone' || !!n.garden;
      };
      if (near([x, y], 1, busy)) bad.push(`${c.deco} ${x},${y}: neben Weg, Gleis oder Pflaster`);
      if (near([x, y], 3, (X, Y) => w.cell(X, Y).deco === 'buddelstelle'))
        bad.push(`${c.deco} ${x},${y}: an Buddelstelle`);
      if (!near([x, y], 1, (X, Y) => reach.has(`${X},${Y}`))) bad.push(`${c.deco} ${x},${y}: nicht erreichbar`);
      if (HOCH.has(c.deco) && Math.hypot(x - bed[0], y - bed[1]) < FAR_FROM_BED)
        bad.push(`${c.deco} ${x},${y}: nah am Zeltbett`);
    }
    expect({ counts, bad }, `Seed ${seed}`).toEqual({ counts: COUNT, bad: [] });
  });

  it.each(SEEDS)(
    'Seed %i: Gäste – unter jeder Akazie ein Oryx oder Strauß, neben der Säule ein Klippschliefer',
    (seed) => {
      const w = sandWorld(seed);
      const guests = ['sand:oryx:2', 'sand:strauss:2', 'sand:strauss:3', 'sand:klippschliefer:2'];
      const far = guests.filter((id) => {
        const p = w.spawns.get(id);
        if (!p) return true;
        return !near(p, 1, (x, y) => ['akazie', 'sandsaeule'].includes(w.cell(x, y).deco ?? ''));
      });
      expect(far, `Seed ${seed}`).toEqual([]);
    },
  );

  it('Schirmakazie: Krone flach und breit, durchscheinend über der Figur (`see`), ohne Schatten', () => {
    const w = sandWorld(1);
    const [x, y] = desert(w).find(([X, Y]) => w.cell(X, Y).deco === 'akazie')!;
    const boxes = akazieBoxes(w.cell(x, y), x, y);
    const crown = boxes.filter((b) => b[8] === 'see');
    expect(crown.length).toBeGreaterThan(0);
    expect(crown.every((b) => b[9]?.noShadow && b[2] >= w.cell(x, y).h + AKAZIE.crown)).toBe(true);
    expect(Math.max(...crown.map((b) => b[3]))).toBeGreaterThan(3); // breiter als drei Felder: Schirm, Wegzeichen
  });

  it('jede Gruppe zeichnet sich in 2D und 3D gleich (eine Quelle), das Gras als Körper', () => {
    const w = sandWorld(1);
    for (const d of GRUPPEN) {
      expect(view.decos?.[d], d).toBe(gruppenDeco);
      expect(view3d.decos?.[d], d).toBe(gruppenDeco);
    }
    const [x, y] = grasOf(w)[0]!;
    expect(gruppenDeco(w, w.cell(x, y), x, y, { now: 0, reduced: false, picked: {}, packs: {} })).toEqual([]);
  });

  it('Wüstengras: steht still, wiegt sich nach dem Hineinlaufen und wird wieder still; bei reduzierter Bewegung immer still', () => {
    expect(swayStep(-1)).toBe(0);
    expect(swayStep(SWAY.ms)).toBe(0);
    expect(new Set([100, 300, 500, 800].map(swayStep)).size).toBeGreaterThan(1);
    const w = sandWorld(1);
    const [x, y] = grasOf(w)[0]!;
    const s = stand(w, x, y);
    const keys = (at: RideAt) => grasBodies(s, w, at).find((b) => b.id === `sand:gras:${x},${y}`)?.key;
    keys({ ...AT, now: 1000 });
    expect(keys({ ...AT, now: 1150 })).not.toBe('sand:gras:0');
    expect(keys({ ...AT, now: 1000 + SWAY.ms + 10 })).toBe('sand:gras:0');
    expect(keys({ ...AT, now: 1150, reduced: true })).toBe('sand:gras:0');
  });
});

describe('Boden lebendiger (#336 R2, Vorschlag A)', () => {
  it.each(SEEDS)('Seed %i: Rippeln, Tonpfanne und Kies, nur auf freiem, ebenem Sand', (seed) => {
    const w = sandWorld(seed);
    const kinds = { ripple: 0, clay: 0, gravel: 0 };
    const bad: string[] = [];
    for (const [x, y] of desert(w)) {
      const c = w.cell(x, y);
      if (!c.floor) continue;
      kinds[c.floor]++;
      if (c.ground !== 'sand' || c.solid || c.deco || c.trail || c.ride || c.garden || c.swell !== undefined)
        bad.push(`${x},${y}`);
    }
    expect({ bad, some: Object.values(kinds).every((n) => n > 4) }, `Seed ${seed}`).toEqual({ bad: [], some: true });
  });

  it('im Grundriss: nie in einem Ort, nie frei zu halten, nie nah an einer Buddelstelle oder am Zeltbett', () => {
    const bad = [...sandPlan().values()].filter(
      (c) =>
        c.floor &&
        (c.place ||
          c.keep ||
          Math.hypot(c.u - SAND.bed[0], c.v - SAND.bed[1]) < BED_FREE ||
          SAND.buddel.some(([u, v]) => Math.max(Math.abs(c.u - u), Math.abs(c.v - v)) <= BUDDEL_FREE)),
    );
    expect(bad).toEqual([]);
    expect(bodenAt({ u: 0, v: 0, kind: 'path' }, () => false)).toBeUndefined();
  });

  it('flach: in 2D niedriger als die Fußspuren-Höhe in 3D, Zeichen bleiben im Feld; 3D Sand (Ton glatt in seiner Farbe)', () => {
    const c: Cell = { ground: 'sand', h: 1, region: 'sand', biome: 'sand', deco: null, solid: false };
    for (const floor of ['ripple', 'clay', 'gravel'] as const) {
      const boxes = floorBoxes({ ...c, floor }, 10, 20)!;
      expect(boxes.length, floor).toBeGreaterThan(0);
      expect(Math.max(...boxes.map((b) => b[5])), floor).toBeLessThan(0.05);
      const g = bodenGround({ floor }, 10, 20)!;
      expect(
        g.marks!.every(([x, y, wd, d]) => x >= -0.1 && y >= -0.1 && x + wd <= 1.1 && y + d <= 1.1),
        floor,
      ).toBe(true);
    }
    expect(bodenGround({ floor: 'clay' }, 0, 0)?.top).toBe(C.tonpfanne[1]);
    expect(bodenGround({}, 0, 0)).toBeNull();
    expect(floorBoxes({ ...c }, 0, 0)).toBeNull();
  });

  it('fest je Feld: dieselben Zeichen auf demselben Feld, Nachbarn anders (kein Kachelmuster)', () => {
    expect(rippleMarks(3, 4)).toEqual(rippleMarks(3, 4));
    expect(crackMarks(3, 4)).toEqual(crackMarks(3, 4));
    expect(pebbleMarks(3, 4)).not.toEqual(pebbleMarks(4, 4));
    expect(new Set(Array.from({ length: 20 }, (_, i) => JSON.stringify(crackMarks(i, 7)))).size).toBeGreaterThan(5);
  });

  it('der helle Pfad bleibt der hellste Boden; die Fußspur ist dunkler als jeder neue Boden', () => {
    const tones = [...C.riffel, ...C.tonpfanne, C.tonRiss, ...C.kies];
    expect(tones.filter((t) => lum(t) >= lum(SAND_TRAIL.top))).toEqual([]);
    expect(tones.filter((t) => lum(t) <= lum(C.spur))).toEqual([]);
  });
});

describe('Steppenläufer und Sandrose (#336 R2, Vorschlag C)', () => {
  it('Runden nie im Takt: Anfang und Länge streuen, manche Runden bleiben leer', () => {
    const starts: number[] = [];
    const lens = new Set<number>();
    let empty = 0;
    for (let r = 0; r < 60; r++) {
      let first: { t: number; dur: number } | null = null;
      for (let t = r * ROLL.round; t < (r + 1) * ROLL.round + ROLL.spread + ROLL.min; t += 100) {
        const round = rollRound(1, t);
        if (round?.r === r) {
          first = round;
          starts.push(t - round.t - r * ROLL.round);
          break;
        }
      }
      if (first) lens.add(first.dur);
      else empty++;
    }
    expect(new Set(starts).size).toBeGreaterThan(10);
    expect(lens.size).toBeGreaterThan(10);
    expect(empty).toBeGreaterThan(5);
  });

  it('rollt auf einer freien, ebenen Bahn neben der Figur, wächst und schrumpft, hüpft sanft', () => {
    const w = sandWorld(1);
    const lanes = w
      .spotsOf('sand')
      .slice(0, 400)
      .map(([x, y]) => laneOf(w, x, y, 3))
      .filter((l) => l !== null);
    expect(lanes.length).toBeGreaterThan(50);
    const bad = lanes.filter((l) =>
      Array.from({ length: l.len }, (_, i) => w.cell(l.x0 + i, l.y)).some((c) => c.solid || c.h !== l.z),
    );
    expect(bad).toEqual([]);
    const l = lanes[0]!;
    expect(rollAt(l, 0, 8000)).toBe(l.x0);
    expect(rollAt(l, 9000, 8000)).toBe(l.x0 + l.len - 1);
    expect([rollScale(0, 8000), rollScale(4000, 8000), rollScale(8000, 8000)]).toEqual([0, 1, 0]);
    expect(hopAt(HOP.ms).done).toBe(true);
    expect(hopAt(HOP.ms / 2).up).toBeCloseTo(HOP.up);
  });

  it('kein Steppenläufer ohne Sandwind und bei reduzierter Bewegung', () => {
    const w = sandWorld(1);
    const [x, y] = w.homes.sand.bed;
    const s = stand(w, x + 10, y);
    const times = Array.from({ length: 200 }, (_, i) => i * 1777);
    expect(times.flatMap((now) => steppenBodies(s, w, { ...AT, now, reduced: true }))).toEqual([]);
    expect(times.flatMap((now) => steppenBodies(s, w, { ...AT, now, night: 1 }))).toEqual([]);
  });

  it.each(SEEDS)(
    'Seed %i: Sandrose an manchen Tagen, jeden Tag woanders, auf freiem Sand weit vom Zeltbett',
    (seed) => {
      const w = sandWorld(seed);
      const bed = w.homes.sand.bed;
      const days = Array.from({ length: 30 }, (_, d) => roseOf(w, d));
      const at = days.filter((p) => p !== null);
      const bad = at.filter(([x, y]) => !openSand(w, x, y) || Math.hypot(x - bed[0], y - bed[1]) < ROSE.fromBed);
      expect(
        {
          bad,
          some: at.length > 10 && at.length < 30,
          apart: new Set(at.map((p) => p.join())).size > 8,
          places: rosePlaces(w).length > 50,
        },
        `Seed ${seed}`,
      ).toEqual({ bad: [], some: true, apart: true, places: true });
    },
  );

  it('Sandrose funkelt beim Finden (nicht bei reduzierter Bewegung)', () => {
    const w = sandWorld(1);
    const day = Array.from({ length: 10 }, (_, d) => d).find((d) => roseOf(w, d))!;
    const [x, y] = roseOf(w, day)!;
    const s = { ...stand(w, x, y), day };
    expect(roseBodies({ ...stand(w, x, y - 2), day }, w, { ...AT, now: 4000 }).length).toBe(1); // daneben: nur die Rose
    roseBodies(s, w, { ...AT, now: 5000 }); // gefunden
    expect(roseBodies(s, w, { ...AT, now: 5400 }).length).toBeGreaterThan(1);
    expect(roseBodies(s, w, { ...AT, now: 5400, reduced: true }).length).toBe(1);
    expect(kleinesBodies(s, w, { ...AT, now: 5000 + ROSE.sparkle + 10, reduced: true }).length).toBe(1);
  });
});

describe('Farben (#336 R2)', () => {
  it('kein Gold (Gold nur für Aktion)', () => {
    const all = [
      ...C.riffel,
      ...C.tonpfanne,
      C.tonRiss,
      ...C.kies,
      ...C.akazieStamm,
      ...C.akazieKrone,
      ...C.saeule,
      ...C.saeuleBand,
      ...C.glyphe,
      ...C.saeulenkaktus,
      ...C.gras,
      ...C.rundstein,
      ...C.steppenlaeufer,
      ...C.sandrose,
      ...C.funkeln,
    ];
    const gold = Object.values(GOLD).map((g) => g.toLowerCase());
    expect(all.filter((c) => gold.includes(c.toLowerCase()))).toEqual([]);
  });
});
