// Die Schwimmer der Wasserwelt (#235 W5, Konzept „Tiere“: „Schwimmer gehen nie an Land … Ein Plan-Test prüft: Jeder
// Schwimmer kommt an einer festen Stelle in Treffweite eines begehbaren Feldes“): je vier Seekühe und Delfine an festen
// Stellen im See (Plan-Test: tiefes Wasser, nicht auf Planken oder Seegras, in Treffweite von Ufer, Steg oder Brücke),
// gebaut in den Seeds der Stichprobe an derselben Stelle; Treffen zu Fuß (`swimShore`: einmal je Art, nicht im Fahrzeug,
// nicht im Schlaf, nicht von weit weg), vom Boot über den Haken `Vehicle.pass` (`swimPass`, vorbereitet für das
// Glasbodenboot W8), Glitzi führt ans Ufer, das Bild (schwimmen, wiegen, springen, nichts im Takt, still bei reduzierter
// Bewegung) und der Ton zum Treffen. Muster: worlds/lava/mitwachsen-lava-schwimmer.test.ts.
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { animalId, type Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { WASSER_SPECIES } from '../../../../data/games/mitwachsen-wasser';
import { WASSER, type WasserSwimmer } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import type { HeraldEvents } from '../../mitwachsen-herald';
import { FRIEND_SCORE } from '../../mitwachsen-meet';
import type { Rider } from '../../mitwachsen-rider';
import type { RideAt } from '../../mitwachsen-ride-view';
import { initialState, step, type State } from '../../mitwachsen-state';
import { WATER_TOP, kesselPlace, standHeight, type World } from '../../mitwachsen-world';
import { WASSER_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { walkable, wasserPlan, type placeWasser } from './mitwachsen-wasser';
import {
  GREET_TICKS,
  SWIM_IDS,
  SWIM_SIGHTS,
  forgetGreet,
  greetOf,
  swimPass,
  swimShore,
  swimmerKey,
  swimmersIn,
  wasserField,
  type Swimmer,
} from './mitwachsen-wasser-schwimmer';
import {
  DRIFT,
  LEAP,
  LEAPS,
  SINK,
  SWIM_PARTS,
  leapOf,
  swimBodies,
  wesenScore,
} from './mitwachsen-wasser-schwimmer-look';
import { meetScore } from './mitwachsen-wasser-tiere';
import { pack } from '.';

beforeAll(() => tryLive('wasser'));
afterAll(() => tryLive('wasser', false));
afterEach(() => forgetGreet());

const SEEDS = [...new Set([...seedsFor(seedRange(1, 20), [1, 7]), 209, 660])];
const plan = wasserPlan();
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const wasserWorld = (seed: number) => worldOf(seed, [WASSER_PACK]);
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: true };
type Ev = { type: string; x?: number; y?: number; who?: string };
const collect = () => [] as Ev[] as Ev[] & HeraldEvents;
/** Der Zustand am Bett, wach, an der Stelle `p` */
const at = (w: World, p: Point, more: Partial<State> = {}): State => ({
  ...initialState(w, {}),
  sleeping: false,
  player: { x: p[0], y: p[1], dir: 's' },
  ...more,
});

/** Wie weit ein Schwimmer nach hinten (Schwanzspitze, negativ) und vorn (Schnauze) reicht und wie breit er zur Seite */
const bodySpan = (sp: WasserSwimmer) => {
  const parts = SWIM_PARTS[sp];
  return {
    back: Math.min(...parts.map(([f]) => f)),
    nose: Math.max(...parts.map(([f, , , l]) => f + l)),
    side: Math.max(...parts.map(([, rr, , , wd]) => Math.max(Math.abs(rr), Math.abs(rr + wd)))),
  };
};
/** Ein halbes Feld Rand um jeden Punkt des Körpers (Mitte und acht Richtungen) */
const RIM: readonly Point[] = [
  [0, 0],
  ...Array.from({ length: 8 }, (_, i): Point => [0.5 * Math.cos((i * Math.PI) / 4), 0.5 * Math.sin((i * Math.PI) / 4)]),
];
/**
 * Die Felder unter dem Körper eines Schwimmers auf seinem ganzen Kreis (der Kopf voraus, wie `bodyOf` ihn legt: von der
 * Schwanzspitze bis zur Schnauze, so breit wie das Modell), jeder Punkt mit einem halben Feld Rand
 */
function sweptCells(sw: Swimmer): Point[] {
  const { back, nose, side } = bodySpan(sw.species);
  const { r } = DRIFT[sw.species];
  const out: Point[] = [];
  for (let k = 0; k < 72; k++) {
    const a = (2 * Math.PI * k) / 72;
    const [cx, cy, tx, ty] = [sw.x + r * Math.cos(a), sw.y + r * Math.sin(a), -Math.sin(a), Math.cos(a)];
    for (let i = 0; i <= 8; i++) {
      const t = back + ((nose - back) * i) / 8;
      for (const s of [-side, 0, side])
        out.push(
          ...RIM.map(([ex, ey]): Point => [
            Math.round(cx + t * tx - s * ty + ex),
            Math.round(cy + t * ty + s * tx + ey),
          ]),
        );
    }
  }
  return out;
}

describe('Feste Stellen der Schwimmer (Plan)', () => {
  it('je vier Seekühe und Delfine, alle auf tiefem Wasser, nicht auf Planken oder Seegras, nicht aufeinander', () => {
    expect([...SWIM_IDS]).toEqual(['seekuh', 'delfin']);
    const all = SWIM_IDS.flatMap((sp) => WASSER.swimmers[sp].map((p) => ({ sp, p })));
    expect(all).toHaveLength(8);
    for (const { sp, p } of all) {
      const c = plan.get(key(p));
      expect(c?.kind, `${sp} ${key(p)}`).toBe('water');
      expect(c?.grass, `${sp} ${key(p)}`).toBeUndefined();
    }
    for (const a of all)
      for (const b of all)
        if (a !== b)
          expect(Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]), `${key(a.p)} ${key(b.p)}`).toBeGreaterThanOrEqual(3);
  });

  it('jeder Schwimmer liegt in Treffweite eines Felds, auf dem man steht (Ufer, Steg oder Brücke): zu Fuß zu treffen', () => {
    const walk = [...plan.values()].filter((c) => walkable(c));
    for (const sp of SWIM_IDS)
      for (const [u, v] of WASSER.swimmers[sp]) {
        const near = walk.filter((c) => Math.hypot(c.u - u, c.v - v) <= WASSER.swimReach);
        expect(near.length, `${sp} ${u},${v}`).toBeGreaterThan(0);
      }
    // die Seekühe an der Brücke, die Delfine an der Inselspitze (Tauchsteg) und am Ende des langen Stegs
    const kindsNear = (p: readonly [number, number]) =>
      [...plan.values()]
        .filter((c) => Math.hypot(c.u - p[0], c.v - p[1]) <= WASSER.swimReach && walkable(c))
        .map((c) => (c.kind === 'steg' ? `steg:${c.steg}` : c.kind));
    for (const p of WASSER.swimmers.seekuh) expect(kindsNear(p), key(p)).toContain('bridge');
    const delfin = WASSER.swimmers.delfin.map(kindsNear);
    expect(delfin.filter((k) => k.includes('steg:tauch'))).toHaveLength(2);
    expect(delfin.filter((k) => k.includes('steg:lang'))).toHaveLength(2);
    expect(WASSER.swimReach).toBeLessThanOrEqual(4);
  });
});

describe('Schwimmer in der gebauten Welt', () => {
  it.each(SEEDS)(
    'Seed %i: acht Schwimmer an ihren Stellen auf Wasser, jeder von einem erreichbaren Feld aus zu treffen',
    (seed) => {
      const w = wasserWorld(seed);
      const place = kesselPlace(seed, WASSER_PACK) as ReturnType<typeof placeWasser>;
      const field = wasserField(w)!;
      const reach = new Set(reachable(w, [], w.homes.wasser.wake[0]!).map(key));
      const bad: string[] = [];
      for (const sw of swimmersIn(w)) {
        const want = place.at(...WASSER.swimmers[sw.species][sw.n - 1]!);
        if (sw.x !== want[0] || sw.y !== want[1]) bad.push(`${sw.species} ${sw.n}: Stelle`);
        if (key(field(...WASSER.swimmers[sw.species][sw.n - 1]!)) !== key(want)) bad.push('Feld');
        if (w.cell(sw.x, sw.y).ground !== 'water' || w.realm(sw.x, sw.y) !== 'wasser')
          bad.push(`${sw.species} ${sw.n}: nicht im See`);
        const sight = SWIM_SIGHTS.find((s) => s.id === `wasser:${sw.species}`)!;
        const shore = sight
          .cells(w, initialState(w, {}))
          .filter((p) => Math.hypot(p[0] - sw.x, p[1] - sw.y) <= WASSER.swimReach && reach.has(key(p)));
        if (!shore.length) bad.push(`${sw.species} ${sw.n}: kein Ufer`);
      }
      expect(swimmersIn(w)).toHaveLength(8);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  // #235 W5 Review: Der Delfin am langen Steg lag 1,4 Felder vom Strand und schwamm mit dem Schwanz über den Sand. Hier
  // fährt der Körper seinen ganzen Kreis ab (`sweptCells`, mit einem halben Feld Rand): Alles darunter ist See ohne Deko
  // (kein Sand, keine Planken, kein Seegras). Springen und Grüßen heben ihn nur, sie schieben ihn nicht zur Seite
  it.each(SEEDS)('Seed %i: jeder Schwimmer bleibt beim Treiben mit dem ganzen Körper über freiem Wasser', (seed) => {
    const w = wasserWorld(seed);
    const bad = new Set<string>();
    for (const sw of swimmersIn(w))
      for (const [x, y] of sweptCells(sw)) {
        const c = w.cell(x, y);
        if (c.ground !== 'water' || c.deco) bad.add(`${sw.species} ${sw.n}: ${x},${y} ${c.ground} ${c.deco}`);
      }
    expect([...bad], `Seed ${seed}`).toEqual([]);
  });

  it('ohne Wasserwelt keine Schwimmer und kein Feld', () => {
    const w = worldOf(1);
    expect(swimmersIn(w)).toEqual([]);
    expect(wasserField(w)).toBeUndefined();
    expect(swimBodies(initialState(w, {}), w, AT)).toEqual([]);
  });
});

describe('Treffen zu Fuß und vom Boot', () => {
  it.each(SWIM_IDS)(
    '%s: am Ufer in Treffweite getroffen, einmal, mit dem Ereignis über dem Schwimmer; er grüßt',
    (sp) => {
      const w = wasserWorld(1);
      const sw = swimmersIn(w).find((s) => s.species === sp)!;
      const sight = SWIM_SIGHTS.find((s) => s.id === `wasser:${sp}`)!;
      const p = sight
        .cells(w, initialState(w, {}))
        .find((q) => Math.hypot(q[0] - sw.x, q[1] - sw.y) <= WASSER.swimReach)!;
      expect(standHeight(w, [], ...p)).not.toBeNull();
      const s = at(w, p, { tick: 50 });
      const events = collect();
      swimShore(s, w, events);
      expect(s.met).toContain(swimmerKey(sp));
      expect(events.filter((e) => e.type === 'wesen').map((e) => e.who)).toEqual([animalId('wasser', sp)]);
      const e = events.find((x) => x.who === swimmerKey(sp))!;
      const greeter = swimmersIn(w).find((x) => x.species === sp && x.x === e.x && x.y === e.y)!;
      expect(Math.hypot(greeter.x - p[0], greeter.y - p[1])).toBeLessThanOrEqual(WASSER.swimReach);
      expect(greetOf(greeter, 50)).toBe(0);
      expect(greetOf(greeter, 50 + GREET_TICKS)).toBeNull();
      // einmal: danach nichts mehr
      const again = collect();
      swimShore(s, w, again);
      expect(again).toEqual([]);
      expect(sight.done?.(s)).toBe(true);
    },
  );

  it('nicht im Fahrzeug, nicht im Schlaf, nicht von weit weg, nicht im Wasser stehend', () => {
    const w = wasserWorld(1);
    const sw = swimmersIn(w).find((s) => s.species === 'seekuh')!;
    const sight = SWIM_SIGHTS[0]!;
    const p = sight
      .cells(w, initialState(w, {}))
      .find((q) => Math.hypot(q[0] - sw.x, q[1] - sw.y) <= WASSER.swimReach)!;
    for (const more of [{ sleeping: true }, { ride: { id: 'x' } as unknown as State['ride'] }] as Partial<State>[]) {
      const s = at(w, p, more);
      const events = collect();
      swimShore(s, w, events);
      expect(s.met).not.toContain(swimmerKey('seekuh'));
    }
    const far = at(w, w.homes.wasser.wake[0]!);
    swimShore(far, w, collect());
    expect(far.met).toEqual([]);
    // auf dem Wasser steht niemand: dort trifft die Regel nie (auch nicht, wenn man die Figur hinsetzte)
    const wet = at(w, [sw.x, sw.y]);
    swimShore(wet, w, collect());
    expect(wet.met).toEqual([]);
  });

  it('im Spiel: ein Schritt ans Ufer neben der Seekuh trifft sie; das Paket hängt die Regel an jeden Schritt und Takt', () => {
    const w = wasserWorld(1);
    expect(pack.rules?.herald).toBeDefined(); // seit W6 zusammen mit den Orten (`ORTE_RULES`)
    const sw = swimmersIn(w).find((s) => s.species === 'seekuh')!;
    const p = SWIM_SIGHTS[0]!
      .cells(w, initialState(w, {}))
      .find((q) => Math.hypot(q[0] - sw.x, q[1] - sw.y) <= WASSER.swimReach)!;
    const r = step(at(w, p), w, { type: 'tick' }, undefined, undefined, [WASSER_PACK]);
    expect(r.state.met).toContain(swimmerKey('seekuh'));
    expect(r.events.some((e) => e.type === 'wesen')).toBe(true);
  });

  it('vom Boot (`Vehicle.pass`, „onTick“): kommt das Boot in Treffweite, ist die Art getroffen; ohne Fahrt oder außerhalb nicht', () => {
    const w = wasserWorld(1);
    const sw = swimmersIn(w).find((s) => s.species === 'delfin')!;
    let boat: Point | undefined = [sw.x + 2, sw.y];
    const pass = swimPass(() => boat);
    const rider = (ride: boolean) =>
      ({ ...at(w, w.homes.wasser.wake[0]!), ...(ride && { ride: { pos: 3 } }) }) as unknown as Rider;
    const a = rider(true);
    const events = collect();
    pass(a, w, 2, events);
    expect(a.met).toEqual([swimmerKey('delfin')]);
    expect(events).toEqual([{ type: 'wesen', x: sw.x, y: sw.y, who: swimmerKey('delfin') }]);
    const b = rider(false); // ohne Fahrt: nichts
    pass(b, w, 2, collect());
    expect(b.met).toEqual([]);
    boat = undefined; // nicht in der Wasserwelt
    const c = rider(true);
    pass(c, w, 2, collect());
    expect(c.met).toEqual([]);
    boat = [sw.x + 6, sw.y]; // zu weit
    const d = rider(true);
    pass(d, w, 2, collect());
    expect(d.met).toEqual([]);
  });
});

describe('Schwimmer im Bild und im Ton', () => {
  const near = (w: World, sp: WasserSwimmer) => {
    const sw = swimmersIn(w).find((s) => s.species === sp)!;
    return { sw, s: at(w, [sw.x, sw.y + 3]) };
  };

  it('jeder Schwimmer nahe der Figur schwimmt um seine Stelle, der Rücken über der Wasserlinie, der Bauch darunter', () => {
    const w = wasserWorld(1);
    for (const sp of SWIM_IDS) {
      const { sw, s } = near(w, sp);
      for (const now of [0, 4000, 9000, 31_000]) {
        const b = swimBodies(s, w, { ...AT, now }).find((x) => x.id === `wasser:${sp}:${sw.n}`)!;
        expect(Math.hypot(b.x - sw.x, b.y - sw.y), sp).toBeLessThanOrEqual(1);
        const top = Math.max(...SWIM_PARTS[sp].map((p) => p[2] + p[5]));
        if (leapOf(sw.n, now) === null) {
          expect(b.z, sp).toBeLessThan(WATER_TOP);
          expect(b.z + top, sp).toBeGreaterThan(WATER_TOP + 0.1);
        }
        expect(b.parts).toBe(SWIM_PARTS[sp]);
      }
    }
    expect(SINK.seekuh).toBeGreaterThan(0);
  });

  it('nur nahe der Figur gezeichnet; bei reduzierter Bewegung und „Kamera bewegen: aus“ still', () => {
    const w = wasserWorld(1);
    const { sw, s } = near(w, 'delfin');
    const ids = swimBodies(s, w, AT).map((b) => b.id);
    expect(ids).toContain(`wasser:delfin:${sw.n}`);
    expect(ids.length).toBeLessThan(8 + 1);
    for (const still of [{ reduced: true }, { calm: true }]) {
      const a = swimBodies(s, w, { ...AT, ...still, now: 1000 });
      const b = swimBodies(s, w, { ...AT, ...still, now: 9000 });
      expect(a).toEqual(b);
    }
  });

  it('der Delfin springt in einem ruhigen Bogen ab und zu: unregelmäßig, 16 bis 30 s auseinander, nie alle zugleich', () => {
    for (let n = 1; n <= 4; n++) {
      const starts: number[] = [];
      let was = false;
      for (let t = 0; t < 600_000; t += 100) {
        const l = leapOf(n, t) !== null;
        if (l && !was) starts.push(t);
        was = l;
      }
      const gaps = starts.slice(1).map((s, i) => s - starts[i]!);
      expect(gaps.length, `${n}`).toBeGreaterThan(15);
      expect(Math.min(...gaps), `${n}`).toBeGreaterThanOrEqual(15_900);
      expect(Math.max(...gaps), `${n}`).toBeLessThanOrEqual(30_100);
      expect(new Set(gaps).size, `${n}: nie im Takt`).toBeGreaterThan(5);
    }
    let all = 0;
    for (let t = 0; t < 600_000; t += 100) if ([1, 2, 3, 4].every((n) => leapOf(n, t) !== null)) all++;
    expect(all).toBe(0);
    expect(LEAP).toBeLessThan(0.8);
    expect(LEAPS.ms).toBeLessThan(2500);
  });

  it('beim Treffen grüßt der getroffene Schwimmer: der Delfin springt, die Seekuh hebt den Kopf', () => {
    const w = wasserWorld(1);
    for (const sp of SWIM_IDS) {
      const { sw } = near(w, sp);
      const sight = SWIM_SIGHTS.find((s) => s.id === `wasser:${sp}`)!;
      const p = sight
        .cells(w, initialState(w, {}))
        .find((q) => Math.hypot(q[0] - sw.x, q[1] - sw.y) <= WASSER.swimReach)!;
      const s = at(w, p, { tick: 100 });
      swimShore(s, w, collect());
      const e = swimmersIn(w).find((x) => x.species === sp && greetOf(x, 100) === 0)!;
      const quiet = (now: number) => leapOf(e.n, now) === null;
      const now = [0, 1000, 2000, 3000, 4000].find(quiet)!;
      const zOf = (tick: number, frac: number) =>
        swimBodies({ ...s, tick }, w, { ...AT, now, frac }).find((b) => b.id === `wasser:${sp}:${e.n}`)!.z;
      expect(zOf(100 + GREET_TICKS / 2, 0)).toBeGreaterThan(zOf(100 + GREET_TICKS + 5, 0) + 0.1);
      forgetGreet();
    }
  });

  it('der Ton zum Treffen: die Stimme der Art, dann der Klang des ersten Treffens; die Ansicht spielt ihn', () => {
    for (const sp of SWIM_IDS) {
      const e = { type: 'wesen' as const, x: 0, y: 0, who: swimmerKey(sp) };
      expect(wesenScore(e)).toEqual([...meetScore(sp), ...FRIEND_SCORE]);
      expect(pack.view?.score?.(e)).toEqual(wesenScore(e));
      expect(meetScore(sp).map((t) => t[0])).toEqual([...WASSER_SPECIES[sp].tone.notes]);
    }
    expect(wesenScore({ type: 'meet', x: 0, y: 0, voice: 'seekuh' })).toBeUndefined();
  });
});
