// Rand des Pilzwalds (#298 PZ2 „Rand Pilzwall“, Plan docs/games/pilzwelt.md, Konzept Teil B „Rand“): Riesenpilze Stiel an
// Stiel, die Hüte überlappen wie ein Dach, davor eine niedrige Moosbank, statt des Platzhalters. Geprüft wie das Riff der
// Wasserwelt (worlds/wasser/mitwachsen-wasser-riff.test.ts): die Regel am Rand (innerste Reihe zwei über jedem begehbaren
// Nachbarn), im Norden höher als im Süden, die Figur vorn nie verdeckt (Pilze vor ihr niedrig und durchscheinend, die
// Moosbank fest), Hutfarben nach Gegend gruppiert, der Kontrast 3 : 1 zu Moos und Erdpfad an der Moosbank, so wie 2D und
// 3D sie zeichnen, alles im eigenen Feld, 2D und 3D dieselben Quader, kein Gold, Rot nur auf Hüten, kein Weg hinaus
// (`WALLED`, nichts Fremdes aufgedeckt) und die Antwort beim Dagegenlaufen. Seit PZ15 ist der Schalter an; die Tests schalten ihn trotzdem ausdrücklich
// (`tryLive('pilze')`).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { litColor, type Normal } from '../../../../lib/games/light';
import { vertexShade } from '../../../../lib/games/shade';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { PILZE, PILZE_COLORS as C, type HutFarbe } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import type { Cell } from '../../mitwachsen-cell';
import { EDGE_EVERY, edgeAnswer, edgeOf } from '../../mitwachsen-edge';
import { Fog, REVEAL, WALLED, hideOf } from '../../mitwachsen-fog';
import { PAL_MOSS } from '../../mitwachsen-geo';
import { flatColors } from '../../mitwachsen-ground-2d';
import { PILZE_MAP, mapColor } from '../../mitwachsen-map';
import { initialState, step, type GameEvent, type State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import { SIDES } from '../../mitwachsen-wall';
import { kesselPlace, type World } from '../../mitwachsen-world';
import { GROUND_TOPS, drawnGround, drawnSide, drawnTop, least, rgbOf } from '../../test-contrast';
import { PILZE_PACK, worldOf } from '../../test-worlds';
import { PILZWALL, placePilze } from './mitwachsen-pilze';
import { crestAt, frontOf, hutAt, hutOf, needAt, standsIn, wallHeight } from './mitwachsen-pilzwall';
import { PILZ_MASS, REACH, openSides, pilzwallDeco, wallBoxes } from './mitwachsen-pilzwall-look';
import { pack } from '.';

beforeAll(() => tryLive('pilze'));
afterAll(() => tryLive('pilze', false));

const key = (x: number, y: number) => `${x},${y}`;
/** Seeds: daneben (1, 2), gerade hinter dem Gang (5), gedreht (16: der Gang zeigt in der Karte nach Osten oder Westen) */
const SEEDS = [1, 2, 5, 16];
const pilzWorld = (seed: number) => worldOf(seed, [PILZE_PACK]);
const placeOf = (seed: number) => kesselPlace(seed, PILZE_PACK) as ReturnType<typeof placePilze>;

/** Alle Riesenpilze des Pilzwalls eines Seeds (Grundriss, Erdpfad vom Gang und was beim Bau unerreichbar war) */
function wallsOf(w: World, seed: number): [number, number][] {
  const cells = placeOf(seed).cells;
  const xs = cells.map(([x]) => x);
  const ys = cells.map(([, y]) => y);
  const out: [number, number][] = [];
  for (let y = Math.min(...ys) - 12; y <= Math.max(...ys) + 12; y++)
    for (let x = Math.min(...xs) - 12; x <= Math.max(...xs) + 12; x++)
      if (w.cell(x, y).deco === 'pilzwall' && w.realm(x, y) === 'pilze') out.push([x, y]);
  return out;
}
const boxesAt = (w: World, x: number, y: number) => pilzwallDeco(w, w.cell(x, y), x, y, {} as never)!;
const isBank = (b: Box) => b[6] === C.bank[0];
const isStalk = (b: Box) => b[6] === C.stalk[0];
const CAPS = Object.values(C.hut).flatMap((h) => [h.cap, h.kuppe]);
const RED = new Set<string>([...C.hut.rot.cap, ...C.hut.rot.kuppe.slice(0, 1)]);

/** Moos, wie 2D es zeichnet (ein einfacher Block in seiner Farbe, oben 10 % Weiß) und die drei Töne des Mooses in 3D */
const MOSS_2D = [drawnTop(flatColors({ ground: 'moss' } as Cell)![1])];
const MOSS_TONES = (['G', 'g', 'l'] as const).map((k) => PAL_MOSS[k]![0]![0]);
/** Was 2D von der Moosbank zeichnet: oben und die Seite */
const BANK_DRAWN = [drawnTop(C.bank[1]), drawnSide(C.bank[0])];

describe('Pilzwall: Höhe', () => {
  it.each(SEEDS)(
    'Seed %i: jeder Riesenpilz hat eine Höhe, die innerste Reihe liegt zwei über jedem begehbaren Nachbarn, im Norden ist er am höchsten',
    (seed) => {
      const w = pilzWorld(seed);
      const walls = wallsOf(w, seed);
      expect(walls.length).toBeGreaterThan(900);
      const bad: string[] = [];
      let [high, inner] = [0, 0];
      for (const [x, y] of walls) {
        const c = w.cell(x, y);
        const h = wallHeight(c);
        if (c.h !== PILZE.floor || !c.solid || c.region !== 'border') bad.push(`${x},${y}: Feld verändert`);
        if (h < PILZE.wall.foot) bad.push(`${x},${y}: ${h}`);
        if (h + 1e-9 < needAt(w, c, x, y)) bad.push(`${x},${y}: ${h} unter der Regel am Rand`);
        if (h >= PILZE.wall.north - 0.1) high++;
        if (needAt(w, c, x, y) > 0) inner++;
        if (h > PILZE.wall.north + PILZE.wall.bump + 0.05) bad.push(`${x},${y}: ${h} zu hoch`);
      }
      expect(bad).toEqual([]);
      expect(inner).toBeGreaterThan(200); // die innerste Reihe ringsum
      expect(high).toBeGreaterThan(40); // hinten im Norden überlappen die Hüte am meisten
    },
  );

  it('der Kamm: im Süden und bis zur Mitte niedriger, nach Norden weich bis zum höchsten', () => {
    const [, cy] = PILZE.centre;
    expect(crestAt(cy - 30)).toBe(PILZE.wall.south);
    expect(crestAt(cy)).toBe(PILZE.wall.south);
    expect(crestAt(cy + PILZE.shape.ry + 5)).toBe(PILZE.wall.north);
    let last = 0;
    for (let v = cy - 40; v <= cy + 45; v++) {
      expect(crestAt(v)).toBeGreaterThanOrEqual(last);
      last = crestAt(v);
    }
    expect(PILZE.wall.foot).toBeGreaterThanOrEqual(2); // „mindestens zwei Stufen über dem Boden“ (Regel am Rand)
    expect(PILZE.wall.inner).toBeGreaterThanOrEqual(PILZE.wall.foot);
  });
});

/**
 * Was an einem Pilz `s` Reihen vor einem Feld, auf dem man steht, nicht stimmt: niedrig wie die Sichtlinie, Stiel und
 * Hut durchscheinend ohne Schattenwurf, die Moosbank fest
 */
function frontProblems(boxes: readonly Box[], h: number, s: number): string[] {
  const bad: string[] = [];
  if (h > PILZE.wall.foot + PILZE.wall.slope * (s - 1) + 1e-9) bad.push(`${h} vor der Figur`);
  for (const b of boxes) {
    if (isBank(b) && b[8] === 'see') bad.push('Moosbank durchscheinend');
    if (!isBank(b) && b[8] !== 'see') bad.push('vorn über der Moosbank fest');
    // durchscheinend ohne Schattenwurf: Die Schattenkarte kennt das Durchscheinen nicht (Bildrate)
    if (b[8] === 'see' && !b[9]?.noShadow) bad.push('vorn mit Schatten');
  }
  return bad;
}

/**
 * Was am Bild des Riesenpilzes bei (x, y) nicht stimmt: vor einem Feld, auf dem man steht, niedrig wie die Sichtlinie,
 * Stiel und Hut durchscheinend ohne Schattenwurf, die Moosbank fest; sonst fest; die Moosbank niedrig; oben so hoch wie
 * `note`; alles im eigenen Feld, ohne helle Oberkante
 */
function lookProblems(w: World, x: number, y: number): string[] {
  const bad: string[] = [];
  const c = w.cell(x, y);
  const s = frontOf(w, x, y);
  const boxes = boxesAt(w, x, y);
  const h = wallHeight(c);
  if (s !== undefined) bad.push(...frontProblems(boxes, h, s).map((m) => `${x},${y}: ${m}`));
  else if (boxes.some((b) => b[8] === 'see')) bad.push(`${x},${y}: hinten durchscheinend`);
  // die Moosbank ist niedrig: Sie deckt die Figur nie
  for (const b of boxes.filter(isBank)) if (b[5] > 0.5) bad.push(`${x},${y}: Moosbank ${b[5]} hoch`);
  const top = Math.max(...boxes.map((b) => b[2] + b[5]));
  if (Math.abs(top - (c.h + h)) > 1e-9) bad.push(`${x},${y}: oben ${top} statt ${c.h + h}`);
  for (const [bx, by, , bw, bd] of boxes)
    if (bx < x - 1e-9 || by < y - 1e-9 || bx + bw > x + 1 + 1e-9 || by + bd > y + 1 + 1e-9)
      bad.push(`${x},${y}: außerhalb`);
  for (const b of boxes) if (!b[9]?.plain) bad.push(`${x},${y}: mit heller Oberkante`);
  return bad;
}

describe('Pilzwall: Bild', () => {
  it.each(SEEDS)(
    'Seed %i: die Figur vorn nie verdeckt: vor einem Feld, auf dem man steht, niedrig wie die Sichtlinie, Stiel und Hut durchscheinend, die Moosbank fest; sonst fest; alles im eigenen Feld',
    (seed) => {
      const w = pilzWorld(seed);
      const bad: string[] = [];
      let [front, solid] = [0, 0];
      for (const [x, y] of wallsOf(w, seed)) {
        if (frontOf(w, x, y) !== undefined) front++;
        else solid++;
        bad.push(...lookProblems(w, x, y));
      }
      expect(bad).toEqual([]);
      expect(front).toBeGreaterThan(100);
      expect(solid).toBeGreaterThan(400);
    },
  );

  it.each(SEEDS)(
    'Seed %i: Stiel an Stiel, an jeder Seite zu einem Feld, auf dem man steht, die Moosbank; der Hut am Rand drei Lagen, tief im Pilzwall zwei',
    (seed) => {
      const w = pilzWorld(seed);
      const bad: string[] = [];
      let [edge, deep] = [0, 0];
      for (const [x, y] of wallsOf(w, seed)) {
        const open = openSides(w, x, y);
        const boxes = boxesAt(w, x, y);
        const sides = open.filter(Boolean).length;
        if (boxes.filter(isBank).length !== sides) bad.push(`${x},${y}: Moosbank an ${sides} Seiten?`);
        if (boxes.filter(isStalk).length !== 1) bad.push(`${x},${y}: kein Stiel`);
        const caps = boxes.length - sides - 1;
        if (caps !== (sides ? PILZ_MASS.edge.length : PILZ_MASS.deep.length)) bad.push(`${x},${y}: ${caps} Lagen`);
        if (sides) edge++;
        else deep++;
        // jede Seite zu einem Feld, auf dem man steht, ist offen (auch zum Erdpfad)
        SIDES.forEach(([dx, dy], i) => {
          if (standsIn(w, x + dx, y + dy) !== open[i]) bad.push(`${x},${y}: Seite ${i}`);
        });
      }
      expect(bad).toEqual([]);
      expect(edge).toBeGreaterThan(180);
      expect(deep).toBeGreaterThan(400);
    },
  );

  it('ein Riesenpilz: heller Stiel bis unter den Hut, die Lagen des Huts nach oben schmaler und aufeinander, die unterste so breit wie das Feld, oben die Kuppe', () => {
    const c: Cell = { ...PILZWALL, note: 30, color: C.hut.rot.cap[0] };
    const boxes = wallBoxes(c, 4, 7, [false, false, true, false], false);
    const [bank, stalk, ...cap] = boxes;
    expect(isBank(bank!)).toBe(true);
    // die Moosbank an der Südseite: so tief und hoch wie `PILZE.wall`, über die ganze Kante
    [4, 8 - PILZE.wall.bankDepth, 1, 1, PILZE.wall.bankDepth, PILZE.wall.bank].forEach((v, i) =>
      expect(bank![i]).toBeCloseTo(v, 9),
    );
    expect(isStalk(stalk!)).toBe(true);
    expect(Math.abs(stalk![3] - PILZE.wall.stalk)).toBeLessThanOrEqual(PILZ_MASS.vary + 1e-9);
    expect(stalk![2] + stalk![5]).toBeCloseTo(cap[0]![2], 9); // der Hut sitzt auf dem Stiel
    expect(cap).toHaveLength(3);
    expect(cap[0]![3]).toBe(1); // die unterste Lage so breit wie das Feld: Die Hüte stoßen aneinander wie ein Dach
    for (let i = 1; i < cap.length; i++) {
      expect(cap[i]![3]).toBeLessThan(cap[i - 1]![3]);
      expect(cap[i]![2]).toBeCloseTo(cap[i - 1]![2] + cap[i - 1]![5], 9);
    }
    expect(cap.at(-1)![2] + cap.at(-1)![5]).toBeCloseTo(1 + 3, 9); // so hoch, wie `note` sagt
    expect(cap.at(-1)![7]).toBe(C.hut.rot.kuppe[1]); // die Kuppe des roten Huts cremeweiß wie ein großer Tupfen
    for (const tiers of [PILZ_MASS.edge, PILZ_MASS.deep])
      expect(tiers.reduce((sum, [, share]) => sum + share, 0)).toBeCloseTo(1, 9);
    // tief im Pilzwall: Stiel und zwei Lagen
    expect(wallBoxes(c, 4, 7, [false, false, false, false], false)).toHaveLength(1 + PILZ_MASS.deep.length);
  });

  it('2D und 3D zeichnen dieselben Quader; tief, am Rand, vorn: nie golden, Rot nur auf Hüten', async () => {
    const w = pilzWorld(1);
    const v3 = await pack.view3d!();
    const at = { picked: {}, packs: {} } as never;
    const walls = wallsOf(w, 1);
    const pick = [
      walls[0]!,
      walls.find(([x, y]) => frontOf(w, x, y) !== undefined)!,
      walls.find(([x, y]) => openSides(w, x, y).some(Boolean))!,
      walls.at(-1)!,
    ];
    for (const [x, y] of pick) {
      const c = w.cell(x, y);
      const flat = pack.view!.decos.pilzwall!(w, c, x, y, at);
      expect(flat).toEqual(v3.decos.pilzwall!(w, c, x, y, at));
      expect(flat).toEqual(boxesAt(w, x, y));
    }
    const cols = new Set<string>();
    for (const [x, y] of walls) for (const b of boxesAt(w, x, y)) cols.add(b[6]).add(b[7]);
    for (const col of cols)
      for (const gold of [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light]) expect(col).not.toBe(gold);
    // Rot (Fliegenpilzrot) nur auf Hüten: Moosbank und Stiele nicht rot
    for (const col of [...C.bank, ...C.stalk]) {
      const [r, g, b] = rgbOf(col);
      expect(r - Math.max(g, b), col).toBeLessThan(40);
    }
    for (const col of cols) if (RED.has(col)) expect(CAPS.flat()).toContain(col);
    expect(pilzwallDeco(w, { ...PILZWALL, deco: 'weltenpilz' }, 0, 0, at)).toBeNull();
    expect(pack.view!.crowns).toBe(true); // vor Tieren durchscheinend wie Sandberge und Riff
    expect(v3.crowns).toBe(true);
  });

  it('Hutfarben nach Gegend gruppiert: blau am Tauteich (Osten), orange am Tanzkreis (Norden), rot an der Hüpfhutwiese (Westen); am Tor links rot, rechts blau', () => {
    const want: [readonly [number, number], HutFarbe][] = [
      [[36, 2], 'blau'],
      [PILZE.pond.at, 'blau'],
      [[0, 42], 'orange'],
      [[4, 35], 'orange'],
      [[-36, 2], 'rot'],
      [[-12, -38], 'rot'],
      [[12, -38], 'blau'],
    ];
    for (const [at, farbe] of want) expect(hutAt(at, 0, 0), at.join(',')).toBe(farbe);
    // die Zonen selbst bei jedem Versatz der Grenzen je Feld (bis 10°); die Hüpfhutwiese seit PZ4 ganz im Roten (vorher
    // lag sie bei 151° im Orangen)
    const zones: [readonly [number, number], HutFarbe][] = [
      [PILZE.places.huepfhuete.at, 'rot'],
      [PILZE.places.tanzkreis.at, 'orange'],
      [PILZE.pond.at, 'blau'],
    ];
    for (const [at, farbe] of zones)
      for (let x = 0; x < 30; x++) expect(hutAt(at, x, 0), `${at.join(',')} (${x})`).toBe(farbe);
    expect(hutAt(undefined, 3, 4)).toBe('blau'); // am Erdpfad vom Gang: blau wie der Pilzhut am Tor
    expect(hutOf({ color: C.hut.orange.cap[0] })).toBe('orange');
    expect(hutOf({})).toBe('blau');
  });

  it.each(SEEDS)('Seed %i: in der gebauten Welt alle drei Hutfarben, jede auf mindestens einem Fünftel', (seed) => {
    const w = pilzWorld(seed);
    const walls = wallsOf(w, seed);
    const count = new Map<HutFarbe, number>();
    for (const [x, y] of walls) {
      const c = w.cell(x, y);
      expect(Object.values(C.hut).map((h) => h.cap[0])).toContain(c.color);
      count.set(hutOf(c), (count.get(hutOf(c)) ?? 0) + 1);
    }
    for (const farbe of Object.keys(C.hut) as HutFarbe[])
      expect(count.get(farbe) ?? 0, farbe).toBeGreaterThan(walls.length / 5);
  });
});

/**
 * Stiele und Hüte, die im Bild über dem Streifen [lo, hi] der Moosbank des Riesenpilzes bei (x, y) liegen: seine eigenen
 * und die der Riesenpilze bis `REACH` Reihen südlich in derselben Spalte (ohne Lücke; die Kamera schaut aus Süden)
 */
function overBank(w: World, x: number, y: number, [lo, hi]: readonly [number, number]): string[] {
  const bad: string[] = [];
  for (let k = 0; k <= REACH; k++) {
    if (k && (w.cell(x, y + k).deco !== 'pilzwall' || w.realm(x, y + k) !== 'pilze')) break;
    for (const b of boxesAt(w, x, y + k))
      if (!isBank(b) && b[0] < hi - 1e-9 && b[0] + b[3] > lo + 1e-9)
        bad.push(`${x},${y}: ${x},${y + k} ${b[6]} über der Moosbank`);
  }
  return bad;
}

describe('Pilzwall: Kontrast 3 : 1', () => {
  it('die Moosbank hat 3 : 1 gegen das Moos und jeden Ton des Erdpfads, so wie 2D zeichnet; die bunten Hüte und hellen Stiele allein hätten es nicht', () => {
    const grounds = { moss: MOSS_2D, path: drawnGround(GROUND_TOPS.path) };
    for (const [name, ground] of Object.entries(grounds))
      for (const col of BANK_DRAWN) expect(least(col, ground), `${col} gegen ${name}`).toBeGreaterThanOrEqual(3);
    // ohne die Moosbank: Hüte und Stiele haben gegen Moos oder Erdpfad irgendwo weniger als 3 : 1
    for (const [side, top] of [...CAPS, C.stalk]) {
      const worst = Math.min(
        ...[drawnTop(top), drawnSide(side)].flatMap((col) => [least(col, grounds.moss), least(col, grounds.path)]),
      );
      expect(worst, `${side}`).toBeLessThan(3);
    }
  });

  it('die Moosbank hat 3 : 1 auch so, wie 3D sie zeichnet: oben und ihre Seiten nach jeder Richtung im Licht der Szene', () => {
    const UP: Normal = [0, 1, 0];
    const NORMALS: Normal[] = [
      [0, 0, 1],
      [-1, 0, 0],
      [1, 0, 0],
      [0, 0, -1],
    ];
    const { sideTop, sideBottom, topFront, topBack } = vertexShade();
    const drawn = [
      ...[topFront, topBack].map((k) => litColor(C.bank[1], UP, k)),
      ...NORMALS.flatMap((n) => [sideTop, sideBottom].map((k) => litColor(C.bank[0], n, k))),
    ];
    for (const [name, tones] of Object.entries({ moss: MOSS_TONES, path: GROUND_TOPS.path })) {
      const lit = tones.map((t) => litColor(t, UP));
      for (const col of drawn) expect(least(col, lit), `${col} gegen ${name}`).toBeGreaterThanOrEqual(3);
    }
  });

  it.each(SEEDS)(
    'Seed %i: in der gebauten Welt grenzt der Pilzwall an ein Feld, auf dem man steht, nur mit der Moosbank; dessen Boden ist Moos oder Erdpfad',
    (seed) => {
      const w = pilzWorld(seed);
      const grounds = new Set<string>();
      for (const [x, y] of wallsOf(w, seed))
        for (const [dx, dy] of SIDES) if (standsIn(w, x + dx, y + dy)) grounds.add(w.cell(x + dx, y + dy).ground);
      expect([...grounds].sort()).toEqual(['moss', 'path']);
    },
  );

  it.each(SEEDS)(
    'Seed %i: die Moosbank an einer Seite nach Osten oder Westen bleibt im Bild zu sehen: kein Stiel und kein Hut dieses Pilzes oder der Pilze südlich davor in derselben Spalte liegt über ihrem Streifen',
    (seed) => {
      const w = pilzWorld(seed);
      const { bankDepth } = PILZE.wall;
      expect(REACH).toBeGreaterThanOrEqual(3); // der höchste Hut reicht im Bild so viele Reihen nach Norden
      const bad: string[] = [];
      let sides = 0;
      for (const [x, y] of wallsOf(w, seed)) {
        const open = openSides(w, x, y);
        for (const i of [1, 3] as const) {
          if (!open[i]) continue;
          sides++;
          bad.push(...overBank(w, x, y, i === 1 ? [x + 1 - bankDepth, x + 1] : [x, x + bankDepth]));
        }
      }
      expect(bad).toEqual([]);
      expect(sides).toBeGreaterThan(60);
    },
  );

  it('Karte: der Pilzwall im Ton der Moosbank, 3 : 1 gegen das Moos', () => {
    expect(PILZE_MAP.wall).toBe(C.bank[1]);
    expect(mapColor(PILZWALL)).toBe(C.bank[1]);
    expect(least(PILZE_MAP.wall, MOSS_TONES)).toBeGreaterThanOrEqual(3);
  });
});

const DIRS = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] } as const;
type Dir = keyof typeof DIRS;

/** Ein freies Feld des Pilzwalds am Pilzwall (nicht im Zuhause), nah am Bett gesucht, mit dem Schritt dagegen */
function besideWall(w: World, [fx, fy]: readonly [number, number]) {
  for (let d = 1; d < 40; d++)
    for (let y = fy - d; y <= fy + d; y++)
      for (let x = fx - d; x <= fx + d; x++) {
        if (!standsIn(w, x, y) || w.cell(x, y).garden) continue;
        const hit = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
          ([, [dx, dy]]) => w.cell(x + dx, y + dy).deco === 'pilzwall',
        );
        if (hit) return { x, y, dir: hit[0], tx: x + hit[1][0], ty: y + hit[1][1] };
      }
  throw new Error('kein Pilzwall');
}

describe('Pilzwall: Rand', () => {
  it('hinter dem Pilzwall wird nichts Fremdes aufgedeckt (`WALLED`): an jedem Feld am Rand nur Felder des Pilzwalds', () => {
    expect(WALLED.has('pilze')).toBe(true);
    const w = pilzWorld(1);
    const edge = new Set<string>();
    for (const [x, y] of wallsOf(w, 1))
      for (const [dx, dy] of Object.values(DIRS)) if (standsIn(w, x + dx, y + dy)) edge.add(key(x + dx, y + dy));
    expect(edge.size).toBeGreaterThan(150);
    let outside = 0;
    for (const k of [...edge].filter((_, i) => i % 4 === 0)) {
      const [x, y] = k.split(',').map(Number) as [number, number];
      const fog = new Fog();
      fog.reveal(x, y, REVEAL, hideOf(w, x, y));
      for (let dy = -REVEAL; dy <= REVEAL; dy++)
        for (let dx = -REVEAL; dx <= REVEAL; dx++)
          if (fog.has(x + dx, y + dy) && w.realm(x + dx, y + dy) !== 'pilze') outside++;
      expect(fog.has(x, y)).toBe(true);
    }
    expect(outside).toBe(0);
  });

  it('Antwort beim Dagegenlaufen: Rand-Art `pilz`, der weiche Ton und ein paar helle Sporen; still bei reduzierter Bewegung', () => {
    expect(edgeOf(PILZWALL)).toBe('pilz');
    expect(edgeOf({ ...PILZWALL, deco: 'weltenpilz', region: 'pilze' })).toBeNull(); // der Weltenpilz ist kein Rand
    expect(edgeAnswer('pilz', PILZWALL, false)).toEqual({ sound: 'soft', warm: false, show: 'puffs' });
    expect(edgeAnswer('pilz', PILZWALL, true)).toEqual({ sound: 'soft', warm: false, show: null });
  });

  it('im Spiel: `edge` statt Anstoßen, die Figur bleibt stehen, höchstens alle 1,5 s', () => {
    const w = pilzWorld(1);
    const b = besideWall(w, w.homes.pilze.bed);
    const s0 = initialState(w, {});
    const s: State = { ...s0, sleeping: false, wokeAt: -100, player: { x: b.x, y: b.y, dir: b.dir }, animals: [] };
    const edges = (events: readonly GameEvent[]) => events.filter((e) => e.type === 'edge');
    const first = step(s, w, { type: 'move', dir: b.dir, fresh: true });
    expect(edges(first.events)).toEqual([{ type: 'edge', kind: 'pilz', x: b.tx, y: b.ty }]);
    expect(first.events.some((e) => e.type === 'bump')).toBe(false);
    expect(first.state.player).toMatchObject({ x: b.x, y: b.y });
    const again = step(first.state, w, { type: 'move', dir: b.dir, fresh: true });
    expect(again.events.filter((e) => e.type === 'edge' || e.type === 'bump')).toEqual([]);
    let t = first.state;
    for (let i = 0; i < EDGE_EVERY; i++) t = step(t, w, { type: 'tick' }).state;
    expect(edges(step(t, w, { type: 'move', dir: b.dir, fresh: true }).events)).toHaveLength(1);
  });
});
