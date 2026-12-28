// Feine Muster drinnen (#234 P7), neutral in mitwachsen-inside-look.ts: das Band als Fries mit Bildzeichen (fein) oder
// als Streifen mit Punkten (einfache Wände), Platten mit Tönen je Feld und der Note eines Orts, Ecken und Sand darin.
// An kleinen Plänen ohne Welt; die Pyramide selbst prüft worlds/pyramide/mitwachsen-pyramide-ansicht.test.ts.
import { describe, expect, it } from 'vitest';
import {
  BAND_Z,
  FRIEZE,
  bandParts,
  cellHash,
  cornersOf,
  driftParts,
  floorParts,
  floorSkinAt,
  inRoom,
  onMosaic,
  wallParts,
  type InsideLook,
  type LookGrid,
  type NoteAt,
} from './mitwachsen-inside-look';

/** Gitter aus Text: `#` Wand (Oberkante 2), `.` Boden 0, Ziffer Boden dieser Höhe */
function lookOf(rows: readonly string[]): LookGrid {
  const floors: [number, number][] = [];
  rows.forEach((r, y) => [...r].forEach((ch, x) => ch !== '#' && floors.push([x, y])));
  return {
    floors,
    cell: (x, y) => {
      const ch = rows[y]?.[x] ?? '#';
      return ch === '#' ? { wall: true, h: 2 } : { wall: false, h: ch === '.' ? 0 : Number(ch) };
    },
  };
}

const LOOK: InsideLook = {
  colors: {
    wall: '#cfa66c',
    wallTop: '#a98656',
    floor: '#a9824f',
    floorTop: '#b99263',
    band: '#b97f45',
    bandDot: '#ecd08a',
    lamp: '#ffd98a',
    bracket: '#6b4a30',
  },
  skins: { wall: 'sandstein', floor: 'platte', band: 'band' },
  bottom: 0.6,
  floorTones: ['#b99263', '#b48c5d', '#bf996b'],
};

// ein Raum 4 × 3 mit einer Säule: Ecken in allen vier Richtungen, Wände ringsum
const ROOM = lookOf(['######', '#....#', '#.#..#', '#....#', '######']);

describe('Muster drinnen (P7): Band, Platten, Ecken', () => {
  it('fein: das Band ist ein Fries mit dem Muster `band`, genau eine Kachel hoch, unter den Laternen, ohne helle Kante', () => {
    const band = bandParts(ROOM, LOOK, true);
    expect(band.length).toBeGreaterThan(0);
    for (const p of band) {
      expect(p[9]).toEqual({ skin: 'band', plain: true });
      expect(p[2]).toBeCloseTo(FRIEZE.z); // Boden 0
      expect(p[5]).toBe(FRIEZE.h);
      expect(Math.min(p[3], p[4])).toBeCloseTo(0.03); // flach an der Wand
      expect(Math.max(p[3], p[4])).toBe(1); // über die ganze Breite des Felds: zwei ganze Kacheln
    }
    // je Seite eines Boden-Felds zu einer Wand genau ein Stück
    const sides = ROOM.floors.reduce(
      (n, [x, y]) =>
        n +
        [ROOM.cell(x, y - 1), ROOM.cell(x + 1, y), ROOM.cell(x, y + 1), ROOM.cell(x - 1, y)].filter((c) => c.wall)
          .length,
      0,
    );
    expect(band).toHaveLength(sides);
  });

  it('einfache Wände (Elternschalter) oder ein Paket ohne Muster: Streifen mit Punkten wie bisher, ohne Muster', () => {
    const plain = bandParts(ROOM, LOOK, false);
    expect(plain.every((p) => p[9] === undefined)).toBe(true);
    expect(plain.filter((p) => p[6] === LOOK.colors.band).every((p) => p[2] === BAND_Z && p[5] === 0.14)).toBe(true);
    const noSkin = { ...LOOK, skins: { wall: LOOK.skins.wall, floor: LOOK.skins.floor } };
    expect(bandParts(ROOM, noSkin, true)).toEqual(plain);
    expect(wallParts(ROOM, LOOK, false).every((p) => p[9] === undefined)).toBe(true);
    expect(wallParts(ROOM, LOOK, true).every((p) => p[9]?.skin === 'sandstein')).toBe(true);
  });

  it('Wände mit Note je Feld (#255 X5c, `WallAt`): Farbe, Oberseite und Muster dort, sonst das Aussehen', () => {
    const at = (x: number) => (x === 0 ? { color: '#ffccdd', skin: 'platte3' as const } : undefined);
    const walls = wallParts(ROOM, LOOK, true, 1, at);
    expect(walls).toHaveLength(wallParts(ROOM, LOOK, true).length);
    for (const p of walls) {
      if (p[0] === 0) expect([p[6], p[7], p[9]?.skin]).toEqual(['#ffccdd', '#ffccdd', 'platte3']);
      else expect([p[6], p[7], p[9]?.skin]).toEqual([LOOK.colors.wall, LOOK.colors.wallTop, 'sandstein']);
    }
    // einfache Wände: die Farbe bleibt, nur das Muster fällt weg
    const plain = wallParts(ROOM, LOOK, false, 1, at);
    expect(plain.filter((p) => p[0] === 0).every((p) => p[6] === '#ffccdd' && p[9] === undefined)).toBe(true);
  });

  it('Platten: fein mit Muster `platte` ohne helle Kante, einfach ohne; jede Platte einer der Töne, fest je Feld', () => {
    const fine = floorParts(ROOM, LOOK, true);
    const plain = floorParts(ROOM, LOOK, false);
    expect(fine.every((p) => p[9]?.skin === 'platte' && p[9].plain)).toBe(true);
    expect(plain.every((p) => p[9] === undefined)).toBe(true);
    // gleiche Töne fein und einfach (der Schalter nimmt nur die Muster weg), jeder aus der Liste, und mehr als einer
    expect(fine.map((p) => p[7])).toEqual(plain.map((p) => p[7]));
    expect(fine.every((p) => LOOK.floorTones!.includes(p[7]!))).toBe(true);
    expect(new Set(fine.map((p) => p[7])).size).toBeGreaterThan(1);
    expect(floorParts(ROOM, LOOK, true)).toEqual(fine); // fest: jedes Mal dieselben
    // ohne Töne die Oberseite des Aussehens
    expect(
      floorParts(ROOM, { ...LOOK, floorTones: undefined }, false).every((p) => p[7] === LOOK.colors.floorTop),
    ).toBe(true);
  });

  it('Platten in Spielarten (Review P7): je Feld fest gewählt, Nachbarn oft verschieden, nie wie gestempelt', () => {
    const more = { ...LOOK, skins: { ...LOOK.skins, floorMore: ['platte2', 'platte3'] as const } };
    // ein großer Raum 12 × 12
    const g = lookOf(['##############', ...Array.from({ length: 12 }, () => '#............#'), '##############']);
    const fine = floorParts(g, more, true);
    const skin = new Map(fine.map((p) => [`${p[0]},${p[1]}`, p[9]!.skin!]));
    expect(skin.size).toBe(144);
    // jede Spielart kommt vor, keine überwiegt
    for (const s of ['platte', 'platte2', 'platte3'])
      expect([...skin.values()].filter((v) => v === s).length, s).toBeGreaterThan(144 / 3 / 2);
    // Nachbarn (rechts und darunter): meist verschieden, und kein Block 2 × 2 überall gleich
    let same = 0,
      pairs = 0,
      blocks = 0;
    for (let y = 1; y <= 12; y++)
      for (let x = 1; x <= 12; x++) {
        const k = skin.get(`${x},${y}`);
        for (const [dx, dy] of [
          [1, 0],
          [0, 1],
        ] as const) {
          const n = skin.get(`${x + dx},${y + dy}`);
          if (n === undefined) continue;
          pairs++;
          if (n === k) same++;
        }
        if (k === skin.get(`${x + 1},${y}`) && k === skin.get(`${x},${y + 1}`) && k === skin.get(`${x + 1},${y + 1}`))
          blocks++;
      }
    expect(same / pairs).toBeLessThan(0.5);
    expect(blocks).toBeLessThan(6);
    // fest je Feld, gleich wie `floorSkinAt`; einfach ohne Muster; ohne Spielarten nur `platte`
    expect(floorParts(g, more, true)).toEqual(fine);
    for (const p of fine) expect(p[9]!.skin).toBe(floorSkinAt(more, p[0], p[1]));
    expect(floorParts(g, more, false).every((p) => p[9] === undefined)).toBe(true);
    expect(floorParts(g, LOOK, true).every((p) => p[9]?.skin === 'platte')).toBe(true);
  });

  it('Note eines Orts: Farbe des Bands und Töne der Platten dort, sonst die des Aussehens', () => {
    const blau = { band: '#7891a8', floor: ['#ad9170'] };
    const note: NoteAt = (x) => (x >= 3 ? blau : undefined);
    for (const p of floorParts(ROOM, LOOK, true, note)) {
      if (p[0] >= 3) expect(p[7]).toBe('#ad9170');
      else expect(LOOK.floorTones).toContain(p[7]);
    }
    const band = bandParts(ROOM, LOOK, true, note);
    expect(band.some((p) => p[6] === blau.band)).toBe(true);
    expect(band.some((p) => p[6] === LOOK.colors.band)).toBe(true);
    // im einfachen Band färbt die Note den Streifen, die Punkte bleiben hell
    const plain = bandParts(ROOM, LOOK, false, note);
    expect(plain.some((p) => p[6] === blau.band)).toBe(true);
    expect(plain.some((p) => p[6] === LOOK.colors.bandDot)).toBe(true);
  });

  it('Mosaik: nur mitten in Räumen (alle acht Nachbarn Boden) auf dem Rautengitter, nie in Gängen von 2 Feldern', () => {
    // ein Raum 7 × 7 und ein Gang von 2 Feldern daneben
    const rows = [
      '##########',
      '#.......##',
      '#.......##',
      '#.......##',
      '#.......##',
      '#.......##',
      '#.......##',
      '#.......##',
      '#..#######',
      '#..#######',
      '##########',
    ];
    const g = lookOf(rows);
    const note: NoteAt = () => ({ mosaic: '#cba878', floor: ['#b99263'] });
    const parts = floorParts(g, LOOK, true, note);
    const tiles = parts.filter((p) => p[7] === '#cba878');
    expect(tiles.length).toBeGreaterThan(5);
    for (const p of tiles) expect(inRoom(g, p[0], p[1]) && onMosaic(p[0], p[1])).toBe(true);
    // im Gang (Reihen 8 und 9) kein Mosaik, am Rand des Raums auch nicht
    expect(parts.filter((p) => p[1] >= 8 || p[0] === 1 || p[1] === 1).every((p) => p[7] === '#b99263')).toBe(true);
    // jedes Feld im Inneren des Raums auf dem Gitter trägt es
    for (let y = 2; y <= 6; y++)
      for (let x = 2; x <= 6; x++) if (onMosaic(x, y)) expect(tiles.some((p) => p[0] === x && p[1] === y)).toBe(true);
    // ohne Mosaik in der Note: keins
    expect(floorParts(g, LOOK, true, () => ({ floor: ['#b99263'] })).every((p) => p[7] === '#b99263')).toBe(true);
    // Rautengitter: Diagonalen alle 4 Felder, auch bei negativen Lagen
    expect([0, 4, -4].every((v) => onMosaic(v, 0) && onMosaic(0, v))).toBe(true);
    expect(onMosaic(1, 0) || onMosaic(2, 1)).toBe(false);
    expect(onMosaic(-3, 1)).toBe(true);
  });

  it('Ecken: Boden-Felder mit Wand in zwei Richtungen quer zueinander und schräg dazwischen, Sand darin flach', () => {
    const cs = cornersOf(ROOM);
    // die vier Ecken des Raums; die Säule macht keine Ecke (schräg daneben ist Boden)
    expect(cs.map((c) => `${c.x},${c.y},${c.a}${c.b}`).sort()).toEqual(['1,1,wn', '1,3,sw', '4,1,ne', '4,3,es'].sort());
    for (const c of cs) {
      const parts = driftParts(ROOM, c, '#c8a26c');
      expect(parts).toHaveLength(3);
      for (const p of parts) {
        // ganz im Feld, an beiden Wänden, nicht höher als ein Knöchel
        expect(p[0]).toBeGreaterThanOrEqual(c.x);
        expect(p[0] + p[3]).toBeLessThanOrEqual(c.x + 1 + 1e-9);
        expect(p[1]).toBeGreaterThanOrEqual(c.y);
        expect(p[1] + p[4]).toBeLessThanOrEqual(c.y + 1 + 1e-9);
        expect(p[2] + p[5]).toBeLessThanOrEqual(0.12);
        const east = c.a === 'e' || c.b === 'e';
        expect(east ? p[0] + p[3] : p[0]).toBeCloseTo(east ? c.x + 1 : c.x);
      }
    }
    // keine Ecke auf einer Rampe
    const ramp: LookGrid = { ...ROOM, cell: (x, y) => ({ ...ROOM.cell(x, y), ramp: x === 1 && y === 1 ? 'e' : null }) };
    expect(cornersOf(ramp).some((c) => c.x === 1 && c.y === 1)).toBe(false);
  });

  it('Hash je Feld: fest, zwischen 0 und 1, verschieden für Felder und Salz', () => {
    const vs = Array.from({ length: 400 }, (_, i) => cellHash(i % 20, Math.floor(i / 20)));
    expect(vs.every((v) => v >= 0 && v < 1)).toBe(true);
    expect(new Set(vs).size).toBeGreaterThan(390);
    expect(cellHash(3, 4)).toBe(cellHash(3, 4));
    expect(cellHash(3, 4, 1)).not.toBe(cellHash(3, 4, 2));
    // gleich verteilt genug: jedes Viertel bekommt etwas
    for (let q = 0; q < 4; q++) expect(vs.filter((v) => Math.floor(v * 4) === q).length).toBeGreaterThan(60);
  });
});
