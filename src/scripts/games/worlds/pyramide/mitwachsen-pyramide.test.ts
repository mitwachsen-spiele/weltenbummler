// Pyramide von innen (#234 P3b): die Gegend `pyramide` in der freien Stelle der Wüste. Plan der Halle, Lage der drei
// Etagen und die gebaute Welt mit den Schaltern (`tryLive('sand')`, `tryInside('pyramide')`) in Seeds mit der Wüste
// gerade hinter dem Gang (1), daneben (2), mit gerückter Grotte (28) und mit schmalem Steg (140).
// Plan: docs/games/pyramide-innen.md
import { afterEach, describe, expect, it } from 'vitest';
import { gateOfRegion, realmsOfBed } from '../../../../data/games/mitwachsen';
import { tryInside, tryLive } from '../../../../data/games/mitwachsen-live';
import { HOMES } from '../../../../data/games/mitwachsen-homes';
import { floorSize, reachInFloor } from '../../mitwachsen-inside';
import { createWorld, type World } from '../../mitwachsen-world';
import { skyOfRealm } from '../../mitwachsen-sky';
import { wayOut } from '../../mitwachsen-way-out';
import { PYRAMIDE_PACK, SAND_PACK } from '../../test-worlds';
import { HALLE, MASONRY, PYRAMIDE_FLOORS, WALK, cellOf } from './mitwachsen-pyramide';

afterEach(() => {
  tryLive('sand', false);
  tryInside('pyramide', false);
});

const walk = (ch: string) => WALK.has(ch);
/** Lage [Spalte, Reihe von unten] des ersten Zeichens `ch` in der Halle */
function find(ch: string): [number, number] {
  const row = HALLE.rows.findIndex((r) => r.includes(ch));
  return [HALLE.rows[row]!.indexOf(ch), HALLE.rows.length - 1 - row];
}
const at = (c: number, r: number) => HALLE.rows[HALLE.rows.length - 1 - r]?.[c] ?? ' ';

describe('Plan der Eingangshalle (P3b)', () => {
  it('24 × 24 wie die Halle des Plans, ringsum Wand, genau ein Bett, Tür unten, Treppe oben', () => {
    expect(floorSize(HALLE)).toEqual({ w: 24, h: 24 });
    expect(PYRAMIDE_FLOORS.halle).toMatchObject({ w: 24, h: 24 });
    const all = HALLE.rows.join('');
    expect(all.split('B').length - 1).toBe(1);
    expect(all.split('T').length - 1).toBe(2); // Tür 2 breit
    expect(all.split('S').length - 1).toBe(2); // Treppe 2 breit
    expect(HALLE.rows[0]).toMatch(/^#+$/);
    expect(HALLE.rows[23]).toMatch(/^#+$/);
    for (const r of HALLE.rows) expect(`${r[0]}${r[23]}`).toBe('##');
    expect(find('T')[1]).toBe(1); // die Tür liegt unten
    expect(find('S')[1]).toBe(22); // die Treppe oben
  });

  it('von der Tür aus ist jedes begehbare Feld zu Fuß erreichbar, auch Bett und Treppe', () => {
    const seen = reachInFloor(HALLE, find('T'), walk);
    let n = 0;
    for (let r = 0; r < 24; r++) for (let c = 0; c < 24; c++) if (walk(at(c, r))) n++;
    expect(seen.size).toBe(n);
  });

  it('Gänge mindestens 2 breit: jedes begehbare Feld liegt in einem 2 × 2 aus begehbaren Feldern', () => {
    for (let r = 0; r < 24; r++)
      for (let c = 0; c < 24; c++) {
        if (!walk(at(c, r))) continue;
        const squares = [
          [0, 0],
          [-1, 0],
          [0, -1],
          [-1, -1],
        ].some(([dc, dr]) => [0, 1].every((i) => [0, 1].every((j) => walk(at(c + dc! + i, r + dr! + j)))));
        expect(squares, `Feld ${c},${r}`).toBe(true);
      }
  });

  it('Bettkammer gleich neben der Tür: ringsum ums Bett Boden (Aufwachen in jeder Drehung), höchstens 7 Schritte', () => {
    const [bc, br] = find('B');
    for (const dc of [-1, 0, 1]) for (const dr of [-1, 0, 1]) if (dc || dr) expect(at(bc + dc, br + dr)).toBe('.');
    for (const [dx, dy] of HOMES.pyramide.wake) expect(Math.max(Math.abs(dx), Math.abs(dy))).toBe(1);
    // Schritte von der Tür bis neben das Bett (Breitensuche über die vier Nachbarn)
    const [tc, tr] = find('T');
    const dist = new Map<string, number>([[`${tc},${tr}`, 0]]);
    const todo: [number, number][] = [[tc, tr]];
    while (todo.length) {
      const [c, r] = todo.shift()!;
      for (const [dc, dr] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const k = `${c + dc},${r + dr}`;
        if (dist.has(k) || at(c + dc, r + dr) !== '.') continue;
        dist.set(k, dist.get(`${c},${r}`)! + 1);
        todo.push([c + dc, r + dr]);
      }
    }
    expect(dist.get(`${bc - 1},${br}`)).toBeLessThanOrEqual(7);
    // die Kammer öffnet sich zum Gang hinter der Tür: neben dem Türfeld nach innen geht es seitlich in die Kammer
    expect(at(tc + 3, tr + 1)).toBe('.');
  });

  it('nur Sandtöne: kein Rot, kein Gold; Mauerwerk fest, Boden begehbar in der Gegend `pyramide`', () => {
    expect(cellOf('.')).toMatchObject({ region: 'pyramide', solid: false, h: 1 });
    expect(cellOf('T')).toEqual(cellOf('.'));
    expect(cellOf('S')).toMatchObject({ region: 'pyramide', solid: false, ground: 'path' });
    expect(cellOf('B')).toMatchObject({ region: 'pyramide', deco: 'bed', solid: true });
    expect(cellOf('#')).toBe(MASONRY);
    expect(MASONRY).toMatchObject({ solid: true, region: 'border', h: 3 }); // 2 über dem Boden wie im Test-Gang
    for (const c of [cellOf('.'), cellOf('S'), cellOf('B'), MASONRY]) expect(c.color).toBeUndefined();
  });
});

/** Die Welt eines Seeds mit dem Paket der Wüste, mit und ohne das Paket der Pyramide, beide Schalter an */
function both(seed: number): { with: World; without: World } {
  tryLive('sand');
  tryInside('pyramide');
  return { with: createWorld(seed, [SAND_PACK, PYRAMIDE_PACK]), without: createWorld(seed, [SAND_PACK]) };
}

describe('gebaut mit den Schaltern (Gegend in einer Gegend)', () => {
  for (const seed of [1, 2, 28, 140]) {
    it(`Seed ${seed}: die Gegend liegt ganz in der freien Stelle der Wüste, sonst ändert sich kein Feld`, () => {
      const w = both(seed);
      expect(w.with.worlds).toContain('pyramide');
      expect(w.without.worlds).not.toContain('pyramide');
      const sandBed = w.with.homes.sand.bed;
      const bed = w.with.homes.pyramide.bed;
      expect(w.with.homes.sand).toEqual(w.without.homes.sand);
      expect(w.with.cell(...bed).deco).toBe('bed');
      expect(w.with.realm(...bed)).toBe('pyramide');
      expect(w.with.climate(...bed)).toEqual({ id: 'sand', strength: 1 }); // drinnen das Licht der Wüste
      // im Umkreis um Wüste und freie Stelle: jedes Feld außerhalb der Gegend wie ohne Pyramide, jedes in ihr gehört ihr
      const [cx, cy] = [(sandBed[0] + bed[0]) / 2, (sandBed[1] + bed[1]) / 2];
      let inside = 0;
      for (let y = Math.round(cy) - 110; y <= Math.round(cy) + 110; y++)
        for (let x = Math.round(cx) - 110; x <= Math.round(cx) + 110; x++) {
          if (w.with.realm(x, y) === 'pyramide') {
            inside++;
            continue;
          }
          expect(w.with.cell(x, y)).toEqual(w.without.cell(x, y));
        }
      expect(inside).toBe(72 * 55); // die ganze freie Stelle, nicht mehr
    });
  }

  it('Seed 1: zu Fuß führt kein Weg aus der Wüste hinein oder hinaus (nur die Tür, P5); die Halle ist ganz begehbar', () => {
    const w = both(1).with;
    const bed = w.homes.pyramide.bed;
    const seen = new Set<string>();
    const todo = [...w.homes.pyramide.wake];
    let stairs = 0;
    while (todo.length) {
      const [x, y] = todo.pop()!;
      const k = `${x},${y}`;
      const c = w.cell(x, y);
      if (seen.has(k) || c.solid) continue;
      seen.add(k);
      expect(w.realm(x, y)).toBe('pyramide');
      if (c.ground === 'path') stairs++;
      todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    expect(stairs).toBe(2); // die Treppe, 2 breit
    expect(seen.size).toBe(HALLE.rows.join('').replace(/[^.TS]/g, '').length);
    expect(w.spotsOf('pyramide').length).toBe(seen.size); // Wohnplätze: jedes begehbare Feld (das Bett ist fest)
    expect(seen.has(`${bed[0]},${bed[1]}`)).toBe(false); // das Bett ist fest
  });

  it('drinnen sagen 2D und 3D dasselbe: Himmel, Abend und Laub der Wüste wie ihr Licht, auch mit offenem Eistor', () => {
    const w = both(1).with;
    const realm = w.realm(...w.homes.pyramide.bed);
    expect(realm).toBe('pyramide');
    expect(w.climate(...w.homes.pyramide.bed).id).toBe('sand'); // 3D folgt `climate`
    expect(gateOfRegion(realm)).toBe('sand'); // 2D: Himmel, Abendlicht und Laub (`gateOfRegion` in mitwachsen-render.ts)
    for (const eis of [false, true]) expect(skyOfRealm(realm, eis)).toEqual(['sand', 'sand']); // Wetter und Weltgrenze
    expect(skyOfRealm('lichtung', true)).toEqual(['eis', 'eis']); // auf der Lichtung bleibt es, wie es war
    expect(skyOfRealm('lichtung', false)).toEqual(['lichtung', undefined]);
  });

  it('aus dem Bett der Pyramide geht es hinaus wie aus der Wüste (`wayOut`), Fahrzeuge fahren durch die Wüste', () => {
    const w = both(1).with;
    expect(wayOut(w, 'pyramide')).toEqual(wayOut(w, 'sand'));
    expect(realmsOfBed('pyramide')).toEqual(['pyramide', 'sand']);
    expect(realmsOfBed('sand')).toEqual(['sand']);
  });

  it('ohne den Schalter der Pyramide oder ohne ihr Paket baut die Welt nichts; ohne Wüste auch nicht', () => {
    tryLive('sand');
    const off = createWorld(1, [SAND_PACK, PYRAMIDE_PACK]);
    expect(off.worlds).not.toContain('pyramide');
    tryInside('pyramide');
    expect(createWorld(1, [SAND_PACK]).worlds).not.toContain('pyramide');
    tryLive('sand', false);
    const noSand = createWorld(1, [SAND_PACK, PYRAMIDE_PACK]);
    expect(noSand.worlds).not.toContain('pyramide');
    expect(noSand.homes.pyramide.bed).toEqual(noSand.homes.lichtung.bed); // ohne Felder das Bett der Lichtung, wie jede Gegend ohne Welt
  });
});
