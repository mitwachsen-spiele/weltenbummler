import { describe, expect, it } from 'vitest';
import { GATES } from '../../data/games/mitwachsen';
import { withoutLive } from '../../data/games/mitwachsen-live';
import { openStory } from '../../data/games/mitwachsen-stories';
import type { Cell } from './mitwachsen-cell';
import {
  EXIT_GAP,
  LONG_STEG,
  asideOf,
  behind,
  gangCoords,
  hullOf,
  roomBehind,
  stegOf,
  straightCentre,
} from './mitwachsen-behind';
import type { Gang, Kessel, WorldPack } from './mitwachsen-pack-types';

/** Gang entlang der y-Achse: u = x, t = y; Torreihe bei 0, Mündung bei 5, Boden u −2 … 2, daneben je 2 Felder Wand */
const GANG: Gang = { at: (u, t) => [u, t], depth: 0, end: 5, half: 2, wall: 2 };
const passage = (): Cell => ({ h: 1, ground: 'stone', deco: null, region: 'border', solid: false });
const everywhere = () => true;

/** Ein Paket, das nur ein Bett, einen Klangstein und ein Portal liefert */
const fakePack = (id: WorldPack['id'], gate: WorldPack['gate']): WorldPack => {
  const kessel: Kessel = {
    bed: [0, 20],
    realm: new Set(['0,20']),
    spots: [[1, 20]],
    spawns: new Map(),
    stone: [2, 20],
    portal: ['eiskessel', { gate: [0, 18], home: [0, 22] }],
  };
  return { id, gate, build: () => kessel, place: () => ({ bed: kessel.bed, cells: [] }) };
};

describe('Was hinter dem Gang eines Tors liegt (behind)', () => {
  // seit #217 Aufgabe 14 geht das Sandtor auf (vorher stand hier 'sand'), seit #235 W12 das Muscheltor (vorher 'wasser'),
  // seit #298 PZ15 auch das Pilztor: Ein Tor, das nie aufgeht, gibt es nur noch zurückgehalten (`withoutLive`) oder in
  // einer Welt, in der der Pilzwald keinen Platz findet (`Region.staysShut`, dort gilt sein Schalter als aus)
  it('ohne Paket hinter einem Tor ohne Welt, das nie aufgeht: nichts gebaut, die Karte bleibt, wie sie ist', () => {
    const map = new Map<string, Cell>();
    const b = withoutLive('pilze', () => behind(undefined, 1, GANG, everywhere, passage, map, 'pilze'));
    expect(b.built).toBe(false);
    expect(map.size).toBe(0);
    expect(b.realm.size).toBe(0);
    expect([b.spots, b.portals, b.stones]).toEqual([[], [], []]);
    expect(b.bed).toEqual([0, 8]); // ein Bett am Ende des Gangs, nur damit jede Gegend ein Zuhause hat
  });

  it('ohne Paket hinter einem Tor, das aufgehen kann: eine Klippe, Reihe für Reihe höher, am Eistor aus Eis', () => {
    const map = new Map<string, Cell>();
    const b = behind(undefined, 1, GANG, everywhere, passage, map, 'eis');
    expect(b.built).toBe(true);
    expect(map.size).toBe(3 * 9); // drei Reihen, so breit wie Gang und Wände
    expect(map.get('0,6')).toMatchObject({ h: 3, ground: 'ice', solid: true, region: 'border', biome: 'eis' });
    expect(map.get('-4,8')).toMatchObject({ h: 5, ground: 'ice', biome: 'eis' });
  });

  it('die Klippe eines anderen Tors, das aufgehen kann, ist aus Fels seiner Welt (`closable`)', () => {
    const map = new Map<string, Cell>();
    const b = behind(undefined, 1, GANG, everywhere, passage, map, 'sand', true);
    expect(b.built).toBe(true);
    expect(map.get('0,7')).toMatchObject({ h: 4, ground: 'stone', solid: true, region: 'border', biome: 'sand' });
  });

  it('hinter dem Höhlentor (dahinter liegt eine Welt, Tok öffnet es): ohne Paket eine Felswand', () => {
    const map = new Map<string, Cell>();
    const b = behind(undefined, 1, GANG, everywhere, passage, map, 'hoehle');
    expect(b.built).toBe(true);
    expect(map.size).toBe(3 * 9);
    expect(map.get('0,6')).toMatchObject({ h: 3, ground: 'stone', solid: true, region: 'border', biome: 'hoehle' });
    expect([b.spots, b.portals, b.stones, b.realm.size]).toEqual([[], [], [], 0]);
  });

  it('mit Paket: seine Welt; ihr Klangstein erzählt die zweite Fassung der Geschichte des Tors, wenn es eine gibt', () => {
    const eis = behind(fakePack('eis', 'eis'), 1, GANG, everywhere, passage, new Map(), 'eis');
    expect(eis.built).toBe(true);
    expect(eis.bed).toEqual([0, 20]);
    expect(eis.stones).toEqual([['eis-offen', [2, 20]]]);
    expect(eis.portals.map(([id]) => id)).toEqual(['eiskessel']);
    // die Höhlen-Geschichte hat auch eine zweite Fassung: Ihr Stein steht am Höhlenbett
    const hoehle = behind(fakePack('hoehle', 'hoehle'), 1, GANG, everywhere, passage, new Map(), 'hoehle');
    expect(hoehle.stones).toEqual([['hoehle-offen', [2, 20]]]);
    expect(hoehle.built).toBe(true);
    // seit #298 PZ11 hat auch das Pilztor eine zweite Fassung (`pilze-offen`) und seit PZ15 seine Welt: Ein Tor ohne
    // zweite Fassung gibt es nicht mehr (vorher stand hier das Pilztor ohne Stein, davor 'wasser' und 'sand')
    const pilze = behind(fakePack('eis', 'pilze'), 1, GANG, everywhere, passage, new Map(), 'pilze');
    expect(pilze.stones).toEqual([['pilze-offen', [2, 20]]]);
    expect(GATES.filter((g) => !openStory(g.id)).map((g) => g.id)).toEqual([]);
  });
});

describe('Platz einer Welt hinter ihrem Gang', () => {
  const room = { rx: 10, ry: 20, gap: 2 };

  it('gerade hinter dem Gang, so nah wie möglich: die ganze Hülle in `beyond`', () => {
    // frei erst ab t = 8: Die Hülle reicht 22 Felder vor die Mitte
    expect(straightCentre(GANG, (_x, y) => y >= 8, room)).toBe(30);
    expect(straightCentre(GANG, everywhere, room)).toBe(GANG.end + room.ry); // ohne Grenze gleich am Ende des Gangs
    // seitlich gesperrt: weiter hinaus, bis die Hülle vorbei ist
    expect(straightCentre(GANG, (x, y) => y >= 8 && !(x > 10 && y < 40), room)).toBe(52);
  });

  it('Lage im Raster des Gangs, auch gedreht (`gangCoords`)', () => {
    const turned: Gang = { ...GANG, at: (u, t) => [t, 3 - u] };
    expect(gangCoords(turned, turned.at(4, 9))).toEqual([4, 9]);
    expect(gangCoords(GANG, [-2, 7])).toEqual([-2, 7]);
  });

  it('Abstand zu den Ausgängen der anderen Gänge (`roomBehind`): mit Rahmen je Ausgang dieselbe Antwort wie Feld für Feld', () => {
    const turned: Gang = { ...GANG, at: (u, t) => [t + 7, 3 - u] };
    const gangs = [
      { ...GANG, id: 'eis' as const },
      { ...turned, id: 'hoehle' as const },
      { ...GANG, at: (u: number, t: number): [number, number] => [-u - 30, -t], id: 'wolken' as const },
    ];
    const beyond = (x: number, y: number) => (x + y) % 7 !== 0;
    const free = roomBehind(beyond, 3, gangs, 'eis');
    const exits = gangs
      .filter((g) => g.id !== 'eis')
      .flatMap((g) => [-3, -2, -1, 0, 1, 2, 3].map((u) => g.at(u, g.end)));
    const plain = (x: number, y: number) =>
      beyond(x, y) && exits.every(([ex, ey]) => (x - ex) ** 2 + (y - ey) ** 2 >= EXIT_GAP ** 2);
    const differ: string[] = [];
    for (let y = -60; y <= 60; y++)
      for (let x = -70; x <= 50; x++) if (free(x, y) !== plain(x, y)) differ.push(`${x},${y}`);
    expect(differ).toEqual([]);
    expect(free(12, 3)).toBe(false); // gleich am Ausgang des gedrehten Gangs
    expect([free(12, 6 + EXIT_GAP), free(12, 5 + EXIT_GAP)]).toEqual([true, false]); // genau im Abstand frei, davor nicht
  });

  it('Hülle: Ellipse samt Abstand und die Verlängerung des Gangs bis dorthin (`hullOf`)', () => {
    const hull = hullOf(GANG, 30, room);
    expect(hull(0, 30)).toBe(true);
    expect(hull(11, 30)).toBe(true); // im Abstand
    expect(hull(13, 30)).toBe(false);
    expect(hull(0, 51)).toBe(true);
    expect(hull(0, 53)).toBe(false);
    expect(hull(6, 7)).toBe(true); // Verlängerung des Gangs samt Wand und Abstand
    expect(hull(7, 7)).toBe(false);
    expect(hull(0, 5)).toBe(false); // der Gang im Felsring gehört nicht dazu
  });
});

describe('Welt neben dem Gang, wenn der Steg sonst lang wird (asideOf, Umbau U4 #48)', () => {
  const room = { rx: 10, ry: 20, gap: 2 };
  // rechts vom Gang liegt bis t = 100 eine andere Welt (wie die Eis-Welt neben dem Wolkentor): gerade dahinter erst bei 122
  const right = (x: number, y: number) => y > GANG.end && !(x > 3 && y < 100);
  const nothing = () => () => false;
  const key = ([u, t]: readonly [number, number]) => `${u},${t}`;

  it('kurzer Steg: gerade hinter dem Gang wie bisher, ohne zu fragen, was spätere Welten belegen', () => {
    const taken = () => {
      throw new Error('nicht gefragt');
    };
    expect(asideOf(GANG, (_x, y) => y >= 8, room, 6, taken, everywhere)).toEqual({
      centre: 30,
      side: 0,
      turn: GANG.end,
    });
    expect(30 - GANG.end - room.ry).toBeLessThanOrEqual(LONG_STEG);
  });

  it('langer Steg: quer zur freien Seite, so nah wie es geht; der Steg biegt vor der Mündung', () => {
    expect(straightCentre(GANG, right, room) - GANG.end - room.ry).toBe(96);
    // die Hülle (quer 12) reicht bis u 3, rechts davon ist gesperrt: 9 Felder nach links, ihr Rand gleich hinter dem
    // Ende des Gangs (Mitte 28 = 6 + 22); die Ecke so spät wie möglich, das Querstück endet vor der Mündung (Reihe 14)
    expect(asideOf(GANG, right, room, 6, nothing, everywhere)).toEqual({ centre: 28, side: -9, turn: 11 });
  });

  it('weicht dem aus, was spätere Welten belegen (die Grotte rückt dafür nie); ohne Platz gerade dahinter', () => {
    const left = () => (x: number) => x < -5;
    expect(asideOf(GANG, right, room, 6, left, everywhere)).toEqual({ centre: 121, side: 0, turn: GANG.end });
    // links liegt etwas, aber weit genug weg: wie ohne
    expect(asideOf(GANG, right, room, 6, () => (x: number) => x < -21, everywhere)).toEqual({
      centre: 28,
      side: -9,
      turn: 11,
    });
    // vor der Hülle links belegt, wo der Steg quer liefe: Die Welt rückt weiter hinaus
    const a = asideOf(GANG, right, room, 6, () => (x: number, y: number) => x < -3 && y < 9, everywhere);
    expect(a.side).toBe(-9);
    expect(a.centre).toBeGreaterThan(28);
  });

  it('Steg: gerade so breit wie der Gang bis zur Mündung; mit Ecke zusammenhängend, quer vor der Mündung', () => {
    expect(stegOf(GANG, { centre: 30, side: 0, turn: 5 }, 11)).toHaveLength(5 * 6);
    const cells = stegOf(GANG, { centre: 25, side: -9, turn: 8 }, 11);
    const all = new Set(cells.map(key));
    expect(all.size).toBe(cells.length);
    expect(all.has('0,6') && all.has('2,6') && all.has('-9,11') && all.has('-11,10')).toBe(true);
    expect(cells.every(([, t]) => t > GANG.end && t <= 11)).toBe(true);
    // zusammenhängend vom Ende des Gangs bis zur Mündung
    const seen = new Set(['0,6']);
    const queue: [number, number][] = [[0, 6]];
    for (let i = 0; i < queue.length; i++)
      for (const [du, dt] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const n: [number, number] = [queue[i]![0] + du, queue[i]![1] + dt];
        if (!all.has(key(n)) || seen.has(key(n))) continue;
        seen.add(key(n));
        queue.push(n);
      }
    expect(seen.size).toBe(all.size);
    // mit einem Stück geradeaus vor der Ecke
    const long = stegOf(GANG, { centre: 40, side: 9, turn: 15 }, 26);
    expect(long.filter(([u]) => u === 0).map(([, t]) => t)).toContain(6);
    expect(Math.max(...long.map(([u]) => u))).toBe(11);
  });
});
