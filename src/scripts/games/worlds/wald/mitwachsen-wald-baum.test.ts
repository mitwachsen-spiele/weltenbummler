// Feine Bäume der Wald-Welt (#147 Aufgabe 3 „Feine Bäume und Leistung“, Plan docs/games/waldwelt.md): Krone des
// Riesenbaums als flaches, breites, grünes Blätterdach (#161 Aufgabe B1) über dem Hügel, weg von Ringweg und Station,
// mit ebener Oberseite für Aufgabe B3, nie rot oder gelb-orange; Spechtlöcher am
// Stamm; der hohle Baum mit Baumhaus und Laterne über dem Waldbett; höchstens 110 feine Bäume; große Dinge nur an ihrem
// Feld, in 2D sortiert, in 3D dieselben Quader. Dazu „Figur und Tier unter jeder Krone sichtbar, in 2D und 3D“: in der
// gebauten Welt (Seed 1) unter und gleich hinter jedem feinen Baum verdeckt in 2D kaum Festes einen Körper, und Laub
// darüber wird durchscheinend; in 3D sieht die Kamera der Figur (oder einer Figur daneben) durch jede Krone auf jeden
// Körper (Durchblick des Shaders, nachgerechnet in `seeCut`).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { WALD, WALD_COLORS } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import { CAM_REST, camPose } from '../../mitwachsen-camera';
import {
  BODY,
  SEE,
  SEE_LIFT,
  SEE_MORE,
  boxRect,
  bodySeen,
  covers,
  crossesCrown,
  overlap,
  roofAlpha,
  seeCut,
  seeTargets,
  treeCrownAt,
  wideAlphas,
  wideIn,
  footprint,
  type Seen,
} from '../../mitwachsen-crowns';
import { Fog, revealWhole } from '../../mitwachsen-fog';
import { projection } from '../../../../lib/games/front';
import { openRoof } from '../../mitwachsen-home';
import { clampRow, sortBoxes } from '../../mitwachsen-row';
import { TREE_HULL, treeBoxes } from '../../mitwachsen-tree-look';
import type { Box } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import { WALD_PACK, worldOf } from '../../test-worlds';
import { waldPlan } from './mitwachsen-wald';
import { waldBoxes } from './mitwachsen-wald-look';
import {
  HOLES,
  HOME_HULL,
  NORTH,
  RIESEN_HULL,
  TRUNK_H,
  TUFT,
  WALD_BED,
  crownCells,
  crownDeck,
  crownPeek,
  riesenCentre,
  underCrown,
  waldAnchors,
  waldCanopy,
  crownBoxes,
  riesenBoxes,
  homeTreeBoxes,
  waldWide,
  waldLandmarks,
  WALD_WIDE,
  shaftOf,
} from './mitwachsen-wald-baum-look';
import { ropeAnchors } from './mitwachsen-gondel-seil-look';
import { pack } from '.';

beforeAll(() => tryLive('wald'));
afterAll(() => tryLive('wald', false));

const EPS = 1e-9;
type V3 = readonly [number, number, number];
/** Ein feiner Baum: Quader in 3D, in 2D je Reihe, Felder darunter und dahinter */
type Crown = {
  name: string;
  boxes: readonly Box[];
  flat: readonly (readonly [number, readonly Box[]])[];
  spots: [number, number][];
};
const red = (hex: string) => parseInt(hex.slice(1, 3), 16) - parseInt(hex.slice(3, 5), 16);

/** Farbton (Grad) und Sättigung einer Farbe `#rrggbb` */
function hueOf(hex: string): { hue: number; sat: number } {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const [hi, lo] = [Math.max(r, g, b), Math.min(r, g, b)];
  const d = hi - lo;
  if (!d) return { hue: 0, sat: 0 };
  const hue = hi === r ? ((g - b) / d) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { hue: (hue * 60 + 360) % 360, sat: d / hi };
}

describe('Riesenbaum: flache, breite, grüne Krone (#161 Aufgabe B1)', () => {
  const boxes = crownBoxes(0, 0, 0);
  const leaves = boxes.filter((b) => b[9]?.skin === 'blatt');
  const thick = WALD.tree.crown.top - WALD.tree.crown.base;

  it('bleibt in ihrer Hülle: bis an den Rand der Felder unter `r`, Oberkante auf der ebenen Oberseite', () => {
    for (const [x, y, z, w, d, h] of boxes) {
      expect(x).toBeGreaterThanOrEqual(RIESEN_HULL.x[0] - EPS);
      expect(x + w).toBeLessThanOrEqual(RIESEN_HULL.x[1] + EPS);
      expect(y).toBeGreaterThanOrEqual(RIESEN_HULL.y[0] - EPS);
      expect(y + d).toBeLessThanOrEqual(RIESEN_HULL.y[1] + EPS);
      expect(z + h).toBeLessThanOrEqual(RIESEN_HULL.z - TRUNK_H + TUFT + EPS); // Lichtflecken und Büschel obenauf
      expect(z).toBeGreaterThanOrEqual(-0.5 - EPS); // die Äste kommen ein Stück unter der Krone aus dem Stamm
    }
    expect(RIESEN_HULL.z).toBe(WALD.tree.crown.top);
  });

  it('flach und breit: mindestens 18 Felder breit, höchstens 1,5 Blöcke dick, Oberseite unter 4 Blöcken über dem Hügel', () => {
    const xs = leaves.flatMap((b) => [b[0], b[0] + b[3]]);
    const ys = leaves.flatMap((b) => [b[1], b[1] + b[4]]);
    const width = Math.max(...xs) - Math.min(...xs);
    const depth = Math.max(...ys) - Math.min(...ys);
    expect(width).toBeGreaterThanOrEqual(18);
    expect(depth).toBeGreaterThanOrEqual(14);
    expect(thick).toBeLessThanOrEqual(1.5);
    expect(WALD.tree.crown.top).toBeLessThan(4);
    expect(width).toBeGreaterThan(4 * WALD.tree.crown.top); // viel breiter als hoch
    // Figur und Tiere laufen darunter: die Unterseite samt Fransen über dem Kopf der Figur (zwei Blöcke)
    expect(WALD.tree.crown.base + Math.min(...leaves.map((b) => b[2]))).toBeGreaterThanOrEqual(2.2);
    // bisher: 12 Felder breit, bis 6,4 Blöcke hoch (#147 Aufgabe 5)
    expect(width).toBeGreaterThan(12);
    expect(WALD.tree.crown.top).toBeLessThan(6.4);
  });

  it('das Größte der Welt: mehr Fläche als alles andere, höher als jeder feine Baum', () => {
    const area = crownCells().length;
    const homeArea = (HOME_HULL.x[1] - HOME_HULL.x[0]) * (HOME_HULL.y[1] - HOME_HULL.y[0]);
    expect(area).toBeGreaterThan(200);
    expect(area).toBeGreaterThan(4 * homeArea);
    // über dem Waldboden (der Hügel ist eine Stufe hoch) höher als jeder feine Baum, auch mit seiner Unterseite
    const tallest = Math.max(...Object.values(TREE_HULL).map((t) => t.z));
    expect(1 + WALD.tree.crown.base).toBeGreaterThan(tallest);
  });

  it('ganz eben oben: jedes Feld der Krone trägt Laub bis genau auf die Oberseite (für den Seilzug, Aufgabe B3)', () => {
    const cells = crownCells();
    const tops = new Map<string, number>();
    for (const b of leaves.filter((b) => b[2] < thick - EPS))
      // das Dach selbst, ohne Büschel obenauf
      for (let y = Math.round(b[1]); y < Math.round(b[1] + b[4]); y++)
        for (let x = Math.round(b[0]); x < Math.round(b[0] + b[3]); x++)
          tops.set(`${x},${y}`, Math.max(tops.get(`${x},${y}`) ?? -9, b[2] + b[5]));
    for (const [x, y] of cells) expect(tops.get(`${x},${y}`), `${x},${y}`).toBeCloseTo(thick, 1);
    // über die Oberseite ragen nur flache Lichtflecken und niedrige Blätterbüschel (darüber läuft man)
    const over = boxes.filter((b) => b[2] + b[5] > thick + EPS);
    expect(over.length).toBeGreaterThan(10);
    expect(over.every((b) => b[5] <= TUFT + EPS && Math.abs(b[2] - thick) < EPS)).toBe(true);
    expect(TUFT).toBeLessThanOrEqual(0.3);
  });

  it('rund, zum Tor hin frei: jedes Feld liegt höchstens `r` von der Mitte, keins weiter als `cut` zum Tor hin', () => {
    const { r, cut } = WALD.tree.crown;
    for (const out of [NORTH, [0, 1], [1, 0], [-1, 0]] as const) {
      const cells = crownCells(out);
      expect(cells.length).toBe(crownCells().length); // dieselbe Form, nur gedreht
      for (const [x, y] of cells) {
        const [u, v] = [x + 0.5, y + 0.5];
        expect(Math.hypot(u, v)).toBeLessThanOrEqual(r);
        expect(u * out[0] + v * out[1]).toBeGreaterThanOrEqual(-cut);
      }
    }
    // gerade hinter dem Tor reicht sie nach hinten weiter als nach vorn
    expect(underCrown(0.5, -8.5)).toBe(true);
    expect(underCrown(0.5, 6.5)).toBe(false);
  });

  it('Teile stoßen aneinander, statt ineinander zu stecken (2D malt Quader nacheinander)', () => {
    const span = (b: Box) => [b[0], b[1], b[2], b[0] + b[3], b[1] + b[4], b[2] + b[5]];
    const into = (a: Box, b: Box) => {
      const [p, q] = [span(a), span(b)];
      return [0, 1, 2].every((i) => Math.min(p[i + 3]!, q[i + 3]!) - Math.max(p[i]!, q[i]!) > 1e-6);
    };
    const bad = boxes.flatMap((a, i) =>
      boxes
        .slice(i + 1)
        .filter((b) => into(a, b))
        .map((b) => `${span(a).join()} | ${span(b).join()}`),
    );
    expect(bad).toEqual([]);
  });

  it('schön grün: alles Laub in Grüntönen, nichts gelb-orange oder rot; alles ist `see` (vor Körpern durchsichtig)', () => {
    expect(leaves.length).toBeGreaterThan(100);
    const greens = new Set<string>();
    for (const b of leaves)
      for (const c of [b[6], b[7]]) {
        const { hue, sat } = hueOf(c);
        expect(hue, c).toBeGreaterThanOrEqual(90); // Gelbgrün bis Grün, nie Gelb (60°) oder Orange (30°)
        expect(hue, c).toBeLessThanOrEqual(150);
        expect(sat, c).toBeGreaterThan(0.3);
        greens.add(c);
      }
    expect(greens.size).toBeGreaterThanOrEqual(4); // in Tönen, nicht eine Fläche
    for (const b of boxes) expect(b[8]).toBe('see');
    for (const c of [...WALD_COLORS.crown, WALD_COLORS.crownSide, WALD_COLORS.crownUnder, WALD_COLORS.crownLight])
      expect(
        boxes.some((b) => b[6] === c || b[7] === c),
        c,
      ).toBe(true);
  });

  it('aus Kacheln: höchstens 2 × 2 Felder je Stück Laub (durchscheinend wird nur, was einen Körper verdeckt)', () => {
    for (const b of leaves) expect(Math.max(b[3], b[4])).toBeLessThanOrEqual(2 + EPS);
    expect(boxes.length).toBeLessThan(320); // Leistung: 2D malt die Quader einzeln, wenn etwas durchscheint
  });

  it('die Krone liegt über dem Hügel, nie über Ringweg, Station der Eichelgondel oder einem anderen Baum', () => {
    const plan = waldPlan();
    // Plan und Krone in denselben Lagen: quer, vom Riesenbaum weg zum Norden; das Tor im Süden (`out` nach Norden ist +v)
    const cells = crownCells([0, 1]);
    for (const [u, v] of cells) {
      const c = plan.get(`${u},${v}`)!;
      expect(c.h, `${u},${v}`).toBe(WALD.floor + 1); // Hügel
      expect(c.kind, `${u},${v}`).not.toBe('path');
      expect(c.kind, `${u},${v}`).not.toBe('tree');
    }
    const under = new Set(cells.map(([u, v]) => `${u},${v}`));
    const [su, sv] = WALD.station.at;
    const { r } = WALD.station;
    // Station samt Rand und Baumscheiben unter freiem Himmel, ebenso ihre Gerade beim Ab- und Aufsetzen (Reihe der Station)
    for (let v = sv - r; v <= sv + r; v++)
      for (let u = su - 12; u <= su + 12; u++) expect(under.has(`${u},${v}`), `${u},${v}`).toBe(false);
    for (const [u, v] of WALD.gondel.stones) expect(under.has(`${u},${v}`)).toBe(false);
  });
});

describe('Feine Bäume: höchstens 110 (Leistung)', () => {
  it('Baumgruppen, Riesenbaum und hohler Baum am Bett zusammen höchstens `WALD.fineMax`; das Dickicht zählt nicht', () => {
    const groves = [...waldPlan().values()].filter((c) => c.kind === 'tree').length;
    expect(groves + 2).toBeLessThanOrEqual(WALD.fineMax);
    expect(WALD.fineMax).toBe(110);
  });
});

describe('Feine Bäume in der gebauten Welt (Seed 1)', () => {
  let w: World;
  let cells: { x: number; y: number }[] = [];
  beforeAll(() => {
    w = worldOf(1, [WALD_PACK]);
    const [bx, by] = w.homes.wald.bed;
    cells = [];
    for (let y = by - 90; y <= by + 90; y++)
      for (let x = bx - 90; x <= bx + 90; x++) if (w.realm(x, y) === 'wald') cells.push({ x, y });
  });
  const of = (deco: string) => cells.filter(({ x, y }) => w.cell(x, y).deco === deco);

  it('genau ein Feld trägt die Krone (vorn links am Stamm) und eins den hohlen Baum (Mitte der Rückwand); sortiert', () => {
    const crowns = of('riesenstamm').filter(({ x, y }) => waldWide(w, w.cell(x, y), x, y));
    expect(crowns).toHaveLength(1);
    const trunk = of('riesenstamm');
    expect(trunk).toHaveLength(WALD.tree.trunk ** 2);
    const [x0, y1] = [Math.min(...trunk.map((c) => c.x)), Math.max(...trunk.map((c) => c.y))];
    expect(crowns[0]).toEqual({ x: x0, y: y1 });
    const boxes = waldWide(w, w.cell(x0, y1), x0, y1)!;
    expect(boxes).toEqual(sortBoxes(boxes));
    const cx = x0 + 3,
      cy = y1 - 2;
    // Dach samt Lichterketten (#161 Aufgabe B2, mitwachsen-wald-licht.test.ts), Loch und Galgen des Seilzugs (Aufgabe B3,
    // mitwachsen-seilzug.test.ts)
    const s = shaftOf(w)!;
    const lift = { hole: [s.at[0] - cx, s.at[1] - cy] as const, post: [s.post[0] - cx, s.post[1] - cy] as const };
    expect(boxes).toEqual(sortBoxes(riesenBoxes(cx, cy, w.cell(x0, y1).h + TRUNK_H, w.gates.get('wald')!.out, lift)));
    const homes = of('baumfuss').filter(({ x, y }) => waldWide(w, w.cell(x, y), x, y));
    expect(homes).toEqual([{ x: w.homes.wald.shelterStem[0], y: w.homes.wald.shelterStem[1] }]);
    // 2D kennt genau diese beiden Felder (`View2D.wide.at`), dahinter die Stücke des Seils der Gondel (#168 Aufgabe C2,
    // mitwachsen-gondel-seil.test.ts)
    expect(waldAnchors(w)).toEqual([[x0, y1], w.homes.wald.shelterStem]);
    expect(pack.view!.wide!.at(w)).toEqual([...waldAnchors(w), ...ropeAnchors(w)]);
    expect(pack.view!.wide!.at(w)).toBe(pack.view!.wide!.at(w)); // je Welt einmal zusammengesetzt
  });

  it('ebene Oberseite für Aufgabe B3: Höhe über dem Hügel, Felder unter dem Dach, Station und Baumscheiben frei', () => {
    const deck = crownDeck(w)!;
    const c = riesenCentre(w)!;
    expect(deck.z).toBe(c[2] + WALD.tree.crown.top);
    expect(deck.cells.length).toBe(crownCells().length);
    const under = new Set(deck.cells.map(([x, y]) => `${x},${y}`));
    for (const { x, y } of of('riesenstamm')) expect(under.has(`${x},${y}`)).toBe(true); // über dem ganzen Stamm
    for (const { x, y } of [...of('gondelhalt'), ...of('gondelzahl')]) expect(under.has(`${x},${y}`)).toBe(false);
    for (const [x, y] of deck.cells) expect(w.cell(x, y).h, `${x},${y}`).toBe(c[2]); // ganz über dem Hügel
    // der Specht der Gondel schaut am Rand heraus, auf der Oberseite
    const peek = crownPeek(w, c[0], c[1] + 20)!;
    expect(peek.z).toBe(deck.z);
    expect(peek.dir).toBe('s');
    expect(Math.hypot(peek.x - c[0], peek.y - c[1])).toBeGreaterThan(5.5);
    expect(Math.hypot(peek.x - c[0], peek.y - c[1])).toBeLessThanOrEqual(WALD.tree.crown.r + 1);
    expect(crownDeck({ homes: {} } as unknown as World)).toBeNull();
  });

  it('Nebel: 2D und 3D zeigen das Dach gleich, als Ganzes ab seinem ersten bekannten Feld, nie über Nebel', () => {
    const deck = crownDeck(w)!;
    const c = riesenCentre(w)!;
    const anchor = waldAnchors(w)[0]!;
    const boxes = waldWide(w, w.cell(...anchor), ...anchor)!;
    const P = projection(c[0], c[1] + 6, 590, 410, 1);
    const sc = (fog: Fog) => ({ width: 1180, height: 820, explored: (x: number, y: number) => fog.has(x, y) });
    const under = new Set(deck.cells.map(([x, y]) => `${x},${y}`));
    // ein Eckfeld im Rechteck um das runde Dach, aber nicht darunter: Weder 2D noch 3D zeigen etwas
    const [x0, y0] = footprint(boxes);
    expect(under.has(`${x0},${y0}`)).toBe(false);
    const corner = new Fog();
    corner.reveal(x0, y0, 0);
    expect(wideIn([{ wide: WALD_WIDE }], w, sc(corner), P)).toEqual([]);
    expect(revealWhole(corner, waldLandmarks(w)[0]!)).toEqual([]);
    // die Figur kommt von Süden an den Rand: Ein Teil des Dachs ist erkundet, dann kommt es ganz aus dem Nebel
    const fog = new Fog();
    const front = deck.cells.reduce((a, b) => (b[1] > a[1] ? b : a));
    fog.reveal(front[0], front[1] + 7, 7);
    const part = deck.cells.filter(([x, y]) => fog.has(x, y)).length;
    expect(part).toBeGreaterThan(0);
    expect(part).toBeLessThan(deck.cells.length / 2);
    revealWhole(fog, waldLandmarks(w)[0]!);
    for (const [x, y] of deck.cells) expect(fog.has(x, y), `${x},${y}`).toBe(true);
    // 2D zeichnet das Dach, und unter jedem seiner Quader ist jedes Feld bekannt (3D zeigt dort dasselbe)
    expect(wideIn([{ wide: WALD_WIDE }], w, sc(fog), P).map((d) => d.key)).toContain(`wide|${anchor[0]},${anchor[1]}`);
    for (const b of boxes) {
      const [bx0, by0, bx1, by1] = footprint([b]);
      for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) expect(fog.has(x, y), `${x},${y}`).toBe(true);
    }
  });

  it('vier Spechtlöcher vorn am Stamm (seit Aufgabe 5), nie in der Mitte der Front, je dunkles Loch mit hellem Rand', () => {
    const holes = of('riesenstamm').flatMap(({ x, y }) =>
      waldBoxes(w, w.cell(x, y), x, y)!.filter((b) => b[6] === WALD_COLORS.hole),
    );
    expect(holes).toHaveLength(WALD.tree.holes);
    expect(HOLES.filter((h) => h.face === 'front')).toHaveLength(4);
    expect(HOLES.filter((h) => h.at === 2 || h.at === 3)).toEqual([]); // dort stößt manchmal die große Wurzel an
    const trunk = of('riesenstamm');
    const [x0, x1] = [Math.min(...trunk.map((c) => c.x)), Math.max(...trunk.map((c) => c.x)) + 1];
    const y1 = Math.max(...trunk.map((c) => c.y)) + 1;
    for (const [x, y, z, wd, d] of holes) {
      const out = y >= y1 || x + wd <= x0 || x >= x1; // vor der Fläche
      expect(out).toBe(true);
      expect(z).toBeCloseTo(w.cell(x0, y1 - 1).h + WALD.tree.holeAt);
      expect(Math.min(wd, d)).toBeLessThan(0.05); // ein Plättchen
    }
  });

  it('der hohle Baum: Krone, Baumhaus mit Fenster und Laterne in warmem Licht, in seiner Hülle über dem Bett', () => {
    const [bx, by] = w.homes.wald.bed;
    const h = w.cell(bx, by).h;
    const boxes = homeTreeBoxes(bx, by, h);
    expect(boxes.filter((b) => b[6] === WALD_COLORS.window)).toHaveLength(2); // Fenster und Laterne
    for (const [x, y, z, wd, d, hh] of boxes) {
      expect(x - bx).toBeGreaterThanOrEqual(HOME_HULL.x[0] - EPS);
      expect(x + wd - bx).toBeLessThanOrEqual(HOME_HULL.x[1] + EPS);
      expect(y - by).toBeGreaterThanOrEqual(HOME_HULL.y[0] - EPS);
      expect(y + d - by).toBeLessThanOrEqual(HOME_HULL.y[1] + EPS);
      expect(z + hh - h).toBeLessThanOrEqual(HOME_HULL.z + EPS);
      expect(z - h).toBeGreaterThan(1.5); // über dem Kopf der Figur am Bett
    }
    for (const b of boxes) for (const c of [b[6], b[7]]) expect(red(c), c).toBeLessThan(60);
    expect(red(WALD_BED[3])).toBeLessThan(60); // Blätterdecke golden
  });

  it('2D und 3D: dieselben Quader (3D baut das große Ding mit in das Stück seines Felds), Blätterdecke auf dem Bett', async () => {
    const v3 = await pack.view3d!();
    const at = { picked: {}, packs: {} } as never;
    for (const { x, y } of [...of('riesenstamm'), ...of('baumfuss')]) {
      const c = w.cell(x, y);
      const own = pack.view!.decos[c.deco!]!(w, c, x, y, at) ?? [];
      const wide = pack.view!.wide!.draw(w, x, y) ?? [];
      expect(v3.decos[c.deco!]!(w, c, x, y, at)).toEqual([...own, ...wide]);
    }
    const bed = w.cell(...w.homes.wald.bed);
    expect(pack.view!.bedFrame!(bed)).toEqual(WALD_BED);
    expect(v3.bedFrame!(bed)).toEqual(WALD_BED);
    expect(pack.view!.crowns && v3.crowns).toBe(true);
    const meadowBed = { ...bed, biome: undefined };
    expect(pack.view!.bedFrame!(meadowBed)).toBeNull(); // Betten anderer Welten bleiben, wie sie sind
    expect(v3.bedFrame!(meadowBed)).toBeNull();
    // ohne Wald-Welt (oder ohne Stamm) keine großen Dinge
    expect(waldAnchors({ homes: {} } as unknown as World)).toEqual([]);
    const bare = { homes: { wald: w.homes.wald }, cell: () => ({ deco: null }) } as unknown as World;
    expect(waldAnchors(bare)).toEqual([w.homes.wald.shelterStem]);
    expect(waldWide(w, { ...bed, deco: 'baumfuss' }, 0, 0)).toBeNull(); // nur die Mitte der Rückwand
  });

  /**
   * Alle feinen Bäume der Welt mit ihren Quadern (3D) und den Feldern darunter und gleich dahinter (Norden: dort
   * verdeckt die Krone, Kamera und Bild schauen von Süden), auf denen ein Körper stehen kann
   */
  function crowns(): Crown[] {
    const free = (x: number, y: number) => {
      const c = w.cell(x, y);
      return w.realm(x, y) === 'wald' && !c.solid && c.ground !== 'water';
    };
    const around = (x0: number, y0: number, x1: number, y1: number) => {
      const out: [number, number][] = [];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (free(x, y)) out.push([x, y]);
      return out;
    };
    const list = of('tree').map(({ x, y }): Crown => {
      const c = w.cell(x, y);
      const boxes = treeBoxes(c.tree!, x, y, c.h);
      return {
        name: `${c.tree} ${x},${y}`,
        boxes,
        flat: [[y, clampRow(boxes, y)] as const],
        spots: around(x - 1, y - 2, x + 1, y + 1),
      };
    });
    const trunk = of('riesenstamm');
    const x0 = Math.min(...trunk.map((c) => c.x)),
      y0 = Math.min(...trunk.map((c) => c.y));
    const anchor = { x: x0, y: y0 + 5 };
    const wide = waldWide(w, w.cell(anchor.x, anchor.y), anchor.x, anchor.y)!;
    const stem = trunk.map(({ x, y }) => [y, waldBoxes(w, w.cell(x, y), x, y)!] as const);
    const row = Math.max(...wide.map((b) => Math.ceil(b[1] + b[4] - 1e-6) - 1));
    list.push({
      name: 'Riesenbaum',
      boxes: [...wide, ...stem.flatMap(([, b]) => b)],
      flat: [...stem, [row, wide]],
      spots: around(x0 - 8, y0 - 10, x0 + 13, y0 + 13), // unter dem ganzen Blätterdach und gleich dahinter
    });
    const [bx, by] = w.homes.wald.bed;
    const home = homeTreeBoxes(bx, by, w.cell(bx, by).h);
    list.push({
      name: 'hohler Baum',
      boxes: home,
      flat: [[Math.max(...home.map((b) => Math.ceil(b[1] + b[4] - 1e-6) - 1)), home]],
      spots: around(bx - 4, by - 6, bx + 4, by + 1),
    });
    return list;
  }

  /**
   * 2D: Anteil des Körpers in (x, y, z), den Festes eines Baums verdeckt (Quader, die nach ihm gezeichnet werden); Laub
   * darüber muss durchscheinen (`covers`), sonst ein Fehler in `bad`
   */
  function solidOver(name: string, flat: readonly (readonly [number, readonly Box[]])[], body: Seen, bad: string[]) {
    const r = body.rect;
    let solid = 0;
    for (const [row, b] of flat.flatMap(([row, boxes]) => boxes.map((b) => [row, b] as const))) {
      const q = boxRect(b);
      if (row <= body.row || !overlap(q, r)) continue; // vorher gezeichnet (liegt darunter) oder daneben
      if (b[8] === 'see') {
        if (!covers(q, row, [body])) bad.push(`${name}: Laub nicht durchscheinend über ${r.join(',')}`);
        continue;
      }
      solid +=
        Math.max(0, Math.min(q[2], r[2]) - Math.max(q[0], r[0])) *
        Math.max(0, Math.min(q[3], r[3]) - Math.max(q[1], r[1]));
    }
    return solid / ((r[2] - r[0]) * (r[3] - r[1]));
  }

  it('2D: unter und hinter jeder Krone verdeckt Festes einen Körper kaum, Laub darüber scheint durch', () => {
    const bad: string[] = [];
    let checked = 0;
    for (const { name, flat, spots } of crowns())
      for (const [x, y, scale] of spots.flatMap(([x, y]) => [1, 0.6].map((k) => [x, y, k] as const))) {
        const part = solidOver(name, flat, bodySeen(x, y, w.cell(x, y).h, scale), bad);
        checked++;
        if (part > 0.25) bad.push(`${name}: ${x},${y} (Größe ${scale}) zu ${Math.round(100 * part)} % fest verdeckt`);
      }
    expect(checked).toBeGreaterThan(500);
    expect(bad.slice(0, 20)).toEqual([]);
  });

  it('2D: Steht die Figur unter der Krone, scheint nur das Laub über ihr durch, der Rest bleibt ganz (wie kleine Bäume)', () => {
    const [ax, ay] = waldAnchors(w)[0]!;
    const wide = waldWide(w, w.cell(ax, ay), ax, ay)!;
    const row = Math.max(...wide.map((b) => Math.ceil(b[1] + b[4] - 1e-6) - 1));
    const deck = crownDeck(w)!;
    let checked = 0;
    for (const [x, y] of deck.cells) {
      const c = w.cell(x, y);
      if (c.solid || c.ground === 'water' || (x + y) % 3) continue; // jedes dritte Feld reicht
      const body = bodySeen(x, y, c.h);
      const alphas = wideAlphas(wide, row, [body], 1);
      // ganz vorn unter dem Dach steht sie im Bild unter ihm (2D zeichnet das Dach um seine Höhe weiter oben), in der
      // Reihe der Vorderkante zeichnet 2D sie nach dem Dach
      if (!wide.some((b) => covers(boxRect(b), row, [body]))) {
        expect(alphas, `${x},${y}`).toBeNull();
        continue;
      }
      expect(alphas, `${x},${y}`).not.toBeNull(); // das Laub über ihr scheint durch …
      const thin = wide.filter((_, i) => alphas![i]! < 1);
      expect(thin.length, `${x},${y}`).toBeGreaterThan(0);
      expect(thin.length, `${x},${y}`).toBeLessThan(wide.length / 4); // … nicht die ganze Krone
      for (const b of thin) expect(overlap(boxRect(b), body.rect), `${x},${y}`).toBe(true); // nur über ihr
      checked++;
    }
    expect(checked).toBeGreaterThan(40);
    // ohne Körper: als Ganzes aus dem Cache
    expect(wideAlphas(wide, row, [], 1)).toBeNull();
  });

  /** Trifft der Strahl e → q den Quader b (3D: x, Höhe, z)? Dann der Anteil des Wegs, an dem er hineingeht */
  function hit(e: readonly number[], q: readonly number[], [bx, by, bz, wd, d, h]: Box): number | null {
    const lo = [bx, bz, by],
      hi = [bx + wd, bz + h, by + d];
    let t0 = 0,
      t1 = 1;
    for (let i = 0; i < 3; i++) {
      const dir = q[i]! - e[i]!;
      if (Math.abs(dir) < 1e-12) {
        if (e[i]! < lo[i]! || e[i]! > hi[i]!) return null;
        continue;
      }
      let [a, b] = [(lo[i]! - e[i]!) / dir, (hi[i]! - e[i]!) / dir];
      if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a);
      t1 = Math.min(t1, b);
      if (t0 >= t1) return null;
    }
    return t0 < 1 - 1e-6 ? t0 : null;
  }

  /**
   * 3D: Anteil der Punkte eines Körpers in (x, y, z), den die Kamera bei `eye` sieht: Festes deckt, Laub nur, wo der
   * Durchblick (`seeCut` mit Ziel `target`) weniger als die Hälfte weglässt
   */
  function shownOf(boxes: readonly Box[], eye: readonly number[], target: V3, body: V3, h: number, near: number) {
    const pts = [0.25, 0.6, 1.0, 1.3]
      .filter((u) => u <= h)
      .flatMap((up) => [-0.2, 0, 0.2].map((side) => [body[0] + side, body[1] + up, body[2]] as const));
    const blocked = (p: V3) =>
      boxes.some((b) => {
        const t = hit(eye, p, b);
        if (t === null) return false;
        if (b[8] !== 'see') return true;
        const at = [0, 1, 2].map((i) => eye[i]! + (p[i]! - eye[i]!) * t) as unknown as V3;
        return seeCut(eye as V3, target, at, near) < 0.5;
      });
    return pts.filter((p) => !blocked(p)).length / pts.length;
  }

  it('3D: die Kamera sieht durch jede Krone auf die Figur darunter und auf jedes Tier (Durchblick)', () => {
    const bad: string[] = [];
    let checked = 0;
    // die Figur selbst (Kamera folgt ihr); ein Tier mit der Figur drei Felder davor (Kamera folgt der Figur); Hoch- und
    // Querformat
    const cases = [
      { who: 'Figur', lift: 0.9, ahead: 0, h: BODY.h, near: SEE.near },
      { who: 'Tier', lift: SEE_LIFT, ahead: 3, h: BODY.h * 0.7, near: SEE.nearMore },
    ].flatMap((c) => [1, 1.8].map((k) => ({ ...c, k })));
    for (const { name, boxes, spots } of crowns())
      for (const [[x, y], c] of spots.flatMap((s) => cases.map((c) => [s, c] as const))) {
        const z = w.cell(x, y).h;
        const cam = [x, y + c.ahead] as const;
        const { eye } = camPose([cam[0] + 0.5, w.cell(...cam).h, cam[1] + 0.5], CAM_REST, c.k, [0, 0]);
        const part = shownOf(boxes, eye, [x + 0.5, z + c.lift, y + 0.5], [x + 0.5, z, y + 0.5], c.h, c.near);
        checked++;
        if (part < 0.5) bad.push(`${name}: ${c.who} ${x},${y} k ${c.k}: ${Math.round(100 * part)} % zu sehen`);
      }
    expect(checked).toBeGreaterThan(1000);
    expect(bad.slice(0, 20)).toEqual([]);
  });

  it('3D: ein Tier unter jeder Krone bekommt den Durchblick, auch wenn näher mehr als vier Körper frei stehen', () => {
    const bad: string[] = [];
    let under = 0;
    const inCrown = (x: number, y: number, h: number) => treeCrownAt(w, x, y, h) || waldCanopy(w, x, y, h);
    for (const { name, boxes, spots } of crowns())
      for (const [[x, y], k] of spots.flatMap((s) => [1, 1.8].map((k) => [s, k] as const))) {
        const z = w.cell(x, y).h;
        const cam = [x, y + 3] as const;
        const { eye } = camPose([cam[0] + 0.5, w.cell(...cam).h, cam[1] + 0.5], CAM_REST, k, [0, 0]);
        const target: V3 = [x + 0.5, z + SEE_LIFT, y + 0.5];
        // Laub auf der Sichtlinie (ohne Durchblick), bis dorthin, wo der Durchblick anfängt
        const len = Math.hypot(...[0, 1, 2].map((i) => target[i]! - eye[i]!));
        const leaf = boxes.some((b) => b[8] === 'see' && (hit(eye, target, b) ?? 1) < 1 - SEE.nearMore / len);
        if (!leaf) continue;
        under++;
        if (!crossesCrown(eye, target, inCrown)) bad.push(`${name}: Hülle fehlt vor ${x},${y} k ${k}`);
        // fünf freie Körper gleich bei der Kamera, hoch über allem Laub; das Tier liegt am weitesten weg
        const free = Array.from({ length: SEE_MORE + 1 }, (_, i) => ({ x: cam[0] + (i % 2), y: cam[1], z: z + 30 }));
        const picked = seeTargets([...free, { x, y, z }], cam, undefined, (t) => crossesCrown(eye, t, inCrown));
        if (!picked.some((t) => t[0] === target[0] && t[2] === target[2]))
          bad.push(`${name}: Tier ${x},${y} k ${k} nicht gewählt`);
      }
    expect(under).toBeGreaterThan(100);
    expect(bad.slice(0, 20)).toEqual([]);
  });

  it('2D wie 3D: das offene Dach am Bett macht nur den hohlen Baum durchscheinend, die Krone des Riesenbaums bleibt', () => {
    const [bx, by] = w.homes.wald.bed;
    const roof = openRoof(w, bx, by);
    expect(roof.open).toBe(1);
    expect(roofAlpha(homeTreeBoxes(bx, by, w.cell(bx, by).h), roof)).toBeLessThan(1);
    const [ax, ay] = waldAnchors(w)[0]!;
    const crown = waldWide(w, w.cell(ax, ay), ax, ay)!;
    expect(roofAlpha(crown, roof)).toBe(1);
    for (const { x, y } of of('riesenstamm'))
      for (const b of waldBoxes(w, w.cell(x, y), x, y)!) expect(roofAlpha([b], roof)).toBe(1);
  });
});
