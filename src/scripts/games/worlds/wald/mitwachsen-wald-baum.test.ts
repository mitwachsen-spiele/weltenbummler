// Feine Bäume der Wald-Welt (#147 Aufgabe 3 „Feine Bäume und Leistung“, Plan docs/games/waldwelt.md): Krone des
// Riesenbaums in ihrer Hülle (über dem Hügel, weg von Ringweg und Station), golden und orange, nie rot; Spechtlöcher am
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
  type Seen,
} from '../../mitwachsen-crowns';
import { openRoof } from '../../mitwachsen-home';
import { clampRow, sortBoxes } from '../../mitwachsen-row';
import { TREE_HULL, treeBoxes } from '../../mitwachsen-tree-look';
import type { Box } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import { WALD_PACK, worldOf } from '../../test-worlds';
import { waldPlan } from './mitwachsen-wald';
import { waldBoxes } from './mitwachsen-wald-look';
import {
  FRONT,
  HOLES,
  HOME_HULL,
  RIESEN_HULL,
  TRUNK_H,
  WALD_BED,
  waldAnchors,
  waldCanopy,
  crownBoxes,
  homeTreeBoxes,
  waldWide,
} from './mitwachsen-wald-baum-look';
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

describe('Riesenbaum: Krone als feines Modell mit Hülle', () => {
  const boxes = crownBoxes(0, 0, 0);

  it('bleibt in ihrer Hülle: nie weiter als 6 Felder von der Mitte des Stamms, bis 6,4 Blöcke über dem Hügel', () => {
    for (const [x, y, z, w, d, h] of boxes) {
      expect(x).toBeGreaterThanOrEqual(RIESEN_HULL.x[0] - EPS);
      expect(x + w).toBeLessThanOrEqual(RIESEN_HULL.x[1] + EPS);
      expect(y).toBeGreaterThanOrEqual(RIESEN_HULL.y[0] - EPS);
      expect(y + d).toBeLessThanOrEqual(RIESEN_HULL.y[1] + EPS);
      expect(z + h).toBeLessThanOrEqual(RIESEN_HULL.z - TRUNK_H + EPS);
      expect(z).toBeGreaterThanOrEqual(-0.5 - EPS); // die Äste kommen ein Stück unter der Krone aus dem Stamm
    }
    expect(Math.max(...boxes.map((b) => b[2] + b[5]))).toBeCloseTo(WALD.tree.crown.top - TRUNK_H);
  });

  it('das Größte der Welt, aber niedrig: höher als jeder Baum und der hohle Baum am Bett, breiter als hoch (Aufgabe 5)', () => {
    const wide = (z0: number, z1: number) =>
      Math.max(...boxes.filter((b) => b[2] >= z0 && b[2] < z1).map((b) => Math.max(-b[0], b[0] + b[3])));
    const width = 2 * wide(-1, 99);
    // über dem Waldboden (der Hügel ist eine Stufe hoch) höher als jeder feine Baum und als der hohle Baum am Bett
    const tallest = Math.max(...Object.values(TREE_HULL).map((t) => t.z), HOME_HULL.z);
    expect(1 + WALD.tree.crown.top).toBeGreaterThan(tallest + 1);
    expect(width).toBeGreaterThan(10);
    expect(width).toBeGreaterThan(WALD.tree.crown.top); // Rückmeldung des Vaters: nicht mehr so hoch
    const bands = [wide(0, 1.4), wide(1.4, 2.4), wide(2.4, 3.2), wide(3.2, 9)];
    for (let i = 1; i < bands.length; i++) expect(bands[i]).toBeLessThan(bands[i - 1]!);
    // Lücken: Auf halbem Weg zwischen den Büscheln an Seite und Ecke ist kein Laub
    const at = (x: number, y: number) => boxes.some((b) => x > b[0] && x < b[0] + b[3] && y > b[1] && y < b[1] + b[4]);
    expect(at(3.9, 0)).toBe(true);
    expect(at(4.2, -2.6)).toBe(false);
    expect(at(0, 0)).toBe(true);
  });

  it('vorn zurückgesetzt: Nichts ragt mehr als FRONT über die Front des Stamms (die Kamera sieht den Stamm)', () => {
    const half = WALD.tree.trunk / 2;
    expect(Math.max(...boxes.map((b) => b[1] + b[4]))).toBeLessThanOrEqual(half + FRONT + 0.02 + EPS); // Lichtblätter als Plättchen vorn darauf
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

  it('nur Gold und Orange, nie rot; alles Laub ist `see` (vor Figur, Tieren und Gondel durchsichtig)', () => {
    for (const b of boxes) {
      for (const c of [b[6], b[7]]) expect(red(c), c).toBeLessThan(60);
      expect(b[8]).toBe('see');
    }
  });

  it('die Hülle liegt über dem Hügel, nie über Ringweg, Station der Eichelgondel oder einem anderen Baum', () => {
    const plan = waldPlan();
    const r = WALD.tree.crown.r;
    for (let v = -r; v < r; v++)
      for (let u = -r; u < r; u++) {
        const c = plan.get(`${u},${v}`)!;
        expect(c.h, `${u},${v}`).toBe(WALD.floor + 1); // Hügel
        expect(c.kind, `${u},${v}`).not.toBe('path');
        expect(c.kind, `${u},${v}`).not.toBe('tree');
      }
    const [su, sv] = WALD.station.at;
    expect(Math.abs(sv) - WALD.station.r).toBeGreaterThan(r); // Station außerhalb (unter freiem Himmel)
    expect(Math.abs(su)).toBeLessThan(r);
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
    expect(boxes).toEqual(sortBoxes(crownBoxes(cx, cy, w.cell(x0, y1).h + TRUNK_H)));
    const homes = of('baumfuss').filter(({ x, y }) => waldWide(w, w.cell(x, y), x, y));
    expect(homes).toEqual([{ x: w.homes.wald.shelterStem[0], y: w.homes.wald.shelterStem[1] }]);
    // 2D kennt genau diese beiden Felder (`View2D.wide.at`)
    expect(waldAnchors(w)).toEqual([[x0, y1], w.homes.wald.shelterStem]);
    expect(pack.view!.wide!.at(w)).toBe(waldAnchors(w));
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
      spots: around(x0 - 6, y0 - 8, x0 + 11, y0 + 11),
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

  it('2D: Steht die Figur neben dem Stamm auf dem Hügel, scheint nur das Laub über ihr durch, die Front bleibt ganz', () => {
    const trunk = of('riesenstamm');
    const x0 = Math.min(...trunk.map((c) => c.x)),
      y0 = Math.min(...trunk.map((c) => c.y));
    const n = WALD.tree.trunk;
    const wide = waldWide(w, w.cell(x0, y0 + n - 1), x0, y0 + n - 1)!;
    const row = Math.max(...wide.map((b) => Math.ceil(b[1] + b[4] - 1e-6) - 1));
    const frontY = Math.max(...wide.filter((b) => b[8] === 'see').map((b) => b[1] + b[4]));
    // das flache Büschel vorn in der Mitte (die kleinen an den vorderen Ecken reichen bis über die Felder daneben)
    const front = wide
      .map((b, i) => [b, i] as const)
      .filter(([b]) => b[8] === 'see' && b[1] + b[4] > frontY - 0.05 && b[0] >= x0 + 1 && b[0] + b[3] <= x0 + n - 1);
    expect(front.length).toBeGreaterThan(0);
    let checked = 0;
    // westlich und östlich des Stamms, auf dem Hügel, in jeder Reihe des Stamms
    for (let y = y0; y < y0 + n; y++)
      for (const x of [x0 - 2, x0 - 1, x0 + n, x0 + n + 1]) {
        if (w.cell(x, y).solid) continue;
        const body = bodySeen(x, y, w.cell(x, y).h);
        const alphas = wideAlphas(wide, row, [body], 1);
        expect(alphas, `${x},${y}`).not.toBeNull(); // das Laub über ihr scheint durch …
        expect(alphas!.filter((a) => a < 1).length, `${x},${y}`).toBeLessThan(wide.length / 2);
        for (const [, i] of front) expect(alphas![i], `vorn ${x},${y}`).toBe(1); // … die Front der Krone nicht
        checked++;
      }
    expect(checked).toBeGreaterThan(10);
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
