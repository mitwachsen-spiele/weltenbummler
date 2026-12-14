// Die Schneeraupe, die Rundfahrt der Eis-Welt (Issue 54): steht vom ersten Besuch an da (#96), eine Runde über `step` mit den
// Paketen wie im Spiel, ihr Bild und ihre Töne. Die Runde selbst ist über die Seeds in mitwachsen-valley.test.ts geprüft
import { describe, expect, it } from 'vitest';
import type { Part } from '../../../../lib/games/front';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { CAT_COLORS, CAT_SIGN, catParts } from '../../../../data/games/worlds/eis/mitwachsen-cat-model';
import { bandProbes } from '../../../../lib/games/band-fine';
import { ROUND_NARROW, bendFor, tightest } from '../../../../lib/games/bend';
import { poseOnBend } from '../../../../lib/games/bend-pose';
import type { Ride, RideEvent } from '../../mitwachsen-pack-types';
import { loopOk, parked, stopsOf } from '../../mitwachsen-ride-kit';
import { ridden, stageOf } from '../../mitwachsen-ride-save';
import type { RideAt } from '../../mitwachsen-ride-view';
import { vehiclesOf } from '../../mitwachsen-rider';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { EIS_PACK, FAHRT_PACK, SAMPLE_SEEDS, seedsFor, worldOf } from '../../test-worlds';
import { CAT_SPEC, cat, catRoute } from './mitwachsen-cat';
import { CAT_ID, JUMP, catBodies, catFx, catScores, pisteOf, pisteRails } from './mitwachsen-cat-look';
import { loopOf } from './mitwachsen-loop';
import { railed, type Box } from '../../mitwachsen-view';
import { view } from './view-2d';
import { view3d } from './view-3d';

const world = worldOf(3, [EIS_PACK]);
const loop = loopOf(world);
const route = catRoute(world)!;
const [hx, hy] = route.stops.home;
const RULES = [EIS_PACK, FAHRT_PACK];
const TICK: Cmd = { type: 'tick' };
const AT: RideAt = { now: 0, frac: 1, reduced: false, lit: false };
const HERE = { eis: { v: 1, snow: {} } }; // erster Besuch: kein Eintrag der Raupe im Spielstand
const PENTA = [0, 2, 4, 7, 9];
const penta = (hz: number) => PENTA.includes(((Math.round(12 * Math.log2(hz / 261.63)) % 12) + 12) % 12);
const gold = (parts: readonly Part[]) => parts.some((p) => p[6] === GOLD.side || p[7] === GOLD.top);
const DIRS = { e: [1, 0], w: [-1, 0], s: [0, 1], n: [0, -1] } as const;
type Dir = keyof typeof DIRS;
/** Ein Warteplatz direkt neben dem Halt und die Richtung von dort zu ihm */
const [FROM, DIR] = (Object.entries(DIRS) as [Dir, readonly [number, number]][])
  .map(([d, [dx, dy]]) => [[hx - dx, hy - dy] as const, d] as const)
  .find(([p]) => route.seats.home.some((q) => q[0] === p[0] && q[1] === p[1]))!;

/** Wach in der Eis-Welt neben dem Halt, ohne Tiere; `packs`: Stand der Pakete (sonst: erster Besuch) */
function atHalt(packs: Record<string, unknown> = HERE, more: Partial<State> = {}): State {
  const s = initialState(world, { packs });
  return {
    ...s,
    sleeping: false,
    wokeAt: -100,
    openGates: ['eis'],
    player: { x: FROM[0], y: FROM[1], dir: DIR },
    animals: [],
    ...more,
  };
}
const whats = (events: readonly GameEvent[]) =>
  events.filter((e): e is RideEvent => e.type === 'ride' && e.id === 'raupe').map((e) => e.what);

describe('Schneeraupe: Regeln', () => {
  it('Eintrag und Strecke: eine Schleife der Eis-Welt, lange Runde, ein Halt ohne Zugtier; die Eis-Welt meldet drei Fahrzeuge an', () => {
    expect(CAT_SPEC).toMatchObject({ id: 'raupe', gate: 'eis', loop: true, ticks: [20, 600], pace: 0.8 });
    expect(CAT_SPEC.signal.every(penta)).toBe(true);
    expect(vehiclesOf([EIS_PACK]).map((v) => v.spec.id)).toEqual(['schlitten', 'rodel', 'raupe']);
    expect(route.loop).toBe(true);
    expect(loopOk(route)).toBe(true);
    // die Felder unter dem Bogen der Runde (#175 D4): weniger als die Treppe, Halt höchstens ein Feld neben ihrem
    const bend = bendFor(route)!;
    expect(bend).toBeDefined();
    expect(route.path.length).toBeLessThanOrEqual(loop.length + 1);
    expect(route.path.length).toBeGreaterThan(loop.length * 0.8);
    expect(route.path.at(-1)).toEqual(route.path[0]);
    expect(Math.max(Math.abs(hx - loop[0]![0]), Math.abs(hy - loop[0]![1]))).toBeLessThanOrEqual(1);
    const [a, b] = [bend.curve.at(0), bend.curve.at(bend.curve.length)];
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(1e-9); // sie schließt sich
    expect(Math.abs(Math.atan2(Math.sin(a.yaw - b.yaw), Math.cos(a.yaw - b.yaw)))).toBeLessThan(0.1); // ohne Knick
    expect([...stopsOf(route).home.cells]).toEqual([`${hx},${hy}`]);
    expect(route.seats.home.length).toBeGreaterThanOrEqual(4);
    for (const p of route.seats.home) expect(world.cell(...p).ride).toBeUndefined();
    // die Regeln kennen die Felder unter dem Bogen (#175 D4): Jedes ist Strecke (`on`, da wandert, wartet und steigt
    // niemand aus), dazu die Felder der Runde; kein Warteplatz liegt darauf
    const curve = new Set(route.path.map((p) => p.join(',')));
    expect(route.path.filter((p) => !route.on.has(p.join(',')))).toEqual([]);
    expect(loop.filter((p) => !route.on.has(p.join(',')))).toEqual([]);
    expect(route.seats.home.filter((p) => curve.has(p.join(',')))).toEqual([]);
    expect(cat.exit!(undefined as never, world, 'home').filter((p) => route.on.has(p.join(',')))).toEqual([]);
    expect(catRoute(worldOf(3, []))).toBeUndefined(); // ohne Eis-Welt keine Runde
    expect(EIS_PACK.sights!.map((x) => x.id)).toContain('halt:raupe');
  });

  it('vom ersten Besuch an steht sie am Halt, ohne Eintrag im Spielstand; alte Stände mit Besuchen ebenso', () => {
    expect(CAT_SPEC.always).toBe(true);
    const first = atHalt();
    expect(stageOf(first.packs, 'raupe')).toBeUndefined();
    expect(parked(CAT_SPEC, route, first, world)?.seat).toEqual([hx, hy]);
    expect(catBodies(first, world, AT).length).toBeGreaterThan(0);
    // Glitzi führt zum Halt unter dem Bogen, wo sie steht (`haltSight` aus der Strecke, nie `Cell.stop` der Runde, das
    // bis zu einem Feld daneben liegt; #175 D4); dort steht der Körper
    const body = catBodies(first, world, AT).find((b) => b.id === CAT_ID)!;
    expect([Math.round(body.x), Math.round(body.y)]).toEqual([hx, hy]);
    const sight = EIS_PACK.sights!.find((x) => x.id === 'halt:raupe')!;
    expect(sight.cells(world, first)).toEqual([[hx, hy]]);
    // die Eis-Welt zählt keine Besuche mehr: Ein Schritt ins Tal lässt den Spielstand der Eis-Welt, wie er ist
    const walked = step(first, world, { type: 'move', dir: DIR, fresh: true }, undefined, undefined, RULES);
    expect(walked.state.ride?.id).toBe('raupe'); // hineinlaufen steigt gleich ein
    expect(walked.state.packs.eis).toEqual(HERE.eis);
    // alte Stände (bis Dezember 2026: `gast` 1 oder 2, Stufe `bereit`): Sie steht genauso da
    for (const packs of [
      { eis: { v: 1, snow: {}, gast: 1 } },
      { eis: { v: 1, snow: {}, gast: 2 }, fahrt: { raupe: { stage: 'bereit' } } },
    ])
      expect(parked(CAT_SPEC, route, atHalt(packs), world)?.seat, JSON.stringify(packs)).toEqual([hx, hy]);
    // in einer anderen Gegend steht sie nicht (nur an ihrem Halt im Tal)
    expect(parked(CAT_SPEC, route, atHalt(HERE, { player: { x: 0, y: 3, dir: 's' } }), world)).toBeUndefined();
  });

  it('eine Runde: einsteigen, 2 s, einmal um das Tal ohne Lenken, am selben Halt aussteigen; danach gemerkt', () => {
    const events: GameEvent[] = [];
    let s = atHalt();
    const play = (c: Cmd) => {
      const out = step(s, world, c, undefined, undefined, RULES);
      s = out.state;
      events.push(...out.events);
    };
    play({ type: 'move', dir: DIR, fresh: true });
    expect(s.ride).toMatchObject({ id: 'raupe', to: 'home', feast: false });
    expect(s.ride!.laps).toBeUndefined(); // eine Runde, keine Wahl
    const on = new Set(route.path.map((p) => p.join(','))); // die Felder unter dem Bogen (#175 D4)
    const ride = new Set(loop.map((p) => p.join(',')));
    let last = -1;
    let going = 0;
    const seen = new Set<string>();
    for (let i = 0; i < 600 && s.ride; i++) {
      play(TICK);
      if (s.ride?.phase !== 'go') continue;
      going++;
      expect(s.ride.pos).toBeGreaterThanOrEqual(last);
      last = s.ride.pos;
      expect(on.has(`${s.player.x},${s.player.y}`)).toBe(true);
      seen.add(`${s.player.x},${s.player.y}`);
    }
    expect(s.ride).toBeUndefined();
    expect(whats(events)).toEqual(['board', 'go', 'arrive', 'alight']);
    // ohne feste Dauer (#175 D4): mindestens die sichtbare Länge mit ihrem Tempo, höchstens 60 s (gemessen 29 bis 52 s)
    expect(going).toBeGreaterThanOrEqual(Math.round(route.seen!.at(-1)! / CAT_SPEC.pace!) - 2);
    expect(going).toBeLessThanOrEqual(600);
    expect(seen.size).toBeGreaterThan(route.path.length * 0.9); // einmal ganz herum
    // ausgestiegen neben dem Halt, weder auf der Runde noch auf einem Feld unter ihrem Bogen; die erste Fahrt gemerkt
    expect(Math.max(Math.abs(s.player.x - hx), Math.abs(s.player.y - hy))).toBeLessThanOrEqual(2);
    expect(ride.has(`${s.player.x},${s.player.y}`)).toBe(false);
    expect(on.has(`${s.player.x},${s.player.y}`)).toBe(false);
    expect(ridden(s.packs, 'raupe')).toBe(true);
    // gemerkt wie früher: ohne Eintrag vor der Fahrt jetzt Stufe `bereit` mit `gefahren`
    expect(s.packs.fahrt).toMatchObject({ raupe: { stage: 'bereit', gefahren: true } });
    expect(events.some((e) => e.type === 'ride' && e.what === 'alight' && e.persist)).toBe(true);
    expect(parked(CAT_SPEC, route, s, world)?.seat).toEqual([hx, hy]);
  });

  it('in den 2 s vor der Abfahrt steigt ein Pfeil weg wieder aus; unterwegs ist jeder Druck ein Winken', () => {
    const boarded = step(atHalt(), world, { type: 'move', dir: DIR, fresh: true }, undefined, undefined, RULES).state;
    const back = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
      ([, [dx, dy]]) => hx + dx === FROM[0] && hy + dy === FROM[1],
    )![0];
    const left = step(boarded, world, { type: 'move', dir: back, fresh: true }, undefined, undefined, RULES);
    expect(left.state.ride).toBeUndefined();
    expect(whats(left.events)).toEqual(['leave']);
    let s = boarded;
    for (let i = 0; i < 40; i++) s = step(s, world, TICK, undefined, undefined, RULES).state;
    const waved = step(s, world, { type: 'move', dir: back, fresh: true }, undefined, undefined, RULES);
    expect(waved.state.ride).toBeDefined();
    expect(whats(waved.events)).toContain('wave');
    expect('laps' in cat).toBe(false); // keine Rundenwahl
  });
});

describe('Schneeraupe: Bild und Ton', () => {
  const body = (s: State, at: Partial<RideAt> = {}) =>
    catBodies(s, world, { ...AT, ...at }).find((b) => b.id === CAT_ID)!;

  it('am Halt mit goldenem Tritt bis zur ersten Fahrt, daneben das Schild mit der 4; die Lampe leuchtet am Abend', () => {
    const bodies = catBodies(atHalt(), world, AT);
    expect(bodies.map((b) => b.id)).toEqual(['raupe:schild', CAT_ID]);
    expect(bodies[0]).toMatchObject({ dir: 's', parts: CAT_SIGN });
    expect(world.cell(bodies[0]!.x, bodies[0]!.y).ride).toBeUndefined(); // das Schild steht neben der Runde
    const start = bendFor(route)!.curve.at(0); // am Anfang des Bogens, über dem Feld des Halts
    expect(bodies[1]).toMatchObject({ key: `${CAT_ID}:010` });
    expect(bodies[1]!.x).toBeCloseTo(start.x, 9);
    expect(bodies[1]!.y).toBeCloseTo(start.y, 9);
    expect(gold(bodies[1]!.parts)).toBe(true);
    expect(bodies.some((b) => b.seat)).toBe(false);
    const done = atHalt({ ...HERE, fahrt: { raupe: { stage: 'bereit', gefahren: true } } });
    expect(gold(body(done).parts)).toBe(false);
    expect(body(atHalt(), { lit: true }).key).toBe(`${CAT_ID}:110`);
    expect(gold(body(atHalt(HERE, { dozing: ['raupe'] })).parts)).toBe(false); // lädt die Fahr-Engine noch: kein Gold
    expect(catBodies(atHalt(HERE, { player: { x: 0, y: 3, dir: 's' } }), world, AT)).toEqual([]);
    expect(gold(CAT_SIGN)).toBe(false);
  });

  it('unterwegs sitzt die Figur in der Kabine, Lampe an, sie gleitet; bei reduzierter Bewegung feste Bilder', () => {
    let s = step(atHalt(), world, { type: 'move', dir: DIR, fresh: true }, undefined, undefined, RULES).state;
    for (let i = 0; i < 60; i++) s = step(s, world, TICK, undefined, undefined, RULES).state;
    const b = body(s);
    expect(b).toMatchObject({ seat: true, key: `${CAT_ID}:101` });
    const half = body(s, { frac: 0.5 });
    expect(Math.hypot(half.x - b.x, half.y - b.y)).toBeGreaterThan(0.2);
    const still = [0, 0.5, 1].map((frac) => body(s, { frac, reduced: true }));
    expect(new Set(still.map((x) => `${x.x},${x.y}`)).size).toBe(1);
    // reduziert: feste Bilder alle JUMP Felder, auf dem Bogen (#175 D4)
    const at = poseOnBend(bendFor(route)!, Math.floor(s.ride!.pos / JUMP) * JUMP);
    expect([still[0]!.x, still[0]!.y]).toEqual([at.x, at.y]);
    // glatte Fahrt (#75): stufenloser Kurs, passend zur Blickrichtung; ohne Gleiten ohne Kurs; am Halt schon im Kurs der
    // Abfahrt, genau am Anfang des Bogens
    const [dx, dy] = DIRS[half.dir];
    expect(Math.cos(half.yaw!) * dx + Math.sin(half.yaw!) * dy).toBeGreaterThan(0);
    expect(still.every((x) => x.yaw === undefined)).toBe(true);
    const start = bendFor(route)!.curve.at(0);
    expect(body(atHalt()).yaw).toBeCloseTo(start.yaw, 9);
    expect(body(atHalt()).x).toBeCloseTo(start.x, 9);
    expect(body(atHalt()).y).toBeCloseTo(start.y, 9);
    expect(Math.hypot(start.x - hx, start.y - hy)).toBeLessThan(0.71); // über dem Feld des Halts
    // die langen Teile mittig: Die Figur liegt in jeder Fahrtrichtung obenauf (2D reiht nach der Mitte)
    for (const [f, , , l] of catParts({ rider: true }).filter((p) => p[3] > 0.5)) expect(f + l / 2).toBeCloseTo(0, 5);
    expect(catParts({ rider: true }).length).toBeGreaterThan(catParts({}).length);
  });

  // #75: Liegt der Halt in einer Ecke der Runde (Seeds 2026, 11, 221), stand die Raupe beim Einsteigen schon auf der
  // geglätteten Kurve: Sie sprang 0,35 Felder schräg und drehte um 45°, beim Aussteigen wieder zurück
  it.each(seedsFor(SAMPLE_SEEDS))(
    'Seed %i: kein Sprung beim Ein- und Aussteigen, am Halt schon auf dem Bogen, danach weich (#175 D4)',
    (seed) => {
      const w = worldOf(seed, [EIS_PACK]);
      const r = catRoute(w);
      if (!r) return;
      const n = r.path.length - 1;
      const seat = r.seats.home[0]!;
      const base: State = {
        ...initialState(w, { packs: HERE }),
        sleeping: false,
        wokeAt: -100,
        openGates: ['eis'],
        animals: [],
      };
      const halt: State = { ...base, player: { x: seat[0], y: seat[1], dir: 's' } };
      const ride = (phase: Ride['phase'], pos: number, speed = 0.1): State => ({
        ...base,
        ride: { id: 'raupe', phase, at: 0, pos, speed, to: 'home', feast: false, jingleAt: 0, greeted: [] },
      });
      const at = (s: State, frac = 1) => catBodies(s, w, { ...AT, frac }).find((b) => b.id === CAT_ID)!;
      const still = at(halt);
      const yawOf = (b: ReturnType<typeof at>) => b.yaw ?? Math.atan2(DIRS[b.dir][1], DIRS[b.dir][0]);
      const gap = (a: ReturnType<typeof at>, b: ReturnType<typeof at>) => [
        Math.hypot(a.x - b.x, a.y - b.y),
        Math.abs(Math.atan2(Math.sin(yawOf(a) - yawOf(b)), Math.cos(yawOf(a) - yawOf(b)))),
      ];
      expect([Math.round(still.x), Math.round(still.y)]).toEqual(r.path[0]);
      // Halt → eingestiegen, angekommen → Halt: dieselbe Lage, derselbe Kurs, dieselbe Blickrichtung
      for (const s of [ride('seated', 0), ride('arrive', n)]) {
        const b = at(s);
        expect(gap(b, still)[0], `${seed} ${s.ride!.phase}`).toBeLessThan(1e-9);
        expect(gap(b, still)[1], `${seed} ${s.ride!.phase}`).toBeLessThan(1e-9);
        expect(b.dir).toBe(still.dir);
      }
      // los: in kleinen Schritten über die erste und letzte Strecke ohne Sprung (je Zehntel Feld wenig Weg und Kurs)
      for (const [from, to] of [
        [0, 3],
        [n - 3, n],
      ] as const) {
        let prev = at(ride('go', from));
        for (let p = from + 0.05; p <= to + 1e-9; p += 0.05) {
          const b = at(ride('go', p, 0));
          const [d, turn] = gap(b, prev);
          expect(d, `${seed} bei ${p}`).toBeLessThan(0.12);
          expect(turn, `${seed} bei ${p}`).toBeLessThan(0.5);
          prev = b;
        }
      }
    },
  );

  it('die Runde ist gewalzter Schnee: flache Quader längs des Bogens, in beiden Ansichten (#175 D4)', () => {
    const [x, y] = loop.find((p) => (pisteOf(world).get(p.join(',')) ?? []).length)!;
    const c = world.cell(x, y);
    const boxes = pisteRails(c, x, y, { packs: {}, reduced: false }, world)!;
    // über alle Felder der Runde zusammen eine Piste so lang wie die Runde
    const all = [...pisteOf(world).values()].flat();
    expect(all.reduce((a, b) => a + b[3] * b[4], 0)).toBeGreaterThan(bendFor(route)!.curve.length * 0.6);
    expect(boxes.length).toBeGreaterThan(0);
    expect(boxes.every((b) => b[5] < 0.05)).toBe(true); // flach
    expect(new Set(boxes.map((b) => b[6]))).toEqual(new Set([CAT_COLORS.piste[0]]));
    // je Zeile eines Felds höchstens ein Quader (nicht mehr als die Piste braucht: im Bild in 3D spürbar)
    expect(all.length).toBeLessThan(pisteOf(world).size * 10);
    expect(view.rails!(c, x, y, { packs: {}, reduced: false }, world)).toBe(boxes); // je Strecke einmal gerechnet
    expect(view3d.rails!(c, x, y, { packs: {}, reduced: false }, world)).toBe(boxes);
    expect(pisteRails(c, x, y, { packs: {}, reduced: false })).toBeNull(); // ohne Welt nichts
    // nur Felder der Runde tragen die Piste (nur dort fragen die Ansichten, `railed`; sonst läge sie statt der Rinne)
    expect(pisteRails({ ...c, ride: undefined }, x, y, { packs: {}, reduced: false }, world)).toBeNull();
    // der Boden der Runde ist Schnee wie ringsum; die Piste liegt darauf
    expect(view.ground(c, x, y, false)).toBeNull();
    // jeder Quader der Piste liegt höchstens eine halbe Breite der Raupe neben dem Bogen
    const probes = bandProbes(bendFor(route)!.curve, 1 / 16);
    for (const [bx, by, , w, d] of pisteOf(world).get(`${x},${y}`)!) {
      const [mx, my] = [bx + w / 2 - 0.5, by + d / 2 - 0.5];
      expect(Math.min(...probes.map((p) => Math.hypot(p.x - mx, p.y - my)))).toBeLessThan(0.6);
    }
    expect(view.bodies!(atHalt(), world, AT).some((b) => b.id === CAT_ID)).toBe(true);
  });

  it.each(SAMPLE_SEEDS)('Seed %i: der Bogen der Runde ist nirgends enger als ROUND_NARROW (#188 F1)', (seed) => {
    // engster Halbmesser (`tightest`) über die Stichproben gemessen 2,08 (Seed 2026) bis 4,00, vor F1 ab 0,42. In
    // Seeds 21–80 liegt er noch tiefer (ab 0,31 in Seed 49: schmales Ende der Ellipse, Runde weicht Seen, Rodelberg
    // oder Kristallen rechtwinklig aus), das ist für F1 offen (docs/games/waldwelt.md); hier darf er nicht zurückfallen
    const r = catRoute(worldOf(seed, [EIS_PACK]))!;
    expect(tightest(bendFor(r)!.curve), `Seed ${seed}`).toBeGreaterThanOrEqual(ROUND_NARROW);
  });

  it.each(SAMPLE_SEEDS)(
    'Seed %i: die gezeichnete Piste deckt den ganzen Bogen, in 2D und 3D (#188 F1, auch wo er neben der Runde ausholt)',
    (seed) => {
      // nur, was die Ansichten wirklich zeichnen: Quader von Feldern, auf denen sie nach Gleis fragen (`railed`)
      const w = worldOf(seed, [EIS_PACK]);
      const r = catRoute(w);
      if (!r) return;
      const probes = bandProbes(bendFor(r)!.curve, 1 / 8);
      const xs = r.path.map((p) => p[0]);
      const ys = r.path.map((p) => p[1]);
      for (const v of [view, view3d]) {
        const boxes: Box[] = [];
        for (let y = Math.min(...ys) - 4; y <= Math.max(...ys) + 4; y++)
          for (let x = Math.min(...xs) - 4; x <= Math.max(...xs) + 4; x++) {
            const c = w.cell(x, y);
            if (railed(c)) boxes.push(...(v.rails!(c, x, y, { packs: {}, reduced: false }, w) ?? []));
          }
        // die Mitte des Bogens (Felder, Mitte eines Felds bei ganzen Zahlen; Quader ab der linken oberen Ecke) liegt
        // überall auf einem Quader der Piste: gemessen über Seeds 1–10 überall (vor dieser Korrektur 0,31–0,46)
        const bare = probes.filter(
          (p) =>
            !boxes.some(
              (q) =>
                p.x + 0.5 >= q[0] - 1e-9 &&
                p.x + 0.5 <= q[0] + q[3] + 1e-9 &&
                p.y + 0.5 >= q[1] - 1e-9 &&
                p.y + 0.5 <= q[1] + q[4] + 1e-9,
            ),
        );
        expect(bare.length / probes.length, `Seed ${seed}`).toBeLessThanOrEqual(0.02);
      }
    },
  );

  it('Töne in der Pentatonik, leise; beim Aussteigen ein Herz; andere Fahrzeuge gehen sie nichts an', () => {
    const e = (what: RideEvent['what'], more: Partial<RideEvent> = {}): RideEvent => ({
      type: 'ride',
      what,
      id: 'raupe',
      x: 0,
      y: 0,
      ...more,
    });
    for (const what of ['nudge', 'board', 'go', 'wave', 'stop', 'arrive', 'leave', 'alight', 'snore'] as const) {
      const score = catScores(e(what));
      expect(score.length, what).toBeGreaterThan(0);
      expect(
        score.every(([hz]) => penta(hz)),
        what,
      ).toBe(true);
      expect(
        score.every(([, , , gain]) => gain <= 0.07),
        what,
      ).toBe(true);
    }
    expect(catFx(e('alight'))).toMatchObject({ who: 'player', heart: true });
    expect(catFx(e('board', { id: 'rodel' }))).toBeUndefined();
    expect(view.rideFx!(e('alight'), atHalt())).toEqual(catFx(e('alight')));
    expect(view.rideFx!(e('alight', { id: 'rodel' }), atHalt())?.heart).toBe(true); // der Rodelreifen antwortet weiter selbst
  });
});
