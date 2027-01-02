// Lichternetz, Schritt d „Zone 4 mit der Geschichte“ (#255 X7d, Plan docs/games/lichternetz.md): das Herz gebaut (der
// große Fadenknoten und die Schleierdame fest auf der Höhe des Schlussraums, das Loch `W` offen), die Geschichte (drei
// Knoten wecken, ihre Fäden leuchten bis ins Herz, das Herz wacht auf, wenn Jonas es sieht, draußen das Andenken), die
// Schleierdame, der Fadenvorhang mit dem Wegweiser, Bild und Ton (das Andenken draußen am Weltenpilz prüft
// mitwachsen-lichternetz-live.test.ts, weil es im Paket des Pilzwalds liegt). Nur mit `tryInside('lichternetz')`; ohne
// Schalter prüft mitwachsen-lichternetz-live.test.ts den Abdruck.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD, type Point } from '../../../../data/games/mitwachsen';
import { tryInside, tryWegweiser } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { DIRS } from '../../../../lib/games/front';
import { SLIDE } from '../../mitwachsen-inside-geheim';
import { insideGrid } from '../../mitwachsen-inside-look';
import { planArea, zoneOf } from '../../mitwachsen-inside-zonen';
import type { RideAt } from '../../mitwachsen-ride-view';
import { keepsakes } from '../../mitwachsen-stage-door';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { LICHTERNETZ_PACK, PILZE_PACK } from '../../test-worlds';
import { BED } from '../../mitwachsen-inside';
import { FADENVORHANG, HERZKNOTEN, LICHTERNETZ_PLACE, SCHLEIERDAME, VORHANG, WALK } from './mitwachsen-lichternetz';
import { HERZ as HERZ_PLAN } from './mitwachsen-lichternetz-zonen';
import { cellOf } from './mitwachsen-lichternetz-bau';
import {
  DONE,
  FADEN,
  HERZ,
  KNOTEN_IDS,
  WACH,
  geschichteOf,
  herzWach,
  lichternetzSettle,
  lichternetzStory,
  vorhangOf,
  wachCount,
} from './mitwachsen-lichternetz-geschichte';
import {
  FADEN_FORM,
  GESCHICHTE_COLORS,
  GESCHICHTE_TOENE,
  boxesIn,
  geschichteBodies,
  geschichteScore,
  herzknotenBoxes,
  sporenBoxes,
  vorhangParts,
} from './mitwachsen-lichternetz-geschichte-look';
import { DAME_COLORS, DAME_FORM, dameParts, damePose } from './mitwachsen-lichternetz-dame-look';
import {
  LICHTERNETZ_NOTES,
  LICHTERNETZ_WALLS,
  lichternetzCells,
  lichternetzOrtAt,
  ortOf,
} from './mitwachsen-lichternetz-look';
import { DAME_NAH, lichternetzWesenOf } from './mitwachsen-lichternetz-wesen';
import {
  LICHTERNETZ_WESEN_TOENE,
  lichternetzWesenBodies,
  lichternetzWesenScore,
} from './mitwachsen-lichternetz-wesen-look';

beforeEach(() => tryInside('lichternetz'));
afterEach(() => {
  tryInside('lichternetz', false);
  tryWegweiser(false);
});

const PACKS = [PILZE_PACK, LICHTERNETZ_PACK] as const;
const worlds = new Map<number, World>();
const world = (seed = 1) => {
  let w = worlds.get(seed);
  if (!w) worlds.set(seed, (w = createWorld(seed, PACKS)));
  return w;
};
const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;
const zone = (w: World, p: Point) => zoneOf(w, 'lichternetz', LICHTERNETZ_PLACE, p);
const GOLDS = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light];
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: true };
const STILL: RideAt = { ...AT, reduced: true };

/** Wach an Feld `p`, Stufe 4, die Klappe wach; dazu ein Stand der Pakete */
function at(w: World, p: readonly [number, number], dir: State['player']['dir'] = 'n', packs = {}): State {
  const s = initialState(w, { openGates: ['pilze'], packs: { innen: { wach: ['lichternetz'] }, ...packs } }, 1, 4);
  return { ...s, sleeping: false, wokeAt: -1000, player: { x: p[0], y: p[1], dir } };
}
function go(w: World, s: State, ...cmds: Cmd[]): { s: State; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, PACKS);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}
const ticks = (n: number): Cmd[] => Array.from({ length: n }, () => ({ type: 'tick' }) as const);
const said = (events: GameEvent[], who: string) =>
  events.filter((e) => e.type === 'innenwesen' && e.who === who && e.act === 'antwort');
/** Neben einen Knoten stellen und in ihn hineinlaufen (ein Schritt, ein Takt) */
function wake(w: World, s: State, id: string): { s: State; events: GameEvent[] } {
  const k = lichternetzStory(w).knoten.find((x) => x.id === id)!;
  const [x, y] = k.cells[0]!;
  for (const d of ['n', 'e', 's', 'w'] as const) {
    const [dx, dy] = DIRS[d];
    const from: Point = [x - dx, y - dy];
    if (w.realm(...from) !== 'lichternetz' || w.cell(...from).solid) continue;
    if (k.cells.some((c) => key(c) === key(from))) continue;
    return go(w, { ...s, player: { x: from[0], y: from[1], dir: d } }, { type: 'move', dir: d }, { type: 'tick' });
  }
  throw new Error(`kein Feld neben ${id}`);
}
/** Im Herz vor dem großen Fadenknoten (an der 9) */
const nine = (w: World) => lichternetzCells(w, '9')[0]!;

describe('Bau: das Herz des Netzes (#255 X7d)', () => {
  it('Fadenknoten und Schleierdame fest auf der Höhe des Schlussraums, der Vorhang Wand, alles andere wie im Plan', () => {
    const w = world();
    const floor = w.cell(...nine(w)).h;
    for (const ch of [HERZKNOTEN, SCHLEIERDAME]) {
      const cells = lichternetzCells(w, ch);
      expect(cells, ch).toHaveLength(ch === HERZKNOTEN ? 16 : 4);
      for (const p of cells)
        expect(w.cell(...p), key(p)).toMatchObject({ solid: true, h: floor, region: 'lichternetz' });
    }
    expect(cellOf(HERZKNOTEN, 1)).toMatchObject({ h: 2, solid: true, region: 'lichternetz' });
    for (const p of lichternetzCells(w, VORHANG.wall))
      expect(w.cell(...p)).toMatchObject({ solid: true, region: 'border' });
    const grid = insideGrid(w, w.insides!.get('lichternetz')!);
    const open = grid.floors.filter((p) => !w.cell(...p).solid && zone(w, p) === 'herz');
    expect(open).toHaveLength(planArea(HERZ_PLAN, (ch) => WALK.has(ch) && ch !== BED));
  });

  it('Räume: der Gang (8) im Block, der Schlussraum (9), die Sporenkammer; Wände in dämmrigem Lila', () => {
    expect(ortOf(17, 23, 'herz')).toBe('herzgang');
    expect(ortOf(17, 13, 'herz')).toBe('herz');
    expect(ortOf(35, 21, 'herz')).toBe('sporen');
    const w = world();
    const grid = insideGrid(w, w.insides!.get('lichternetz')!);
    expect(lichternetzOrtAt(w, grid, nine(w))).toBe('herz');
    expect(lichternetzOrtAt(w, grid, lichternetzCells(w, '8')[0]!)).toBe('herzgang');
    expect(lichternetzOrtAt(w, grid, lichternetzCells(w, 'E')[0]!)).toBe('sporen');
    for (const o of ['herz', 'herzgang', 'sporen'] as const)
      for (const c of [LICHTERNETZ_NOTES[o].band, ...LICHTERNETZ_NOTES[o].floor]) expect(GOLDS).not.toContain(c);
    expect(LICHTERNETZ_WALLS.herz.color).not.toBe(LICHTERNETZ_WALLS.lamellensaal.color);
  });

  it('die Orte der Geschichte: drei Knoten mit ihrem Faden bis zum Loch tiefer hinein, im Herz der Weg zum Knoten', () => {
    const w = world();
    const story = lichternetzStory(w);
    expect(story.knoten.map((k) => [k.id, k.floor])).toEqual([
      ['knoten-1', 'fadengaenge'],
      ['knoten-2', 'knollenkeller'],
      ['knoten-3', 'lamellensaal'],
    ]);
    const holes = { fadengaenge: 'U', knollenkeller: 'V', lamellensaal: 'W' } as const;
    for (const k of story.knoten) {
      expect(k.cells).toHaveLength(4);
      expect(k.faden.length, k.id).toBeGreaterThan(3);
      expect(k.cells.map(key)).toContain(key(k.faden[0]!)); // der Faden beginnt am Knoten
      const end = k.faden.at(-1)!;
      expect(lichternetzCells(w, holes[k.floor as keyof typeof holes], k.floor).map(key)).toContain(key(end));
      // Feld an Feld, nur über Boden seiner Zone
      k.faden.forEach((p, i) => {
        expect(zone(w, p)).toBe(k.floor);
        const q = k.faden[i + 1];
        if (q) expect(Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1])).toBe(1);
      });
    }
    expect(story.herz).toHaveLength(16);
    expect(lichternetzCells(w, 'W', 'herz').map(key)).toContain(key(story.ankunft[0]!));
    const last = story.ankunft.at(-1)!;
    expect(story.herz.some((g) => Math.abs(g[0] - last[0]) + Math.abs(g[1] - last[1]) === 1)).toBe(true);
  });

  it('ohne Herz (Zonen bis Schritt c) keine Geschichte: keine Orte, kein Bild', () => {
    tryInside('lichternetz', false);
    const w = createWorld(1, [PILZE_PACK]);
    expect(lichternetzStory(w).knoten).toEqual([]);
    expect(geschichteBodies(initialState(w, { openGates: ['pilze'] }, 1, 4), w, AT)).toEqual([]);
  });
});

describe('Die Knoten wecken (#255 X7d)', () => {
  it('in einen Knoten laufen: er wacht auf („knoten“), einmal für immer; auf einem wachen passiert nichts mehr', () => {
    const w = world();
    const { s, events } = wake(w, at(w, nine(w)), 'knoten-1');
    expect(said(events, 'knoten')).toHaveLength(1);
    const st = geschichteOf(s.packs);
    expect(Object.keys(st.knoten)).toEqual(['knoten-1']);
    expect(wachCount(st)).toBe(1);
    expect(st.fertig).toBeUndefined();
    const again = go(w, s, ...ticks(3), { type: 'move', dir: 's' }, { type: 'move', dir: 'n' }, { type: 'tick' });
    expect(said(again.events, 'knoten')).toHaveLength(0);
    expect(geschichteOf(again.s.packs).knoten['knoten-1']).toBe(st.knoten['knoten-1']);
  });

  it('keine Reihenfolge: jede Folge der drei Knoten macht die Geschichte bereit (`fertig` beim dritten)', () => {
    const w = world();
    for (const order of [
      ['knoten-1', 'knoten-2', 'knoten-3'],
      ['knoten-3', 'knoten-1', 'knoten-2'],
      ['knoten-2', 'knoten-3', 'knoten-1'],
    ]) {
      let s = at(w, nine(w));
      order.forEach((id, i) => {
        s = wake(w, s, id).s;
        const st = geschichteOf(s.packs);
        expect(wachCount(st)).toBe(i + 1);
        expect(st.fertig === undefined).toBe(i < 2);
      });
      expect(herzWach(geschichteOf(s.packs))).toBe(false); // erst, wenn Jonas im Herz ist
      expect(keepsakes(s.packs)).not.toContain('lichternetz');
    }
  });

  it('das Herz wacht, sobald Jonas nach dem dritten Knoten im Herz steht: Schleierdame antwortet, draußen das Andenken', () => {
    const w = world();
    let s = at(w, nine(w));
    for (const id of KNOTEN_IDS) s = wake(w, s, id).s;
    // zurück ins Herz (hier: an die 9 stellen) und einen Takt warten
    const { s: there, events } = go(
      w,
      { ...s, player: { ...s.player, x: nine(w)[0], y: nine(w)[1] } },
      { type: 'tick' },
    );
    expect(said(events, 'herz')).toHaveLength(1);
    expect(said(events, 'schleierdame')).toHaveLength(1);
    const st = geschichteOf(there.packs);
    expect(herzWach(st)).toBe(true);
    expect(keepsakes(there.packs)).toContain('lichternetz');
    // einmal: weitere Takte im Herz wecken nichts mehr
    const more = go(w, there, ...ticks(HERZ + 5));
    expect(said(more.events, 'herz')).toHaveLength(0);
  });

  it('nach dem Laden (Takt wieder 0): nichts läuft noch einmal ab, alles bleibt fertig', () => {
    const w = world();
    const packs = {
      lichternetz: { geschichte: { knoten: { 'knoten-1': 500, 'knoten-2': 20 }, fertig: 900, herz: 950 } },
    };
    const s = { ...at(w, nine(w), 'n', packs), tick: 30 };
    lichternetzSettle(s);
    const st = geschichteOf(s.packs);
    // 500, 900 und 950 stammen aus einem früheren Laden (später als jetzt): fertig; 20 leuchtet noch (erst 10 Takte her)
    expect(st.knoten['knoten-1']).toBe(DONE);
    expect(st.fertig).toBe(DONE);
    expect(st.herz).toBe(DONE);
    expect(30 - 20).toBeLessThan(WACH + FADEN);
    expect(st.knoten['knoten-2']).toBe(20);
  });

  it('kaputter Spielstand: nichts geschafft, Unbekanntes fällt weg', () => {
    expect(geschichteOf({})).toEqual({ knoten: {} });
    expect(geschichteOf({ lichternetz: { geschichte: 'x' } })).toEqual({ knoten: {} });
    expect(
      geschichteOf({
        lichternetz: { geschichte: { knoten: { 'knoten-9': 3, 'knoten-2': 'a', 'knoten-1': 4 }, fertig: 'b' } },
      }),
    ).toEqual({ knoten: { 'knoten-1': 4 } });
  });
});

describe('Die Schleierdame (#255 X7d)', () => {
  it('auf ihren vier Feldern hinter dem Fadenknoten, Blick zur 9; hineinlaufen: sie nickt und summt „hmm“', () => {
    const w = world();
    const dame = lichternetzWesenOf(w).find((b) => b.id === 'schleierdame')!;
    expect(dame.kind).toBe('schleierdame');
    expect(dame.cells.map(key).sort()).toEqual(lichternetzCells(w, SCHLEIERDAME).map(key).sort());
    expect(dame.lane).toBeUndefined(); // sie bleibt an ihrem Platz
    // von Süden (zwischen ihr und dem Knoten) hineinlaufen
    const south = dame.cells.find(([x, y]) => !w.cell(x, y + 1).solid)!;
    const { events } = go(w, at(w, [south[0], south[1] + 1], 'n'), { type: 'move', dir: 'n' });
    expect(said(events, 'schleierdame')).toHaveLength(1);
    const score = lichternetzWesenScore({ type: 'innenwesen', x: 0, y: 0, who: 'schleierdame', act: 'antwort' });
    expect(score).toEqual(LICHTERNETZ_WESEN_TOENE.schleierdame);
    expect(lichternetzWesenScore({ type: 'innenwesen', x: 0, y: 0, who: 'schleierdame', act: 'nah' })).toEqual([]);
    expect(DAME_NAH).toBeGreaterThanOrEqual(4);
  });

  it('im Bild: döst (Augen zu) hinter ihrem Schleier; nickt; gähnt, wenn Jonas nah kommt; am Ende offen, Fäden leuchten', () => {
    const w = world();
    const s = at(w, nine(w));
    const body = lichternetzWesenBodies(s, w, AT).find((b) => b.id === 'innen:schleierdame')!;
    expect(body.key).toContain(':zu:');
    const dame = lichternetzWesenOf(w).find((b) => b.id === 'schleierdame')!;
    const mx = dame.cells.reduce((a, [x]) => a + x, 0) / 4;
    expect(body.x).toBe(mx); // mitten auf ihren Feldern
    const shut = damePose({}, s, AT);
    expect(shut).toEqual({ nod: 0, eyes: 'zu', yawn: false, veil: 0 });
    expect(damePose({ near: 10 }, { ...s, tick: 15 }, AT).yawn).toBe(true);
    expect(damePose({ near: 10 }, { ...s, tick: 15 }, STILL).yawn).toBe(false);
    const nod = damePose({ said: 10 }, { ...s, tick: 20 }, AT);
    expect(nod.nod).toBeGreaterThan(0);
    expect(nod.eyes).toBe('auf');
    const done = damePose({}, at(w, nine(w), 'n', { lichternetz: { geschichte: { knoten: {}, herz: DONE } } }), AT);
    expect(done.veil).toBe(1);
    const closed = dameParts(shut);
    const open = dameParts(done);
    const colors = (ps: typeof closed) => new Set(ps.flatMap((p) => [p[6], p[7]]));
    expect(colors(closed).has(DAME_COLORS.veilLit)).toBe(false);
    expect(colors(open).has(DAME_COLORS.veilLit)).toBe(true);
    for (const c of [...colors(closed), ...colors(open)]) expect(GOLDS).not.toContain(c);
    // ein Fransensaum, kein Käfig (Review #255 X7d): vorn hängen Fäden, aber keiner vor dem Gesicht, und alle enden
    // weit über dem Boden, verschieden lang
    const veil = (ps: typeof closed, color: string) => ps.filter((p) => p[6] === color && p[3] < 0.05);
    const front = (ps: typeof closed, color: string) =>
      veil(ps, color).filter((p) => p[0] > DAME_FORM.veil * 0.3 && Math.abs(p[1]) < 0.3);
    expect(veil(closed, DAME_COLORS.veil).filter((p) => p[0] > DAME_FORM.veil * 0.3).length).toBeGreaterThan(0);
    expect(front(closed, DAME_COLORS.veil)).toHaveLength(0);
    expect(front(open, DAME_COLORS.veilLit)).toHaveLength(0);
    const ends = veil(closed, DAME_COLORS.veil).map((p) => p[2]);
    expect(Math.min(...ends)).toBeGreaterThan(0.5);
    expect(new Set(ends.map((z) => z.toFixed(2))).size).toBeGreaterThan(3);
  });
});

describe('Geheimweg: der Fadenvorhang (#255 X7d)', () => {
  it('genau einer; hineinlaufen: er rollt sich zur Seite; danach hindurch an die Hutklappe, nah an Klappe und Moosnest', () => {
    const w = world();
    const ways = vorhangOf(w);
    expect(ways).toHaveLength(1);
    const g = ways[0]!;
    expect(g.id).toBe(FADENVORHANG.id);
    expect(zone(w, g.from[0]!)).toBe('herz');
    expect(zone(w, g.to[0]!)).toBe('fadengaenge');
    const s0 = at(w, g.from[0]!, g.into);
    const first = go(w, s0, { type: 'move', dir: g.into });
    expect(said(first.events, 'vorhang')).toHaveLength(1);
    expect([first.s.player.x, first.s.player.y]).toEqual([...g.from[0]!]); // rollt noch
    const through = go(w, first.s, ...ticks(SLIDE), { type: 'move', dir: g.into });
    expect([through.s.player.x, through.s.player.y]).toEqual([...g.to[0]!]);
    expect(through.events.find((e) => e.type === 'inside')).toMatchObject({ what: 'geheim', region: 'lichternetz' });
    const door = lichternetzCells(w, 'T')[0]!;
    const bed = w.homes.lichternetz.bed;
    const d = (a: Point, b: Point) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
    expect(d(g.to[0]!, door)).toBeLessThanOrEqual(10);
    expect(d(g.to[0]!, bed)).toBeLessThanOrEqual(15);
  });

  it('Bild: Fäden wie ein Vorhang im Rahmen aus Wurzeln; offen zur Seite gerollt, dahinter die Röhre mit Licht; Wegweiser', () => {
    const shut = vorhangParts(0);
    const open = vorhangParts(1);
    const mid = (ps: typeof shut) => ps.filter((p) => p[0] > 0.3 && p[0] < 0.4 && Math.abs(p[1] + p[4] / 2) < 0.3);
    expect(mid(shut).length).toBeGreaterThan(0); // Fäden hängen vor der Mitte
    expect(mid(open)).toHaveLength(0); // zur Seite gerollt
    expect(open.some((p) => p[9]?.halo)).toBe(true); // das Licht der Klappe am Ende der Röhre
    expect(shut.some((p) => p[9]?.halo)).toBe(false);
    for (const c of [...shut, ...open].flatMap((p) => [p[6], p[7]])) expect(GOLDS).not.toContain(c);
    const w = world();
    const g = vorhangOf(w)[0]!;
    const s = at(w, g.from[0]!, g.into);
    const ids = () => geschichteBodies(s, w, AT).map((b) => b.id);
    expect(ids()).toContain('innen:fadenvorhang');
    expect(ids().some((id) => id.startsWith('wegweiser'))).toBe(false);
    tryWegweiser();
    expect(geschichteBodies(s, w, AT).length).toBeGreaterThan(ids().length - 1);
  });
});

describe('Bild der Geschichte (#255 X7d)', () => {
  const lit = (bodies: ReturnType<typeof geschichteBodies>) =>
    bodies.flatMap((b) => b.parts).filter((p) => p[6] === GESCHICHTE_COLORS.lit);

  it('ein schlafender Knoten: sein Faden matt bis zum Loch; wach: der Knoten leuchtet, dann der Faden Feld für Feld', () => {
    const w = world();
    const k = lichternetzStory(w).knoten[0]!;
    const s = at(w, k.faden[2]!);
    expect(lit(geschichteBodies(s, w, AT))).toHaveLength(0);
    const woke = wake(w, s, k.id).s;
    const t0 = geschichteOf(woke.packs).knoten[k.id]!;
    const count = (tick: number) =>
      geschichteBodies({ ...woke, tick }, w, AT).find((b) => b.id === `innen:faden-${k.id}`)!.key;
    expect(count(t0)).toBe(`innen:faden-${k.id}:0`);
    expect(count(t0 + WACH + FADEN / 2)).toBe(`innen:faden-${k.id}:${Math.ceil(k.faden.length / 2)}`);
    expect(count(t0 + WACH + FADEN)).toBe(`innen:faden-${k.id}:${k.faden.length}`);
    const knot = geschichteBodies({ ...woke, tick: t0 + WACH }, w, AT).find((b) => b.id === `innen:${k.id}`)!;
    expect(knot.beacon).toBe(true); // glimmt: eine Lichtinsel von oben
    // still: gleich ganz
    expect(geschichteBodies({ ...woke, tick: t0 }, w, STILL).find((b) => b.id === `innen:faden-${k.id}`)!.key).toBe(
      `innen:faden-${k.id}:${k.faden.length}`,
    );
  });

  it('von oben in 2D je Feld ein flacher Körper, über der Schulter einer je Faden', () => {
    const w = world();
    const k = lichternetzStory(w).knoten[0]!;
    const s = at(w, k.faden[2]!);
    const plan = geschichteBodies(s, w, { ...AT, plan: true }).filter((b) => b.id.startsWith(`innen:faden-${k.id}`));
    expect(plan).toHaveLength(k.faden.length);
    for (const b of plan) expect(b.flat).toBe(true);
    expect(geschichteBodies(s, w, AT).filter((b) => b.id.startsWith(`innen:faden-${k.id}`))).toHaveLength(1);
    // die Stücke liegen auf dem Boden ihres Felds, dünn
    for (const b of plan)
      for (const p of b.parts) {
        expect(p[2]).toBeGreaterThanOrEqual(0);
        expect(Math.min(p[3], p[4])).toBeCloseTo(FADEN_FORM.w);
      }
  });

  it('im Herz: je wachen Knoten ein leuchtender Faden und ein Ring; wach leuchtet alles, die acht Fäden nacheinander', () => {
    const w = world();
    const p = nine(w);
    const bodies = (g: object, tick = 100, ride = AT) =>
      geschichteBodies({ ...at(w, p, 'n', { lichternetz: { geschichte: g } }), tick }, w, ride);
    const ankunft = (bs: ReturnType<typeof geschichteBodies>) =>
      bs.filter((b) => b.id.startsWith('innen:ankunft-')).map((b) => b.key.endsWith(':true'));
    expect(ankunft(bodies({ knoten: {} }))).toEqual([false, false, false]);
    expect(ankunft(bodies({ knoten: { 'knoten-3': DONE, 'knoten-1': DONE } }))).toEqual([true, true, false]);
    const herz = (bs: ReturnType<typeof geschichteBodies>) => bs.find((b) => b.id === 'innen:herzknoten')!;
    expect(herz(bodies({ knoten: {} })).key).toBe('innen:herzknoten:0:0');
    expect(herz(bodies({ knoten: { 'knoten-2': DONE } })).key).toBe('innen:herzknoten:1:0');
    expect(herz(bodies({ knoten: {} })).shine).toBeUndefined();
    const speichen = (bs: ReturnType<typeof geschichteBodies>) =>
      bs.filter((b) => b.id.startsWith('innen:speiche-')).map((b) => b.key.endsWith(':true'));
    expect(speichen(bodies({ knoten: {} }))).toHaveLength(8);
    expect(speichen(bodies({ knoten: {} })).every((x) => !x)).toBe(true);
    const all = { knoten: { 'knoten-1': DONE, 'knoten-2': DONE, 'knoten-3': DONE }, fertig: DONE };
    const half = speichen(bodies({ ...all, herz: 100 }, 100 + HERZ / 2));
    expect(half.filter(Boolean).length).toBeGreaterThan(0);
    expect(half.filter(Boolean).length).toBeLessThan(8);
    const done = bodies({ ...all, herz: DONE });
    expect(speichen(done).every(Boolean)).toBe(true);
    expect(herz(done)).toMatchObject({ shine: true, beacon: true });
    // der große Fadenknoten: drei Ringe, je wachen Knoten einer leuchtet; wach leuchtet er ganz, mit Kern darüber
    const glow = (rings: number, h: number) =>
      herzknotenBoxes(0, 0, 0, rings, h).filter((b) => b[6] === GESCHICHTE_COLORS.lit).length;
    expect(glow(0, 0)).toBe(0);
    expect(glow(1, 0)).toBeGreaterThan(0);
    expect(glow(2, 0)).toBeGreaterThan(glow(1, 0));
    expect(herzknotenBoxes(0, 0, 0, 3, 1).some((b) => b[6] === GESCHICHTE_COLORS.core)).toBe(true);
  });

  it('Sporen schweben in der Sporenkammer langsam auf; still ein festes Bild; kein Gold', () => {
    const a = sporenBoxes([0, 0], 1, 0, false);
    const b = sporenBoxes([0, 0], 1, 2000, false);
    expect(a.map((x) => x[2])).not.toEqual(b.map((x) => x[2]));
    expect(sporenBoxes([0, 0], 1, 0, true)).toEqual(sporenBoxes([0, 0], 1, 5000, true));
    for (const x of a) expect(GOLDS).not.toContain(x[6]);
    const w = world();
    const e = lichternetzCells(w, 'E')[0]!;
    expect(geschichteBodies(at(w, e), w, AT).some((x) => x.id === 'innen:sporen')).toBe(true);
  });

  it('Quader auf der Karte im Körper: vorn ist Norden, rechts Osten, die Mitte des Felds die Mitte', () => {
    const [p] = boxesIn([[10.5, 20.5, 2, 1, 0.5, 0.1, '#000', '#000', undefined]], [10, 20], 1);
    expect(p!.slice(0, 6)).toEqual([-0.5, 0, 1, 0.5, 1, 0.1]);
  });

  it('nur in der Zone der Figur: im Herz kein Knoten, in den Fadengängen kein Herz; draußen nichts', () => {
    const w = world();
    const herz = geschichteBodies(at(w, nine(w)), w, AT).map((b) => b.id);
    expect(herz.some((id) => id.startsWith('innen:faden-knoten'))).toBe(false);
    expect(herz).toContain('innen:herzknoten');
    const k = lichternetzStory(w).knoten[0]!;
    const gang = geschichteBodies(at(w, k.faden[1]!), w, AT).map((b) => b.id);
    expect(gang).toEqual([`innen:faden-${k.id}`]);
    expect(geschichteBodies(at(w, w.homes.pilze.bed), w, AT)).toEqual([]);
    for (const b of geschichteBodies(at(w, nine(w)), w, AT))
      for (const c of b.parts.flatMap((q) => [q[6], q[7]])) expect(GOLDS).not.toContain(c);
  });
});

describe('Töne der Geschichte (#255 X7d)', () => {
  const PENTA = [0, 2, 4, 7, 9];
  const inPenta = (hz: number) => {
    const semi = Math.round(12 * Math.log2(hz / 261.63));
    return Math.abs(261.63 * 2 ** (semi / 12) - hz) < 1 && PENTA.includes(((semi % 12) + 12) % 12);
  };

  it('nur als Antwort, leise, kurz, C-Pentatonik oder weiches Rauschen; keiner über C6', () => {
    const all = { ...GESCHICHTE_TOENE, schleierdame: LICHTERNETZ_WESEN_TOENE.schleierdame };
    for (const [who, tones] of Object.entries(all)) {
      for (const [hz, len, wave, gain, , delay] of tones) {
        expect(gain, who).toBeLessThanOrEqual(0.02);
        expect(len + delay, who).toBeLessThanOrEqual(1.6);
        expect(hz, who).toBeLessThanOrEqual(1046.5);
        if (wave === 'sine' || wave === 'triangle') expect(inPenta(hz), `${who} ${hz}`).toBe(true);
      }
      if (who in GESCHICHTE_TOENE)
        expect(geschichteScore({ type: 'innenwesen', x: 0, y: 0, who, act: 'antwort' })).toEqual(tones);
    }
    expect(geschichteScore({ type: 'innenwesen', x: 0, y: 0, who: 'glimmer', act: 'antwort' })).toBeUndefined();
  });

  it('zehn Minuten im Herz ohne etwas zu tun: still (auch mit drei wachen Knoten, das Herz schon wach)', () => {
    const w = world();
    const packs = {
      lichternetz: {
        geschichte: { knoten: { 'knoten-1': DONE, 'knoten-2': DONE, 'knoten-3': DONE }, fertig: DONE, herz: DONE },
      },
    };
    const { events } = go(w, at(w, nine(w), 'n', packs), ...ticks(6000));
    expect(events.filter((e) => e.type === 'innenwesen' && e.act === 'antwort')).toEqual([]);
  });
});
