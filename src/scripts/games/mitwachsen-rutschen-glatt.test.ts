// Rutschen glatt (#352 F4, Rückmeldung des Vaters vom 31.12.2026: „Die Rutschen haben manchmal Zacken. Vermutlich wegen
// der Voxel. Das muss glatter werden.“): Jede Rutsche (jede `RideId` mit `slide` aus data/games/mitwachsen-rides.ts,
// eine neue ist von selbst dabei) fährt Bild für Bild mit der echten Fahr-Engine und der glatten Uhr (`pictureFrames` aus
// test-bogen-guard.ts, 60 Bilder je s, späte Takte), gelesen, wie die Spielseite den Körper mit der Figur zeichnet (die
// Ansichten aller Pakete): Höhe und Kurs ändern sich je Bild höchstens um `MAX_STEP` und `MAX_TURN`, ihr Schritt von Bild
// zu Bild höchstens um `MAX_JERK` und `MAX_TURN_JERK` (keine Stufe, kein Ruck), die Höhe sinkt nur, und Anfang und Ende
// liegen, wo sie vor #352 lagen (oben auf dem Startfeld, unten auf dem Landeplatz). Gegenprobe: Die alte Höhe der
// Rutschen über Stufen (`heightUnder`, Stufe für Stufe) reißt dieselben Grenzen.
// Spezifikation: docs/specs/mitwachsen.md („Fahren auf dem Bogen“, Glatte Rutschen)
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bendFor } from '../../lib/games/bend';
import { heightUnder, poseOnBend } from '../../lib/games/bend-pose';
import { slopeSteps, stairSlope } from '../../lib/games/slide-slope';
import { RIDES, type RideId } from '../../data/games/mitwachsen-rides';
import { tryLive } from '../../data/games/mitwachsen-live';
import type { Ride } from './mitwachsen-pack-types';
import { stairSlopeOf, stairZ } from './mitwachsen-ride-slide';
import { ownSeat, seatOf, type RideAt } from './mitwachsen-ride-view';
import type { RideRoute } from './mitwachsen-rider';
import type { State } from './mitwachsen-state';
import type { World } from './mitwachsen-world';
import { STATE, pictureFrames, vehicle, worldFor } from './test-bogen-guard';
import {
  BAHN_PACK,
  GRUBE_PACK,
  LAVA_PACK,
  PACKS,
  PILZE_PACK,
  SAND_PACK,
  WALD_PACK,
  WASSER_PACK,
  WOLKEN_PACK,
} from './test-worlds';
import { initialState } from './mitwachsen-state';
import type { Box } from './mitwachsen-view';
import { hutrutscheBoxes, troughOf as hutTrough } from './worlds/pilze/mitwachsen-hutrutsche-look';
import { muschelBoxes, troughOf as muschelTrough } from './worlds/wasser/mitwachsen-wasser-rutsche-look';
import { duenenBoxes, troughOf as duenenTrough } from './worlds/sand/mitwachsen-sand-rutsche-look';
import { rinneOf } from './worlds/eis/mitwachsen-tube-look';
import { slideRinne } from './worlds/wolken/mitwachsen-spielorte-look';
import { obsidianRinne } from './worlds/lava/mitwachsen-lava-spielorte-look';

beforeAll(() => (tryLive('sand'), tryLive('wasser'), tryLive('pilze')));
afterAll(() => (tryLive('sand', false), tryLive('wasser', false), tryLive('pilze', false)));

/** Jede Rutsche: jede `RideId`, die nur bergab fährt */
const SLIDES: readonly RideId[] = RIDES.filter((r) => r.slide).map((r) => r.id);
/** Die Rutschen über Stufen des Geländes: Ihre Höhe kommt aus `stairSlope` (vorher `heightUnder`) */
const STAIRS: readonly RideId[] = ['rodel', 'rutsche', 'obsidian'];
/** Welten: Stichprobe und Regressions-Seeds */
const SEEDS = [1, 7, 42];

/**
 * So weit (Blöcke) sinkt die Höhe von einem Bild (1/60 s) zum nächsten höchstens; so weit ändert sich dieser Schritt
 * von Bild zu Bild höchstens (zweite Differenz). Gemessen nach #352 F4 (Seeds 1, 7, 42) höchstens 0,100 und 0,0088 beim
 * Rodelreifen (er fährt am schnellsten, 6 Felder je s), 0,056 und 0,0043 bei der Baumrutsche (unverändert seit #168),
 * bei den übrigen höchstens 0,038 und 0,0037; vorher sprang die Höhe über Stufen Bild für Bild um bis zu 0,39 Blöcke,
 * der Schritt um bis zu 0,24 (gemessen im Spiel, #352)
 */
const MAX_STEP = 0.12;
const MAX_JERK = 0.01;
/**
 * So weit (Bogenmaß) dreht sich der Kurs je Bild höchstens, und so weit ändert sich diese Drehung von Bild zu Bild
 * (gemessen höchstens 0,030 und 0,025 beim Rodelreifen; der Bogen ist seit #175 D5 glatt, hier nur mitgeprüft)
 */
const MAX_TURN = 0.04;
const MAX_TURN_JERK = 0.03;
/** So genau liegen Anfang und Ende auf ihrer alten Höhe */
const EXACT = 1e-6;

const VIEWS = [
  ...PACKS,
  BAHN_PACK,
  GRUBE_PACK,
  WOLKEN_PACK,
  LAVA_PACK,
  WALD_PACK,
  SAND_PACK,
  WASSER_PACK,
  PILZE_PACK,
].flatMap((p) => (p.view ? [p.view] : []));
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: true };

/** Der Körper mit der Figur bei Fortschritt `p` der Rutsche `id`: Lage, Höhe und Kurs, wie die Spielseite ihn zeichnet */
function seatAt(w: World, base: State, id: RideId, r: RideRoute, p: number) {
  const ride: Ride = {
    id,
    phase: 'seated',
    at: 0,
    pos: p,
    speed: 1,
    to: 'out',
    feast: false,
    jingleAt: 0,
    greeted: [],
  };
  const [x, y] = r.path[Math.round(Math.min(r.path.length - 1, p))]!;
  const s: State = { ...base, player: { x, y, dir: 's' }, ride };
  return seatOf(
    ownSeat(
      VIEWS.flatMap((view) => view.bodies?.(s, w, AT) ?? []),
      id,
    ),
  );
}

type Run = { id: RideId; r: RideRoute; z: number[]; yaw: number[]; frames: number[]; w: World };
const runs = new Map<string, Run | null>();
/** Eine Fahrt der Rutsche `id` in der Welt des Seeds `seed`, Bild für Bild (je Welt einmal); null ohne Rutsche */
function runOf(seed: number, id: RideId): Run | null {
  const k = `${seed}:${id}`;
  if (!runs.has(k)) {
    const w = worldFor(seed);
    const v = vehicle(id);
    const r = v.route(w, STATE);
    if (!r) runs.set(k, null);
    else {
      const base: State = { ...initialState(w, STATE), sleeping: false };
      const frames = pictureFrames(v, r, 'out', w);
      const seats = frames.map((p) => seatAt(w, base, id, r, p));
      runs.set(k, {
        id,
        r,
        w,
        frames,
        z: seats.map((b) => b?.z ?? NaN),
        yaw: seats.map((b) => b?.yaw ?? NaN),
      });
    }
  }
  return runs.get(k)!;
}

describe('Rutschen glatt (#352 F4)', () => {
  it('jede Rutsche ist dabei', () => {
    expect([...SLIDES].sort()).toEqual(
      ['baumrutsche', 'duenenrutsche', 'hutrutsche', 'muschelrutsche', 'obsidian', 'rodel', 'rutsche'].sort(),
    );
  });

  describe.each(SEEDS)('Seed %i', (seed) => {
    it.each(SLIDES.map((id) => [id]))('%s: Höhe und Kurs Bild für Bild ohne Sprung und ohne Ruck', (id) => {
      const run = runOf(seed, id);
      if (seed === 1) expect(run, `${id}: keine Strecke`).not.toBeNull();
      if (!run) return;
      expect(run.frames.length, `${id}: fährt nicht`).toBeGreaterThan(30);
      expect(run.z.every(Number.isFinite), `${id}: kein Körper mit der Figur`).toBe(true);
      const z = slopeSteps(run.z);
      expect(z.step, `${id}: Stufe in der Höhe`).toBeLessThanOrEqual(MAX_STEP);
      expect(z.jerk, `${id}: Ruck in der Höhe`).toBeLessThanOrEqual(MAX_JERK);
      expect(
        run.z.every((v, i) => i === 0 || v <= run.z[i - 1]! + 1e-9),
        `${id}: bergauf`,
      ).toBe(true);
      const yaw = run.yaw.filter(Number.isFinite);
      expect(yaw.length, `${id}: ohne Kurs`).toBe(run.yaw.length);
      const turn = slopeSteps(yaw, true);
      expect(turn.step, `${id}: Sprung im Kurs`).toBeLessThanOrEqual(MAX_TURN);
      expect(turn.jerk, `${id}: Ruck im Kurs`).toBeLessThanOrEqual(MAX_TURN_JERK);
    });

    it.each(STAIRS.map((id) => [id]))('%s: oben auf dem Startfeld, unten auf dem Landeplatz wie vorher', (id) => {
      const run = runOf(seed, id);
      if (!run) return;
      const { r, w } = run;
      const h = (x: number, y: number) => w.cell(x, y).h;
      const last = r.path.length - 1;
      const b = bendFor(r)!;
      for (const p of [0, last]) {
        const q = poseOnBend(b, p);
        expect(Math.abs(stairZ(r, w, p) - heightUnder(h, q.x, q.y)), `${id} bei ${p}`).toBeLessThanOrEqual(EXACT);
      }
      expect(stairZ(r, w, 0)).toBe(h(...r.path[0]!));
      expect(stairZ(r, w, last)).toBe(h(...r.path[last]!));
    });

    it.each(STAIRS.map((id) => [id]))('%s: Gegenprobe, die alte Höhe Stufe für Stufe reißt die Grenzen', (id) => {
      const run = runOf(seed, id);
      if (!run) return;
      const { r, w, frames } = run;
      const b = bendFor(r)!;
      const old = frames.map((p) => {
        const q = poseOnBend(b, p);
        return heightUnder((x, y) => w.cell(x, y).h, q.x, q.y);
      });
      const s = slopeSteps(old);
      expect(s.step > MAX_STEP || s.jerk > MAX_JERK).toBe(true);
    });
  });
});

/** Die Bahnen der Rutschen mit Keil darunter (`keilBoxes`): je Feld der Bahn (als "x,y") ihre Stücke */
const WEDGED: readonly (readonly [string, (w: World) => Map<string, Box[]>])[] = [
  ['hutrutsche', hutTrough],
  ['muschelrutsche', muschelTrough],
  ['duenenrutsche', duenenTrough],
  ['rodel', rinneOf],
  ['rutsche', slideRinne],
  ['obsidian', obsidianRinne],
];
/**
 * So viele Stücke des Keils liegen höchstens über einem Feld: eins je Mal, das der Streifen es quert (an seinen Kanten
 * geschnitten; gemessen bei allen Rutschen und Seeds genau eins). Bis zur Rückschau lag er in Stücken von einem Achtel
 * Feld (bis zu 36 je Feld, die Seite ein Kamm aus Streifen)
 */
const MAX_KEIL = 2;
/** So viele Stücke des Keils zeichnet ein Feld der Bahn höchstens (seins und die über Nachbarn, auf die sie reicht) */
const MAX_KEIL_OWN = 8;

describe('Keil unter den Rutschen (#352 F4, Rückschau)', () => {
  describe.each(SEEDS)('Seed %i', (seed) => {
    it.each(WEDGED.map(([id, of]) => [id, of] as const))(
      '%s: jedes Stück unten eben genau auf dem Boden seines Felds, über jedem Feld höchstens zwei',
      (id, of) => {
        const w = worldFor(seed);
        const bad: string[] = [];
        let pieces = 0;
        const over = new Map<string, number>();
        for (const [k, boxes] of of(w)) {
          const wedge = boxes.filter((b) => b[10]?.base !== undefined);
          pieces += wedge.length;
          if (wedge.length > MAX_KEIL_OWN) bad.push(`${k}: zeichnet ${wedge.length} Stücke`);
          for (const [bx, by, bz, , , , , , , , band] of wedge) {
            const { pts, base } = band!;
            let [sx, sy, top, n] = [0, 0, -Infinity, 0];
            for (let i = 0; i + 2 < pts.length; i += 3) {
              [sx, sy, n] = [sx + pts[i]!, sy + pts[i + 1]!, n + 1];
              top = Math.max(top, pts[i + 2]!);
              if (pts[i + 2]! < base! - 1e-9) bad.push(`${k}: oben unter dem Boden`);
            }
            const [fx, fy] = [Math.floor(bx + sx / n), Math.floor(by + sy / n)];
            over.set(`${fx},${fy}`, (over.get(`${fx},${fy}`) ?? 0) + 1);
            const floor = w.cell(fx, fy).h;
            if (Math.abs(bz + base! - floor) > 1e-3) bad.push(`${k}: Unterkante ${bz + base!} statt ${floor}`);
            if (top <= base!) bad.push(`${k}: ohne Höhe`);
          }
        }
        for (const [f, count] of over) if (count > MAX_KEIL) bad.push(`über ${f}: ${count} Stücke`);
        expect(bad, id).toEqual([]);
        if (seed === 1) expect(pieces, `${id}: ohne Keil`).toBeGreaterThan(0);
      },
    );
  });
});

describe('Keil in 2D zuerst gezeichnet (#352 F4, Rückschau)', () => {
  it.each([
    ['hutrutsche', hutTrough, hutrutscheBoxes],
    ['muschelrutsche', muschelTrough, muschelBoxes],
    ['duenenrutsche', duenenTrough, duenenBoxes],
  ] as const)(
    '%s: je Feld der Keil vor Platten und Rändern (sonst malte seine Oberseite Löcher in die Rinne)',
    (id, of, boxes) => {
      const w = worldFor(1);
      let checked = 0;
      for (const k of of(w).keys()) {
        const [x, y] = k.split(',').map(Number) as [number, number];
        const list = boxes(w, w.cell(x, y), x, y) ?? [];
        const keil = list.map((b) => b[10]?.base !== undefined);
        const last = keil.lastIndexOf(true);
        if (last < 0) continue;
        checked++;
        expect(keil.slice(0, last + 1).every(Boolean), `${id} ${k}`).toBe(true);
      }
      expect(checked, `${id}: kein Feld mit Keil`).toBeGreaterThan(0);
    },
  );
});

describe('Glatte Bahn über Stufen je Welt (#352 F4, Rückschau)', () => {
  it.each(STAIRS.map((id) => [id]))('%s: dieselbe Strecke in einer anderen Welt liest deren Höhen', (id) => {
    const [a, b] = [worldFor(1), worldFor(7)];
    const r = vehicle(id).route(a, STATE);
    expect(r).toBeDefined();
    const curve = bendFor(r!)!.curve;
    const fresh = (w: World) => stairSlope(curve, (x, y) => w.cell(x, y).h);
    // erst in der einen Welt, dann in der anderen: jede mit ihren eigenen Höhen, nicht mit dem Gemerkten der ersten
    for (const w of [a, b, a]) {
      const got = stairSlopeOf(r!, w)!;
      const want = fresh(w);
      for (let s = 0; s <= curve.length; s += 0.25) expect(got.at(s)).toBeCloseTo(want.at(s), 9);
    }
    const differs = Array.from({ length: Math.floor(curve.length * 4) }, (_, i) => i / 4).some(
      (s) => Math.abs(fresh(a).at(s) - fresh(b).at(s)) > 1e-6,
    );
    expect(differs, `${id}: beide Welten gleich hoch, die Probe prüfte nichts`).toBe(true);
  });
});
