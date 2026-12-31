// Geheimorte an der Stelle weit weg (#255 K0): die freie Stelle aus Platz und Tür (`farSlot`), die Wahl der Stelle für
// eine Gegend in einer Gegend (`slotOf`), und dass ein Paket dort baut wie in der Wüste, ohne ein Feld außerhalb seines
// Platzes zu ändern (geprobt mit dem Paket der Pyramide, das bleibt, wo es ist). Ohne Geheimort in den Gegenden ist die
// Welt des Kindes unverändert (Abdrücke der Schalter, z. B. mitwachsen-sand-live.test.ts). Plan: docs/games/geheimorte.md
import { afterEach, describe, expect, it } from 'vitest';
import { REGIONS, type Region, type RegionId } from '../../data/games/mitwachsen';
import { FAR_IDS, FAR_SIZE, FAR_SLOTS, inFerne } from '../../data/games/mitwachsen-geheimorte';
import { tryInside, withoutInside } from '../../data/games/mitwachsen-live';
import type { Behind } from './mitwachsen-behind';
import { buildWithin, farSlot, slotOf } from './mitwachsen-ferne';
import { bedsOf, realmsOf } from './mitwachsen-home';
import { buildInside } from './mitwachsen-inside';
import type { InsideDoor, InsideSlot, WorldPack } from './mitwachsen-pack-types';
import type { Cell } from './mitwachsen-cell';
import { PYRAMIDE_PACK } from './test-worlds';

afterEach(() => tryInside('pyramide', false));

/** Eine Tür draußen, irgendwo in ihrer Welt (2 breit, die vordere Reihe davor) */
const DOOR: InsideDoor = {
  door: [40, 30],
  gate: [
    [40, 30],
    [41, 30],
  ],
  porch: [
    [40, 31],
    [41, 31],
  ],
  open: () => false,
};

describe('freie Stelle eines Geheimorts (`farSlot`)', () => {
  it('eigene Lagen ab (0, 0) in der Größe des Platzes; die Ecken fallen auf die Ecken des Platzes, Norden oben (seit #255 X7a auch beim Lichternetz)', () => {
    for (const id of FAR_IDS) {
      const s = farSlot(id, DOOR);
      const a = FAR_SLOTS[id].area;
      expect(s.area).toEqual({ x0: 0, y0: 0, x1: FAR_SIZE.w - 1, y1: FAR_SIZE.h - 1 });
      expect([s.at(0, 0), s.at(FAR_SIZE.w - 1, FAR_SIZE.h - 1)]).toEqual([
        [a.x0, a.y1],
        [a.x1, a.y0],
      ]);
      expect([s.door, s.gate, s.porch, s.open]).toEqual([DOOR.door, DOOR.gate, DOOR.porch, DOOR.open]); // die Tür bleibt draußen
    }
  });
});

describe('Wo eine Gegend in einer Gegend gebaut wird (`slotOf`)', () => {
  const inside = { at: (u: number, v: number) => [u, v] as const, area: { x0: 0, y0: 0, x1: 9, y1: 9 } };
  const pyramide: InsideSlot = { ...DOOR, ...inside };
  it('ohne `far` in der freien Stelle der Welt (die Pyramide), wie bisher; ohne sie nirgends', () => {
    expect(slotOf({}, { inside: pyramide })).toBe(pyramide);
    expect(slotOf({}, {})).toBeUndefined();
    expect(slotOf({}, { doors: { garten: DOOR } })).toBeUndefined();
  });
  it('mit `far` an seinem Platz weit weg, nur wenn die Welt seine Tür meldet; nie in der freien Stelle der Welt', () => {
    expect(slotOf({ far: 'garten' }, { inside: pyramide })).toBeUndefined();
    expect(slotOf({ far: 'garten' }, { doors: { riff: DOOR } })).toBeUndefined();
    const s = slotOf({ far: 'garten' }, { inside: pyramide, doors: { garten: DOOR } });
    expect(s?.at(0, 0)).toEqual([FAR_SLOTS.garten.area.x0, FAR_SLOTS.garten.area.y1]);
    expect(s?.gate).toBe(DOOR.gate);
  });
});

describe('ein Paket baut an der Stelle weit weg wie in der freien Stelle seiner Welt', () => {
  it('die Etagen der Pyramide im Platz des Biberbaus: nur Felder des Platzes, ganz, ein Bett, die Tür draußen', () => {
    const map = new Map<string, Cell>();
    const built = PYRAMIDE_PACK.inside!(1, farSlot('biberbau', DOOR), map);
    const a = FAR_SLOTS.biberbau.area;
    const outside = [...map.keys()].filter((k) => {
      const [x, y] = k.split(',').map(Number) as [number, number];
      return x < a.x0 || x > a.x1 || y < a.y0 || y > a.y1;
    });
    expect(outside).toEqual([]);
    expect(map.size).toBe(FAR_SIZE.w * FAR_SIZE.h); // der ganze Platz, nicht mehr
    expect(built.realm.size).toBe(FAR_SIZE.w * FAR_SIZE.h);
    expect(map.get(`${built.bed![0]},${built.bed![1]}`)?.deco).toBe('bed');
    expect(inFerne(...built.bed!)).toBe(true);
    expect(built.way?.gate).toEqual(DOOR.gate); // hinein geht es draußen in der Welt
    expect(built.way?.inner.every(([x, y]) => inFerne(x, y))).toBe(true); // drinnen kommt man weit weg an
  });
});

describe('Bauen der Gegenden in einer Gegend (`buildWithin`, aus `buildBehind`)', () => {
  /** Die Wüste als gebaute Welt, die nur die Tür zum Platz `far` meldet (keine freie Stelle in sich) */
  const wueste = (): Map<RegionId, Behind> =>
    new Map([
      [
        'sand',
        {
          bed: [0, 0],
          realm: new Set<string>(),
          spots: [],
          spawns: new Map(),
          portals: [],
          stones: [],
          built: true,
          doors: { biberbau: DOOR },
        },
      ],
    ]);
  /** Die Gegend der Pyramide, probehalber als Geheimort im Platz des Biberbaus */
  const fern: readonly Region[] = REGIONS.map((r) => (r.id === 'pyramide' ? { ...r, far: 'biberbau' } : r));

  it('ein Geheimort mit Schalter, Paket und Tür: gebaut in seinem Platz weit weg, sonst kein Feld', () => {
    tryInside('pyramide');
    const [inner, map] = [wueste(), new Map<string, Cell>()];
    buildWithin(1, inner, [PYRAMIDE_PACK], map, fern);
    const built = inner.get('pyramide');
    expect(built?.built).toBe(true);
    expect(inFerne(...built!.bed)).toBe(true);
    expect(map.size).toBe(FAR_SIZE.w * FAR_SIZE.h);
    expect([...map.keys()].every((k) => inFerne(...(k.split(',').map(Number) as [number, number])))).toBe(true);
    expect(built?.way?.gate).toEqual(DOOR.gate);
  });

  it('ohne Bett drinnen (#255 K1): das Bett der Welt mit der Tür, ihr Zuhause, und keine eigene Zeile in den Betten', () => {
    tryInside('pyramide');
    const room = { id: 'raum', at: [1, 1] as const, rows: ['#####', '#...#', '#...#', '#.TT#', '#####'] };
    const fill: Cell = { h: 3, ground: 'stone', deco: null, region: 'border', solid: true };
    const floor: Cell = { h: 1, ground: 'stone', deco: null, region: 'pyramide', solid: false };
    const look = {
      fill,
      cellOf: (ch: string) => (ch === '#' ? fill : floor),
      walk: (ch: string) => ch !== '#',
      gap: 2,
    };
    const bedless: WorldPack = {
      id: 'pyramide',
      inside: (_seed, slot, map) => buildInside(slot, [room], map, { ...look, door: 'T', bed: 'draussen' }),
    };
    const inner = wueste();
    buildWithin(1, inner, [bedless], new Map(), fern);
    const built = inner.get('pyramide')!;
    expect(built.homeIn).toBe('sand');
    expect(built.bed).toEqual(inner.get('sand')!.bed);
    expect(built.realm.size).toBe(FAR_SIZE.w * FAR_SIZE.h);
    const realms = realmsOf(inner);
    expect(realms.homes.pyramide).toBe(realms.homes.sand);
    expect(bedsOf(inner).has('pyramide')).toBe(false);
    // mit Bett drinnen (das Paket der Pyramide) wie bisher: eigenes Zuhause, eigene Zeile
    const own = wueste();
    buildWithin(1, own, [PYRAMIDE_PACK], new Map(), fern);
    expect(own.get('pyramide')!.homeIn).toBeUndefined();
    expect(realmsOf(own).homes.pyramide).not.toBe(realmsOf(own).homes.sand);
    expect(bedsOf(own).has('pyramide')).toBe(true);
  });

  it('ohne Schalter, ohne Paket, ohne Tür oder mit den echten Gegenden (die Pyramide ohne `far`) baut er nichts', () => {
    const none = (packs = [PYRAMIDE_PACK], regions: readonly Region[] = fern, inner = wueste()) => {
      const map = new Map<string, Cell>();
      buildWithin(1, inner, packs, map, regions);
      return [inner.has('pyramide'), map.size];
    };
    expect(withoutInside('pyramide', () => none())).toEqual([false, 0]); // Schalter aus (seit P11 an, zurückgehalten)
    tryInside('pyramide');
    expect(none([])).toEqual([false, 0]);
    const ohneTuer = wueste();
    ohneTuer.set('sand', { ...ohneTuer.get('sand')!, doors: {} });
    expect(none(undefined, undefined, ohneTuer)).toEqual([false, 0]);
    expect(none(undefined, REGIONS)).toEqual([false, 0]); // die Wüste meldet keine freie Stelle in sich
  });
});
