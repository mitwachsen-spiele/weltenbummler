// Schleife mit Halten (#217 Aufgabe 7) im Bild: die echte Runde der Schneeraupe mit den Halten der Probe (`withHalts`,
// worlds/fahrt/mitwachsen-ride-probe.ts), gefahren mit der echten Fahr-Engine und gelesen wie die Spielseite (glatte
// Uhr, 60 Bilder je s, jeder dritte Takt ein Bild zu spät): nie zurück, kein Ruck, nirgends stehen außer an den Halten,
// sanft in jeden Halt und wieder hinaus, nach den Grenzen des Bogen-Guards (mitwachsen-bogen-guard.test.ts). Die Regeln
// prüft worlds/fahrt/mitwachsen-ride-halts.test.ts an einer Runde aus dem Test.
import { describe, expect, it } from 'vitest';
import { animalId } from '../../data/games/mitwachsen';
import { RIDES, type RideId } from '../../data/games/mitwachsen-rides';
import { arcOfBend, bendFor, motionOf, type Bend } from '../../lib/games/bend';
import { glide, glideFrac, ridePos, type Glide } from '../../lib/games/glide-clock';
import type { Ride, RideEvent } from './mitwachsen-pack-types';
import { haltAt, haltsOf, loopOk } from './mitwachsen-ride-kit';
import type { RideRoute, Vehicle } from './mitwachsen-rider';
import { initialState, step, type Cmd, type State } from './mitwachsen-state';
import { standHeight, type World } from './mitwachsen-world';
import { EIS_PACK, FAHRT_PACK, LAVA_PACK, WOLKEN_PACK, worldOf } from './test-worlds';
import { cat, catRoute } from './worlds/eis/mitwachsen-cat';
import { rideRules, rides } from './worlds/fahrt/mitwachsen-ride';
import { HALT_HOLD } from './worlds/fahrt/mitwachsen-ride-halts';
import { topfRoute } from './worlds/lava/mitwachsen-topf';
import { dracheAt } from './worlds/wolken/mitwachsen-drache';
import { haltsFor, withHalts } from './worlds/fahrt/mitwachsen-ride-probe';
import { MAX_ARRIVE, MAX_JERK, MAX_JUMP, MAX_TURN } from './test-bogen';

describe('Probe an der Schneeraupe', () => {
  it('ihre Runde bekommt zwei Halte auf denselben Feldern, die Engine fährt sie', () => {
    const w = worldOf(3, [EIS_PACK]);
    const r = catRoute(w)!;
    const h = withHalts(r);
    const len = r.path.length - 1;
    expect(h.halts).toEqual([Math.round(len / 3), Math.round((2 * len) / 3)]);
    expect(withHalts(r)).toBe(h);
    expect(h.path).toBe(r.path); // dieselben Felder, das Bild bleibt auf dem Bogen der Runde
    expect(loopOk(h)).toBe(true);
    const engine = (vs: readonly Vehicle[]) => ({ vs });
    const probed = (haltsFor(engine as never, 'raupe')([cat]) as unknown as { vs: Vehicle[] }).vs[0]!;
    expect(probed.route(w, { packs: {}, openGates: [] })).toBe(h);
  });
});

// ── Im Bild: die Schneeraupe mit den Halten der Probe, wie die Spielseite sie zeichnet ─────────────────────────────────

/** Bilder je Sekunde und Takt (ms) wie die Spielseite; die Grenzen sind die des Bogen-Guards (test-bogen.ts) */
const FPS = 60;
const TICK_MS = 100;

/**
 * Eine Fahrt der Schneeraupe mit Halten ab dem Halt `at` mit der echten Fahr-Engine, gelesen wie die Spielseite (glatte
 * Uhr, 60 Bilder je s, jeder dritte Takt ein Bild zu spät): je Bild die Stelle im Bild, über das Ende der Runde
 * fortgezählt, und ob sie gerade an einem Halt steht
 */
function picture(w: World, r: RideRoute, at: number) {
  const len = r.path.length - 1;
  const v: Vehicle = { ...cat, route: () => r };
  const engine = rideRules(v);
  const s: State = { ...initialState(w, {}), sleeping: false, wokeAt: -100, tick: 0, animals: [] };
  const seat = haltAt(r, at).seat;
  s.player = { x: seat[0], y: seat[1] + 1, dir: 'n' };
  s.stand = { raupe: at };
  for (const [dx, dy] of [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ] as const)
    if (!r.on.has(`${seat[0] + dx},${seat[1] + dy}`) && standHeight(w, [], seat[0] + dx, seat[1] + dy) !== null) {
      s.player = { x: seat[0] + dx, y: seat[1] + dy, dir: 'n' };
      break;
    }
  const events: RideEvent[] = [];
  const push = { push: (...e: unknown[]) => void events.push(...(e as RideEvent[])) };
  engine.move(s, w, { type: 'move', dir: 'n', fresh: true, tap: true, ride: 'raupe' }, push);
  const out: { p: number; stay: boolean }[] = [];
  let [count, tickAt, k, g, lap, last] = [0, 0, 1, undefined as Glide | undefined, 0, -1];
  for (let f = 1; f < FPS * 600 && s.ride; f++) {
    const t = (f * 1000) / FPS;
    for (let next = k * TICK_MS + (k % 3 === 0 ? 1000 / FPS : 0); next <= t;) {
      s.tick++;
      engine.tick(s, w, push);
      [count, tickAt, k] = [count + 1, next, k + 1];
      next = k * TICK_MS + (k % 3 === 0 ? 1000 / FPS : 0);
    }
    g = glide(g, t, count, tickAt, TICK_MS);
    const ride: Ride | undefined = s.ride;
    if (!ride || ride.phase === 'seated') continue;
    let p = ridePos(ride, { frac: Math.min(1, (t - tickAt) / TICK_MS), glide: glideFrac(g, count) });
    if (p >= len - 1e-9) p = len; // am Ende der Runde ist der erste Halt
    if (last >= 0 && p + lap < last - len / 2) lap += len;
    if (ride.phase === 'arrive' && p + lap >= last && p + lap - last < 1e-9) break; // im Bild angekommen
    last = p + lap;
    out.push({ p: p + lap, stay: !!ride.stay });
  }
  return { frames: out, events, s };
}

describe('Schleife mit Halten im Bild (Schneeraupe, Probe)', () => {
  const w = worldOf(3, [EIS_PACK]);
  const r = withHalts(catRoute(w)!);
  const b: Bend = bendFor(catRoute(w)!)!; // der Bogen der Runde (die Probe ändert nur die Halte)
  const len = r.path.length - 1;
  const arc = (p: number) => {
    const total = arcOfBend(b, len);
    const laps = Math.floor(p / len + 1e-9);
    return laps * total + arcOfBend(b, p - laps * len);
  };

  it.each(haltsOf(r).map((h) => [h]))(
    'ab dem Halt %i: nie zurück, kein Ruck, nirgends stehen außer an den Halten, sanft in jeden Halt (Einfahrt höchstens 3 s)',
    (at) => {
      const { frames, events, s } = picture(w, r, at);
      expect(s.ride?.phase).toBe('arrive'); // im Bild am Halt des Einsteigens angekommen
      expect(s.ride?.pos).toBe(at || r.path.length - 1);
      const problems: string[] = [];
      const d = frames.slice(1).map((f, i) => arc(f.p) - arc(frames[i]!.p));
      d.forEach((x, i) => {
        if (x < -1e-9) problems.push(`zurück bei Bild ${i}: ${x.toFixed(4)}`);
        if (i > 0 && Math.abs(x - d[i - 1]!) > MAX_JERK)
          problems.push(`Ruck bei Bild ${i}: ${(x - d[i - 1]!).toFixed(4)}`);
      });
      // stehen nur am Halt (dort steht es, solange es hält) und am Ende
      const from = d.findIndex((x) => x > 1e-9);
      let run = 0;
      d.forEach((x, i) => {
        run = i > from && x < 1e-9 && !frames[i + 1]!.stay && !frames[i]!.stay ? run + 1 : 0;
        if (run > 2 && i < d.length - 2) problems.push(`steht im Bild bei ${i}`);
      });
      // je Stück von Halt zu Halt: Drehung, Sprung, Einfahrt wie im Guard (Bilder zu 50 ms, jedes dritte)
      const parts: number[][] = [[]];
      frames.forEach((f) => (f.stay ? parts.at(-1)!.length && parts.push([]) : parts.at(-1)!.push(f.p)));
      const pieces = parts.filter((x) => x.length > 10);
      expect(pieces.length).toBe(haltsOf(r).length); // von jedem Halt zum nächsten, zuletzt zurück
      for (const piece of pieces) {
        const base = Math.floor(piece[0]! / len + 1e-9) * len; // Stelle in dieser Runde
        const m = motionOf(
          b,
          piece.filter((_, i) => i % 3 === 0 || i === piece.length - 1).map((p) => p - base),
        );
        if (m.turn > MAX_TURN) problems.push(`Drehung ${m.turn.toFixed(3)}`);
        if (m.jump > MAX_JUMP) problems.push(`Sprung ${m.jump.toFixed(3)}`);
        if (m.arrive > MAX_ARRIVE) problems.push(`Einfahrt ${m.arrive} Bilder`);
      }
      expect(problems).toEqual([]);
      expect(events.filter((e) => e.what === 'halt').length).toBe(haltsOf(r).length - 1);
    },
  );
});

// ── Glitzi an den Halten: Er behält seinen Platz (mit Platz im Fahrzeug an Bord, sonst nebenher) ─────────────────────

describe('Schleife mit Halten: Glitzi behält seinen Platz', () => {
  const DRACHE = animalId('wolken', 'drache');
  const TICK: Cmd = { type: 'tick' };
  /**
   * Das Paket der Fahrzeuge mit der Probe, wie worlds/fahrt/index.ts mit `?entwickler=…&halte=<id>`: `id` hat die Halte
   * von `withHalts`
   */
  const probe = (id: RideId) => ({ ...FAHRT_PACK, rules: { bump: () => false, ride: haltsFor(rides, id) } });
  const CASES = [
    {
      id: 'topf' as RideId, // Glitzi sitzt auf dem Deckelknauf (`perch`)
      world: () => worldOf(1, [EIS_PACK, LAVA_PACK, WOLKEN_PACK]),
      rules: () => [LAVA_PACK, WOLKEN_PACK, probe('topf')],
      route: topfRoute,
      packs: {},
    },
    {
      id: 'raupe' as RideId, // ohne Platz für ihn: Er fliegt nebenher
      world: () => worldOf(3, [EIS_PACK, WOLKEN_PACK]),
      rules: () => [EIS_PACK, WOLKEN_PACK, probe('raupe')],
      route: catRoute,
      packs: { eis: { v: 1, snow: {} } },
    },
  ] as const;

  it.each(CASES.map((c) => [c.id, c] as const))(
    '%s: am Halt unterwegs, beim Weiterfahren und nach dem Aussteigen dort',
    (_, c) => {
      const w = c.world();
      const rules = c.rules();
      const perch = !!RIDES.find((r) => r.id === c.id)?.perch;
      const r = withHalts(c.route(w)!);
      expect(r.halts?.length).toBe(2); // die Probe greift
      const [x, y] = r.seats.home[0]!;
      const base = initialState(w, {
        openGates: ['eis', 'hoehle', 'wolken', 'lava'],
        packs: { ...c.packs, fahrt: { wolken: { stage: 'offen' } }, wolken: { bett: 'lichtung' } },
      });
      const glitzi = (s: State) => s.animals.find((a) => a.id === DRACHE);
      const near = [x + 1, y] as const;
      const d = {
        ...dracheAt([near[0], near[1]], [x, y]),
        buddy: true,
        solo: true,
      } as State['animals'][number];
      let s: State = { ...base, sleeping: false, wokeAt: -100, tick: 5000, player: { x, y, dir: 's' }, animals: [d] };
      const play = (cmd: Cmd) => (s = step(s, w, cmd, undefined, undefined, rules).state);
      play({ type: 'move', dir: 's', fresh: true, tap: true, ride: c.id });
      expect(s.ride?.id).toBe(c.id);
      const bad: string[] = [];
      const check = (when: string) => {
        const g = glitzi(s);
        if (!g?.aloft || g.x !== s.player.x || g.y !== s.player.y) bad.push(`${when}: nicht bei ihr`);
        else if (!!g.aboard !== perch) bad.push(`${when}: ${perch ? 'nicht an Bord' : 'an Bord'}`);
      };
      // bis zum ersten Halt unterwegs, dort die ganze Zeit des Haltens und das Weiterfahren bis zum nächsten
      for (let i = 0; i < 3000 && !s.ride?.stay; i++) play(TICK);
      const first = s.ride!.stay!.at;
      let held = 0;
      for (let i = 0; i < 3000 && s.ride?.stay?.at === first; i++, held++) {
        check(`Halt, Takt ${held}`);
        play(TICK);
      }
      expect(held).toBe(HALT_HOLD);
      for (let i = 0; i < 3000 && s.ride && !s.ride.stay; i++) {
        check(`weiter, Takt ${i}`);
        play(TICK);
      }
      expect(s.ride?.stay).toBeDefined(); // am zweiten Halt
      check('zweiter Halt');
      expect(bad.slice(0, 5)).toEqual([]);
      // dort aussteigen: Er landet neben ihr am Boden, ist wieder freier Begleiter (ohne Locken, sonst flöge er zu Neuem
      // voraus, `lead`; das prüft mitwachsen-sight.ts: Kurz nach dem Aufwachen lockt nichts)
      s = { ...s, wokeAt: s.tick };
      play({ type: 'move', dir: 's', fresh: true, tap: true, ride: c.id });
      expect(s.ride).toBeUndefined();
      for (let i = 0; i < 3; i++) play(TICK);
      const g = glitzi(s)!;
      expect(g.aloft).toBeUndefined();
      expect(g.aboard).toBeUndefined();
      expect(g.buddy).toBe(true);
      expect(Math.max(Math.abs(g.x - s.player.x), Math.abs(g.y - s.player.y))).toBeLessThanOrEqual(3);
    },
  );
});
