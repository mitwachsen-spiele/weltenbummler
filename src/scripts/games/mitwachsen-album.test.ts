// Lage der Leiste unten (albumLayout): Mit den Funden der Buddelstellen passt sie auch aufs schmale Handy; seit dem
// Review der Wüste (#217) bricht sie um, wenn schon die Arten nicht in eine Reihe passen (die zwölf Arten der Lichtung
// waren auf 360 und 390 px breiter als das Bild), in jeder Welt
import { describe, expect, it } from 'vitest';
import { REGIONS } from '../../data/games/mitwachsen';
import { FIND_SIZE, SLOT_MIN, albumLayout, type AlbumLayout, type Bar } from './mitwachsen-album';

const bar = (width: number, height = 640, zoom = 1): Bar => ({
  width,
  height,
  zoom,
  now: 0,
  reduced: false,
  bottomInset: 0,
});

/** Was an einer Leiste nicht stimmt: ein Platz außerhalb des Bilds, zu klein, zwei Plätze, die sich berühren */
function wrong(l: AlbumLayout, sc: Bar, finds: number): string[] {
  const bad: string[] = [];
  if (l.size < SLOT_MIN) bad.push(`Platz ${l.size} px`);
  const boxes = l.at.map(([x, y]) => [x, y, l.size] as const);
  if (l.findsAt)
    for (let i = 0; i < finds; i++) boxes.push([l.findsAt.x + i * (l.small + 6), l.findsAt.y, l.small] as const);
  else
    for (let i = 0; i < finds; i++) {
      boxes.push([l.findsX + i * (l.small + 6), l.y + l.size - l.small, l.small] as const);
    }
  // je Platz mit seinem Pixel-Rahmen (3 px ringsum)
  for (const [x, y, s] of boxes) {
    if (x - 3 < 0 || x + s + 3 > sc.width) bad.push(`außerhalb: x ${x}, ${s} px bei ${sc.width} px`);
    if (y - 3 < 0 || y + s + 3 > sc.height) bad.push(`außerhalb: y ${y}`);
  }
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) {
      const [ax, ay, as] = boxes[i]!;
      const [bx, by, bs] = boxes[j]!;
      if (ax - 3 < bx + bs + 3 && bx - 3 < ax + as + 3 && ay - 3 < by + bs + 3 && by - 3 < ay + as + 3)
        bad.push(`Plätze ${i} und ${j} berühren sich`);
    }
  return bad;
}

/** Die Lage einer Reihe wie vor dem Umbruch (bis zum Review der Wüste): Größe und Anfang links */
function oneRow(sc: Bar, count: number, breaks: number) {
  const room = sc.width - 24 - (count - 1) * 6 - breaks * 12;
  const size = Math.floor(Math.max(26, Math.min(52, 44 * sc.zoom, room / count)));
  const total = count * size + (count - 1) * 6 + breaks * 12;
  return { size, x: Math.round((sc.width - total) / 2), y: Math.round(sc.height - size - 14), total };
}

describe('Leiste unten mit Funden', () => {
  it('passt bei 320 px mit acht Arten, Zeichen der Gegend und sechs Funden ganz ins Bild', () => {
    const sc = bar(320);
    const l = albumLayout(sc, [1, 8], 6);
    expect(wrong(l, sc, 6)).toEqual([]);
    expect(l.rows).toBe(1);
    // die Funde stehen als eigene Reihe darüber, ohne die Arten zu berühren
    const f = l.findsAt!;
    expect(f.x).toBeGreaterThanOrEqual(0);
    expect(f.x + f.total).toBeLessThanOrEqual(sc.width);
    expect(f.y + l.small + 3).toBeLessThan(l.y - 3);
    expect(f.total).toBe(6 * l.small + 5 * 6);
  });

  it('passt bei 320 px auch ohne Zeichen der Gegend', () => {
    const sc = bar(320);
    const l = albumLayout(sc, [8], 6);
    expect(wrong(l, sc, 6)).toEqual([]);
    expect(l.findsAt!.x + l.findsAt!.total).toBeLessThanOrEqual(320);
  });

  it('hält die Funde auf breitem Bild in derselben Reihe', () => {
    const sc = bar(1280, 800);
    const l = albumLayout(sc, [1, 8], 6);
    expect(l.findsAt).toBeUndefined();
    expect(l.rows).toBe(1);
    expect(l.x).toBeGreaterThanOrEqual(12);
    expect(l.x + l.total).toBeLessThanOrEqual(1280 - 12);
    expect(wrong(l, sc, 6)).toEqual([]);
    expect(l.small).toBe(Math.round(l.size * FIND_SIZE));
  });

  it('bleibt ohne Funde wie bisher, wo die Reihe passt', () => {
    const l = albumLayout(bar(320), [1, 8], 0);
    expect(l.findsAt).toBeUndefined();
    expect(l.rows).toBe(1);
    expect(l.size).toBe(26);
    expect(l.x + l.total).toBeLessThanOrEqual(320);
  });
});

describe('Leiste unten auf dem Handy (Review der Wüste, #217): jede Welt passt bei 360 und 390 px', () => {
  /** Die längste Leiste je Gegend: Zeichen, alle Arten, auf der Lichtung zehn Tiere der Landschaft, ein Gast, die Funde */
  const worst = REGIONS.filter((r) => r.animals.length).map((r) => ({
    id: r.id,
    groups: [1, r.animals.length, ...(r.id === 'lichtung' ? [10] : []), 1],
    finds: r.id === 'sand' ? 6 : 0,
  }));

  it('kennt jede Welt mit Tieren', () => {
    // seit #235 W5 mit der Wasserwelt, seit #298 PZ6 mit dem Pilzwald (acht Arten, wie die anderen)
    expect(worst.map((w) => w.id).sort()).toEqual([
      'eis',
      'hoehle',
      'lava',
      'lichtung',
      'pilze',
      'sand',
      'wald',
      'wasser',
      'wolken',
    ]);
  });

  for (const width of [360, 390])
    for (const zoom of [0.5, 1])
      // 0,5: der Zoom des Spiels auf dem Handy (Breite / 1152, mindestens 0,5)
      it.each(worst)(
        `${width} px (Zoom ${zoom}): $id ganz im Bild, Plätze mindestens 26 px, nichts berührt sich`,
        (w) => {
          const sc = bar(width, 740, zoom);
          // mit und ohne Zeichen der Gegend, mit und ohne Gast, nur die Arten
          const cases = [w.groups, w.groups.slice(1), w.groups.slice(1, 2), [w.groups[1]!]];
          for (const groups of cases) {
            const l = albumLayout(sc, groups, w.finds);
            expect(wrong(l, sc, w.finds), `${w.id} ${groups.join('+')}`).toEqual([]);
            expect(l.at).toHaveLength(groups.reduce((n, g) => n + g, 0));
            // die unterste Reihe steht, wo die eine Reihe stand
            expect(Math.max(...l.at.map(([, y]) => y))).toBe(l.y);
            expect(l.y).toBe(Math.round(sc.height - l.size - 14));
          }
        },
      );

  it('die zwölf Arten der Lichtung: bei 360 und 390 px in zwei Reihen, mit Zeichen ebenso', () => {
    for (const width of [360, 390])
      for (const groups of [[12], [1, 12]]) {
        const sc = bar(width, 740, 0.5);
        const l = albumLayout(sc, groups, 0);
        expect(l.rows, `${width} ${groups.join('+')}`).toBe(2);
        expect(l.size).toBe(26);
        expect(wrong(l, sc, 0)).toEqual([]);
        // zwei Reihen fast gleich lang, die oberste darüber
        const rows = [...new Set(l.at.map(([, y]) => y))].sort((a, b) => a - b);
        expect(rows).toEqual([l.top, l.y]);
        const per = rows.map((y) => l.at.filter(([, ay]) => ay === y).length);
        expect(Math.abs(per[0]! - per[1]!)).toBeLessThanOrEqual(1);
      }
  });

  it('wo eine Reihe passt, steht sie genau wie bisher (Tablet, Rechner, Handy quer)', () => {
    for (const [width, height] of [
      [1280, 800],
      [1024, 768],
      [844, 390],
      [960, 540],
    ] as const)
      // [1, 0], [1, 0, 1]: eine Gegend ohne eigene Tiere (die Pyramide), ihre leere Gruppe bringt wie bisher eine Lücke mit
      for (const groups of [[12], [1, 12], [1, 10], [8], [1, 8], [1, 12, 10, 1], [1, 0], [1, 0, 1]]) {
        const sc = bar(width, height);
        const count = groups.reduce((n, g) => n + g, 0);
        const before = oneRow(sc, count, groups.length - 1);
        if (before.total > width - 24) continue; // passte schon bisher nicht
        const l = albumLayout(sc, groups, 0);
        expect(l.rows, `${width} ${groups.join('+')}`).toBe(1);
        expect([l.size, l.x, l.y, l.total]).toEqual([before.size, before.x, before.y, before.total]);
        expect(l.at[0]).toEqual([before.x, before.y]);
      }
  });

  it('die Funde stehen wie bisher hinter allen Gruppen, auch hinter einer leeren', () => {
    const sc = bar(1280, 800);
    for (const groups of [
      [1, 8],
      [1, 0],
      [1, 0, 1],
    ]) {
      const count = groups.reduce((n, g) => n + g, 0);
      const l = albumLayout(sc, groups, 2);
      expect(l.findsAt).toBeUndefined();
      // wie bisher gezeichnet: nach jeder Gruppe (auch einer leeren) die Lücke zwischen Gruppen
      let x = l.x;
      let i = 0;
      for (const g of groups) {
        for (let k = 0; k < g; k++) {
          expect(l.at[i++]![0], `${groups.join('+')}`).toBe(x);
          x += l.size + 6;
        }
        x += 12;
      }
      expect(i).toBe(count);
      expect(l.findsX, `${groups.join('+')}`).toBe(x);
      expect(l.findsX + 2 * l.small + 6).toBe(l.x + l.total);
    }
  });
});
