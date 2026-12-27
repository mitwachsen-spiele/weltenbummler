// Glutküche, Schritt c „Zonen 2 und 3“ (#255 X4c, Plan docs/games/glutkueche.md): die Backstube und der Speisesaal
// gebaut, über die Treppen `U` und `V` zu Fuß erreichbar (seit Schritt d auch `W` hinauf in die Küchenhalle), das
// Aussehen je Zone (jede in ihrem eigenen Ton), die Dinge (offene Treppen, Plätzchen-Ofen mit Trittplatte, Aschenest,
// Tafel, Bänke und Hängelampen, Teestube) und die Wesen mit ihren Antworten: die Fünkchen im Aschenest und auf den
// Bänken, die Mühle der Mühlenkammer. Nur mit `tryInside('glutkueche')`; ohne Schalter prüft
// mitwachsen-glutkueche-live.test.ts den Abdruck.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD, type Point } from '../../../../data/games/mitwachsen';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { dirOf, insideGrid } from '../../mitwachsen-inside-look';
import { placeMap, zoneOf } from '../../mitwachsen-inside-zonen';
import type { RideAt } from '../../mitwachsen-ride-view';
import { SLEEP_LOCK, initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { GLUTKUECHE_PACK, LAVA_PACK } from '../../test-worlds';
import { GLUTKUECHE_PLACE, OFEN, TRITT } from './mitwachsen-glutkueche';
import {
  GLUTKUECHE_COLORS,
  GLUTKUECHE_NOTES,
  glutkuecheCells,
  glutkuecheClutterSpots,
  glutkuecheOrtAt,
  glutkuecheThings,
  ortOf,
} from './mitwachsen-glutkueche-look';
import { LAMPE, SAAL_MOEBEL } from './mitwachsen-glutkueche-dinge';
import {
  GLUTKUECHE_ALLE_WESEN,
  GLUTKUECHE_ARTEN,
  fuenkchenSize,
  glutkuecheWesenOf,
} from './mitwachsen-glutkueche-wesen';
import {
  GLUTKUECHE_WESEN_TOENE,
  dustOf,
  glutkuecheWesenBodies,
  glutkuecheWesenScore,
  muehleParts,
  turnOf,
} from './mitwachsen-glutkueche-wesen-look';

beforeEach(() => tryInside('glutkueche'));
afterEach(() => tryInside('glutkueche', false));

const PACKS = [LAVA_PACK, GLUTKUECHE_PACK] as const;
const worlds = new Map<number, World>();
const world = (seed = 1) => {
  let w = worlds.get(seed);
  if (!w) worlds.set(seed, (w = createWorld(seed, PACKS)));
  return w;
};
const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;
/** Ein Feld des Plans einer Zone auf der Karte */
const on = (w: World, floor: string, c: number, r: number): Point =>
  placeMap(w, 'glutkueche', GLUTKUECHE_PLACE)!(floor, c, r);
const zone = (w: World, p: Point) => zoneOf(w, 'glutkueche', GLUTKUECHE_PLACE, p);

/** Wach an Feld `p`, Stufe 4, die Ofenklappe wach; `late`: Abend nach der Medienzeit */
function at(w: World, p: readonly [number, number], dir: State['player']['dir'] = 'n', late = false): State {
  const s = initialState(w, { openGates: ['eis', 'wolken', 'lava'], packs: { innen: { wach: ['glutkueche'] } } }, 1, 4);
  return { ...s, sleeping: false, wokeAt: -1000, late, player: { x: p[0], y: p[1], dir } };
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
const said = (events: GameEvent[]) => events.filter((e) => e.type === 'innenwesen');
const being = (w: World, id: string) => glutkuecheWesenOf(w).find((b) => b.id === id)!;
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: true };
const GOLDS = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light];

describe('Bau: Backstube und Speisesaal (#255 X4c)', () => {
  it('über die Treppen zu Fuß hinab und wieder hinauf, mit kurzem Abblenden (seit Schritt d auch in die Küchenhalle)', () => {
    const w = world();
    const way = w.insides!.get('glutkueche')!;
    const zones = new Set<string>();
    for (const [cell, arrival] of way.stairs) {
      const [sx, sy] = cell.split(',').map(Number) as [number, number];
      const fronts = [...way.stairs.values()].filter((v) => Math.abs(v.to[0] - sx) + Math.abs(v.to[1] - sy) === 1);
      expect(fronts.length, cell).toBeGreaterThan(0);
      const front = fronts[0]!;
      const d = dirOf(front.to, [sx, sy])!;
      const { s, events } = go(w, at(w, front.to, d), { type: 'move', dir: d });
      expect(
        events.find((e) => e.type === 'inside'),
        cell,
      ).toMatchObject({ what: 'stair', region: 'glutkueche' });
      expect([s.player.x, s.player.y]).toEqual([...arrival.to]);
      expect(zone(w, arrival.to)).not.toBe(zone(w, front.to));
      zones.add(zone(w, arrival.to)!);
    }
    // seit Schritt d auch die Küchenhalle über die Treppe W
    expect([...zones].sort()).toEqual(['backstube', 'kuechenhalle', 'speisesaal', 'warmgang']);
    for (const p of glutkuecheCells(w, 'W')) expect(way.stairs.has(key(p))).toBe(true);
  });

  it('Tafel und Bänke fest auf der Höhe des Saals, kein Weg um die Tafel; die Trittplatte begehbar vor dem Ofen', () => {
    const w = world();
    const floor = w.cell(...on(w, 'speisesaal', 20, 11)).h;
    expect(floor).toBe(2);
    for (const ch of ['L', 'n'])
      for (const p of glutkuecheCells(w, ch, 'speisesaal'))
        expect(w.cell(...p), key(p)).toMatchObject({ solid: true, h: floor, region: 'glutkueche' });
    for (const p of glutkuecheCells(w, TRITT)) expect(w.cell(...p).solid).toBe(false);
    for (const p of glutkuecheCells(w, OFEN)) expect(w.cell(...p)).toMatchObject({ solid: true, region: 'border' });
  });

  it('Raus aus Backstube und Saal: sofort vor die Ofenklappe; Mond-Knopf am Abend ins Ofenbett, dort aufwachen', () => {
    const w = world();
    const way = w.insides!.get('glutkueche')!;
    for (const p of [glutkuecheCells(w, '5')[0]!, glutkuecheCells(w, '7')[0]!, glutkuecheCells(w, 'F')[0]!]) {
      const { s, events } = go(w, at(w, p), { type: 'raus' });
      expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'raus' });
      expect(w.realm(s.player.x, s.player.y), key(p)).toBe('lava');
      expect(way.porch.some((q) => q[0] === s.player.x && q[1] === s.player.y)).toBe(true);
    }
    const { s } = go(w, at(w, glutkuecheCells(w, '6')[0]!, 'n', true), { type: 'mond' });
    expect(s.sleeping).toBe(true);
    expect([s.player.x, s.player.y]).toEqual([...w.homes.glutkueche.bed]);
    const morning = go(w, { ...s, tick: s.tick + SLEEP_LOCK + 1 }, { type: 'move', dir: 's' }).s;
    expect(w.realm(morning.player.x, morning.player.y)).toBe('glutkueche');
  });
});

describe('Aussehen: Backstube und Saal, jede Zone in ihrem Ton (#255 X4c)', () => {
  it('Räume je Zone: Mehlgang, Backstube, Mühlenkammer, Aschenest; Aufgang, Saal, Teestube', () => {
    expect(ortOf(18, 29, 'backstube')).toBe('mehlgang');
    expect(ortOf(18, 12, 'backstube')).toBe('backstube');
    expect(ortOf(13, 27, 'backstube')).toBe('muehle');
    expect(ortOf(27, 26, 'backstube')).toBe('aschenest');
    expect(ortOf(20, 26, 'speisesaal')).toBe('aufgang');
    expect(ortOf(20, 11, 'speisesaal')).toBe('saal');
    expect(ortOf(39, 20, 'speisesaal')).toBe('teestube');
    const w = world();
    const grid = insideGrid(w, w.insides!.get('glutkueche')!);
    for (const [ch, ort] of [
      ['4', 'mehlgang'],
      ['5', 'backstube'],
      ['D', 'muehle'],
      ['E', 'aschenest'],
      ['6', 'aufgang'],
      ['7', 'saal'],
      ['F', 'teestube'],
    ] as const)
      expect(glutkuecheOrtAt(w, grid, glutkuecheCells(w, ch)[0]!), ch).toBe(ort);
  });

  it('jede Zone hat ihren Ton (andere Bänder als der warme Gang), alles warm, kein Gold', () => {
    const zone1 = new Set(['klappe', 'gang', 'orgel', 'stube', 'vorrat', 'gewuerz'].map((o) => o as never));
    const bands = (orte: readonly (keyof typeof GLUTKUECHE_NOTES)[]) =>
      new Set(orte.map((o) => GLUTKUECHE_NOTES[o].band));
    const back = bands(['mehlgang', 'backstube', 'muehle', 'aschenest']);
    const saal = bands(['aufgang', 'saal', 'teestube']);
    expect(back.has(GLUTKUECHE_NOTES.backstube.band)).toBe(true);
    expect(GLUTKUECHE_NOTES.backstube.band).not.toBe(GLUTKUECHE_NOTES.saal.band);
    expect(zone1.size).toBe(6);
    for (const n of [...back, ...saal]) expect(GOLDS).not.toContain(n);
    for (const note of Object.values(GLUTKUECHE_NOTES))
      for (const c of note.floor) {
        const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
        expect(r!, c).toBeGreaterThan(b!); // warm: mehr Rot als Blau
        expect(r!, c).toBeGreaterThanOrEqual(g!);
      }
  });

  it('Dinge: offene Treppen, Ofen mit Glut nur hinter Glas, Trittplatte, Nest, Tafel, Bänke, Lampen aus, Teestube; Gold nur auf Trittplatte und Kochplatz', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('glutkueche')!);
    const parts = glutkuecheThings(w, grid);
    // Gold nur, wo es Aktion ist (seit Schritt d): auf der Trittplatte und dem Kochplatz, flach im Boden
    const action = [...glutkuecheCells(w, TRITT), ...glutkuecheCells(w, 'k')];
    for (const p of parts)
      for (const c of [p[6], p[7]])
        if (c && GOLDS.includes(c))
          expect(
            action.some((q) => p[0] >= q[0] && p[0] < q[0] + 1 && p[1] >= q[1] && p[1] < q[1] + 1 && p[5] < 0.05),
            JSON.stringify(p),
          ).toBe(true);
    const inBox = (p: (typeof parts)[number], q: readonly [number, number]) =>
      p[0] < q[0] + 1 && p[0] + p[3] > q[0] && p[1] < q[1] + 1 && p[1] + p[4] > q[1];
    // offene Treppen: Pfosten aus Holz auf den Treppen-Feldern U und V
    for (const ch of ['U', 'V'])
      for (const q of glutkuecheCells(w, ch))
        expect(
          parts.some((p) => inBox(p, q) && p[6] === GLUTKUECHE_COLORS.copper),
          `${ch} ${key(q)}`,
        ).toBe(true);
    // die Glut des Ofens: nur flache Scheiben an der Wand (Ofenglas), nur über den Feldern vor dem Ofen
    const ember = parts.filter((p) => p[6] === GLUTKUECHE_COLORS.ember || p[6] === GLUTKUECHE_COLORS.emberCore);
    const tritt = glutkuecheCells(w, TRITT);
    const ofenEmber = ember.filter((p) => tritt.some((q) => inBox(p, q)));
    expect(ofenEmber.length).toBeGreaterThanOrEqual(5);
    for (const p of ofenEmber) expect(Math.min(p[3], p[4])).toBeLessThanOrEqual(0.12);
    // Trittplatte flach im Boden
    for (const q of tritt) {
      const plate = parts.filter((p) => inBox(p, q) && p[2] < grid.cell(...q).h + 0.1 && p[5] < 0.1);
      expect(plate.length, key(q)).toBeGreaterThan(0);
      for (const p of plate) expect(p[2] + p[5]).toBeLessThanOrEqual(grid.cell(...q).h + 0.06);
    }
    // die Tafel: auf jedem Feld eine Platte auf Tischhöhe; jede Bank ein Sitz auf Bankhöhe
    for (const q of glutkuecheCells(w, 'L')) {
      const h = grid.cell(...q).h;
      expect(
        parts.some((p) => inBox(p, q) && Math.abs(p[2] + p[5] - (h + SAAL_MOEBEL.table)) < 0.01),
        key(q),
      ).toBe(true);
    }
    for (const q of glutkuecheCells(w, 'n')) {
      const h = grid.cell(...q).h;
      expect(
        parts.some((p) => inBox(p, q) && Math.abs(p[2] + p[5] - (h + SAAL_MOEBEL.bench)) < 0.01),
        key(q),
      ).toBe(true);
    }
    // drei Hängelampen über der Tafel, aus (Glas ohne Schein), über Jonas' Kopf
    const lamps = parts.filter((p) => p[6] === GLUTKUECHE_COLORS.lampOff);
    expect(lamps).toHaveLength(3);
    for (const p of lamps) {
      expect(p[9]?.halo).toBeFalsy();
      expect(p[2]).toBeGreaterThanOrEqual(grid.cell(...glutkuecheCells(w, 'L')[0]!).h + LAMPE.z);
    }
    // das Aschenest: graue Asche auf den Feldern E
    expect(parts.some((p) => inBox(p, glutkuecheCells(w, 'E')[0]!) && p[6] === GLUTKUECHE_COLORS.ash)).toBe(true);
    // Mehl am Boden: flache Flecken nur in der Backstube, ganz flach (man geht darüber)
    const flecken = parts.filter((p) => p[6] === GLUTKUECHE_COLORS.flourShade && p[5] <= 0.011);
    expect(flecken.length).toBeGreaterThan(10);
    for (const p of flecken) {
      const q: [number, number] = [Math.floor(p[0]), Math.floor(p[1])];
      expect(['backstube', 'mehlgang', 'muehle', 'aschenest'], key(q)).toContain(glutkuecheOrtAt(w, grid, q));
    }
    // die Teestube: eine Kupferkanne auf dem Regal
    const f = glutkuecheCells(w, 'F')[0]!;
    expect(parts.some((p) => inBox(p, f) && p[6] === GLUTKUECHE_COLORS.copper)).toBe(true);
  });

  it('nichts an die Wand vor Ofen, Trittplatte, Mühle, Nest, Teestube, Tafel, Bänke und Treppen', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('glutkueche')!);
    const spots = glutkuecheClutterSpots(w, grid).map((s) => key([s.x, s.y]));
    expect(spots.length).toBeGreaterThan(10);
    // auch in Backstube und Saal
    const orte = new Set(glutkuecheClutterSpots(w, grid).map((s) => glutkuecheOrtAt(w, grid, [s.x, s.y])));
    expect(orte.has('backstube') || orte.has('mehlgang')).toBe(true);
    expect(orte.has('saal')).toBe(true);
    const kept = ['U', 'V', 'W', 'D', 'E', 'F', TRITT, 'L', 'n'].flatMap((ch) => glutkuecheCells(w, ch)).map(key);
    for (const k of kept) expect(spots, k).not.toContain(k);
  });
});

describe('Wesen der Backstube und des Saals (#255 X4c)', () => {
  it('alle stehen in gebauten Zonen; Fünkchen im Aschenest und auf den Bänken, die Mühle am Ende ihrer Kammer', () => {
    const w = world();
    const all = glutkuecheWesenOf(w);
    expect(all.map((b) => b.id)).toEqual(GLUTKUECHE_ALLE_WESEN.map((p) => p.id));
    const grid = insideGrid(w, w.insides!.get('glutkueche')!);
    const bank = new Set(glutkuecheCells(w, 'n').map(key));
    const banked = all.filter((b) => b.id.startsWith('fuenkchen-bank'));
    expect(banked).toHaveLength(6);
    for (const b of banked) expect(bank.has(key(b.cells[0]!)), b.id).toBe(true);
    const nest = all.filter((b) => b.id.startsWith('fuenkchen-nest'));
    expect(nest).toHaveLength(2);
    for (const b of nest) expect(glutkuecheOrtAt(w, grid, b.cells[0]!)).toBe('aschenest');
    expect(nest.some((b) => key(b.cells[0]!) === key(glutkuecheCells(w, 'E')[0]!))).toBe(true);
    const muehle = being(w, 'muehle');
    expect(muehle.cells.map(key)).toContain(key(glutkuecheCells(w, 'D')[0]!));
    expect(muehle.cells).toHaveLength(2);
    for (const c of muehle.cells) expect(glutkuecheOrtAt(w, grid, c)).toBe('muehle');
    // keins rollt, keins steht auf dem Hauptweg, vor einer Treppe oder auf der Trittplatte
    for (const b of all) expect(b.lane, b.id).toBeUndefined();
    const free = ['4', '5', '6', '7', 'U', 'V', 'W', TRITT].flatMap((ch) => glutkuecheCells(w, ch)).map(key);
    for (const b of all) for (const c of b.cells) expect(free, b.id).not.toContain(key(c));
    // die Fünkchen auf den Bänken nicht im Takt: ungleiche Abstände auf der Ostbank
    const east = banked.filter((b) => b.dir === banked[0]!.dir).map((b) => b.cells[0]![1]);
    const gaps = east
      .sort((a, b) => a - b)
      .slice(1)
      .map((y, i) => y - east[i]!);
    expect(new Set(gaps).size).toBeGreaterThan(1);
  });

  it('Hineinlaufen: Fünkchen auf der Bank antwortet einmal, gehaltener Pfeil bleibt still; sie kommen nie näher', () => {
    const w = world();
    const b = being(w, 'fuenkchen-bank-3');
    const [x, y] = b.cells[0]!;
    const from = on(w, 'speisesaal', 15, 13);
    const d = dirOf(from, [x, y])!;
    const first = go(w, at(w, from, d), { type: 'move', dir: d });
    expect(said(first.events)).toEqual([{ type: 'innenwesen', x, y, who: 'fuenkchen', act: 'antwort' }]);
    expect([first.s.player.x, first.s.player.y]).toEqual([...from]);
    expect(said(go(w, first.s, { type: 'move', dir: d }).events)).toEqual([]);
    // ein paar Takte daneben: Es bleibt, wo es ist
    let s = first.s;
    for (let i = 0; i < 50; i++) s = go(w, s, { type: 'tick' }).s;
    expect(glutkuecheWesenOf(w).find((o) => o.id === b.id)!.cells).toEqual(b.cells);
  });

  it('Mühle: Hineinlaufen, sie dreht sich und klappert leise einmal; gehaltener Pfeil still; nie gesammelt', () => {
    const w = world();
    const m = being(w, 'muehle');
    const from = on(w, 'backstube', 14, 27);
    const target = on(w, 'backstube', 13, 27);
    const d = dirOf(from, target)!;
    const first = go(w, at(w, from, d), { type: 'move', dir: d });
    expect(said(first.events)).toEqual([
      { type: 'innenwesen', x: target[0], y: target[1], who: 'muehle', act: 'antwort' },
    ]);
    expect([first.s.player.x, first.s.player.y]).toEqual([...from]);
    expect(said(go(w, first.s, { type: 'move', dir: d }).events)).toEqual([]);
    // auch vom zweiten Feld der Kammer aus
    const from2 = on(w, 'backstube', 14, 28);
    const second = go(w, at(w, from2, d), { type: 'move', dir: d });
    expect(said(second.events).map((e) => 'who' in e && e.who)).toEqual(['muehle']);
    expect(m.cells).toHaveLength(2);
    const score = glutkuecheWesenScore(said(first.events)[0] as never)!;
    expect(score).toEqual([...GLUTKUECHE_WESEN_TOENE.muehle]);
    expect(score.every(([, len, wave, gain]) => wave === 'sine' && len < 0.2 && gain <= 0.02)).toBe(true);
    // drei Klapper in ungleichen Abständen (nie im Takt)
    const delays = score.map((t) => t[5]);
    expect(delays[1]! - delays[0]!).not.toBeCloseTo(delays[2]! - delays[1]!, 2);
    expect(GLUTKUECHE_ARTEN.muehle.roll).toBeUndefined();
    expect(GLUTKUECHE_ARTEN.muehle.steppedOn).toBeUndefined();
  });

  it('Bild: die Mühle dreht ihre Kurbel zweimal herum und stäubt Mehl, still vorn mit Mehl; kein Gold', () => {
    expect([0, 0.13, 0.26, 0.38, 0.5, 0.63, 0.76, 0.88].map((p) => turnOf(p, false))).toEqual([0, 1, 2, 3, 0, 1, 2, 3]);
    expect(turnOf(0.4, true)).toBe(0);
    expect(turnOf(undefined, false)).toBe(0);
    expect(dustOf(undefined, false)).toBe(0);
    expect(dustOf(0.1, false)).toBeGreaterThan(0);
    expect(dustOf(0.8, false)).toBe(0);
    expect(dustOf(0.8, true)).toBe(1);
    const still = muehleParts(0, 0);
    expect(muehleParts(0, 1).length).toBeGreaterThan(still.length);
    // die Kurbel wandert: andere Stellung, andere Teile
    expect(JSON.stringify(muehleParts(1, 0))).not.toBe(JSON.stringify(still));
    for (const p of muehleParts(2, 2)) for (const c of [p[6], p[7]]) if (c) expect(GOLDS).not.toContain(c);
    // nicht höher als Jonas, an der Wand hinter der Mitte
    for (const p of still) expect(p[2] + p[5]).toBeLessThan(1);
  });

  it('im Bild: Fünkchen auf den Bänken sitzen auf dem Sitz, die im Nest auf dem Boden und kleiner; die Mühle steht', () => {
    const w = world();
    const s = at(w, on(w, 'speisesaal', 20, 11));
    const bodies = glutkuecheWesenBodies(s, w, AT);
    expect(bodies.map((b) => b.id)).toEqual(GLUTKUECHE_ALLE_WESEN.map((p) => `innen:${p.id}`));
    const z = (id: string) => bodies.find((b) => b.id === `innen:${id}`)!;
    const bank = z('fuenkchen-bank-1');
    expect(bank.z).toBeCloseTo(w.cell(Math.round(bank.x), Math.round(bank.y)).h + SAAL_MOEBEL.bench);
    const nest = z('fuenkchen-nest-1');
    expect(nest.z).toBe(w.cell(Math.round(nest.x), Math.round(nest.y)).h);
    expect(fuenkchenSize('fuenkchen-nest-1')).toBeLessThan(fuenkchenSize('fuenkchen-1'));
    expect(z('muehle').key).toBe('innen:muehle:0:0');
  });

  it('Töne: jede Art hat ihre Antwort, nichts meldet sich von selbst', () => {
    for (const k of Object.keys(GLUTKUECHE_ARTEN)) {
      expect(GLUTKUECHE_WESEN_TOENE[k as keyof typeof GLUTKUECHE_WESEN_TOENE].length, k).toBeGreaterThan(0);
      expect(GLUTKUECHE_ARTEN[k as keyof typeof GLUTKUECHE_ARTEN].near, k).toBeUndefined();
    }
  });
});
