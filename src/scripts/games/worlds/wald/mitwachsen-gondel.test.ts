// Die Eichelgondel, die Rundfahrt der Wald-Welt (#147 Aufgabe 6, Entwurf E „Rundfahrt: die Eichelgondel“): Eintrag,
// Lage (Station mit Baumscheiben am Südfuß des Riesenbaums, Runde von 110 bis 140 Feldern ohne Kreuzung, außerhalb der
// Krone und über den Wipfeln), vom ersten Besuch an da, fahren (einsteigen, Runden, aussteigen, Treffen aus der
// Gondel), Bild für Bild geschmeidig wie Zug und Schlitten (abgetastet je Bild, auch über die Runden hinweg), an jedem
// Höhepunkt in 2D und 3D zu sehen, Töne (Pentatonik, leise, nichts im Takt). Ganze Welten: Seeds der Stichprobe.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { ACTION_GOLD, LOOK, animalId, figureParts, type Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { WALD } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import {
  GONDEL_COLORS,
  GONDEL_SIZE,
  GONDEL_SPARE,
  ROPE,
} from '../../../../data/games/worlds/wald/mitwachsen-gondel-model';
import { flightTop } from '../../../../lib/games/flight';
import { DIRS, projection, type Dir } from '../../../../lib/games/front';
import { SLOW } from '../../../../lib/games/ramp';
import { CAM_REST, camPose } from '../../mitwachsen-camera';
import { SEE, SEE_STEP, seeCut, treeCrownAt } from '../../mitwachsen-crowns';
import { haltSight, parked } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import { withPillion, type RideAt, type RideBody } from '../../mitwachsen-ride-view';
import { SIGHT_OF, sightsOf } from '../../mitwachsen-sight';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { TREE_HULL } from '../../mitwachsen-tree-look';
import { canStep, standHeight, type World } from '../../mitwachsen-world';
import { FAHRT_PACK, PACKS, WALD_PACK, WOLKEN_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import {
  BEND,
  KRONE,
  KRONE_SPEC,
  MARK_SPECIES,
  PASS,
  STONES_SIGHT,
  answerersAt,
  krone,
  kroneBend,
  kroneRoute,
  markSpots,
  marksOf,
  stonesIn,
  waldField,
} from './mitwachsen-gondel';
import {
  ALOFT,
  DIGIT_Z,
  JUMP,
  KRONE_ID,
  KroneFx,
  LIFT,
  SHOW,
  baseOf,
  gondelBodies,
  gondelDeco,
  heightAt,
  kroneFx,
  markAt,
  markScore,
  stoneScore,
  topOf,
} from './mitwachsen-gondel-look';
import { RIESEN_HULL, crownDeck, riesenCentre, underCrown, waldCanopy } from './mitwachsen-wald-baum-look';
import { decoCells } from './mitwachsen-wald-orte';
import { ropeAt, ropeAtAnchor, seilDeco3d } from './mitwachsen-gondel-seil-look';
import { view } from './view-2d';
import { view3d } from './view-3d';
import { pack } from '.';

beforeAll(() => tryLive('wald'));
afterAll(() => tryLive('wald', false));

const SEEDS = seedsFor(seedRange(1, 20));
const RULES = [pack, FAHRT_PACK];
const TICK: Cmd = { type: 'tick' };
const AT: RideAt = { now: 0, frac: 1, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
/** Rot überwiegt Grün nie deutlich (kein Rot in der Wald-Welt außer der Kappe des Spechts) */
const notRed = (hex: string) => parseInt(hex.slice(1, 3), 16) - parseInt(hex.slice(3, 5), 16) < 60;
const PENTA = [261.63, 293.66, 329.63, 392, 440].flatMap((f) => [f / 2, f, f * 2, f * 4]);
const penta = (f: number) => PENTA.some((p) => Math.abs(p - f) < 0.05);
/**
 * So viele Takte fährt sie eine Runde mindestens und höchstens (Phase `go`; gemessen: 173 Takte, gut 17 s, mit sanftem
 * Ab- und Aufsetzen und den drei langsamen Stellen; die Runde ist in jeder Welt gleich, der Grundriss hängt nicht vom Seed ab)
 */
const LAP = [160, 190] as const;
const waldWorld = (seed: number) => worldOf(seed, [WALD_PACK]);

type Run = { s: State; events: GameEvent[] };
function run(s: State, w: World, cmds: readonly Cmd[], rules = RULES): Run {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, rules);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}

/** Wach mitten am Tag in der Wald-Welt, die Figur am Bett, beim ersten Besuch (kein Eintrag im Spielstand) */
function awake(w: World): State {
  const s0 = initialState(w);
  const [x, y] = w.homes.wald.bed;
  return { ...s0, sleeping: false, wokeAt: -1000, tick: 5000, player: { x, y: y + 1, dir: 's' } };
}

/** Die Figur auf einem Nachbarfeld von `p` (nicht auf `skip`), zu ihm schauend; ein Tier dort geht aus dem Weg */
function beside(s: State, w: World, p: Point, skip: ReadonlySet<string> = new Set()): { s: State; dir: Dir } {
  for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const [x, y] = [p[0] - dx, p[1] - dy];
    if (skip.has(key([x, y])) || standHeight(w, s.openGates, x, y) === null) continue;
    if (!canStep(w, s.openGates, x, y, p[0], p[1])) continue;
    const animals = s.animals.filter((a) => a.aloft || a.buddy || cheb([a.x, a.y], p) > 1);
    return { s: { ...s, animals, player: { x, y, dir } }, dir };
  }
  throw new Error(`kein Platz neben ${key(p)}`);
}

/** An der Station einsteigen (von der Baumscheibe 2 aus, wie das Kind von der Ankunft kommt) */
function board(s: State, w: World): Run {
  const r = kroneRoute(w)!;
  const at = beside(s, w, r.stops.home, new Set(r.on));
  return run(at.s, w, [{ type: 'move', dir: at.dir, fresh: true }]);
}

/**
 * Einsteigen und fahren, bis die Figur ausgestiegen ist; `press` drückt unterwegs alle paar Takte. `ticks`: die
 * Ereignisse je Schritt (Einsteigen, dann je Takt oder Druck einer)
 */
function ride(s: State, w: World, press = false): Run & { took: number; ticks: GameEvent[][] } {
  let cur = board(s, w);
  const events = [...cur.events];
  const ticks = [cur.events];
  let took = 0;
  for (let i = 0; i < 3000 && (cur.s.ride || i === 0); i++) {
    const p = press && i > 25 && i % 7 === 0;
    if (cur.s.ride?.phase === 'go' && !p) took++;
    cur = run(cur.s, w, [p ? { type: 'move', dir: 'n', fresh: true } : TICK]);
    events.push(...cur.events);
    ticks.push(cur.events);
  }
  return { s: cur.s, events, took, ticks };
}

const rideEvents = (events: readonly GameEvent[]) =>
  events.flatMap((e) => (e.type === 'ride' && e.id === KRONE ? [e] : []));

describe('Eichelgondel: Eintrag', () => {
  it('eine Rundfahrt der Wald-Welt in `RIDES` (Schleife, ohne Wimpel, Halt auf der Lichtung und Tunnel), immer da, Glitzi sitzt mit; Tempo wie Schlitten und Zug; Signal eindeutig; im Paket', () => {
    expect(KRONE_SPEC).toMatchObject({ id: 'krone', gate: 'wald', loop: true, always: true, perch: true, pace: 0.8 });
    expect(KRONE_SPEC.pace).toBe(RIDES.find((r) => r.id === 'hoehle')!.pace);
    expect(KRONE_SPEC.ticks[0]).toBeLessThan(30); // keine feste Dauer, die das Tempo erzwingt
    expect(KRONE_SPEC.signal).toEqual([261.63, 392, 523.25]); // Holzklang C4 → G4 → C5
    expect(KRONE_SPEC.signal.every(penta)).toBe(true);
    expect(KRONE_SPEC.out).toBeUndefined();
    expect(KRONE_SPEC.pennant).toBeUndefined();
    expect(KRONE_SPEC.tunnel).toBeUndefined();
    const signals = RIDES.map((r) => r.signal.join());
    expect(new Set(signals).size).toBe(signals.length);
    expect(pack.rules?.more).toContain(krone);
    expect(krone.spec).toBe(KRONE_SPEC);
    expect('ready' in krone).toBe(false); // sie ist immer da (`RideSpec.always`), kein Bote
  });

  it('Farben: Eichel hellbraun, Hut dunkel, kein Rot und kein Aktionsgold (Gold nur am Hut bis zur ersten Fahrt, im Bild)', () => {
    const colors = Object.values(GONDEL_COLORS).flatMap((c) => (typeof c === 'string' ? [c] : [...c]));
    expect(GONDEL_COLORS.body[0]).toBe('#c99a62'); // Entwurf E
    expect(GONDEL_COLORS.cap[0]).toBe('#6b4a2b');
    expect(colors.filter((c) => c.toLowerCase() === ACTION_GOLD)).toEqual([]);
    expect(colors.filter((c) => !notRed(c))).toEqual([]);
  });
});

describe('Eichelgondel: Lage', () => {
  it.each(SEEDS)(
    'Seed %i: Station und Baumscheiben 1 bis 3 am Südfuß des Riesenbaums, begehbar und vom Bett erreichbar',
    (seed) => {
      const w = waldWorld(seed);
      const at = waldField(w)!;
      expect(at).toBeDefined();
      const halt = at(...WALD.station.at);
      expect(decoCells(w, 'gondelhalt')).toEqual([halt]);
      const stones = stonesIn(w);
      expect(stones).toEqual(WALD.gondel.stones.map(([u, v]) => at(u, v)));
      stones.forEach((p, i) => expect(w.cell(...p)).toMatchObject({ deco: 'gondelzahl', note: i + 1, solid: false }));
      const reach = new Set(reachable(w, [], w.homes.wald.wake[0]!).map(key));
      for (const p of [halt, ...stones]) {
        expect(standHeight(w, [], ...p)).toBe(WALD.floor + 1); // auf dem Hügel
        expect(reach.has(key(p))).toBe(true);
      }
      // die Station liegt an der Seite zur Ankunft hin vor dem Stamm, unter freiem Himmel (nicht unter der Krone)
      const deck = new Set(crownDeck(w)!.cells.map(key));
      for (const p of [halt, ...stones]) expect(deck.has(key(p))).toBe(false);
      // über 20 Felder vom Bett (eigener Ort, Entwurf E)
      const [bx, by] = w.homes.wald.bed;
      expect(Math.hypot(halt[0] - bx, halt[1] - by)).toBeGreaterThan(20);
      // die Rinde des Grundrisses ist um die Station frei: Ringsum ist eben, dort wartet niemand im Weg
      expect(kroneRoute(w)!.seats.home.length).toBeGreaterThanOrEqual(4);
    },
  );

  it.each(SEEDS)(
    'Seed %i: Runde 110 bis 140 Felder, geschlossen, ohne Kreuzung, ohne Knick an der Station, Höhepunkte über Damm, Krone und Lichtung',
    (seed) => {
      const w = waldWorld(seed);
      const r = kroneRoute(w)!;
      const len = r.path.length - 1;
      expect(len).toBeGreaterThanOrEqual(110);
      expect(len).toBeLessThanOrEqual(140);
      expect(r).toMatchObject({ loop: true, air: true, solo: true });
      expect(r.path[0]).toEqual(r.path[len]);
      expect(r.stops.home).toEqual(r.path[0]);
      expect(w.cell(...r.path[0]!).deco).toBe('gondelhalt');
      // je Feld ein Schritt, kein Feld zweimal (ohne Kreuzung)
      const bad: string[] = [];
      r.path.slice(1).forEach((p, i) => {
        if (Math.abs(p[0] - r.path[i]![0]) + Math.abs(p[1] - r.path[i]![1]) !== 1) bad.push(`Sprung bei ${i}`);
      });
      expect(bad).toEqual([]);
      expect(new Set(r.path.slice(0, -1).map(key)).size).toBe(len);
      // ohne Knick an der Station: Sie kommt auf derselben Geraden an, auf der sie losfährt
      const b = kroneBend(r)!;
      const turn = b.curve.at(b.curve.length).yaw - b.curve.at(0).yaw;
      expect(Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)))).toBeLessThan(0.02);
      // drei Höhepunkte, aufsteigend, je über ihrem Ort
      const marks = marksOf(w);
      expect(marks).toHaveLength(3);
      expect([...marks].sort((a, b2) => a - b2)).toEqual(marks);
      const spots = markSpots(w);
      marks.forEach((m, i) => expect(cheb(r.path[m]!, spots[i]!)).toBeLessThanOrEqual(2));
      expect(w.cell(...spots[0]!).deco).toBe('biberdamm');
      expect(MARK_SPECIES).toEqual([['biber', 'waschbaer'], ['jungspecht'], ['rehkitz', 'frischling']]);
      // die Krone: hinter dem Stamm, im Bogen um sie herum (weiter weg vom Bett als der Stamm)
      const c = riesenCentre(w)!;
      const [bx, by] = w.homes.wald.bed;
      expect(Math.hypot(spots[1]![0] - bx, spots[1]![1] - by)).toBeGreaterThan(Math.hypot(c[0] - bx, c[1] - by));
      expect(decoCells(w, 'laubhaufen').length).toBeGreaterThan(0); // die Lichtung mit ihren Laubhaufen
      expect(BEND).toBeGreaterThan(3);
    },
  );

  it.each(SEEDS)(
    'Seed %i: im Bild außerhalb der Krone des Riesenbaums, über den Wipfeln und nie unter dem Boden',
    (seed) => {
      const w = waldWorld(seed);
      const r = kroneRoute(w)!;
      const b = kroneBend(r)!;
      const c = riesenCentre(w)!;
      const len = r.path.length - 1;
      const hw = GONDEL_SIZE.hw;
      const bad: string[] = [];
      let closest = Infinity;
      for (let p = 0; p <= len; p += 0.25) {
        const { x, y } = b.curve.at(
          b.arcs[Math.floor(p)]! + (b.arcs[Math.ceil(p)]! - b.arcs[Math.floor(p)]!) * (p % 1),
        );
        const z = heightAt(r, w, p);
        const [cx, cy] = [x + 0.5, y + 0.5];
        // Krone (seit #161 Aufgabe B1 ein flaches Blätterdach, `underCrown`) samt Fransen und Ästen darunter: Kein Feld
        // unter der Gondel gehört zum Dach, solange sie auf seiner Höhe ist (darüber hinweg dürfte sie)
        closest = Math.min(closest, Math.hypot(cx - c[0], cy - c[1]));
        const { base, top } = WALD.tree.crown;
        const level = z + GONDEL_SIZE.stem > c[2] + base - 0.5 && z < c[2] + top;
        const out = w.gates.get('wald')!.out;
        const corners = [-hw, hw].flatMap((dx) => [-hw, hw].map((dy) => [cx + dx - c[0], cy + dy - c[1]] as const));
        if (level && corners.some(([u, v]) => underCrown(Math.floor(u) + 0.5, Math.floor(v) + 0.5, out)))
          bad.push(`Krone bei ${p}`);
        // feine Bäume: die Unterkante über jeder Krone, deren Hülle sie überdeckt
        for (let gy = Math.floor(cy - hw - 1.5); gy <= Math.floor(cy + hw + 1.5); gy++)
          for (let gx = Math.floor(cx - hw - 1.5); gx <= Math.floor(cx + hw + 1.5); gx++) {
            const t = w.cell(gx, gy);
            if (t.deco !== 'tree' || !t.tree) continue;
            const hull = TREE_HULL[t.tree];
            const over =
              cx + hw > gx + hull.x[0] &&
              cx - hw < gx + hull.x[1] &&
              cy + hw > gy + hull.y[0] &&
              cy - hw < gy + hull.y[1];
            if (over && z < t.h + hull.z) bad.push(`Baum ${gx},${gy} bei ${p}: ${z.toFixed(2)}`);
          }
        if (z < baseOf(r, w) - 1e-9) bad.push(`unter der Station bei ${p}`);
      }
      expect(bad).toEqual([]);
      expect(closest).toBeGreaterThanOrEqual(6.5); // Plan: mindestens 6,5 Felder von der Mitte des Stamms
      // niedrig, knapp über den Wipfeln: zwei über der Reisehöhe der Flüge (wie der Ballon, Plan: `flightTop` + 2)
      expect(LIFT).toBe(2);
      expect(topOf(r, w)).toBe(flightTop(r.path.map(([x, y]) => w.cell(x, y).h)) + LIFT);
      expect(heightAt(r, w, len / 2)).toBeGreaterThan(topOf(r, w) - 1e-9);
      expect(heightAt(r, w, len / 2)).toBeLessThanOrEqual(topOf(r, w) + 1 + 1e-9);
      expect(heightAt(r, w, 0)).toBeCloseTo(baseOf(r, w));
      expect(heightAt(r, w, len)).toBeCloseTo(baseOf(r, w));
    },
  );

  it('ohne Wald-Welt gibt es keine Gondel (keine Strecke, keine Baumscheiben, keine Körper)', () => {
    const w = worldOf(1, []);
    expect(waldField(w)).toBeUndefined();
    expect(kroneRoute(w)).toBeUndefined();
    expect(stonesIn(w)).toEqual([]);
    expect(marksOf(w)).toEqual([]);
    expect(gondelBodies(initialState(w), w, AT)).toEqual([]);
  });
});

describe('Eichelgondel: vom ersten Besuch an', () => {
  it('ohne Eintrag im Spielstand steht sie auf der Station (mit goldenem Rand am Hut), die Baumscheiben wählen Runden', () => {
    const w = waldWorld(1);
    const s = awake(w);
    const r = kroneRoute(w)!;
    expect(ridden(s.packs, KRONE)).toBe(false);
    expect(parked(KRONE_SPEC, r, s, w)).toBeDefined();
    const body = gondelBodies(s, w, AT).find((b) => b.id === KRONE_ID)!;
    expect([body.x, body.y]).toEqual(r.stops.home);
    expect(body.z).toBeCloseTo(baseOf(r, w));
    expect(body.parts.some((p) => p[6] === '#b46a0c')).toBe(true); // goldener Rand am Hut bis zur ersten Fahrt
    expect(body.seat).toBeUndefined();
    expect(body.aloft).toBeUndefined();
  });

  it('Sehenswürdigkeiten: die Station bis zur ersten Fahrt, die Baumscheiben, bis eine betreten ist; im Paket', () => {
    const halt = pack.sights?.find((x) => x.id === `halt:${KRONE}`);
    expect(halt).toBeDefined();
    expect(pack.sights).toContain(STONES_SIGHT);
    expect(SIGHT_OF.gondelzahl).toBe(STONES_SIGHT.id);
    const w = waldWorld(1);
    const s = awake(w);
    expect(haltSight(krone).cells(w, s)).toEqual([kroneRoute(w)!.stops.home]);
    expect(STONES_SIGHT.cells(w, s)).toEqual(stonesIn(w));
    expect(STONES_SIGHT.call(w, stonesIn(w)[2]!)).toMatchObject({ type: 'gondelzahl', n: 3 });
    const ids = sightsOf([pack]).map((x) => x.id);
    expect(ids).toContain('wald:gondelzahlen');
  });

  it('Baumscheibe zu Fuß: so viele Runden, nicht gespeichert, nie ein Halt; begehbar', () => {
    const w = waldWorld(2);
    const s0 = awake(w);
    const r = kroneRoute(w)!;
    const stones = stonesIn(w);
    const by = beside(s0, w, stones[2]!, new Set([...r.on, key(r.stops.home), ...stones.map(key)]));
    const on = run(by.s, w, [{ type: 'move', dir: by.dir, fresh: true }]);
    expect(on.events.find((e) => e.type === 'gondelzahl')).toMatchObject({ type: 'gondelzahl', n: 3 });
    expect([on.s.player.x, on.s.player.y]).toEqual(stones[2]); // begehbar: die Figur steht darauf
    expect(on.s.laps?.[KRONE]).toBe(3);
    expect(on.s.packs).toEqual(by.s.packs);
    expect(on.s.ride).toBeUndefined();
  });
});

describe('Eichelgondel: fahren', () => {
  it.each(seedsFor(seedRange(1, 6)))(
    'Seed %i: an der Station einsteigen, einmal über die Wipfel, aussteigen neben der Station auf festen Boden, auch bei Druck; die erste Fahrt gemerkt',
    (seed) => {
      const w = waldWorld(seed);
      const s = awake(w);
      const r = kroneRoute(w)!;
      const bad: string[] = [];
      const done = ride(s, w, true);
      const ev = rideEvents(done.events).map((e) => e.what);
      for (const what of ['board', 'go', 'wave', 'arrive', 'alight'] as const)
        if (!ev.includes(what)) bad.push(`ohne ${what}`);
      if (done.took < LAP[0] || done.took > LAP[1]) bad.push(`${done.took} Takte`);
      const p: Point = [done.s.player.x, done.s.player.y];
      if (cheb(p, r.stops.home) > 3 || standHeight(w, [], ...p) === null)
        bad.push('nicht neben der Station ausgestiegen');
      if (r.on.has(key(p)) || stonesIn(w).some((q) => key(q) === key(p))) bad.push('auf Runde oder Baumscheibe');
      if (!ridden(done.s.packs, KRONE)) bad.push('erste Fahrt nicht gemerkt');
      if (!parked(KRONE_SPEC, r, done.s, w)) bad.push('danach nicht wieder auf der Station');
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('schneller als zu Fuß: eine Runde in gut 17 s (keine feste Dauer), im Mittel über 4 Felder je s längs der Runde', () => {
    const w = waldWorld(1);
    const done = ride(awake(w), w);
    const b = kroneBend(kroneRoute(w)!)!;
    const perS = b.curve.length / (done.took / 10);
    expect(perS).toBeGreaterThan(4); // die Figur läuft knapp 4 Felder je s (`STEP_MS`)
    expect(perS).toBeLessThan(8);
  });

  it('eine Baumscheibe wählt so viele Runden; die Gondel fährt sie am Stück, die Tiere an den Höhepunkten antworten jede Runde', () => {
    const w = waldWorld(2);
    const s0 = awake(w);
    const r = kroneRoute(w)!;
    const stones = stonesIn(w);
    const by = beside(s0, w, stones[2]!, new Set([...r.on, key(r.stops.home), ...stones.map(key)]));
    const on = run(by.s, w, [{ type: 'move', dir: by.dir, fresh: true }]);
    const one = ride(awake(w), w);
    const three = ride(on.s, w);
    expect(three.took).toBeGreaterThanOrEqual(3 * one.took - 3); // jede Runde setzt sanft auf und hebt sanft wieder ab
    expect(three.took).toBeLessThanOrEqual(3 * one.took + 3);
    expect(rideEvents(three.events).filter((e) => e.what === 'lap')).toHaveLength(2);
    const marks = (events: readonly GameEvent[]) => rideEvents(events).filter((e) => e.what === 'cheer');
    // jede Runde antworten die Tiere an den Höhepunkten, getroffen ist jedes nur einmal
    expect(marks(three.events).length).toBeGreaterThan(marks(one.events).length);
    const fresh = marks(three.events).flatMap((e) => (e.persist ? [e.who] : []));
    expect(new Set(fresh).size).toBe(fresh.length);
  });

  it('Treffen aus der Gondel: überflogene Tiere und die Tiere an den Höhepunkten sind getroffen, gleich gespeichert; der Klang des ersten Treffens höchstens einmal je Takt', () => {
    const w = waldWorld(1);
    const s = awake(w);
    const before = new Set(s.met);
    const r = kroneRoute(w)!;
    // wer an einem Höhepunkt antwortet, sitzt dort; die jungen Spechte vorn am Stamm
    const at = answerersAt(s, w, 1);
    expect(at.length).toBeGreaterThan(0);
    expect(at.every((a) => a.species === 'jungspecht')).toBe(true);
    const done = ride(s, w);
    const cheers = rideEvents(done.events).filter((e) => e.what === 'cheer');
    const fresh = cheers.filter((e) => e.persist);
    expect(fresh.length).toBeGreaterThan(3);
    for (const e of fresh) {
      expect(before.has(e.who!)).toBe(false);
      expect(done.s.met).toContain(e.who);
    }
    // die vier jungen Spechte an der Krone, Rehkitz oder Frischling über der Lichtung
    for (const a of at) expect(done.s.met).toContain(a.id);
    // überflogen: höchstens `PASS` Felder neben der Runde (oder an einem Höhepunkt)
    expect(PASS).toBe(1);
    // je Takt höchstens ein erstes Treffen mit Klang, auch wo mehrere zugleich neu getroffen sind (die vier jungen
    // Spechte an der Krone antworten im selben Takt)
    const perTick = done.ticks.map((t) => rideEvents(t).filter((e) => e.what === 'cheer'));
    expect(Math.max(...perTick.map((t) => t.filter((e) => e.first).length))).toBe(1);
    expect(perTick.some((t) => t.filter((e) => e.persist).length > 1)).toBe(true); // sonst prüfte das nichts
    expect(perTick.flat()).toEqual(cheers);
    expect(cheers.filter((e) => e.first).length).toBeGreaterThan(0);
    expect(cheers.filter((e) => e.first && !e.persist)).toEqual([]);
    // noch eine Fahrt: Die Tiere an den Höhepunkten hüpfen wieder; neu getroffen ist nur, wer noch nicht getroffen war
    const again = rideEvents(ride(done.s, w).events).filter((e) => e.what === 'cheer');
    expect(again.length).toBeGreaterThan(0);
    expect(again.filter((e) => e.persist && done.s.met.includes(e.who!))).toEqual([]);
    expect(again.filter((e) => !e.persist && !done.s.met.includes(e.who!))).toEqual([]);
    expect(r.air).toBe(true); // sie hält nie vor Tieren darunter
  });
});

describe('Eichelgondel: Glitzi fährt mit', () => {
  /** Mit der Wolkenwelt (Glitzi und seine Regeln kommen aus ihrem Paket) */
  const GLITZI_RULES = [...PACKS, WOLKEN_PACK, pack];
  const DRACHE = animalId('wolken', 'drache');
  const glitzi = (s: State) => s.animals.find((a) => a.id === DRACHE);

  it('Glitzi folgt, sie steigt ein: Er sitzt unterwegs auf dem Eichelhut (`aboard`, Platz `spare`), danach ist er wieder freier Begleiter', () => {
    const w = worldOf(1, [...PACKS, WOLKEN_PACK, WALD_PACK]);
    const r = kroneRoute(w)!;
    const at = beside(awake(w), w, r.stops.home, new Set(r.on));
    const { x, y } = at.s.player;
    // Glitzi folgt ihr (Wolkenwelt offen, Stufe `offen`: Begleiter), auf einem freien Feld nah bei ihr
    const skip = new Set([...r.on, key(r.stops.home), ...stonesIn(w).map(key), key([x, y])]);
    const near: Point[] = [];
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const p: Point = [x + dx, y + dy];
        if (skip.has(key(p)) || standHeight(w, [], ...p) === null || w.realm(...p) !== 'wald') continue;
        if (!w.cell(...p).deco && !at.s.animals.some((a) => a.x === p[0] && a.y === p[1])) near.push(p);
      }
    const spot = near[0]!;
    const d = {
      id: DRACHE,
      species: 'drache',
      x: spot[0],
      y: spot[1],
      dir: 's',
      mode: 'herald',
      home: { kind: 'region', region: 'wolken' },
      realm: 'wolken',
      spawn: spot,
      rest: 200,
      buddy: true,
      solo: true,
    } as unknown as State['animals'][number];
    const s0: State = {
      ...at.s,
      openGates: [...new Set([...at.s.openGates, 'wolken' as const])],
      packs: { ...at.s.packs, fahrt: { wolken: { stage: 'offen' } }, wolken: { bett: 'lichtung' } },
      animals: [...at.s.animals, d],
    };
    const ready = run(s0, w, [TICK], GLITZI_RULES).s;
    expect(glitzi(ready)).toMatchObject({ buddy: true });
    expect(glitzi(ready)!.aboard).toBeUndefined();
    // einsteigen (hineinlaufen) und fahren
    let cur = run(ready, w, [{ type: 'move', dir: at.dir, fresh: true }], GLITZI_RULES).s;
    expect(cur.ride?.id).toBe(KRONE);
    const bad: string[] = [];
    let going = 0;
    let mid: State | undefined;
    for (let i = 0; i < 400 && cur.ride; i++) {
      cur = run(cur, w, [TICK], GLITZI_RULES).s;
      if (cur.ride?.phase !== 'go') continue;
      going++;
      const g = glitzi(cur);
      if (!g?.aboard || !g.aloft || g.x !== cur.player.x || g.y !== cur.player.y) bad.push(`Takt ${i}: nicht an Bord`);
      const body = gondelBodies(cur, w, AT).find((b) => b.id === KRONE_ID)!;
      if (body.spare !== GONDEL_SPARE) bad.push(`Takt ${i}: ohne Platz auf dem Hut`);
      if (going === 60) mid = cur;
    }
    expect(bad.slice(0, 5)).toEqual([]);
    expect(going).toBeGreaterThan(LAP[0] - 10);
    // im Bild: Der Mitfahrer sitzt oben auf dem Hut (`withPillion` rückt ihn an den Platz der Gondel)
    const body = gondelBodies(mid!, w, AT).find((b) => b.id === KRONE_ID)!;
    const rider: RideBody = {
      id: 'glitzi:mit',
      key: 'g',
      x: 0,
      y: 0,
      z: 0,
      dir: 's',
      parts: [[0, 0, 0, 1, 1, 1, '#8fe0c4']],
      pillion: true,
    };
    const sat = withPillion([body, rider]);
    expect(sat).toHaveLength(1);
    expect(sat[0]!.parts.some((p) => p[2] >= GONDEL_SIZE.top - 0.01 && p[6] === '#8fe0c4')).toBe(true);
    // ausgestiegen: wieder freier Begleiter am Boden in ihrer Nähe
    expect(cur.ride).toBeUndefined();
    const after = run(cur, w, [TICK, TICK, TICK], GLITZI_RULES).s;
    const g = glitzi(after)!;
    expect(g.buddy).toBe(true);
    expect(g.aboard).toBeUndefined();
    expect(g.aloft).toBeUndefined();
    expect(cheb([g.x, g.y], [after.player.x, after.player.y])).toBeLessThanOrEqual(10);
  });
});

describe('Eichelgondel: Bild', () => {
  /** Fenster der Prüfungen im Bild: Tablet quer und hoch, Browser-Tests */
  const SCREENS = [
    [1180, 820],
    [820, 1180],
    [960, 540],
  ] as const;
  /** Ein Zustand mitten in der Fahrt bei Fortschritt `pos` */
  const riding = (s: State, pos: number): State => ({
    ...s,
    ride: { id: KRONE, phase: 'go', at: s.tick, pos, speed: 0.8, to: 'out', feast: false, jingleAt: 0, greeted: [] },
  });

  it('unterwegs sitzt die Figur darin, Glitzi oben auf dem Eichelhut (Mitfahrer im Platz `spare`), das Seil darüber; kein Gold mehr', () => {
    const w = waldWorld(1);
    const len = kroneRoute(w)!.path.length - 1;
    const s = riding(awake(w), len / 2);
    const body = gondelBodies(s, w, AT).find((b) => b.id === KRONE_ID)!;
    expect(body.seat).toBe(true);
    expect(body.aloft).toBe(true);
    expect(body.spare).toBeUndefined(); // ohne Glitzi kein Platz
    const glitzi = {
      ...s,
      animals: [...s.animals, { ...s.animals[0]!, id: 'drache', aboard: true as const }],
    } as State;
    const withG = gondelBodies(glitzi, w, AT).find((b) => b.id === KRONE_ID)!;
    expect(withG.spare).toEqual(GONDEL_SPARE);
    const rider: RideBody = {
      id: 'glitzi:zug',
      key: 'g',
      x: 0,
      y: 0,
      z: 0,
      dir: 's',
      parts: [[0, 0, 0, 1, 1, 1, '#8fe0c4']],
      pillion: true,
    };
    const sat = withPillion([withG, rider]);
    expect(sat).toHaveLength(1);
    expect(sat[0]!.parts.some((p) => p[2] >= GONDEL_SIZE.top - 0.01 && p[6] === '#8fe0c4')).toBe(true); // auf dem Hut
    expect(withG.parts.some((p) => p[6] === '#f0a531' || p[6] === '#b46a0c')).toBe(false);
    // der Bügel mit der Klemme am Seil (#168 Aufgabe C2): immer, auch auf der Station
    const clamp = (b: RideBody) =>
      b.parts.some((p) => Math.abs(p[2] + p[5] / 2 - ROPE.z) < 1e-9 && Math.abs(p[3] - ROPE.clamp) < 1e-9);
    expect(clamp(body)).toBe(true);
    const start = gondelBodies(riding(awake(w), 0.5), w, AT).find((b) => b.id === KRONE_ID)!;
    expect(clamp(start)).toBe(true);
    expect(clamp(gondelBodies(awake(w), w, AT).find((b) => b.id === KRONE_ID)!)).toBe(true);
    expect(start.aloft).toBeUndefined();
    // die Figur sitzt im Körper unter dem Hut: Kopf unter dem Hut, über der Wand
    const inner = body.parts.filter((p) => Math.abs(p[0]) < 0.35 && Math.abs(p[1]) < 0.35 && p[2] > 0.36);
    const top = Math.max(...inner.filter((p) => p[2] < GONDEL_SIZE.cap).map((p) => p[2] + p[5]));
    expect(top).toBeLessThanOrEqual(GONDEL_SIZE.cap + 1e-9);
    expect(top).toBeGreaterThan(GONDEL_SIZE.wall + 0.3);
  });

  it('sie hängt am Seil und pendelt nicht (#168 Aufgabe C2); bei reduzierter Bewegung in festen Bildern auf ihrem Bogen', () => {
    const w = waldWorld(1);
    const s = awake(w);
    const len = kroneRoute(w)!.path.length - 1;
    const at = (now: number) => gondelBodies(riding(s, len / 2), w, { ...AT, now }).find((b) => b.id === KRONE_ID)!;
    expect(new Set([0, 700, 1500].map((n) => at(n).x.toFixed(4) + at(n).y.toFixed(4))).size).toBe(1);
    expect(at(700).bank).toBeUndefined();
    const reduced = gondelBodies(riding(s, len / 2), w, { ...AT, reduced: true }).find((b) => b.id === KRONE_ID)!;
    expect(reduced.bank).toBeUndefined();
    expect(reduced.yaw).toBeUndefined();
    // am Seil: dort, wo der Bogen bei der letzten festen Stelle (`JUMP`) ist
    const rope = ropeAt(w, Math.floor(len / 2 / JUMP) * JUMP)!;
    expect(reduced.x + 0.5).toBeCloseTo(rope.x, 9);
    expect(reduced.y + 0.5).toBeCloseTo(rope.y, 9);
    expect(reduced.z + ROPE.z).toBeCloseTo(rope.z, 9);
    const parkedAt = (now: number) => gondelBodies(s, w, { ...AT, now }).find((b) => b.id === KRONE_ID)!;
    expect([parkedAt(0).x, parkedAt(0).y]).toEqual([parkedAt(700).x, parkedAt(700).y]);
  });

  it('Bild für Bild (wie Zug und Schlitten): ohne Sprung, ohne Ecke und ohne Ruck, sanft ab- und aufsetzen, an den Höhepunkten langsamer, auch über zwei Runden', () => {
    const w = waldWorld(1);
    const r = kroneRoute(w)!;
    const s0 = { ...awake(w), laps: { [KRONE]: 2 } };
    let cur = board(s0, w).s;
    type Frame = { x: number; y: number; z: number; yaw: number; pos: number; go: boolean };
    const frames: Frame[] = [];
    for (let k = 0; k < 600 && cur.ride; k++) {
      for (const frac of [0, 0.5]) {
        const b = gondelBodies(cur, w, { ...AT, now: 0, frac, calm: true }).find((x) => x.id === KRONE_ID)!;
        frames.push({ x: b.x, y: b.y, z: b.z, yaw: b.yaw ?? NaN, pos: cur.ride.pos, go: cur.ride.phase === 'go' });
      }
      cur = run(cur, w, [TICK]).s;
    }
    expect(cur.ride).toBeUndefined();
    const going = frames.filter((f) => f.go);
    expect(going.length).toBeGreaterThan(2 * 2 * LAP[0] - 10);
    const steps = going.slice(1).map((f, i) => Math.hypot(f.x - going[i]!.x, f.y - going[i]!.y));
    const turns = going
      .slice(1)
      .map((f, i) => Math.abs(Math.atan2(Math.sin(f.yaw - going[i]!.yaw), Math.cos(f.yaw - going[i]!.yaw))));
    const climbs = going.slice(1).map((f, i) => Math.abs(f.z - going[i]!.z));
    // je Bild (50 ms) höchstens ein knappes halbes Feld, der Kurs höchstens knapp 6° (keine Ecke, auch an der Station
    // zwischen den Runden), kein Ruck im Tempo, sanft hinauf und hinab
    expect(Math.max(...steps)).toBeLessThan(0.45);
    expect(Math.max(...turns)).toBeLessThan(0.1);
    const jerk = steps.slice(1).map((d, i) => Math.abs(d - steps[i]!));
    expect(Math.max(...jerk)).toBeLessThan(0.08);
    // hinauf und hinab gleitend: höchstens gut 4 Blöcke je s, ohne Ruck in der Höhe
    expect(Math.max(...climbs)).toBeLessThan(0.22);
    expect(Math.max(...climbs.slice(1).map((d, i) => Math.abs(d - climbs[i]!)))).toBeLessThan(0.05);
    // zwischen den Höhepunkten so schnell wie Schlitten (6,6 bis 9 Felder je s) und Zug (bis 8)
    const top = Math.max(...steps) * 20;
    expect(top).toBeGreaterThanOrEqual(6.6);
    expect(top).toBeLessThanOrEqual(9);
    // an jedem Höhepunkt langsamer (gut `SLOW` des Tempos), dann wieder schneller
    for (const m of marksOf(w)) {
      const near = going.slice(1).flatMap((f, i) => (Math.abs(f.pos - m) < 0.5 ? [steps[i]!] : []));
      expect(near.length).toBeGreaterThan(0);
      expect(Math.max(...near) * 20).toBeLessThan((SLOW + 0.15) * top);
    }
    // sanft ab- und aufsetzen: die ersten und letzten Bilder deutlich langsamer als unterwegs
    const mean = (v: readonly number[]) => v.reduce((a, b) => a + b, 0) / v.length;
    expect(mean(steps.slice(0, 6)) * 20).toBeLessThan(0.4 * top);
    expect(mean(steps.slice(-6)) * 20).toBeLessThan(0.4 * top);
    // zurück auf der Station
    const end = gondelBodies(cur, w, AT).find((b) => b.id === KRONE_ID)!;
    expect([end.x, end.y]).toEqual(r.stops.home);
  });

  it('an jedem Höhepunkt: Ziffer 1 bis 3 über der Gondel; 1 Spritzer am Damm, 2 Blätter und ein junger Specht, 3 Laub über der Lichtung; reduziert nur die Ziffer', () => {
    const w = waldWorld(1);
    const s = awake(w);
    const marks = marksOf(w);
    marks.forEach((m, i) => {
      const n = i + 1;
      const bodies = gondelBodies(riding(s, m + SHOW * 0.4), w, AT);
      const gondel = bodies.find((b) => b.id === KRONE_ID)!;
      const digit = bodies.find((b) => b.id === `${KRONE_ID}:ziffer`)!;
      expect(digit.key).toBe(`krone:ziffer:${n}`);
      expect(digit.z).toBeCloseTo(gondel.z + DIGIT_Z);
      expect(bodies.some((b) => b.id.startsWith(`${KRONE_ID}:spritzer`))).toBe(n === 1);
      expect(bodies.some((b) => b.id.startsWith(`${KRONE_ID}:blatt`))).toBe(n === 2);
      expect(bodies.some((b) => b.key === 'wald:specht:flattert')).toBe(n === 2);
      expect(bodies.some((b) => b.id.startsWith(`${KRONE_ID}:laub`))).toBe(n === 3);
      const reduced = gondelBodies(riding(s, m + SHOW * 0.4), w, { ...AT, reduced: true });
      expect(reduced.map((b) => b.id).sort()).toEqual([KRONE_ID, `${KRONE_ID}:ziffer`].sort());
    });
    expect(markAt(marks[0]! - 1, marks)).toBeUndefined();
    expect(gondelBodies(riding(s, marks[0]! - 2), w, AT).map((b) => b.id)).toEqual([KRONE_ID]);
    // keine Farbe ist rot (das Gold am Hut bis zur ersten Fahrt ausgenommen, es ist das Zeichen „noch nicht gefahren“)
    const figure = new Set(figureParts(LOOK).map((p) => p[6]));
    const all = marks
      .flatMap((m) => gondelBodies(riding(s, m + SHOW * 0.4), w, AT))
      .filter((b) => b.key !== 'wald:specht:flattert') // die rote Kappe des Spechts ist die eine Ausnahme
      .flatMap((b) => b.parts);
    expect(all.map((p) => p[6]).filter((c) => !figure.has(c) && !notRed(c))).toEqual([]);
  });

  /** Die Kamera wie im Spiel während der Fahrt auf einem Fenster W × H: Sie folgt dem Sitz in `b`, ohne Blickrahmen */
  function cameraOn(b: RideBody, [W, H]: readonly [number, number]) {
    const aspect = W / H;
    const k = Math.min(1.8, Math.max(1, 0.95 / aspect));
    const zoom = Math.min(1.25, Math.max(0.5, W / (18 * 64)));
    const P = projection(b.x + 0.5, b.y + 0.5, W / 2, H / 2 + 30 * zoom, zoom);
    const { eye, look } = camPose([b.x + 0.5, b.z, b.y + 0.5], CAM_REST, k, [0, 0]);
    const cam = new PerspectiveCamera(34, aspect, 0.5, 140);
    cam.position.set(...eye);
    cam.lookAt(...look);
    cam.updateMatrixWorld();
    return { P, cam, eye };
  }

  /**
   * Die Punkte `pts` (Feld-Koordinaten wie ein Körper, Höhe) im Bild auf einem Fenster W × H, mit der Kamera, die der
   * Gondel `b` folgt: Was nicht im Bild ist, steht in der Liste
   */
  function offFrame(
    b: RideBody,
    pts: readonly (readonly [number, number, number])[],
    screen: readonly [number, number],
    label: string,
  ): string[] {
    const [W, H] = screen;
    const { P, cam } = cameraOn(b, screen);
    const bad: string[] = [];
    for (const [x, y, z] of pts) {
      const [sx, sy] = P(x + 0.5, y + 0.5, z);
      if (sx < 0 || sx > W || sy < 0 || sy > H) bad.push(`2D ${W}×${H} ${label}: ${sx.toFixed(0)},${sy.toFixed(0)}`);
      const q = new Vector3(x + 0.5, z, y + 0.5).project(cam);
      if (Math.abs(q.x) > 0.98 || Math.abs(q.y) > 0.98) bad.push(`3D ${W}×${H} ${label}`);
    }
    return bad;
  }

  /**
   * Die Gondel `b` im Bild auf einem Fenster W × H (`offFrame`, Unterkante und Hut): Was fehlt, ist in der Liste. In 3D
   * nimmt der Durchblick auf die Figur (ihr Sitz, `SEE`) Laub zwischen Kamera und Gondel weg
   */
  function unseen(w: World, b: RideBody, screen: readonly [number, number], label: string): string[] {
    const [W, H] = screen;
    const { eye } = cameraOn(b, screen);
    const bad = offFrame(
      b,
      [b.z, b.z + GONDEL_SIZE.top].map((z) => [b.x, b.y, z] as const),
      screen,
      label,
    );
    const target: [number, number, number] = [b.x + 0.5, b.z + 0.9, b.y + 0.5];
    const aim: [number, number, number] = [b.x + 0.5, b.z + 0.6, b.y + 0.5];
    const len = Math.hypot(aim[0] - eye[0], aim[1] - eye[1], aim[2] - eye[2]);
    for (let t = SEE_STEP; t < len - SEE.near; t += SEE_STEP) {
      const p = [0, 1, 2].map((i) => eye[i]! + ((aim[i]! - eye[i]!) * t) / len) as [number, number, number];
      const leaf = treeCrownAt(w, p[0], p[2], p[1]) || waldCanopy(w, p[0], p[2], p[1]);
      if (leaf && seeCut(eye, target, p) < SEE.cut * 0.5) bad.push(`3D ${W}×${H} ${label}: Laub davor`);
    }
    return bad;
  }

  it.each(SEEDS)(
    'Seed %i: an der Riesenkrone flattert ein junger Specht aus der Krone neben die Gondel und zurück, dort im Bild in 2D und 3D (seine Stimme gehört zu ihm)',
    (seed) => {
      const w = waldWorld(seed);
      const s = awake(w);
      const c = riesenCentre(w)!;
      const m = marksOf(w)[1]!;
      const bad: string[] = [];
      const at = (t: number) => {
        const bodies = gondelBodies(riding(s, m + t * SHOW), w, AT);
        return {
          b: bodies.find((x) => x.id === KRONE_ID)!,
          bird: bodies.find((x) => x.key === 'wald:specht:flattert'),
        };
      };
      // los geht es am Rand der Krone (in ihrer Hülle, über ihrem Fuß), auf der Seite der Gondel
      const start = at(0.01);
      if (!start.bird) bad.push('kein Specht am Anfang');
      else {
        const [px, py] = [start.bird.x + 0.5, start.bird.y + 0.5];
        const off = Math.max(Math.abs(px - c[0]), Math.abs(py - c[1]));
        if (off > RIESEN_HULL.x[1] || off < 3) bad.push(`Anfang ${off.toFixed(1)} Felder vom Stamm`);
        const [gx, gy] = [start.b.x + 0.5, start.b.y + 0.5];
        if (Math.hypot(px - gx, py - gy) >= Math.hypot(c[0] - gx, c[1] - gy))
          bad.push('nicht auf der Seite der Gondel');
        if (start.bird.z < c[2] + WALD.tree.crown.base) bad.push('unter der Krone');
      }
      // neben der Gondel: nah, quer neben ihr, auf Höhe des Fensters, im Bild auf jedem Fenster
      for (const t of [0.35, 0.5, 0.65]) {
        const { b, bird } = at(t);
        if (!bird) {
          bad.push(`bei ${t}: kein Specht`);
          continue;
        }
        if (!bird.aloft) bad.push(`bei ${t}: nicht über allen Reihen`);
        const d = Math.hypot(bird.x - b.x, bird.y - b.y);
        if (d < GONDEL_SIZE.hw + 0.2 || d > 1.2) bad.push(`bei ${t}: ${d.toFixed(2)} Felder neben der Gondel`);
        if (bird.z < b.z || bird.z > b.z + GONDEL_SIZE.cap) bad.push(`bei ${t}: nicht auf Höhe des Fensters`);
        const pts: [number, number, number][] = [
          [bird.x, bird.y, bird.z],
          [bird.x, bird.y, bird.z + 0.5],
        ];
        for (const screen of SCREENS) bad.push(...offFrame(b, pts, screen, `bei ${t}`));
      }
      // am Ende wieder in der Krone, danach fort
      const end = at(0.999).bird;
      if (end && Math.max(Math.abs(end.x + 0.5 - c[0]), Math.abs(end.y + 0.5 - c[1])) > RIESEN_HULL.x[1])
        bad.push('am Ende nicht zurück in der Krone');
      if (at(1.01).bird) bad.push('nach dem Höhepunkt noch da');
      expect(bad).toEqual([]);
    },
  );

  it('an jedem Höhepunkt zu sehen, in 2D und 3D: im Bild, in 2D über allen Reihen, in 3D wird Laub davor durchsichtig', () => {
    for (const seed of [1, 2, 3]) {
      const w = waldWorld(seed);
      const s = awake(w);
      const bad: string[] = [];
      for (const m of marksOf(w)) {
        const b = gondelBodies(riding(s, m + 0.5), w, AT).find((x) => x.id === KRONE_ID)!;
        if (!b.aloft) bad.push(`${m}: nicht über allen Reihen`);
        if (!b.seat) bad.push(`${m}: ohne Figur`); // ihr Sitz ist das Ziel des Durchblicks der Figur
        for (const screen of SCREENS) bad.push(...unseen(w, b, screen, `bei ${m}`));
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    }
  });

  it('Station und Baumscheiben: flach und begehbar, Holz, die Ziffer dunkel, nie rot; auf der gewählten eine kleine goldene Eichel', () => {
    const w = waldWorld(1);
    const r = kroneRoute(w)!;
    const halt = r.stops.home;
    const stone = stonesIn(w)[1]!;
    const boxes = [
      ...(gondelDeco(w, w.cell(...halt), ...halt, {} as never) ?? []),
      ...(gondelDeco(w, w.cell(...stone), ...stone, {} as never) ?? []),
    ];
    expect(boxes.length).toBeGreaterThan(8);
    expect(boxes.every((b) => b[2] - w.cell(...halt).h + b[5] <= 0.25)).toBe(true);
    expect(boxes.map((b) => b[6]).filter((c) => !notRed(c))).toEqual([]);
    expect(view.decos?.gondelhalt).toBe(gondelDeco);
    expect(view.decos?.gondelzahl).toBe(gondelDeco);
    // 3D: dieselben Quader, an der Station dazu die Stücke des Seils, die an ihr hängen (#168 Aufgabe C2)
    expect(view3d.decos?.gondelhalt).toBe(seilDeco3d);
    expect(view3d.decos?.gondelzahl).toBe(seilDeco3d);
    expect(seilDeco3d(w, w.cell(...stone), ...stone, {} as never)).toEqual(
      gondelDeco(w, w.cell(...stone), ...stone, {} as never),
    );
    expect(seilDeco3d(w, w.cell(...halt), ...halt, {} as never)).toEqual([
      ...gondelDeco(w, w.cell(...halt), ...halt, {} as never)!,
      ...ropeAtAnchor(w, ...halt),
    ]);
    const s = { ...awake(w), laps: { [KRONE]: 2 } };
    const dot = gondelBodies(s, w, AT).find((b) => b.id === 'krone:wahl')!;
    expect(Math.round(dot.x)).toBe(stone[0]);
    expect(Math.abs(dot.y - stone[1])).toBeLessThan(0.5);
    expect(ALOFT).toBeGreaterThan(0);
  });
});

describe('Eichelgondel: Töne', () => {
  const allScored = (list: readonly (readonly [number, ...unknown[]])[]) => list.map((x) => x[0]);

  it('Holzklang beim Losfahren, Einsteigen, Winken, Ankommen G4 C5, Aussteigen; alles Pentatonik und leise; ein anderes Fahrzeug nicht', () => {
    const ev = (what: Parameters<typeof kroneFx>[0]['what']) => kroneFx({ type: 'ride', what, id: KRONE, x: 0, y: 0 })!;
    expect(allScored(ev('go').score)[0]).toBe(261.63);
    expect(allScored(ev('arrive').score)).toEqual([392, 523.25]);
    for (const what of ['board', 'go', 'wave', 'arrive', 'alight', 'nudge', 'stop', 'snore', 'shoo'] as const)
      for (const [f, , , gain] of ev(what).score) {
        expect(penta(f)).toBe(true);
        expect(gain).toBeLessThanOrEqual(0.1);
      }
    expect(ev('lap').score).toEqual([]); // zwischen den Runden still
    expect(kroneFx({ type: 'ride', what: 'go', id: 'topf', x: 0, y: 0 })).toBeUndefined();
    for (const n of [1, 2, 3]) {
      expect(stoneScore(n)).toHaveLength(n);
      expect(markScore(n).every(([f, len]) => penta(f) && len <= 0.5)).toBe(true);
    }
    expect(view.score?.({ type: 'gondelzahl', x: 0, y: 0, n: 2 })).toEqual(stoneScore(2));
  });

  it('Treffen aus der Gondel: das erste im Takt mit Stimme und Klang des ersten Treffens, weitere still mit Herz, schon getroffene hüpfen still', () => {
    const w = waldWorld(1);
    const s = awake(w);
    const a = s.animals.find((x) => x.species === 'rehkitz')!;
    const cheer = (extra: object) =>
      kroneFx({ type: 'ride', what: 'cheer', id: KRONE, x: a.x, y: a.y, who: a.id, ...extra }, s)!;
    const first = cheer({ persist: true, first: true });
    expect(first.who).toBe(a.id);
    expect(first.heart).toBe(true);
    expect(first.score.length).toBeGreaterThan(4); // Stimme des Rehkitzes und der Klang des ersten Treffens
    expect(cheer({ persist: true })).toEqual({ score: [], who: a.id, heart: true });
    expect(cheer({})).toEqual({ score: [], who: a.id });
  });

  it('unterwegs nichts im Takt (#122): nur jeder Höhepunkt einmal je Runde, in der Reihe, dazwischen still; nach einer Pause still', () => {
    const w = waldWorld(1);
    const fx = new KroneFx();
    const len = kroneRoute(w)!.path.length - 1;
    const s = awake(w);
    const at = (pos: number) =>
      fx.ambient(w, {
        ...s,
        ride: { id: KRONE, phase: 'go', at: 0, pos, speed: 0.8, to: 'out', feast: false, jingleAt: 0, greeted: [] },
      });
    const heard: number[] = [];
    for (let p = 0; p <= len; p += 0.5) if (at(p).length) heard.push(p);
    expect(heard).toHaveLength(3);
    heard.forEach((p, i) => expect(p).toBeGreaterThanOrEqual(marksOf(w)[i]!));
    // nach einer Pause (Sprung im Fortschritt) bleibt es still
    const fx2 = new KroneFx();
    const jump = (pos: number) =>
      fx2.ambient(w, {
        ...s,
        ride: { id: KRONE, phase: 'go', at: 0, pos, speed: 0.8, to: 'out', feast: false, jingleAt: 0, greeted: [] },
      });
    jump(1);
    expect(jump(len - 1)).toEqual([]);
  });
});
