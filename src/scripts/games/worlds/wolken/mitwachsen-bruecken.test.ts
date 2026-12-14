// Brückenschalter und klingende Regenbogenbrücken (#34, Nachtrag in docs/games/wolkenwelt.md): je Seed drei Schalter (seit U5 #49 B, C, D)
// am Brückenkopf ihrer Brücke (Seite zum Bett), fest, erreichbar, auf der Insel; alte Spielstände ohne Eintrag: alle
// Brücken blass, aber begehbar; Hineinlaufen schaltet an (gespeichert, Tonleiter, der Regenbogen läuft Band für Band),
// danach klingt jeder Farbstreifen; die Schalter als Sehenswürdigkeiten (Brücke B zuerst, kein Gold beim Hinführen);
// feste Kennungen (#46: alte Stände mit a … e, seit dem Umbau U5 fallen a und e still heraus, `first` ist b);
// Bild (goldener Rand nur, solange aus; Schleier der blassen Brücke; in 3D neu gebaut) und Töne (Pentatonik, kein Rot).
// Reine Regeln über `step` mit der Wolkenwelt, mit eingeschaltetem Schalter.
import type { Cell } from '../../mitwachsen-cell';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Point } from '../../../../data/games/mitwachsen';
import { tryWolken } from '../../../../data/games/mitwachsen-live';
import { RAINBOW_SOFT } from '../../../../data/games/mitwachsen-wolken';
import { SADDLE_GOLD } from '../../../../data/games/worlds/wolken/mitwachsen-drache-model';
import { WOLKEN, type Bridge, type BridgeId } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { haloCompact } from '../../../../lib/games/shade';
import { goalsOf, SIGHT_OF, sightsOf, type Sight } from '../../mitwachsen-sight';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { canStep, createWorld, standHeight, type World } from '../../mitwachsen-world';
import { EIS_PACK, FAHRT_PACK, WOLKEN_PACK, reachable, seedRange, seedsFor } from '../../test-worlds';
import {
  BRIDGE_SIGHTS,
  bridgeSights,
  SWEEP,
  SWEEP_TICKS,
  bandOf,
  reachedAt,
  spansOf,
  sweepsOf,
  switchesOf,
} from './mitwachsen-bruecken';
import {
  PALE,
  SHINE,
  bridgeStamp,
  scaleScore,
  stripeScore,
  sweepBodies,
  switchBoxes,
  veilBoxes,
} from './mitwachsen-bruecken-look';
import { wolkenField } from './mitwachsen-ferry';
import { FRIENDS } from './mitwachsen-freunde';
import { bridgeHead } from './mitwachsen-wolken';
import { BRIDGE_IDS, LIVE_BRIDGES, bettOf, litOf, noteOf, withBett, withLit } from './mitwachsen-wolken-save';

const RULES = [WOLKEN_PACK, FAHRT_PACK];
const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken'];
const TICK: Cmd = { type: 'tick' };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const BRIDGES = WOLKEN.bridges as readonly Bridge[];
const AT = { now: 0, frac: 0, reduced: false, lit: false };

const built = new Map<number, World>();
function worldFor(seed: number): World {
  const old = built.get(seed);
  if (old) return old;
  tryWolken();
  const w = createWorld(seed, [EIS_PACK, WOLKEN_PACK]);
  built.set(seed, w);
  return w;
}

beforeEach(() => tryWolken());
afterEach(() => tryWolken(false));

function run(s: State, w: World, cmds: readonly Cmd[]): { s: State; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, RULES);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}

/** Wach in der Wolkenwelt (Tor offen), mit Spielstand `packs` */
function awake(w: World, packs: Record<string, unknown> = {}): State {
  const s0 = initialState(w, { openGates: [...OPEN], packs, position: [...w.homes.wolken.bed] });
  return run(s0, w, [{ type: 'move', dir: 's' }, TICK, TICK, TICK]).s;
}

/** Die Figur auf einem begehbaren Nachbarfeld von `p`, zu ihm schauend (Tiere dort gehen aus dem Weg) */
function beside(s: State, w: World, p: Point, ok: (q: Point) => boolean = () => true): { s: State; dir: Dir } {
  for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const q: Point = [p[0] - dx, p[1] - dy];
    if (standHeight(w, s.openGates, ...q) === null || !ok(q)) continue;
    const animals = s.animals.filter((a) => a.aloft || a.x !== q[0] || a.y !== q[1]);
    return { s: { ...s, animals, player: { x: q[0], y: q[1], dir } }, dir };
  }
  throw new Error(`kein Platz neben ${key(p)}`);
}

const switchAt = (w: World, n: number): Point => switchesOf(w).find((sw) => sw.n === n)!.at;

describe('Brückenschalter: Lage', () => {
  it.each(seedsFor(seedRange(1, 40)))(
    'Seed %i: drei Schalter (B, C, D), je einer am Brückenkopf seiner Brücke auf der Insel zum Bett hin, fest, zu Fuß erreichbar; jedes Feld einer Brücke weiß, welche es ist',
    (seed) => {
      const w = worldFor(seed);
      const at = wolkenField(w)!;
      const foot = new Set(reachable(w, [], w.homes.wolken.wake[0]!).map(key));
      const bad: string[] = [];
      const all = switchesOf(w);
      const notes = BRIDGES.map((b) => noteOf(b.id));
      if (
        all
          .map((sw) => sw.n)
          .sort()
          .join() !== notes.sort().join()
      )
        bad.push(`Schalter ${all.map((sw) => sw.n).join()}`);
      BRIDGES.forEach((b) => {
        const n = noteOf(b.id);
        const sw = all.find((x) => x.n === n);
        if (!sw) return;
        const c = w.cell(...sw.at);
        if (c.deco !== 'rainbowswitch' || !c.solid || c.ground !== 'cloud' || c.region !== 'wolken')
          bad.push(`${b.from}–${b.to}: ${c.deco} ${c.ground}`);
        const head = at(...bridgeHead(b));
        if (Math.max(Math.abs(head[0] - sw.at[0]), Math.abs(head[1] - sw.at[1])) > 3)
          bad.push(`${b.from}–${b.to}: fern vom Kopf`);
        const isle = WOLKEN.isles[b.from];
        const mid = at(...isle.at);
        if (Math.hypot(sw.at[0] - mid[0], sw.at[1] - mid[1]) >= isle.r - 1)
          bad.push(`${b.from}–${b.to}: nicht auf der Insel`);
        if (!Object.values(DIRS).some(([dx, dy]) => foot.has(key([sw.at[0] + dx, sw.at[1] + dy]))))
          bad.push(`${b.from}–${b.to}: ohne Zugang`);
        const spans = spansOf(w)[n]!;
        if (spans.length < 12) bad.push(`${b.from}–${b.to}: nur ${spans.length} Felder`);
        for (const sp of spans)
          if (w.cell(sp.x, sp.y).note !== n || w.cell(sp.x, sp.y).solid)
            bad.push(`${b.from}–${b.to}: Feld ${sp.x},${sp.y}`);
      });
      for (const [id, p] of w.spawns) if (w.cell(...p).deco === 'rainbowswitch') bad.push(`${id} wohnt im Schalter`);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Spielstand der Brücken (`packs.wolken.bruecken`)', () => {
  it('alte Stände ohne Eintrag und kaputte Einträge: keine Brücke an; anschalten behält Glitzis Bett und alles andere', () => {
    expect([...litOf({})]).toEqual([]);
    expect([...litOf({ wolken: 'kaputt' })]).toEqual([]);
    expect([...litOf({ wolken: { bett: 'eis' } })]).toEqual([]);
    expect([...litOf({ wolken: { bruecken: 'a' } })]).toEqual([]);
    expect([...litOf({ wolken: { bruecken: ['x', 3, 'c', null, 'a'] } })]).toEqual([2]); // A gibt es seit U5 nicht mehr
    const packs = withBett({ eis: { v: 1 }, wolken: { gast: 2 } }, 'hoehle');
    const lit = withLit(withLit(packs, 3), 1);
    expect(lit).toEqual({ eis: { v: 1 }, wolken: { gast: 2, bett: 'hoehle', bruecken: ['b', 'd'] } });
    expect(bettOf(lit)).toBe('hoehle');
    expect(withLit({ wolken: [1] }, 1)).toEqual({ wolken: { bruecken: ['b'] } });
  });
});

describe('Feste Kennungen der Brücken (#46)', () => {
  const AFTER: readonly BridgeId[] = ['b', 'c', 'd']; // seit dem Umbau (U5): A und E fallen weg
  const BEFORE: readonly BridgeId[] = [...BRIDGE_IDS]; // vor U5: alle fünf

  it('jede Brücke hat ihre eigene Kennung; `BRIDGE_IDS` bleibt A … E, die Nummer ist die Stelle dort (B 1, C 2, D 3)', () => {
    expect(BRIDGE_IDS).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(LIVE_BRIDGES).toEqual(BRIDGES.map((b) => b.id));
    expect(new Set(LIVE_BRIDGES).size).toBe(BRIDGES.length);
    for (const id of LIVE_BRIDGES) expect(BRIDGE_IDS).toContain(id);
    expect(BRIDGES.map((b) => [b.id, b.from, b.to].join())).toEqual([
      'b,ankunft,huepf',
      'c,kuschel,blueten',
      'd,huepf,berg',
    ]);
    expect(LIVE_BRIDGES).toEqual(AFTER);
    expect(BRIDGE_IDS.map(noteOf)).toEqual([0, 1, 2, 3, 4]);
    BRIDGES.forEach((b, i) => expect(noteOf(b.id)).toBe(i + 1)); // B, C, D klingen und leuchten wie vor dem Umbau
  });

  it('Stände von vor dem Umbau (`packs.wolken.bruecken`): ein Stand mit A … E lädt B, C, D, Reihenfolge und Doppelte egal; A und E fallen beim nächsten Anschalten still heraus', () => {
    const all = { wolken: { bett: 'wolken', bruecken: ['e', 'd', 'c', 'b', 'a', 'a'] } };
    expect([...litOf(all)].sort()).toEqual([1, 2, 3]);
    expect([...litOf(all, BEFORE)].sort()).toEqual([0, 1, 2, 3, 4]);
    expect(withLit(all, 2)).toEqual({ wolken: { bett: 'wolken', bruecken: ['b', 'c', 'd'] } });
    expect([...litOf({ wolken: { bruecken: ['b', 'd'] } })]).toEqual([1, 3]);
    for (const x of BRIDGE_SIGHTS) expect(x.done!({ ...initialState(worldFor(1)), packs: all })).toBe(true);
  });

  it('seit dem Umbau (nur B, C, D): ein Stand mit nur A und E zeigt keine Brücke an, beim nächsten Anschalten fallen A und E still heraus; B, C, D behalten Nummer und Farbe', () => {
    const old = { eis: { v: 1 }, wolken: { bett: 'eis', bruecken: ['a', 'e'] } };
    expect([...litOf(old, AFTER)]).toEqual([]);
    expect(withLit(old, 1, AFTER)).toEqual({ eis: { v: 1 }, wolken: { bett: 'eis', bruecken: ['b'] } });
    expect([...litOf({ wolken: { bruecken: ['a', 'b', 'c', 'd', 'e'] } }, AFTER)]).toEqual([1, 2, 3]);
    expect([...litOf(old)]).toEqual([]); // seit U5 gibt es A und E nicht mehr
    expect(withLit(old, 1)).toEqual({ eis: { v: 1 }, wolken: { bett: 'eis', bruecken: ['b'] } });
    expect([...litOf(old, BEFORE)]).toEqual([0, 4]); // vor U5 gab es sie
    const after = bridgeSights(BRIDGES.filter((b) => AFTER.includes(b.id)));
    expect(after.map((x) => x.id)).toEqual(BRIDGE_SIGHTS.map((x) => x.id));
    expect(after.map((x) => x.id)).toEqual(['wolken:bruecke-b', 'wolken:bruecke-c', 'wolken:bruecke-d']);
    expect(after.filter((x) => x.first).map((x) => x.id)).toEqual(['wolken:bruecke-b']); // erstes Ziel wird B
    expect(after.map((x) => x.color)).toEqual([RAINBOW_SOFT[1], RAINBOW_SOFT[2], RAINBOW_SOFT[3]]);
    const s = { ...initialState(worldFor(1)), packs: old };
    expect(after.some((x) => x.done!(s))).toBe(false);
  });

  it.each(seedsFor(seedRange(1, 40)))(
    'Seed %i: ein gespeichertes `b` schaltet genau Brücke B (Ankunft → Hüpfwolke) an, Schalter und Felder; ein Stand mit A … E lässt keine blass',
    (seed) => {
      const w = worldFor(seed);
      const at = wolkenField(w)!;
      const bad: string[] = [];
      const one = { packs: { wolken: { bruecken: ['b'] } }, reduced: false };
      const every = { packs: { wolken: { bruecken: [...BRIDGE_IDS] } }, reduced: false };
      for (const b of BRIDGES) {
        const n = noteOf(b.id);
        const lit = b.id === 'b';
        const sw = switchAt(w, n);
        const head = at(...bridgeHead(b));
        if (Math.max(Math.abs(head[0] - sw[0]), Math.abs(head[1] - sw[1])) > 3) bad.push(`${b.id}: Schalter fern`);
        const deco = (packs: Record<string, unknown>) =>
          WOLKEN_PACK.view?.decos.rainbowswitch?.(w, w.cell(...sw), sw[0], sw[1], {
            now: 0,
            reduced: false,
            picked: {},
            packs,
          });
        if (JSON.stringify(deco(one.packs)) !== JSON.stringify(switchBoxes(w.cell(...sw), sw[0], sw[1], lit)))
          bad.push(`${b.id}: Schalter ${lit ? 'aus' : 'an'}`);
        for (const sp of spansOf(w)[n]!) {
          const c = w.cell(sp.x, sp.y);
          if ((veilBoxes(c, sp.x, sp.y, one) === null) !== lit) bad.push(`${b.id}: Feld ${sp.x},${sp.y}`);
          if (veilBoxes(c, sp.x, sp.y, every) !== null) bad.push(`${b.id}: blass trotz A … E`);
        }
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Anschalten und Glockenspiel', () => {
  it.each(seedsFor(seedRange(1, 12)))(
    'Seed %i: blass begehbar ohne Ton; Hineinlaufen schaltet an (gespeichert, Ereignis, die Figur bleibt stehen), nochmal: nur Anstoßen; danach klingt jeder Farbstreifen',
    (seed) => {
      const w = worldFor(seed);
      const s0 = awake(w);
      const bad: string[] = [];
      const B = noteOf('b'); // die erste Brücke (seit U5 B)
      const spans = spansOf(w)[B]!;
      // blass: Die Brücke ist begehbar wie immer, aber still
      const sp = spans.find((q) => standHeight(w, OPEN, q.x, q.y) !== null)!;
      const onto = beside(s0, w, [sp.x, sp.y], (q) => w.cell(...q).ground !== 'rainbow' || w.cell(...q).note === B);
      if (canStep(w, OPEN, onto.s.player.x, onto.s.player.y, sp.x, sp.y)) {
        const r = run(onto.s, w, [{ type: 'move', dir: onto.dir }]);
        if (r.s.player.x !== sp.x || r.s.player.y !== sp.y) bad.push('blasse Brücke nicht begehbar');
        if (r.events.some((e) => e.type === 'stripe')) bad.push('blasse Brücke klingt');
      }
      // anschalten
      const sw = switchAt(w, B);
      const by = beside(s0, w, sw);
      const on = run(by.s, w, [{ type: 'move', dir: by.dir }]);
      if (!on.events.some((e) => e.type === 'bridge' && e.n === B && e.x === sw[0] && e.y === sw[1]))
        bad.push('kein Ereignis');
      if (key([on.s.player.x, on.s.player.y]) !== key([by.s.player.x, by.s.player.y])) bad.push('Figur ging weiter');
      if (JSON.stringify((on.s.packs.wolken as { bruecken?: unknown }).bruecken) !== '["b"]')
        bad.push('nicht gespeichert');
      const again = run(on.s, w, [{ type: 'move', dir: by.dir }]);
      if (again.events.some((e) => e.type === 'bridge')) bad.push('zweimal an');
      if (!again.events.some((e) => e.type === 'bump')) bad.push('kein Anstoßen');
      // angeschaltet: Jedes Betreten eines Felds der Brücke klingt mit seinem Band
      const lit = { ...onto.s, packs: on.s.packs };
      if (canStep(w, OPEN, lit.player.x, lit.player.y, sp.x, sp.y)) {
        const r = run(lit, w, [{ type: 'move', dir: onto.dir }]);
        const e = r.events.find((x) => x.type === 'stripe');
        if (!e || e.type !== 'stripe' || e.band !== sp.band || e.x !== sp.x) bad.push('Farbstreifen still');
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('eine andere angeschaltete Brücke lässt diese still; nur die Figur bringt sie zum Klingen; das Band kommt aus der Farbe', () => {
    const w = worldFor(1);
    const s = awake(w, withLit({}, 2));
    const sp = spansOf(w)[1]!.find((q) => standHeight(w, OPEN, q.x, q.y) !== null)!; // B
    const onto = beside(s, w, [sp.x, sp.y]);
    const r = run(onto.s, w, [{ type: 'move', dir: onto.dir }]);
    expect(r.events.some((e) => e.type === 'stripe')).toBe(false);
    RAINBOW_SOFT.forEach((color, band) => expect(bandOf({ ground: 'rainbow', color })).toBe(band));
    expect(bandOf({ ground: 'cloud', color: RAINBOW_SOFT[0] })).toBeUndefined();
  });
});

describe('Hinführen zu den Schaltern', () => {
  const sights: Sight[] = sightsOf([WOLKEN_PACK]);

  it('jeder Schalter ist eine Sehenswürdigkeit mit eigener Kennung, gefunden heißt angeschaltet; die Ereignisse stehen in `SIGHT_OF`', () => {
    expect(BRIDGE_SIGHTS.map((x) => x.id)).toEqual(BRIDGES.map((b) => `wolken:bruecke-${b.id}`));
    expect((WOLKEN_PACK.sights ?? []).map((x) => x.id)).toEqual(expect.arrayContaining(BRIDGE_SIGHTS.map((x) => x.id)));
    expect(SIGHT_OF.bridge).toBeNull();
    expect(SIGHT_OF.stripe).toBeNull();
    expect(BRIDGE_SIGHTS.filter((x) => x.first).map((x) => x.id)).toEqual(['wolken:bruecke-b']); // seit U5 B (#46)
    for (const x of BRIDGE_SIGHTS) expect(RAINBOW_SOFT as readonly string[]).toContain(x.color);
  });

  it.each(seedsFor(seedRange(1, 40)))(
    'Seed %i: in der Wolkenwelt lockt zuerst der Schalter von Brücke B (vom Bett und von der Ankunftswolke aus, vor den neuen Freunden an D); angeschaltet lockt er nicht mehr',
    (seed) => {
      const w = worldFor(seed);
      const s = awake(w);
      const bad: string[] = [];
      const first = switchAt(w, noteOf('b'));
      const arrive = wolkenField(w)!(...WOLKEN.isles.ankunft.at);
      for (const p of [w.homes.wolken.bed, arrive]) {
        const here = { ...s, player: { ...s.player, x: p[0], y: p[1] } };
        const goals = goalsOf(here, w, sights).map((g) => g.sight.id);
        if (goals[0] !== 'wolken:bruecke-b') bad.push(`von ${key(p)} zuerst ${goals[0]}`);
        if (goals.indexOf(FRIENDS) < goals.indexOf('wolken:bruecke-b')) bad.push('Freunde vor B');
        for (const id of LIVE_BRIDGES) if (!goals.includes(`wolken:bruecke-${id}`)) bad.push(`${id} lockt nicht`);
        for (const id of ['a', 'e']) if (goals.includes(`wolken:bruecke-${id}`)) bad.push(`${id} lockt (fiel weg)`);
        const after = goalsOf({ ...here, packs: withLit({}, noteOf('b')) }, w, sights).map((g) => g.sight.id);
        if (after.includes('wolken:bruecke-b')) bad.push('B lockt nach dem Anschalten');
      }
      const goal = goalsOf(s, w, sights).find((g) => g.sight.id === 'wolken:bruecke-b')!;
      if (key(goal.at) !== key(first)) bad.push('Ziel nicht am Schalter');
      const call = goal.sight.call(w, first);
      if (call.type !== 'bridge' || call.n !== noteOf('b')) bad.push('Ruf');
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Bild der Brücken', () => {
  it('Schalter: Wolkensockel und Kristall in den Bändern ohne Rot; aus: blass, goldener Rand; an: bunt, Glanz in Vanille, kein Gold; bleibt im Feld', () => {
    const c = { h: 2, ground: 'cloud', deco: 'rainbowswitch', region: 'wolken', solid: true, note: 1 } as const;
    const off = switchBoxes(c, 4, 7, false);
    const on = switchBoxes(c, 4, 7, true);
    const gold = (bs: readonly (readonly unknown[])[]) =>
      bs.filter((b) => b[6] === SADDLE_GOLD || b[7] === SADDLE_GOLD);
    expect(gold(off).length).toBe(4);
    expect(gold(on)).toEqual([]);
    expect(new Set(on.filter((b) => b[9]?.skin === 'eisblock').map((b) => b[6]))).toEqual(new Set(RAINBOW_SOFT));
    expect(
      off.filter((b) => b[9]?.skin === 'eisblock').some((b) => (RAINBOW_SOFT as readonly string[]).includes(b[6])),
    ).toBe(false);
    expect(on.filter((b) => b[9]?.halo).every((b) => b[6] === SHINE && haloCompact(b[3], b[4], b[5]))).toBe(true);
    expect(off.some((b) => b[9]?.halo)).toBe(false);
    for (const b of [...off, ...on]) {
      expect(b[0] >= 4 && b[0] + b[3] <= 5 && b[1] >= 7 && b[1] + b[4] <= 8).toBe(true);
      expect(['#ff0000', '#e53935']).not.toContain(b[6]);
    }
    expect(
      WOLKEN_PACK.view?.decos.rainbowswitch?.(worldFor(1), c, 4, 7, {
        now: 0,
        reduced: false,
        picked: {},
        packs: withLit({}, 1),
      }),
    ).toEqual(on);
  });

  it('blasse Brücke: Schleier je Feld in der blassen Farbe seines Bands, solange ihr Schalter aus ist; in 3D neu gebaut, wenn eine angeht', () => {
    const c = {
      h: 1,
      ground: 'rainbow',
      color: RAINBOW_SOFT[3],
      deco: null,
      region: 'wolken',
      solid: false,
      note: 3,
    } as const;
    const at = { packs: {}, reduced: false };
    expect(veilBoxes(c, 2, 3, at)).toEqual([[2, 3, 1, 1, 1, 0.03, ...PALE[3]!]]);
    expect(veilBoxes(c, 2, 3, { ...at, packs: withLit({}, 3) })).toBeNull();
    expect(veilBoxes(c, 2, 3, { ...at, packs: withLit({}, 1) })).not.toBeNull();
    expect(veilBoxes({ ...c, ground: 'cloud' }, 2, 3, at)).toBeNull();
    // blass heißt heller als das Band, in jedem Kanal
    PALE.forEach(([side, top], band) =>
      [1, 3, 5].forEach((i) => {
        const of = (hex: string) => parseInt(hex.slice(i, i + 2), 16);
        expect(of(side)).toBeGreaterThan(of(RAINBOW_SOFT[band]!) - 1);
        expect(of(top)).toBeGreaterThanOrEqual(of(side));
      }),
    );
    expect(bridgeStamp({})).not.toBe(bridgeStamp(withLit({}, 2)));
    // die Ansicht fragt zuerst nach dem Schleier, auf der Bahn der Rutsche nach ihrer Rinne (#175 D5)
    const veilCell = { h: 2, ground: 'rainbow', color: RAINBOW_SOFT[1], note: 0, region: 'wolken' } as Cell;
    expect(WOLKEN_PACK.view?.rails?.(veilCell, 3, 4, at)).toEqual(veilBoxes(veilCell, 3, 4, at));
    expect(veilBoxes(veilCell, 3, 4, at)).not.toBeNull();
  });

  it('der Regenbogen läuft Band für Band über eine Brücke, die angeht, gut 2 s; vorher war, was an ist, schon an; bei reduzierter Bewegung gleich ganz', () => {
    const w = createWorld(3, [EIS_PACK, WOLKEN_PACK]); // eigene Welt: Das Bild merkt sich je Welt, was es schon sah
    const s = { ...awake(w, withLit({}, 2)), tick: 100 };
    expect(sweepsOf(w, s.packs, 100).size).toBe(0); // erster Blick: C ist schon an, läuft nicht
    expect(sweepBodies(s, w, AT)).toEqual([]);
    const lit = { ...s, packs: withLit(s.packs, 1), tick: 101 };
    const spans = spansOf(w)[1]!;
    const first = sweepBodies(lit, w, AT);
    const veils = first.filter((b) => b.key.startsWith('wolken:schleier')).length;
    expect(veils).toBe(spans.filter((sp) => reachedAt(sp) > 0).length); // noch fast alles blass
    expect(veils).toBeGreaterThan(spans.length - 4);
    const mid = sweepBodies({ ...lit, tick: 101 + SWEEP.band * 2 + 1 }, w, AT);
    const veiled = new Set(mid.filter((b) => b.key.startsWith('wolken:schleier')).map((b) => `${b.x},${b.y}`));
    for (const sp of spans) {
      const left = reachedAt(sp) - (SWEEP.band * 2 + 1);
      expect(veiled.has(`${sp.x},${sp.y}`)).toBe(left > 0);
    }
    // Band für Band: das erste vorn schon bunt, das letzte noch ganz blass
    expect(spans.filter((sp) => sp.band === 0 && sp.t < 0.5).some((sp) => veiled.has(`${sp.x},${sp.y}`))).toBe(false);
    expect(spans.filter((sp) => sp.band === 5).every((sp) => veiled.has(`${sp.x},${sp.y}`))).toBe(true);
    expect(mid.some((b) => b.key === 'wolken:glanz')).toBe(true);
    expect(sweepBodies({ ...lit, tick: 102 }, w, { ...AT, reduced: true })).toEqual([]);
    expect(sweepBodies({ ...lit, tick: 101 + SWEEP_TICKS + 1 }, w, AT)).toEqual([]);
    expect(SWEEP_TICKS).toBeGreaterThanOrEqual(20);
    expect(SWEEP_TICKS).toBeLessThanOrEqual(30);
  });

  it('Töne: die Tonleiter C5 D5 E5 G5 A5 C6 im Takt der Bänder, dann ein heller Klang; ein Farbstreifen klingt mit dem Ton seines Bands', () => {
    const scale = scaleScore();
    expect(scale.slice(0, 6).map((t) => t[0])).toEqual([523.25, 587.33, 659.25, 783.99, 880, 1046.5]);
    expect(scale.slice(0, 6).map((t) => t[5])).toEqual([0, 1, 2, 3, 4, 5].map((i) => (i * SWEEP.band) / 10));
    expect(scale).toHaveLength(7);
    for (let band = 0; band < 6; band++) expect(stripeScore(band)[0]![0]).toBe(scale[band]![0]);
    for (const t of [...scale, ...stripeScore(2)]) expect(t[3]).toBeLessThanOrEqual(0.06);
    const view = WOLKEN_PACK.view!;
    expect(view.score?.({ type: 'bridge', x: 0, y: 0, n: 0 })).toEqual(scale);
    expect(view.score?.({ type: 'stripe', x: 0, y: 0, band: 4 })).toEqual(stripeScore(4));
  });
});
