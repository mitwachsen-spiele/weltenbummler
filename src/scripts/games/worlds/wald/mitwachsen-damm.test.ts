// Die Damm-Aufgabe am Biberteich (#255 X6e, mitwachsen-damm.ts und mitwachsen-damm-look.ts): nur mit `BIBERBAU_LIVE`;
// der Haufen am Ufer, vier Lücken auf dem Damm, ein Bündel in der Hand, keine Reihenfolge, nichts ändert ein Feld; die
// Tür des Biberbaus wacht erst, wenn der Damm zu ist. Bild: kein Gold, die Seerosen gehen auf, abends die Biberfamilie.
import { afterEach, describe, expect, it } from 'vitest';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { STAGE_PLACES } from '../../../../data/games/mitwachsen-stage';
import { placeReady } from '../../mitwachsen-stage-door';
import { initialState, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { BIBERBAU_PACK, WALD_PACK, seedsFor } from '../../test-worlds';
import {
  DAMM_SIGHT,
  DAMM_THINGS,
  LUECKEN,
  closedOf,
  dammOf,
  dammTick,
  dammZu,
  forgetDamm,
  heldStoecke,
  stoeckeOf,
  withClosed,
} from './mitwachsen-damm';
import { ABEND, dammBodies, dammScore, seerosenOf } from './mitwachsen-damm-look';
import { pack } from './index';
import { view } from './view-2d';

afterEach(() => {
  tryInside('biberbau', false);
  forgetDamm();
});

const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const AT = { now: 0, frac: 0, reduced: false, lit: true };
const GOLDS = ['#ffd45a', '#f0a531', '#b46a0c', '#ffd47e'];

function world(seed = 1): World {
  tryInside('biberbau');
  return createWorld(seed, [WALD_PACK, BIBERBAU_PACK]);
}
const stateIn = (w: World, packs: Record<string, unknown> = {}): State =>
  initialState(w, { openGates: ['wald'], packs }, 1, 3);
/** Die Figur auf das Feld `p` stellen und einen Takt laufen lassen */
function stand(s: State, w: World, p: readonly [number, number]): GameEvent[] {
  s.player = { ...s.player, x: p[0], y: p[1] };
  const events: GameEvent[] = [];
  dammTick(s, w, events);
  s.tick += 1;
  return events;
}

describe('der Damm in der Welt (in jedem Seed)', () => {
  it.each(seedsFor(Array.from({ length: 40 }, (_, i) => i + 1)))(
    'Seed %i: drei Felder Damm in einer Reihe, vier Lücken, der Haufen am Ufer gleich am Ende',
    (seed) => {
      const w = world(seed);
      const d = dammOf(w)!;
      expect(d, 'Damm').not.toBeNull();
      expect(d.cells).toHaveLength(3);
      expect(d.gaps).toHaveLength(LUECKEN);
      // eine Lücke am ersten Feld, zwei in der Mitte, eine am letzten
      expect(d.gaps.map((g) => d.cells.findIndex((c) => key(c) === key(g.at)))).toEqual([0, 1, 1, 2]);
      for (const g of d.gaps) {
        expect(g.t).toBeGreaterThanOrEqual(0);
        expect(g.t).toBeLessThan(1);
      }
      // der Haufen: begehbar, kein Wasser, kein Ding, gleich hinter einem Ende des Damms
      const c = w.cell(...d.heap);
      expect(c).toMatchObject({ solid: false, deco: null });
      expect(c.ground).not.toBe('water');
      const ends = [d.cells[0]!, d.cells[2]!];
      expect(ends.some((e) => Math.abs(e[0] - d.heap[0]) + Math.abs(e[1] - d.heap[1]) === 1)).toBe(true);
      // zum Teich: auf der Seite der Biberburg liegt Wasser
      expect(seerosenOf(w, d).length).toBe(2 * LUECKEN);
      for (const p of seerosenOf(w, d)) expect(w.cell(...p).ground).toBe('water');
    },
  );

  it('kein Feld ändert sich durch die Aufgabe: Welt mit und ohne geschlossenen Damm gleich gebaut', () => {
    const w = world(1);
    const again = createWorld(1, [WALD_PACK, BIBERBAU_PACK], withClosed({}, [0, 1, 2, 3]));
    const d = dammOf(w)!;
    for (const p of [...d.cells, d.heap]) expect(again.cell(...p)).toEqual(w.cell(...p));
  });
});

describe('Holen und Schließen', () => {
  it('ohne Schalter: nichts (kein Bündel, keine Lücke, kein Bild, kein Hinführen)', () => {
    const w = world(1);
    const d = dammOf(w)!;
    tryInside('biberbau', false);
    const s = stateIn(w);
    expect(stand(s, w, d.heap)).toEqual([]);
    expect(s.thing).toBeUndefined();
    expect(dammBodies(s, w, AT)).toEqual([]);
    expect(DAMM_SIGHT.ready?.(s, w)).toBe(false);
  });

  it('auf dem Haufen ein Bündel mit so vielen Stöcken, wie Lücken offen sind; einmal je Betreten ein Rascheln', () => {
    const w = world(1);
    const d = dammOf(w)!;
    const s = stateIn(w, withClosed({}, [1]));
    expect(stand(s, w, d.heap)).toEqual([{ type: 'waldamm', x: d.heap[0], y: d.heap[1], was: 'nehmen' }]);
    expect(s.thing).toBe(stoeckeOf(3));
    expect(heldStoecke(s)).toBe(3);
    expect(stand(s, w, d.heap)).toEqual([]); // stehen bleiben: nichts mehr
  });

  it('über den Damm: jede offene Lücke des Felds ein „tock“, keine Reihenfolge, die letzte „zu“; übrige Stöcke bleiben', () => {
    const w = world(1);
    const d = dammOf(w)!;
    const s = stateIn(w);
    stand(s, w, d.heap);
    expect(heldStoecke(s)).toBe(4);
    // von hinten nach vorn über den Damm
    const last = stand(s, w, d.cells[2]!);
    expect(last).toEqual([expect.objectContaining({ type: 'waldamm', was: 'tock', n: 1 })]);
    expect([...closedOf(s.packs)]).toEqual([3]);
    expect(heldStoecke(s)).toBe(3);
    expect(stand(s, w, d.cells[2]!)).toEqual([]); // stehen bleiben: nichts
    const mid = stand(s, w, d.cells[1]!);
    expect(mid.map((e) => (e.type === 'waldamm' ? [e.was, e.n] : []))).toEqual([
      ['tock', 2],
      ['tock', 3],
    ]);
    expect(heldStoecke(s)).toBe(1);
    expect(dammZu(s.packs)).toBe(false);
    const done = stand(s, w, d.cells[0]!);
    expect(done).toEqual([expect.objectContaining({ was: 'zu', n: 4 })]);
    expect(dammZu(s.packs)).toBe(true);
    expect(s.thing).toBeUndefined();
    // danach gibt der Haufen nichts mehr
    expect(stand(s, w, d.heap)).toEqual([]);
    expect(s.thing).toBeUndefined();
  });

  it('mit leeren Händen auf dem Damm: nichts geschieht, wie immer darüber laufen', () => {
    const w = world(1);
    const d = dammOf(w)!;
    const s = stateIn(w);
    for (const c of d.cells) expect(stand(s, w, c)).toEqual([]);
    expect(closedOf(s.packs).size).toBe(0);
  });

  it('der Spielstand: kaputte Einträge zählen nicht, andere Einträge der Wald-Welt bleiben', () => {
    expect([...closedOf({ wald: { damm: [0, 9, -1, 'x', 2.5, 2] } })]).toEqual([0, 2]);
    expect(closedOf({ wald: 'kaputt' }).size).toBe(0);
    const p = withClosed({ wald: { gefahren: true, damm: [2] } }, [0, 2]);
    expect(p).toEqual({ wald: { gefahren: true, damm: [0, 2] } });
  });

  it('das Bündel bleibt im Wald (`Thing.realm`), ein bis vier Stöcke, kein Gold', () => {
    expect(Object.keys(DAMM_THINGS).sort()).toEqual([1, 2, 3, 4].map(stoeckeOf).sort());
    for (const t of Object.values(DAMM_THINGS)) {
      expect(t.realm).toBe('wald');
      for (const p of t.parts) expect(GOLDS).not.toContain(p[6]);
    }
    expect(pack.things).toBe(DAMM_THINGS);
    expect(pack.rules?.inside?.tick).toBe(dammTick);
  });
});

describe('die Tür des Biberbaus wacht erst mit dem Damm (Hub-Seite: „Ist der Damm zu und Jonas hat geschlafen“)', () => {
  const place = STAGE_PLACES.find((p) => p.id === 'biberbau')!;
  it('verlangt alle vier Lücken in `packs.wald.damm`', () => {
    expect(place.ready).toEqual({ pack: 'wald', key: 'damm', ids: [0, 1, 2, 3] });
    expect(placeReady({}, place)).toBe(false);
    expect(placeReady(withClosed({}, [0, 1, 2]), place)).toBe(false);
    expect(placeReady(withClosed({}, [3, 1, 0, 2]), place)).toBe(true);
    expect(dammZu(withClosed({}, [0, 1, 2, 3]))).toBe(true);
  });
});

describe('Bild und Ton', () => {
  it('Haufen und offene Lücken, nach und nach Stöcke, steigendes Wasser und offene Seerosen; nirgends Gold', () => {
    const w = world(1);
    const d = dammOf(w)!;
    const ids = (packs: Record<string, unknown>) => dammBodies(stateIn(w, packs), w, AT).map((b) => b.id);
    const open = ids({});
    expect(open).toContain('wald:damm-haufen');
    expect(open.filter((i) => i.startsWith('wald:damm-luecke'))).toHaveLength(3);
    expect(open.filter((i) => i.startsWith('wald:damm-wasser'))).toHaveLength(0);
    expect(open.filter((i) => i.startsWith('wald:damm-seerose'))).toHaveLength(2 * LUECKEN);
    const half = dammBodies(stateIn(w, withClosed({}, [0, 2])), w, AT);
    expect(half.some((b) => b.id.startsWith('wald:damm-wasser'))).toBe(true);
    expect(half.filter((b) => b.id.startsWith('wald:damm-seerose') && b.key.endsWith(':true'))).toHaveLength(4);
    const zu = dammBodies(stateIn(w, withClosed({}, [0, 1, 2, 3])), w, AT);
    expect(zu.some((b) => b.id === 'wald:damm-haufen')).toBe(false);
    for (const b of [...half, ...zu]) for (const p of b.parts) expect(GOLDS, b.id).not.toContain(p[6]);
    expect(d.cells).toHaveLength(3);
  });

  it('abends sitzt die Biberfamilie auf dem Damm (drei, der große in der Mitte), nur wenn er zu ist', () => {
    const w = world(1);
    const biber = (packs: Record<string, unknown>, evening: number) =>
      dammBodies({ ...stateIn(w, packs), sleeping: false }, w, { ...AT, evening }).filter((b) =>
        b.id.startsWith('wald:damm-biber'),
      );
    const zu = withClosed({}, [0, 1, 2, 3]);
    expect(biber(zu, 0)).toHaveLength(0);
    expect(biber(withClosed({}, [0, 1, 2]), 1)).toHaveLength(0);
    const fam = biber(zu, ABEND);
    expect(fam).toHaveLength(3);
    expect(fam[1]!.key).toBe('wald:damm-biber:1.25');
  });

  it('Töne nur als Antwort, leise, aus der C-Pentatonik; je Lücke ein Ton höher, die letzte mit C5', () => {
    const PENTA = [0, 2, 4, 7, 9];
    const inPenta = (hz: number) => PENTA.includes(((Math.round(12 * Math.log2(hz / 261.63)) % 12) + 12) % 12);
    for (const was of ['nehmen', 'tock', 'zu'] as const)
      for (const n of [1, 2, 3, 4]) {
        const score = dammScore({ type: 'waldamm', x: 0, y: 0, was, n })!;
        expect(score.length).toBeGreaterThan(0);
        for (const [hz, , , gain, glide] of score) {
          expect(inPenta(hz), `${was} ${n} ${hz}`).toBe(true);
          // wohin ein Ton gleitet (ab einem Ganzton), liegt auch in der Pentatonik
          if (Math.abs(12 * Math.log2(glide)) >= 2) expect(inPenta(hz * glide), `${was} bis ${hz * glide}`).toBe(true);
          expect(gain).toBeLessThanOrEqual(0.04);
        }
      }
    const tock = (n: number) => dammScore({ type: 'waldamm', x: 0, y: 0, was: 'tock', n })![0]![0];
    expect([1, 2, 3, 4].map(tock)).toEqual([261.63, 293.66, 329.63, 392]);
    expect(dammScore({ type: 'waldamm', x: 0, y: 0, was: 'zu', n: 4 })!.at(-1)![0]).toBe(523.25);
    // das Wald-Bild spielt sie (`view.score`)
    expect(view.score!({ type: 'waldamm', x: 0, y: 0, was: 'tock', n: 1 })).toEqual(
      dammScore({ type: 'waldamm', x: 0, y: 0, was: 'tock', n: 1 }),
    );
  });
});
