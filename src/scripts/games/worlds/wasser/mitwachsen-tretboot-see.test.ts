// Das Tretboot „Plitsch“, Teil 2 (#336 R3b): Pelikan-Boot (Kopf, Flügel, Schaufelrad, Gold nur bis zur ersten Fahrt,
// der Pelikan duckt sich unter dem Bogen und streift dort nichts), Seerosenfeld (alle im Gebiet, erreichbar, gehen beim
// Hindurchfahren auf, bleiben bis zum Abend offen, am Morgen wieder Knospen), Klippe (einmal je Ankunft tropft es und
// Fische springen am Bug, still), Seekühe und Delfine aus der Nähe (Gruß einmal je Ankunft), Töne (nur „Plitsch“ beim Ein-
// und Aussteigen). Glitzi auf dem Kopf des Pelikans prüft mitwachsen-tretboot-glitzi.test.ts im Kern (zwei Pakete).
// Ganze Welten: Seeds 1–20 im tiefen Lauf (alle vier Lagen des Tors), sonst 1, 2, 3, 16; dazu 209.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { ARCH, WASSER } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import {
  LEAF_R,
  SEEROSE_COLORS,
  TRET_COLORS,
  TRET_DRAFT,
  TRET_SPARE,
  leafParts,
  seeroseParts,
  tretFigure,
  tretHead,
  tretParts,
  type TretPose,
} from '../../../../data/games/worlds/wasser/mitwachsen-tretboot-model';
import type { Part } from '../../../../lib/games/front';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt } from '../../mitwachsen-ride-view';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { WATER_TOP, type World } from '../../mitwachsen-world';
import { FAHRT_PACK, WASSER_PACK, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { HALF, aboard, fits, paddleOf, tretGebiet, underBoat, type Paddle } from './mitwachsen-tretboot';
import { DUCK, HALF_DUCK, PLITSCH, TRET_ID, poseAt, tretBodies, tretScore } from './mitwachsen-tretboot-look';
import {
  CLIFF_LEAVE,
  CLIFF_NEAR,
  COW_NEAR,
  DOLPHIN_NEAR,
  ROSE_REACH,
  bloomOf,
  cliffOf,
  dawnRoses,
  openness,
  rosesIn,
} from './mitwachsen-tretboot-see';
import { CLIFF_MS, cliffBodies, roseBodies } from './mitwachsen-tretboot-see-look';
import { forgetGreet, greetOf, swimmersIn } from './mitwachsen-wasser-schwimmer';
import { ARCH_DECK, ARCH_RISER } from './mitwachsen-wasser-look';
import { pack } from '.';

const view = pack.view!;

beforeAll(() => tryLive('wasser'));
afterAll(() => tryLive('wasser', false));

const SEEDS = [...new Set([...seedsFor(seedRange(1, 20), [1, 2, 3, 16]), 209])];
const RULES = [pack, FAHRT_PACK];
const TICK: Cmd = { type: 'tick' };
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const wasserWorld = (seed: number) => worldOf(seed, [WASSER_PACK]);
const red = (col: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)) as [number, number, number];
  return r - Math.max(g, b) >= 90;
};
/** Abstände der vier Ecken eines Teils von der Mitte des Boots (waagrecht) */
const corners = (q: Part) => [q[0], q[0] + q[3]].flatMap((f) => [q[1], q[1] + q[4]].map((r) => Math.hypot(f, r)));
const cellsOf = (w: World) => [...tretGebiet(w)!.cells].map((k) => k.split(',').map(Number) as [number, number]);

function run(s: State, w: World, cmds: readonly Cmd[]): { s: State; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, RULES);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}

/** Wach mitten am Tag, das Kind im Boot, das Boot mit der Mitte bei (x, y), still */
function afloat(w: World, x: number, y: number, more: Partial<Paddle> = {}): State {
  const g = tretGebiet(w)!;
  const plank = g.planks[0]!;
  const s0: State = {
    ...initialState(w),
    sleeping: false,
    wokeAt: -1000,
    tick: 5000,
    animals: [],
    followers: [],
    player: { x: plank[0], y: plank[1], dir: 'n' },
  };
  const p: Paddle = {
    x,
    y,
    yaw: 0,
    v: 0,
    was: [x, y, 0],
    before: [x, y, 0],
    at: s0.tick,
    mode: 'steer',
    rider: true,
    ...more,
  };
  return { ...s0, packs: { ...s0.packs, wasser: { tretboot: p, tretbootOffen: true } } };
}
/** Das Boot an eine neue Stelle setzen (das Kind bleibt darin) */
const moved = (s: State, x: number, y: number): State => {
  const p = paddleOf(s)!;
  return { ...s, packs: { ...s.packs, wasser: { ...(s.packs.wasser as object), tretboot: { ...p, x, y } } } };
};
/** Mitten in Feldern des Gebiets, in die das Boot ganz passt */
const fitting = (w: World) => cellsOf(w).filter(([x, y]) => fits(tretGebiet(w)!, x, y));

// ── Pelikan-Boot ─────────────────────────────────────────────────────────────────────────────────────────────────────

describe('Tretboot R3b: das Pelikan-Boot', () => {
  it('Pelikankopf, Flügel, Schaufelrad in Meertürkis, Creme und den Farben des Pelikans; kein Rot; Gold nur bis zur ersten Fahrt', () => {
    const colors = JSON.stringify({ TRET_COLORS, SEEROSE_COLORS }).match(/#[0-9a-f]{6}/gi) ?? [];
    expect(colors.filter(red)).toEqual([]);
    const lower = colors.map((c) => c.toLowerCase());
    for (const gold of [ACTION_GOLD, GOLD.side, GOLD.top]) expect(lower).not.toContain(gold.toLowerCase());
    const used = (parts: readonly Part[]) => new Set(parts.map((p) => p[6]));
    for (const pose of ['up', 'half', 'duck'] as const) {
      const head = used(tretHead(pose));
      expect(head.has(TRET_COLORS.white[0])).toBe(true); // weißer Kopf
      expect(head.has(TRET_COLORS.pouch[0])).toBe(true); // Tasche in Pfirsich
      expect(head.has(TRET_COLORS.eye)).toBe(true); // Augen
      expect(
        tretHead(pose)
          .filter((p) => p[6] === TRET_COLORS.eye)
          .map((p) => p[8]),
      ).toEqual(['l', 'r']);
    }
    const boat = used(tretParts({}));
    expect(boat.has(TRET_COLORS.wing[0])).toBe(true);
    expect(boat.has(TRET_COLORS.paddle[0])).toBe(true);
    expect(boat.has(GOLD.side)).toBe(false);
    expect(used(tretParts({ gold: true })).has(GOLD.side)).toBe(true);
    // das Schaufelrad hat zwei Stellungen, sonst gleich
    expect(tretParts({ wheel: 1 })).not.toEqual(tretParts({ wheel: 0 }));
    expect(tretParts({ wheel: 1 }).length).toBe(tretParts({ wheel: 0 }).length);
  });

  it('der Kopf schaut vorn heraus (Bug), das Rad liegt hinten; Glitzi sitzt oben auf dem Kopf, quer, nie im Kind', () => {
    const figure = tretFigure();
    for (const pose of ['up', 'half', 'duck'] as const) {
      const head = tretHead(pose);
      expect(Math.max(...head.map((p) => p[0] + p[3]))).toBeGreaterThan(0.46); // der Schnabel über dem Bug
      const top = Math.max(...head.map((p) => p[2] + p[5]));
      const spare = TRET_SPARE[pose];
      expect(spare.z).toBeCloseTo(top, 5); // auf dem Kopf
      expect(spare.turn).toBe(1);
      // quer gedreht ist Glitzi (Länge 1,44, Breite 0,62, Höhe 0,91 im eigenen Maß): vorn ±0,31, quer ±0,72
      const k = spare.scale;
      const box = [spare.f - 0.31 * k, spare.f + 0.31 * k, -0.72 * k, 0.72 * k, spare.z, spare.z + 0.91 * k];
      const hit = figure.filter(
        (q) =>
          q[0] < box[1]! &&
          q[0] + q[3] > box[0]! &&
          q[1] < box[3]! &&
          q[1] + q[4] > box[2]! &&
          q[2] < box[5]! &&
          q[2] + q[5] > box[4]!,
      );
      expect(hit, pose).toEqual([]);
    }
    // der Pelikan steckt in keiner Haltung im Kind
    const overlap = (a: Part, b: Part) =>
      a[0] < b[0] + b[3] &&
      b[0] < a[0] + a[3] &&
      a[1] < b[1] + b[4] &&
      b[1] < a[1] + a[4] &&
      a[2] < b[2] + b[5] &&
      b[2] < a[2] + a[5];
    for (const pose of ['up', 'half', 'duck'] as const)
      expect(
        tretHead(pose).filter((h) => figure.some((q) => overlap(h, q))),
        pose,
      ).toEqual([]);
    expect(Math.min(...tretParts({}).map((p) => p[0]))).toBeLessThan(-0.46); // das Rad hinten
  });

  it('unter dem Bogen geduckt: Kopf und Schnabel streifen nie die Stufen an seinen Enden und bleiben unter der Platte', () => {
    const above = WASSER.floor + 0.08 - (WATER_TOP - TRET_DRAFT); // ab hier (über dem Kiel) steht die Stufe
    const head = tretHead('duck');
    const high = head.filter((q) => q[2] + q[5] > above);
    expect(Math.max(0, ...high.flatMap(corners))).toBeLessThanOrEqual(HALF - ARCH_RISER);
    // Glitzi geduckt (quer): Länge 0,62, Breite 1,4 und Höhe 0,91 im eigenen Maß
    const g = TRET_SPARE.duck;
    const [hf, hr] = [0.31 * g.scale, 0.72 * g.scale];
    expect(Math.hypot(g.f + hf, hr)).toBeLessThanOrEqual(HALF - ARCH_RISER);
    const underside = WASSER.floor + 1 - ARCH_DECK - (WATER_TOP - TRET_DRAFT);
    const rock = 0.012 + 0.006 + 0.025; // Auf und Ab und Schaukeln (mitwachsen-tretboot-look.ts)
    expect(g.z + 0.91 * g.scale + rock).toBeLessThanOrEqual(underside - 0.05);
    expect(Math.max(...head.map((q) => q[2] + q[5])) + rock).toBeLessThanOrEqual(underside - 0.05);
  });

  it('aufrecht und halb reicht der Kopf samt Schnabel nie bis an den Bogen (er duckt sich vorher)', () => {
    const reach = (pose: TretPose) => {
      const g = TRET_SPARE[pose];
      return Math.max(...tretHead(pose).flatMap(corners), Math.hypot(g.f + 0.31 * g.scale, 0.72 * g.scale));
    };
    expect(reach('up')).toBeLessThan(HALF_DUCK);
    expect(reach('half')).toBeLessThan(DUCK);
  });

  it.each(SEEDS)(
    'Seed %i: unter dem Bogen ist der Pelikan geduckt, weit weg aufrecht; der Körper zeigt die Haltung',
    (seed) => {
      const w = wasserWorld(seed);
      const g = tretGebiet(w)!;
      const arch = cellsOf(w).filter(([x, y]) => ((w.cell(x, y).note ?? 0) & ARCH) !== 0);
      expect(arch).toHaveLength(4);
      for (const [x, y] of arch) expect(poseAt(w, g, x, y)).toBe('duck');
      const far = fitting(w).filter(([x, y]) => arch.every(([ax, ay]) => Math.hypot(ax - x, ay - y) > 4));
      expect(far.length).toBeGreaterThan(100);
      for (const [x, y] of far) expect(poseAt(w, g, x, y)).toBe('up');
      const [ax, ay] = arch[0]!;
      const s = afloat(w, ax, ay);
      const boat = tretBodies(s, w, AT).find((b) => b.id === TRET_ID)!;
      expect(boat.key).toContain('duck');
      expect(boat.parts).toEqual(tretParts({ rider: true, pose: 'duck' }));
    },
  );

  it('das Schaufelrad dreht sich nur, solange das Boot fährt, und steht bei reduzierter Bewegung', () => {
    const w = wasserWorld(1);
    const [x, y] = fitting(w).find(([cx, cy]) => poseAt(w, tretGebiet(w)!, cx, cy) === 'up')!;
    const keys = (s: State, reduced = false) =>
      new Set(
        Array.from(
          { length: 40 },
          (_, i) => tretBodies(s, w, { ...AT, now: i * 37, reduced }).find((b) => b.id === TRET_ID)!.key,
        ),
      );
    expect(keys(afloat(w, x, y)).size).toBe(1);
    expect(keys(afloat(w, x, y, { v: 0.5 })).size).toBe(2);
    expect(keys(afloat(w, x, y, { v: 0.5 }), true).size).toBe(1);
  });
});

// ── Seerosen ─────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('Tretboot R3b: das Seerosenfeld', () => {
  it.each(SEEDS)(
    'Seed %i: zehn Seerosen und acht Blätter im Gebiet, nicht übereinander, jede Knospe mit dem Boot erreichbar',
    (seed) => {
      const w = wasserWorld(seed);
      const g = tretGebiet(w)!;
      const roses = rosesIn(w);
      expect(roses.filter((r) => !r.leaf)).toHaveLength(10);
      expect(roses.filter((r) => r.leaf)).toHaveLength(8);
      const at = fitting(w);
      for (const r of roses) {
        // das ganze Blatt liegt über Feldern des Gebiets (freies Wasser, westlich der Bojen, fern der Schwimmer)
        for (const [dx, dy] of [
          [-LEAF_R, -LEAF_R],
          [LEAF_R, LEAF_R],
          [-LEAF_R, LEAF_R],
          [LEAF_R, -LEAF_R],
        ] as const)
          expect(g.cells.has(key([Math.floor(r.x + dx + 0.5), Math.floor(r.y + dy + 0.5)])), `Seerose ${r.i}`).toBe(
            true,
          );
        for (const o of roses) if (o !== r) expect(Math.hypot(o.x - r.x, o.y - r.y)).toBeGreaterThan(2 * LEAF_R);
        if (!r.leaf)
          expect(
            at.some(([x, y]) => Math.hypot(x - r.x, y - r.y) <= ROSE_REACH),
            `Seerose ${r.i} erreichbar`,
          ).toBe(true);
      }
    },
  );

  it('hindurchfahren: die Knospe geht auf, bleibt offen, nicht ohne Kind, still; am Abend zu, am Morgen wieder Knospe', () => {
    const w = wasserWorld(1);
    const rose = rosesIn(w).find((r) => !r.leaf)!;
    const [x, y] = fitting(w).sort(
      (a, b) => Math.hypot(a[0] - rose.x, a[1] - rose.y) - Math.hypot(b[0] - rose.x, b[1] - rose.y),
    )[0]!;
    let s = afloat(w, x, y);
    expect(bloomOf(s.packs).size).toBe(0);
    const r = run(s, w, [TICK]);
    s = r.s;
    expect(bloomOf(s.packs).get(rose.i)).toBe(s.tick);
    expect(r.events.filter((e) => e.type === 'wasserort')).toEqual([]);
    // fährt weiter: bleibt offen, auch nach vielen Takten; aufgegangen in gut einer halben Sekunde
    s = run(
      moved(s, x + 0.0001, y),
      w,
      Array.from({ length: 50 }, () => TICK),
    ).s;
    expect(bloomOf(s.packs).has(rose.i)).toBe(true);
    const opened = bloomOf(s.packs).get(rose.i)!;
    expect(openness(opened, opened + 3)).toBeGreaterThan(0);
    expect(openness(opened, opened + 3)).toBeLessThan(1);
    expect(openness(opened, opened + 10)).toBe(1);
    expect(openness(opened + 100, opened)).toBe(1); // nach dem Laden: offen
    expect(openness(undefined, 5)).toBe(0);
    // im Bild: offen
    const body = roseBodies({ ...s, player: { ...s.player, x, y } }, w, { ...AT, now: 0 }).find(
      (b) => b.id === `wasser:seerose:${rose.i}`,
    )!;
    expect(body.key).toBe('wasser:seerose2');
    expect(body.parts).toEqual(seeroseParts(2));
    // leer (das Boot gleitet allein zurück): nichts geht auf
    const empty = afloat(w, x, y, { mode: 'back', path: [[x, y]], i: 0 });
    delete (empty.packs.wasser as { tretboot: Paddle }).tretboot.rider;
    expect(bloomOf(run(empty, w, [TICK]).s.packs).size).toBe(0);
    // am Abend gehen sie zu (auch ohne Boot), am Morgen eines neuen Spieltags sind sie Knospen
    const late = run({ ...s, late: true }, w, [TICK]).s;
    expect(bloomOf(late.packs).size).toBe(0);
    expect(bloomOf(dawnRoses(s.packs)).size).toBe(0);
    expect(dawnRoses({ wasser: { x: 1 } })).toEqual({ wasser: { x: 1 } });
    expect(bloomOf(pack.dawn!(s.packs)).size).toBe(0);
    // am Abend geht keine mehr auf
    const evening = run({ ...afloat(w, x, y), late: true }, w, [TICK]).s;
    expect(bloomOf(evening.packs).size).toBe(0);
  });

  it('im Bild: Knospe, halb offen, offen; Blätter ohne Blüte; flach, ohne Schatten; bei reduzierter Bewegung gleich offen', () => {
    const w = wasserWorld(1);
    const rose = rosesIn(w).find((r) => !r.leaf)!;
    const s0 = {
      ...afloat(w, rose.x, rose.y),
      player: { x: Math.round(rose.x), y: Math.round(rose.y), dir: 'n' as const },
    };
    const opened = (tick: number): State => ({
      ...s0,
      packs: { ...s0.packs, wasser: { ...(s0.packs.wasser as object), seerosen: [[rose.i, tick]] } },
    });
    const keyOf = (s: State, at: RideAt) => roseBodies(s, w, at).find((b) => b.id === `wasser:seerose:${rose.i}`)!.key;
    expect(keyOf(s0, AT)).toBe('wasser:seerose0');
    expect(keyOf(opened(s0.tick - 1), AT)).toBe('wasser:seerose1');
    expect(keyOf(opened(s0.tick - 5), AT)).toBe('wasser:seerose2');
    expect(keyOf(opened(s0.tick - 1), { ...AT, reduced: true })).toBe('wasser:seerose2');
    const all = roseBodies(s0, w, AT);
    expect(all).toHaveLength(18);
    expect(all.every((b) => b.shadowless && b.foot === 0 && b.z > WATER_TOP + 0.02 && b.z < WATER_TOP + 0.04)).toBe(
      true,
    );
    expect(all.filter((b) => b.key === 'wasser:blatt').every((b) => b.parts.length === leafParts().length)).toBe(true);
    // weit weg nichts
    expect(roseBodies({ ...s0, player: { ...s0.player, x: s0.player.x + 200 } }, w, AT)).toEqual([]);
    // die Stufen sind verschieden, die Blüte öffnet sich nach außen
    const width = (b: 0 | 1 | 2) => Math.max(...seeroseParts(b).slice(leafParts().length).flatMap(corners));
    expect(width(0)).toBeLessThan(width(1));
    expect(width(1)).toBeLessThan(width(2));
  });
});

// ── Klippe, Seekühe, Delfine ─────────────────────────────────────────────────────────────────────────────────────────

describe('Tretboot R3b: Klippe, Seekühe und Delfine aus der Nähe', () => {
  it.each(SEEDS)(
    'Seed %i: an die Klippe kommt das Boot ganz nah; dort tropft es und Fische springen, einmal je Ankunft',
    (seed) => {
      const w = wasserWorld(seed);
      const g = tretGebiet(w)!;
      const cliff = cliffOf(w, g);
      expect(cliff.length).toBeGreaterThan(5);
      const at = fitting(w);
      const near = at.find(([x, y]) => cliff.some((c) => Math.hypot(c.x - x, c.y - y) <= CLIFF_NEAR - 0.3))!;
      expect(near, 'eine Stelle an der Klippe').toBeDefined();
      const far = at.find(([x, y]) => cliff.every((c) => Math.hypot(c.x - x, c.y - y) > CLIFF_LEAVE + 0.5))!;
      let s = afloat(w, ...near);
      const r = run(s, w, [TICK]);
      s = r.s;
      const k = paddleOf(s)!.klippe!;
      expect(k.at).toBe(s.tick);
      expect(r.events.filter((e) => e.type === 'wasserort')).toEqual([]); // still
      // bleibt es dort, kommt nichts Neues
      s = run(
        s,
        w,
        Array.from({ length: 30 }, () => TICK),
      ).s;
      expect(paddleOf(s)!.klippe!.at).toBe(k.at);
      // weg und wieder hin: eine neue Ankunft
      s = run(moved(s, ...far), w, [TICK]).s;
      expect(paddleOf(s)!.near ?? []).not.toContain('klippe');
      s = run(moved(s, ...near), w, [TICK]).s;
      expect(paddleOf(s)!.klippe!.at).toBe(s.tick);
    },
  );

  it('an der Klippe im Bild: drei Tropfen fallen vom Fels, drei Fische springen über den Bug, dann ist es vorbei', () => {
    const w = wasserWorld(1);
    const g = tretGebiet(w)!;
    const c = cliffOf(w, g)[0]!;
    const k = { at: 100, x: c.x, y: c.y, yaw: 0, rock: c.rock };
    const seen = new Set<string>();
    let fishTop = 0;
    for (let ms = 0; ms <= CLIFF_MS; ms += 20) {
      const bodies = cliffBodies(k, 100 + Math.floor(ms / 100), { ...AT, frac: (ms % 100) / 100 });
      for (const b of bodies) {
        seen.add(b.id.split(':').slice(0, 2).join(':'));
        if (b.id.startsWith('tretboot:fisch')) fishTop = Math.max(fishTop, b.z - WATER_TOP);
        expect(b.id.startsWith('tretboot:')).toBe(true);
      }
    }
    expect([...seen].sort()).toEqual(
      ['tretboot:fisch', 'tretboot:platsch', 'tretboot:ring', 'tretboot:spritz', 'tretboot:tropfen'].sort(),
    );
    expect(fishTop).toBeGreaterThan(0.3);
    const ids = new Set<string>();
    for (let ms = 0; ms <= CLIFF_MS; ms += 20)
      for (const b of cliffBodies(k, 100 + Math.floor(ms / 100), { ...AT, frac: (ms % 100) / 100 }))
        if (/^tretboot:(fisch|tropfen):\d$/.test(b.id)) ids.add(b.id);
    expect(ids.size).toBe(6);
    expect(cliffBodies(k, 100 + CLIFF_MS / 100 + 1, AT)).toEqual([]);
    expect(cliffBodies(k, 99, AT)).toEqual([]); // aus einem früheren Laden
    expect(cliffBodies(undefined, 100, AT)).toEqual([]);
    // still bei reduzierter Bewegung: ein Fisch mitten im Sprung, gleich zu jeder Zeit
    const a = cliffBodies(k, 110, { ...AT, reduced: true }).map((b) => [b.id, b.x, b.y, b.z]);
    const b = cliffBodies(k, 125, { ...AT, reduced: true }).map((q) => [q.id, q.x, q.y, q.z]);
    expect(a).toEqual(b);
    expect(a.filter(([id]) => String(id).startsWith('tretboot:fisch'))).toHaveLength(1);
  });

  it.each(SEEDS)('Seed %i: jede Seekuh hebt den Kopf, wenn das Boot nah kommt, einmal je Ankunft; kein Ton', (seed) => {
    const w = wasserWorld(seed);
    const at = fitting(w);
    for (const cow of swimmersIn(w).filter((sw) => sw.species === 'seekuh')) {
      forgetGreet();
      const near = at.find(([x, y]) => Math.hypot(cow.x - x, cow.y - y) <= COW_NEAR)!;
      expect(near, `Seekuh ${cow.n}`).toBeDefined();
      const far = at.find(([x, y]) => Math.hypot(cow.x - x, cow.y - y) > 6)!;
      let s = { ...afloat(w, ...far), met: ['wasser:seekuh', 'wasser:delfin'] };
      s = run(s, w, [TICK]).s;
      forgetGreet();
      const r = run(moved(s, ...near), w, [TICK]);
      s = r.s;
      expect(greetOf(cow, s.tick), `Seekuh ${cow.n}`).not.toBeNull();
      expect(r.events.filter((e) => e.type === 'wesen' || e.type === 'wasserort')).toEqual([]);
      forgetGreet();
      s = run(s, w, [TICK]).s; // noch da: kein neuer Gruß
      expect(greetOf(cow, s.tick)).toBeNull();
    }
  });

  it.each(SEEDS)(
    'Seed %i: die Delfine an der Inselspitze sieht man hinter den Bojen; kommt das Boot an die Bojen, springt einer',
    (seed) => {
      const w = wasserWorld(seed);
      const at = fitting(w);
      const tip = swimmersIn(w).filter((sw) => sw.species === 'delfin');
      const reach = tip.filter((d) => at.some(([x, y]) => Math.hypot(d.x - x, d.y - y) <= DOLPHIN_NEAR));
      expect(reach.length).toBeGreaterThanOrEqual(1);
      const d = reach[0]!;
      const near = at.find(([x, y]) => Math.hypot(d.x - x, d.y - y) <= DOLPHIN_NEAR)!;
      // hinter den Bojen: nie im Gebiet, aber nah genug, um ihn zu sehen (die Schwimmer werden bis 26 Felder gezeichnet)
      expect(tretGebiet(w)!.cells.has(key([d.x, d.y]))).toBe(false);
      forgetGreet();
      const s = run({ ...afloat(w, ...near), met: ['wasser:seekuh', 'wasser:delfin'] }, w, [TICK]).s;
      expect(greetOf(d, s.tick)).not.toBeNull();
      const bodies = view.bodies!(s, w, AT);
      expect(bodies.some((b) => b.id === `wasser:delfin:${d.n}`)).toBe(true);
    },
  );
});

// ── Töne ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('Tretboot R3b: Töne', () => {
  it('nur ein weiches „Plitsch“ beim Ein- und Aussteigen, leise, sonst still', () => {
    const ev = (n: number): PackEvent => ({ type: 'wasserort', x: 0, y: 0, ort: 'tretboot', n });
    expect(tretScore(ev(0))).toEqual(PLITSCH);
    expect(tretScore(ev(1))).toEqual(PLITSCH);
    expect(tretScore(ev(2))).toEqual([]); // Glitzi ruft still
    expect(tretScore({ type: 'wasserort', x: 0, y: 0, ort: 'leuchtturm', n: 0 })).toBeUndefined();
    expect(PLITSCH.every(([, len, , gain]) => len <= 0.2 && gain <= 0.04)).toBe(true);
    expect(view.score!(ev(0))).toEqual(PLITSCH);
  });

  it('im Spiel: Einsteigen und Aussteigen klingen, Fahren, Anstoßen und Klippe nicht', () => {
    const w = wasserWorld(1);
    const g = tretGebiet(w)!;
    const plank = g.planks[0]!;
    let s: State = {
      ...initialState(w),
      sleeping: false,
      wokeAt: -1000,
      tick: 5000,
      animals: [],
      followers: [],
      player: { x: plank[0], y: plank[1], dir: 'n' },
    };
    const under = underBoat(g.home.x, g.home.y).map(key);
    const dir = (['n', 'e', 's', 'w'] as const).find((d) => {
      const [dx, dy] = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] }[d];
      return under.includes(key([plank[0] + dx!, plank[1] + dy!]));
    })!;
    let r = run(s, w, [{ type: 'move', dir, fresh: true }]);
    expect(aboard(r.s)).toBe(true);
    const sounds = (events: readonly GameEvent[]) =>
      events.filter((e) => e.type === 'wasserort').flatMap((e) => view.score!(e) ?? []);
    expect(sounds(r.events)).toEqual(PLITSCH);
    s = r.s;
    r = run(
      s,
      w,
      Array.from({ length: 60 }, (_, i) => (i % 5 ? { type: 'tick', held: true } : { type: 'move', dir: 'n' })),
    );
    expect(sounds(r.events)).toEqual([]);
    s = r.s;
    r = run(s, w, [
      { type: 'move', dir: 'n', fresh: true, tap: true, ride: 'tretboot' as never },
      ...Array.from({ length: 600 }, () => TICK),
    ]);
    expect(aboard(r.s)).toBe(false);
    expect(sounds(r.events)).toEqual(PLITSCH);
  });
});
