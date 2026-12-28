// Biberbau, Schritt c „Zonen 2 und 3“ (#255 X6c, Plan docs/games/biberbau.md): Vorrat und Werkstatt und der
// Teichfenster-Gang gebaut, über die Rampen `U` und `V` zu Fuß erreichbar (`W` hinauf zum Wohnkessel bleibt bis Schritt d
// zu), das Aussehen je Raum, die Dinge (offene Rampen, Moosregale, Moos, Stöckchen, Nagebank, Rindenlager, Fenster in
// den Teich, das Loch) und die Wesen mit ihren Antworten: Moospuschel auf den Regalen, der große Biber an der Nagebank,
// die Teichfische hinter den Fenstern. Nur mit `tryInside('biberbau')`; ohne Schalter prüft
// mitwachsen-biberbau-live.test.ts den Abdruck.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD, type Point } from '../../../../data/games/mitwachsen';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { dirOf, insideGrid } from '../../mitwachsen-inside-look';
import { placeMap, zoneOf } from '../../mitwachsen-inside-zonen';
import type { RideAt } from '../../mitwachsen-ride-view';
import { SLEEP_LOCK, initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { BIBERBAU_PACK, WALD_PACK } from '../../test-worlds';
import { BIBERBAU_PLACE, FENSTER, LOCH, MOOS, NAGEBANK, REGAL, STOECKCHEN } from './mitwachsen-biberbau';
import {
  BIBERBAU_COLORS,
  BIBERBAU_NOTES,
  biberbauCells,
  biberbauClutterSpots,
  biberbauOrtAt,
  biberbauThings,
  ortOf,
} from './mitwachsen-biberbau-look';
import { FENSTER_GLAS, NAGEBANK_Z, REGAL_BRETT, fensterFronts } from './mitwachsen-biberbau-dinge';
import { groupsOf } from './mitwachsen-biberbau-teile';
import { BIBERBAU_ARTEN, BIBERBAU_WESEN_PLAN, biberbauWesenOf, onShelf } from './mitwachsen-biberbau-wesen';
import {
  AUF_DEM_REGAL,
  BIBERBAU_WESEN_TOENE,
  biberbauWesenBodies,
  biberbauWesenScore,
} from './mitwachsen-biberbau-wesen-look';
import {
  BIBER_COLORS,
  TEICHFISCH_COLORS,
  biberParts,
  biberPose,
  fischOffset,
  teichfischParts,
} from './mitwachsen-biberbau-tiere-look';

beforeEach(() => tryInside('biberbau'));
afterEach(() => tryInside('biberbau', false));

const PACKS = [WALD_PACK, BIBERBAU_PACK] as const;
const worlds = new Map<number, World>();
const world = (seed = 1) => {
  let w = worlds.get(seed);
  if (!w) worlds.set(seed, (w = createWorld(seed, PACKS)));
  return w;
};
const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;
/** Ein Feld des Plans einer Zone auf der Karte */
const on = (w: World, floor: string, c: number, r: number): Point =>
  placeMap(w, 'biberbau', BIBERBAU_PLACE)!(floor, c, r);
const zone = (w: World, p: Point) => zoneOf(w, 'biberbau', BIBERBAU_PLACE, p);

/** Wach an Feld `p`, Stufe 4, der Eingang wach; `late`: Abend nach der Medienzeit */
function at(w: World, p: readonly [number, number], dir: State['player']['dir'] = 'n', late = false): State {
  const s = initialState(w, { openGates: ['wald'], packs: { innen: { wach: ['biberbau'] } } }, 1, 4);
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
const answers = (events: GameEvent[]) => events.filter((e) => e.type === 'innenwesen' && e.act === 'antwort');
const being = (w: World, id: string) => biberbauWesenOf(w).find((b) => b.id === id)!;
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: true };
const GOLDS = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light];

describe('Bau: Vorrat und Werkstatt, Teichfenster-Gang (#255 X6c)', () => {
  it('über die Rampen zu Fuß hinab und wieder hinauf, mit kurzem Abblenden; drei Zonen erreichbar', () => {
    const w = world();
    const way = w.insides!.get('biberbau')!;
    const zones = new Set<string>();
    expect(way.stairs.size).toBe(8);
    for (const [cell, arrival] of way.stairs) {
      const [sx, sy] = cell.split(',').map(Number) as [number, number];
      const front = [...way.stairs.values()].find((v) => Math.abs(v.to[0] - sx) + Math.abs(v.to[1] - sy) === 1);
      expect(front, cell).toBeDefined();
      const d = dirOf(front!.to, [sx, sy])!;
      const { s, events } = go(w, at(w, front!.to, d), { type: 'move', dir: d });
      expect(
        events.find((e) => e.type === 'inside'),
        cell,
      ).toMatchObject({ what: 'stair', region: 'biberbau' });
      expect([s.player.x, s.player.y]).toEqual([...arrival.to]);
      expect(zone(w, arrival.to)).not.toBe(zone(w, front!.to));
      zones.add(zone(w, arrival.to)!);
    }
    expect([...zones].sort()).toEqual(['dammtunnel', 'teichgang', 'vorrat']);
    // W hinauf zum Wohnkessel: zu, fest, keine Treppe; man stößt sanft dagegen
    const ws = biberbauCells(w, 'W');
    expect(ws).toHaveLength(2);
    for (const p of ws) expect(way.stairs.has(key(p))).toBe(false);
    const bump = go(w, at(w, on(w, 'teichgang', 28, 12), 'e'), { type: 'move', dir: 'e' });
    expect(bump.events.some((e) => e.type === 'bump')).toBe(true);
    expect(zone(w, [bump.s.player.x, bump.s.player.y])).toBe('teichgang');
  });

  it('die Nagebank fest auf der Höhe der Werkstatt; Moos und Stöckchen begehbar; Regale, Fenster und Loch in der Wand', () => {
    const w = world();
    const floor = w.cell(...on(w, 'vorrat', 17, 9)).h; // die 5, mitten in der Werkstatt
    expect(floor).toBe(1);
    const bank = biberbauCells(w, NAGEBANK);
    expect(bank).toHaveLength(6);
    for (const p of bank) expect(w.cell(...p), key(p)).toMatchObject({ solid: true, h: floor, region: 'biberbau' });
    for (const ch of [MOOS, STOECKCHEN]) {
      expect(biberbauCells(w, ch)).toHaveLength(4);
      for (const p of biberbauCells(w, ch)) expect(w.cell(...p).solid, `${ch} ${key(p)}`).toBe(false);
    }
    for (const ch of [REGAL, FENSTER, LOCH])
      for (const p of biberbauCells(w, ch))
        expect(w.cell(...p), `${ch} ${key(p)}`).toMatchObject({ solid: true, region: 'border' });
    expect(biberbauCells(w, REGAL)).toHaveLength(3);
    expect(biberbauCells(w, FENSTER)).toHaveLength(10);
    expect(biberbauCells(w, LOCH)).toHaveLength(1); // die zwei im Wohnkessel kommen mit Schritt d
  });

  it('Raus aus Werkstatt und Fenstergang: sofort vor den Eingang; Mond-Knopf am Abend ins Blätterbett, dort aufwachen', () => {
    const w = world();
    const way = w.insides!.get('biberbau')!;
    for (const p of ['4', '5', '6', '7', 'C', 'D'].map((ch) => biberbauCells(w, ch)[0]!)) {
      const { s, events } = go(w, at(w, p), { type: 'raus' });
      expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'raus' });
      expect(w.realm(s.player.x, s.player.y), key(p)).toBe('wald');
      expect(way.porch.some((q) => q[0] === s.player.x && q[1] === s.player.y)).toBe(true);
    }
    const { s } = go(w, at(w, biberbauCells(w, '7')[0]!, 'n', true), { type: 'mond' });
    expect(s.sleeping).toBe(true);
    expect([s.player.x, s.player.y]).toEqual([...w.homes.biberbau.bed]);
    const morning = go(w, { ...s, tick: s.tick + SLEEP_LOCK + 1 }, { type: 'move', dir: 's' }).s;
    expect(w.realm(morning.player.x, morning.player.y)).toBe('biberbau');
  });
});

describe('Aussehen: Vorrat, Werkstatt und Teichfenster-Gang, jeder Raum in seinem Ton (#255 X6c)', () => {
  it('Räume je Zone: Vorratskammer, Rindenlager, Gang hinab, Werkstatt; Aufgang, Fenstergang, Seerosen-Erker', () => {
    expect([ortOf(17, 24, 'vorrat'), ortOf(40, 23, 'vorrat'), ortOf(17, 16, 'vorrat'), ortOf(17, 9, 'vorrat')]).toEqual(
      ['vorrat', 'rindenlager', 'abgang', 'werkstatt'],
    );
    expect([ortOf(6, 12, 'teichgang'), ortOf(21, 12, 'teichgang'), ortOf(17, 5, 'teichgang')]).toEqual([
      'aufgang',
      'fenstergang',
      'erker',
    ]);
    // der Dammtunnel bleibt, wie er war
    expect([ortOf(12, 25), ortOf(12, 7, 'dammtunnel')]).toEqual(['eingang', 'damm']);
    const w = world();
    const grid = insideGrid(w, w.insides!.get('biberbau')!);
    const of = (ch: string) => biberbauOrtAt(w, grid, biberbauCells(w, ch)[0]!);
    expect(['4', 'C', '5', 's', 'm', '6', '7', 'D'].map(of)).toEqual([
      'vorrat',
      'rindenlager',
      'werkstatt',
      'werkstatt',
      'vorrat',
      'aufgang',
      'fenstergang',
      'erker',
    ]);
  });

  it('jeder neue Raum hat seinen Ton, der Fenstergang kühler als die Werkstatt; nirgends Gold', () => {
    const neu = ['vorrat', 'abgang', 'werkstatt', 'rindenlager', 'aufgang', 'fenstergang', 'erker'] as const;
    const bands = new Set(neu.map((o) => BIBERBAU_NOTES[o].band));
    expect(bands.size).toBe(neu.length);
    const blue = (hex: string) => parseInt(hex.slice(5, 7), 16) - parseInt(hex.slice(1, 3), 16);
    expect(blue(BIBERBAU_NOTES.fenstergang.floor[0])).toBeGreaterThan(blue(BIBERBAU_NOTES.werkstatt.floor[0]));
    const all = [
      ...Object.values(BIBERBAU_COLORS),
      ...Object.values(BIBERBAU_NOTES).flatMap((n) => [n.band, ...n.floor]),
      ...Object.values(BIBER_COLORS),
      ...Object.values(TEICHFISCH_COLORS),
    ];
    for (const g of GOLDS) expect(all).not.toContain(g);
  });

  it('Dinge: offene Rampen, Regale, Moos, Stöckchen, Nagebank, Rindenlager, Fenster mit Wasser und Stielen, Loch', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('biberbau')!);
    const parts = biberbauThings(w, grid);
    const near = (cx: number, cy: number, r: number) =>
      parts.some(([x, y, , pw, pd]) => x - r <= cx + 1 && x + pw + r >= cx && y - r <= cy + 1 && y + pd + r >= cy);
    for (const ch of ['U', 'V', 'W', 'm', 's', 'n', 'C', 'R', 'O', 'L'])
      for (const [cx, cy] of biberbauCells(w, ch)) expect(near(cx, cy, 1), `${ch} ${key([cx, cy])}`).toBe(true);
    const colors = new Set(parts.flatMap((p) => [p[6], p[7]]));
    for (const c of ['water', 'waterDeep', 'stem', 'pad', 'boat', 'shelf', 'chips', 'hole', 'bark'] as const)
      expect(colors.has(BIBERBAU_COLORS[c]), c).toBe(true);
    for (const g of GOLDS) expect(colors.has(g)).toBe(false);
    // das Rindenschiffchen nur im größten Fenster (dem Seerosen-Erker)
    const boat = parts.filter((p) => p[6] === BIBERBAU_COLORS.boat);
    const erker = groupsOf(biberbauCells(w, FENSTER)).find((g) => g.length === 4)!;
    expect(boat.length).toBeGreaterThan(0);
    for (const [x, y] of boat)
      expect(erker.some(([ex, ey]) => Math.abs(ex - x) <= 2.5 && Math.abs(ey - y) <= 1.5)).toBe(true);
    // das Wasser liegt im Fenster zwischen Unter- und Oberkante
    for (const p of parts.filter((q) => q[6] === BIBERBAU_COLORS.waterDeep)) {
      const h = w.cell(...biberbauCells(w, '7')[0]!).h;
      expect(p[2]).toBeGreaterThanOrEqual(h + FENSTER_GLAS.z0 - 1e-9);
      expect(p[2] + p[5]).toBeLessThanOrEqual(h + FENSTER_GLAS.z1 + 1e-9);
    }
  });

  it('Moos und Stöckchen liegen flach (man geht darüber), die Nagebank ist ein Klotz, das Regal ein Brett über dem Boden', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('biberbau')!);
    const parts = biberbauThings(w, grid);
    const over = (ch: string) => {
      const cells = new Set(biberbauCells(w, ch).map(key));
      return parts.filter(([x, y]) => cells.has(key([Math.floor(x + 0.01), Math.floor(y + 0.01)])));
    };
    for (const ch of [MOOS, STOECKCHEN]) {
      const ps = over(ch);
      expect(ps.length, ch).toBeGreaterThan(0);
      const h = w.cell(...biberbauCells(w, ch)[0]!).h;
      expect(Math.max(...ps.map((p) => p[2] + p[5] - h)), ch).toBeLessThanOrEqual(0.2);
    }
    const bank = over(NAGEBANK);
    const hb = w.cell(...biberbauCells(w, NAGEBANK)[0]!).h;
    expect(Math.max(...bank.map((p) => p[2] + p[5] - hb))).toBeGreaterThanOrEqual(NAGEBANK_Z);
    const shelves = parts.filter((p) => p[6] === BIBERBAU_COLORS.shelf);
    expect(shelves).toHaveLength(3);
    for (const p of shelves) expect(p[2] - Math.floor(p[2])).toBeCloseTo(REGAL_BRETT.z);
  });

  it('nichts an die Wand vor Regalen, Fenstern, Loch, Nagebank, Moos, Stöckchen, Rindenlager und Rampen', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('biberbau')!);
    const spots = biberbauClutterSpots(w, grid);
    expect(spots.length).toBeGreaterThan(10);
    const kept = ['U', 'V', 'W', 'C', 'D', 'm', 's', REGAL, NAGEBANK, FENSTER, LOCH].flatMap((ch) =>
      biberbauCells(w, ch),
    );
    for (const s of spots)
      for (const [kx, ky] of kept)
        expect(Math.max(Math.abs(kx - s.x), Math.abs(ky - s.y)), key([s.x, s.y])).toBeGreaterThan(1);
  });
});

describe('Wesen in Vorrat, Werkstatt und Teichfenster-Gang (#255 X6c)', () => {
  it('alle an ihren Plätzen: drei Moospuschel vor den Regalen, der Biber neben der Nagebank, je Fenster ein Teichfisch', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('biberbau')!);
    const all = biberbauWesenOf(w);
    expect(all).toHaveLength(BIBERBAU_WESEN_PLAN.length);
    const regale = new Set(biberbauCells(w, REGAL).map(key));
    const shelfPuffs = all.filter((b) => onShelf(b.id));
    expect(shelfPuffs.map((b) => b.id)).toEqual(['moospuschel-4', 'moospuschel-5', 'moospuschel-6']);
    for (const b of shelfPuffs) {
      const [x, y] = b.cells[0]!;
      expect(w.cell(x, y).solid).toBe(false);
      // das Regal liegt gegenüber seinem Blick (hinter ihm), der Blick geht in den Raum
      const back = { n: [0, 1], s: [0, -1], e: [-1, 0], w: [1, 0] }[b.dir];
      expect(regale.has(key([x + back[0]!, y + back[1]!])), b.id).toBe(true);
      expect(biberbauOrtAt(w, grid, [x, y])).toBe('vorrat');
    }
    const biber = being(w, 'biber');
    const bank = biberbauCells(w, NAGEBANK);
    expect(biber.cells).toHaveLength(1);
    expect(bank.some(([bx, by]) => Math.abs(bx - biber.cells[0]![0]) + Math.abs(by - biber.cells[0]![1]) === 1)).toBe(
      true,
    );
    expect(biberbauOrtAt(w, grid, biber.cells[0]!)).toBe('werkstatt');
    // die Stöckchen davor bleiben frei
    const sticks = new Set(biberbauCells(w, STOECKCHEN).map(key));
    for (const b of all.filter((x) => !BIBERBAU_ARTEN[x.kind as keyof typeof BIBERBAU_ARTEN].steppedOn))
      for (const p of b.cells) expect(sticks.has(key(p)), b.id).toBe(false);
    // je Fenster ein Teichfisch, auf genau den Feldern davor
    const fish = all.filter((b) => b.kind === 'teichfisch');
    const windows = groupsOf(biberbauCells(w, FENSTER));
    expect(fish).toHaveLength(windows.length);
    for (const g of windows) {
      const front = fensterFronts(grid, g)!;
      const f = fish.find((b) => b.cells.some((c) => front.cells.some((q) => key(q) === key(c))))!;
      expect(f, key(g[0]!)).toBeDefined();
      expect(new Set(f.cells.map(key))).toEqual(new Set(front.cells.map(key)));
      expect(f.dir).toBe(front.to);
    }
    // in 2D deckt eine Südwand die zwei Reihen davor zu: kein Wesen, das dort sitzt
    for (const b of all.filter((x) => x.kind !== 'teichfisch'))
      for (const [x, y] of b.cells)
        expect(grid.cell(x, y + 1).wall || grid.cell(x, y + 2).wall, `${b.id} hinter einer Vorderwand`).toBe(false);
  });

  it('der Weg bleibt frei: mit allen Wesen an ihrem Platz kommt man vom Eingang überall hin', () => {
    const w = world();
    const way = w.insides!.get('biberbau')!;
    const grid = insideGrid(w, way);
    const held = new Set(
      biberbauWesenOf(w)
        .filter((b) => !BIBERBAU_ARTEN[b.kind as keyof typeof BIBERBAU_ARTEN].steppedOn)
        .flatMap((b) => b.cells.map(key)),
    );
    const free = (p: Point) => !w.cell(...p).solid && !held.has(key(p)) && w.realm(...p) === 'biberbau';
    const open = new Set(grid.floors.filter((p) => free(p)).map(key));
    const seen = new Set([key(way.landing[0]!)]);
    const todo: Point[] = [way.landing[0]!];
    while (todo.length) {
      const [x, y] = todo.pop()!;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const k = key([x + dx, y + dy]);
        if (open.has(k) && !seen.has(k)) {
          seen.add(k);
          todo.push([x + dx, y + dy]);
        }
        const st = way.stairs.get(k);
        if (st && !seen.has(key(st.to))) {
          seen.add(key(st.to));
          todo.push(st.to);
        }
      }
    }
    for (const k of open) expect(seen.has(k), k).toBe(true);
  });

  it('Hineinlaufen: Moospuschel auf dem Regal und der Biber antworten einmal; gehaltener Pfeil bleibt still', () => {
    const w = world();
    for (const id of ['moospuschel-5', 'biber']) {
      const b = being(w, id);
      const [x, y] = b.cells[0]!;
      // von vorn (aus seinem Blick) hinein
      const d = b.dir;
      const step1 = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[d];
      const from: Point = [x + step1[0]!, y + step1[1]!];
      expect(w.cell(...from).solid, id).toBe(false);
      const into = ({ n: 's', s: 'n', e: 'w', w: 'e' } as const)[d];
      const first = go(w, at(w, from, into), { type: 'move', dir: into });
      expect(answers(first.events), id).toEqual([{ type: 'innenwesen', x, y, who: b.kind, act: 'antwort' }]);
      expect([first.s.player.x, first.s.player.y]).toEqual(from);
      expect(answers(go(w, first.s, { type: 'move', dir: into }).events)).toEqual([]);
    }
  });

  it('Teichfisch: Tritt Jonas vor sein Fenster, antwortet er einmal; er hält kein Feld, nichts kommt von selbst', () => {
    const w = world();
    const f = being(w, 'teichfisch-2');
    const [x, y] = f.cells[0]!;
    // im Gang von Süden vor das Fenster treten: Jonas steht dann vor dem Fenster, nicht davor gestoppt
    const r = go(w, at(w, [x, y + 1], 'n'), { type: 'move', dir: 'n' });
    expect([r.s.player.x, r.s.player.y]).toEqual([x, y]);
    let heard = answers(r.events);
    // weiter längs vor dem Fenster (das zweite Feld desselben Fischs) und zurück: keine zweite Antwort
    const along = go(w, r.s, { type: 'move', dir: 'e' }, { type: 'move', dir: 'w' }, { type: 'tick' });
    heard = [...heard, ...answers(along.events)];
    expect(heard).toEqual([{ type: 'innenwesen', x, y, who: 'teichfisch', act: 'antwort' }]);
    // vom Fenster weg und wieder hin: eine neue Antwort
    const back = go(
      w,
      along.s,
      { type: 'move', dir: 's' },
      { type: 'tick' },
      { type: 'move', dir: 'n' },
      { type: 'tick' },
    );
    expect(answers(back.events)).toHaveLength(1);
    // ohne Jonas vor dem Fenster: still, auch über viele Takte
    let s = at(w, biberbauCells(w, '6')[0]!);
    for (let i = 0; i < 50; i++) {
      const t = go(w, s, { type: 'tick' });
      s = t.s;
      expect(t.events.filter((e) => e.type === 'innenwesen' && e.who !== 'moospuschel')).toEqual([]);
    }
  });

  it('Töne: jede Art hat ihre leise Antwort aus Sinus, nichts meldet sich hörbar von selbst', () => {
    for (const who of ['moospuschel', 'biber', 'teichfisch'] as const) {
      const score = biberbauWesenScore({ type: 'innenwesen', x: 0, y: 0, who, act: 'antwort' })!;
      expect(score).toEqual([...BIBERBAU_WESEN_TOENE[who]]);
      expect(
        score.every(([, len, wave, gain]) => wave === 'sine' && len < 0.2 && gain <= 0.02),
        who,
      ).toBe(true);
      expect(biberbauWesenScore({ type: 'innenwesen', x: 0, y: 0, who, act: 'nah' })).toEqual([]);
    }
    // aus der C-Pentatonik (C, D, E, G, A), auch das Ende jedes Gleitens
    const PENTA = new Set([0, 2, 4, 7, 9]);
    const pitch = (f: number) => ((Math.round(12 * Math.log2(f / 261.63)) % 12) + 12) % 12;
    for (const notes of Object.values(BIBERBAU_WESEN_TOENE))
      for (const [f, , , , slide] of notes) {
        expect(PENTA.has(pitch(f)), String(f)).toBe(true);
        expect(PENTA.has(pitch(f * slide)), `${f} → ${f * slide}`).toBe(true);
      }
  });

  it('Bild: Moospuschel oben auf dem Regal, der Biber neben der Bank, die Fische dicht am Glas in ihrem Fenster', () => {
    const w = world();
    const s = at(w, biberbauCells(w, '4')[0]!);
    const bodies = biberbauWesenBodies(s, w, AT);
    const body = (id: string) => bodies.find((b) => b.id === `innen:${id}`)!;
    const puff = being(w, 'moospuschel-4');
    const pb = body('moospuschel-4');
    const floor = w.cell(...puff.cells[0]!).h;
    expect(pb.z).toBeCloseTo(floor + AUF_DEM_REGAL.z);
    // ein Stück zur Wand hin, auf dem Brett (gegenüber seinem Blick)
    const d = Math.hypot(pb.x - puff.cells[0]![0], pb.y - puff.cells[0]![1]);
    expect(d).toBeCloseTo(AUF_DEM_REGAL.back);
    const bb = body('biber');
    expect([bb.x, bb.y]).toEqual([...being(w, 'biber').cells[0]!]);
    for (const id of ['teichfisch-1', 'teichfisch-erker']) {
      const f = being(w, id);
      const fb = body(id);
      const cx = f.cells.reduce((a, c) => a + c[0], 0) / f.cells.length;
      const cy = f.cells.reduce((a, c) => a + c[1], 0) / f.cells.length;
      // er bleibt hinter seinem Fenster: längs höchstens so weit, wie es reicht
      expect(Math.hypot(fb.x - cx, fb.y - cy), id).toBeLessThanOrEqual(f.cells.length / 2);
      expect(fb.foot).toBe(0);
    }
  });

  it('Bild des Bibers: sitzt mit Schwanz, Zähnen, Augen zu; beim Kichern hüpfen die Schultern und er lächelt', () => {
    const plain = biberParts(0, false);
    const colors = new Set(plain.flatMap((p) => [p[6], p[7]]));
    for (const c of [BIBER_COLORS.fur, BIBER_COLORS.tail, BIBER_COLORS.teeth]) expect(colors.has(c)).toBe(true);
    expect(plain.some((p) => p[6] === BIBER_COLORS.smile)).toBe(false);
    const eyes = plain.filter((p) => p[6] === BIBER_COLORS.eye);
    expect(eyes).toHaveLength(2);
    for (const e of eyes) expect(e[5]).toBeLessThan(0.03); // Striche: die Augen sind zu
    expect(biberParts(0.03, true).some((p) => p[6] === BIBER_COLORS.smile)).toBe(true);
    // Kichern: die Schultern hüpfen ungleich hoch, nie ein fester Takt; still: ein festes Bild mit Lächeln
    const hops = Array.from({ length: 60 }, (_, i) => biberPose(i / 60, false, 0).bob);
    expect(new Set(hops.filter((h) => h > 0)).size).toBeGreaterThan(1);
    expect(biberPose(0.4, true, 0)).toEqual({ bob: 0.02, smile: true });
    expect(biberPose(undefined, true, 12345)).toEqual({ bob: 0, smile: false });
  });

  it('Bild der Teichfische: Auge zum Gang, Blase beim Antworten, still an festem Platz, sonst langsam hin und her', () => {
    const plain = teichfischParts(1, 0.8, false);
    expect(plain.some((p) => p[6] === TEICHFISCH_COLORS.side)).toBe(true);
    const answer = teichfischParts(1, 0.8, false, 0.03, true, 0.5);
    expect(answer.length).toBe(plain.length + 2); // Maul und Blase
    expect(teichfischParts(1.5, 0.8, true).some((p) => p[6] === TEICHFISCH_COLORS.bigSide)).toBe(true);
    expect(fischOffset(0.6, 0.25, 0, true)).toBeCloseTo(-0.15);
    expect(fischOffset(0.6, 0.25, 99999, true)).toBeCloseTo(-0.15);
    expect(fischOffset(0.6, 0.25, 0, false, 5)).toBe(0.6); // zu Jonas, aber hinter dem Fenster
    const swim = Array.from({ length: 40 }, (_, i) => fischOffset(0.6, 0.25, i * 1000, false));
    expect(Math.max(...swim)).toBeLessThanOrEqual(0.6);
    expect(Math.min(...swim)).toBeGreaterThanOrEqual(-0.6);
    expect(Math.max(...swim) - Math.min(...swim)).toBeGreaterThan(0.6);
  });
});
