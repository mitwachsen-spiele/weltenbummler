// Riesenpilze und kleine Pilze auf der Fläche des Pilzwalds (#298 PZ4 „Pilze und Füllung“, Plan docs/games/pilzwelt.md):
// Lage im Grundriss (unabhängig vom Seed: ringsum freies Moos, nie an Wegen, Plätzen, Zuhause, Busch, Wasser oder
// Pilzwall; Abstand zueinander; so dicht wie die Pilz-Probe aus PZ0, nicht dichter; drei Größen, Hutfarbe nach Gegend
// wie der Pilzwall), die kleinen Pilze (sparsam, dichter am Fuß der Riesenpilze), das Bild in 2D und 3D (Stiel und Hut
// dieselben Quader, die Figur geht unter jedem Hut durch, drei gestufte Lagen, Tupfen nur auf roten Hüten und sichtbar,
// Rot nur auf Hüten, kein Gold), in der gebauten Welt (Seeds der Stichprobe) und „Hüte durchsichtig über der Figur“:
// in 2D verdeckt unter und gleich hinter jedem Riesenpilz kaum Festes die Figur, und jeder Hut über ihr scheint durch;
// in 3D sieht die Kamera durch jeden Hut auf die Figur (Durchblick des Shaders, nachgerechnet in `seeCut`); die Hülle der
// Hüte für Tiere (`riesenCanopy`). Muster: die Tests der Krone des Riesenbaums (worlds/wald/mitwachsen-wald-baum.test.ts).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { PILZE, PILZE_COLORS, type HutFarbe } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { CAM_REST, camPose } from '../../mitwachsen-camera';
import { BODY, SEE, bodySeen, boxRect, covers, overlap, seeCut, type Seen } from '../../mitwachsen-crowns';
import type { Cell } from '../../mitwachsen-cell';
import { mapColor } from '../../mitwachsen-map';
import type { Box } from '../../mitwachsen-view';
import { kesselPlace, type World } from '../../mitwachsen-world';
import { PILZE_PACK, worldOf } from '../../test-worlds';
import { pilzPlan, placePilze, walkable, type PlanCell } from './mitwachsen-pilze';
import { kleinOf } from './mitwachsen-pilze-riesen';
import { hutAt, hutOf } from './mitwachsen-pilzwall';
import {
  HUT_LAGEN,
  RIESEN_WIDE,
  TUPF,
  TUPFEN,
  hutBoxes,
  hutTop,
  kleinBoxes,
  riesenAnchors,
  riesenBoxes,
  riesenCanopy,
  riesenMass,
  stielBoxes,
} from './mitwachsen-pilze-riesen-look';
import { pack } from '.';
import { view3d } from './view-3d';

beforeAll(() => tryLive('pilze'));
afterAll(() => tryLive('pilze', false));

const EPS = 1e-9;
type V3 = readonly [number, number, number];
const key = (u: number, v: number) => `${u},${v}`;
const plan = pilzPlan();
const placeOf = (seed: number) => kesselPlace(seed, PILZE_PACK) as ReturnType<typeof placePilze>;
const cells = [...plan.values()];
const at = (u: number, v: number) => plan.get(key(u, v));
const riesen = cells.filter((c) => c.kind === 'riese');
const kleine = cells.filter((c) => c.klein);
const FLIEGENPILZROT = PILZE_COLORS.hut.rot.cap[0];
const GOLDS = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light, '#e0b23c', '#ffd98a', '#ffd45a'].map((c) =>
  c.toLowerCase(),
);
const cheb = (a: PlanCell, b: PlanCell) => Math.max(Math.abs(a.u - b.u), Math.abs(a.v - b.v));
/** Ein Feld wie in der Welt, mit Größe und Hutfarbe */
const cellOf = (size: number, hut: HutFarbe, h = 1): Cell => ({
  h,
  ground: 'moss',
  deco: 'riesenpilz',
  region: 'pilze',
  solid: true,
  biome: 'pilze',
  note: size,
  color: PILZE_COLORS.hut[hut].cap[0],
});

describe('Pilzwald, Riesenpilze im Grundriss', () => {
  it('so dicht wie die Pilz-Probe aus PZ0, nicht dichter: gut 50 Stiele, je einer auf mindestens 36 begehbaren Feldern', () => {
    // gemessen 50, auch mit der Schneckenbahn (#352 F5: Sie liegt dicht an den Wegen, im Westen auf der äußeren Spur des
    // Ringwegs; ihre erste Fassung drei, vier Felder neben dem Ringweg ließ nur 45); 50 seit dem freien Kreis um den
    // Weltenpilz (#352 F3), 57 davor, 58 vor dem freien Band um die Hutrutsche (PZ8), 59 vor dem freien Kreis ums Pilzbett
    expect(riesen.length).toBeGreaterThanOrEqual(50);
    expect(riesen.length).toBeLessThanOrEqual(75);
    const land = cells.filter(walkable).length;
    expect(land / riesen.length).toBeGreaterThanOrEqual(36);
    // im Grundriss dieselben wie die Rechnung (Riesenpilze stehen fest, unabhängig vom Seed)
    expect(riesen.every((c) => c.riese && c.riese.size >= 0 && c.riese.size < PILZE.riesen.sizes.length)).toBe(true);
  });

  it('ringsum freies Moos: kein Weg, kein Wasser, kein Pilzwall, kein Busch, nichts vom Zuhause und keiner der Plätze späterer Lieferungen', () => {
    const { free } = PILZE.riesen;
    const bad: string[] = [];
    for (const r of riesen)
      for (let dv = -free; dv <= free; dv++)
        for (let du = -free; du <= free; du++) {
          if (!du && !dv) continue;
          const c = at(r.u + du, r.v + dv);
          if (!c || c.kind !== 'floor' || c.place || c.keep) bad.push(`${key(r.u, r.v)}: ${key(r.u + du, r.v + dv)}`);
        }
    expect(bad).toEqual([]);
    expect(riesen.every((r) => !r.place && !r.keep && r.zone !== 'mitte')).toBe(true);
    // um das Pilzbett keiner (Bildrate am Pilzbett, PZ4): dort ist der Schirmpilz der Riesenpilz
    const [bu, bv] = PILZE.bed;
    expect(Math.min(...riesen.map((r) => Math.hypot(r.u - bu, r.v - bv)))).toBeGreaterThan(PILZE.riesen.bed);
  });

  it('je zwei Stiele mindestens vier Felder auseinander (auch schräg): Die Hüte berühren einander nie', () => {
    for (const [i, a] of riesen.entries())
      for (const b of riesen.slice(i + 1))
        expect(cheb(a, b), `${key(a.u, a.v)} ${key(b.u, b.v)}`).toBeGreaterThanOrEqual(PILZE.riesen.apart);
    // der breiteste Hut ragt höchstens bis zur Hälfte des Abstands
    expect(Math.max(...PILZE.riesen.sizes.map((s) => s.half))).toBeLessThan(PILZE.riesen.apart / 2);
  });

  it('drei Größen, drei Hutfarben nach Gegend wie der Pilzwall: rot im Westen, blau im Osten, orange im Norden', () => {
    expect(new Set(riesen.map((r) => r.riese!.size))).toEqual(new Set([0, 1, 2]));
    const [cx, cy] = PILZE.ring.at;
    const mean = (f: HutFarbe, i: 'u' | 'v') => {
      const own = riesen.filter((r) => r.riese!.hut === f);
      expect(own.length, f).toBeGreaterThan(riesen.length / 6);
      return own.reduce((a, r) => a + r[i], 0) / own.length;
    };
    expect(mean('rot', 'u')).toBeLessThan(cx);
    expect(mean('blau', 'u')).toBeGreaterThan(cx);
    expect(mean('orange', 'v')).toBeGreaterThan(cy);
  });

  it('Farben je Zone (Konzept, Teil I „Risiken“): rot an der Hüpfhutwiese, blau am Tauteich, orange am Tanzkreis', () => {
    // die Riesenpilze rings um die Zone (bis vier Felder vor ihrem Rand, Teich: fünf): die meisten in ihrer Farbe, der
    // nächste immer
    const round =
      ({ at: [u, v], r }: { at: readonly [number, number]; r: number }) =>
      (c: PlanCell) =>
        Math.hypot(c.u - u, c.v - v) - r - 4;
    const { at, rx, ry } = PILZE.pond;
    const zones: [string, (c: PlanCell) => number, HutFarbe][] = [
      ['huepfhuete', round(PILZE.places.huepfhuete), 'rot'],
      ['tanzkreis', round(PILZE.places.tanzkreis), 'orange'],
      ['tauteich', (c) => Math.hypot((c.u - at[0]) / (rx + 5), (c.v - at[1]) / (ry + 5)) - 1, 'blau'],
    ];
    for (const [name, off, farbe] of zones) {
      const ring = riesen.filter((c) => off(c) <= 0);
      expect(ring.length, name).toBeGreaterThanOrEqual(2);
      expect(ring.filter((c) => c.riese!.hut === farbe).length * 2, name).toBeGreaterThan(ring.length);
      const next = [...riesen].sort((a, b) => off(a) - off(b))[0]!;
      expect(next.riese!.hut, name).toBe(farbe);
    }
  });
});

describe('Pilzwald, kleine Pilze im Grundriss', () => {
  it('sparsam auf freiem Moos, nie auf Weg, Zuhause, Vorplatz, Plätzen, Stielen oder neben einem Erdbeerbusch; ein bis drei je Feld', () => {
    const land = cells.filter(walkable).length;
    expect(kleine.length / land).toBeGreaterThan(0.04); // gemessen gut 6 % (vor dem leeren Vorplatz gut 7 %)
    expect(kleine.length / land).toBeLessThan(0.11); // Lava-Welt 7,5 %, Probe „dicht“ 11 %
    for (const c of kleine) {
      expect(c.kind, key(c.u, c.v)).toBe('floor');
      expect(!c.place && !c.keep, key(c.u, c.v)).toBe(true);
      expect(c.zone, key(c.u, c.v)).not.toBe('vorplatz'); // im Bild am Pilzbett: dort zählt die Bildrate
      expect(c.klein!.count).toBeGreaterThanOrEqual(1);
      expect(c.klein!.count).toBeLessThanOrEqual(3);
      for (const [du, dv] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ] as const)
        expect(at(c.u + du, c.v + dv)?.kind, key(c.u, c.v)).not.toBe('beere');
    }
    expect(kleinOf(plan, []).every((k) => at(k.u, k.v)?.kind === 'floor')).toBe(true);
  });

  it('am Fuß der Riesenpilze dichter als weiter weg, dort in der Hutfarbe ihres Riesenpilzes', () => {
    const { near } = PILZE.klein;
    const footOf = (c: PlanCell) => riesen.find((r) => cheb(r, c) <= near);
    const free = cells.filter((c) => c.kind === 'floor' && !c.place && !c.keep);
    const share = (list: PlanCell[]) => list.filter((c) => c.klein).length / list.length;
    const foot = free.filter((c) => footOf(c));
    const rest = free.filter((c) => !footOf(c));
    expect(share(foot)).toBeGreaterThan(2 * share(rest));
    for (const c of kleine) {
      const r = footOf(c);
      if (r) expect(c.klein!.hut).toBe(r.riese!.hut);
    }
  });
});

describe('Pilzwald, Riesenpilze und kleine Pilze im Bild', () => {
  const sizes = [0, 1, 2] as const;
  const farben = Object.keys(PILZE_COLORS.hut) as HutFarbe[];

  it('die Figur geht unter jedem Hut durch: Unterkante des Huts über ihrer Höhe, Stiel schmal, alles um das Feld des Stiels', () => {
    for (const size of sizes) {
      const { base, half, stalk } = riesenMass(size);
      expect(base, `${size}`).toBeGreaterThan(BODY.h + 0.3);
      expect(stalk).toBeLessThan(0.7);
      for (const f of farben) {
        const c = cellOf(size, f);
        const boxes = riesenBoxes(c, 10, 20);
        for (const [x, y, z, w, d, h] of boxes) {
          expect(x >= 10.5 - half - EPS && x + w <= 10.5 + half + EPS, `${size} ${f}`).toBe(true);
          expect(y >= 20.5 - half - EPS && y + d <= 20.5 + half + EPS, `${size} ${f}`).toBe(true);
          expect(z + h).toBeLessThanOrEqual(c.h + hutTop(size) + PLATE_UP);
        }
        // unter dem Hut ist Platz: was über dem Stiel liegt, beginnt erst an der Unterkante des Huts
        for (const [x, y, z, w, d] of hutBoxes(c, 10, 20))
          if (x < 10 || x + w > 11 || y < 20 || y + d > 21)
            expect(z, `${size} ${f}`).toBeGreaterThanOrEqual(c.h + base - 0.05 - EPS);
      }
    }
  });

  it('Hut in drei gestuften Lagen, unten die Lamellen; alles am Hut und der Stiel durchscheinend (`see`), nur die Knolle fest; Schatten werfen nur Stiel und Knolle', () => {
    const c = cellOf(1, 'blau');
    const hut = hutBoxes(c, 0, 0);
    expect(hut.every((b) => b[8] === 'see')).toBe(true);
    // der Hut ohne echten Schatten wie die Krone der Dattelpalme (Bildrate am Pilzbett), Stiel und Knolle mit
    expect([...hut, ...hutBoxes(cellOf(2, 'rot'), 0, 0)].every((b) => b[9]?.noShadow)).toBe(true);
    expect(stielBoxes(c, 0, 0).some((b) => b[9]?.noShadow)).toBe(false);
    const zs = new Set(hut.map((b) => +b[2].toFixed(3)));
    expect(zs.size).toBe(HUT_LAGEN.length + 1); // Lamellen und drei Lagen
    const stiel = stielBoxes(c, 0, 0);
    expect(stiel.filter((b) => b[8] !== 'see').every((b) => b[2] + b[5] <= c.h + 0.2 + EPS)).toBe(true);
    // die Lagen werden nach oben schmaler
    const widths = HUT_LAGEN.map((_, i) =>
      Math.max(...hut.filter((b) => +b[2].toFixed(3) === [...zs][i + 1]).map((b) => b[3])),
    );
    expect(widths[0]).toBeGreaterThan(widths[1]!);
    expect(widths[1]).toBeGreaterThan(widths[2]!);
  });

  it('Tupfen nur auf roten Hüten, jeder sichtbar: im Streifen, den die nächste Lage nicht deckt, nicht in einer abgeschnittenen Ecke', () => {
    const tupfen = PILZE_COLORS.riese.tupfen[0];
    for (const f of farben)
      expect(
        hutBoxes(cellOf(2, f), 0, 0).some((b) => b[6] === tupfen),
        f,
      ).toBe(f === 'rot');
    for (const [u, v, layer] of TUPFEN) {
      const r = 1 - HUT_LAGEN[layer].inset; // die eigene Lage (Anteil der halben Breite)
      const cut = HUT_LAGEN[layer].cut * r;
      const lo = Math.max(Math.abs(u), Math.abs(v)) - TUPF / 2;
      const hi = Math.max(Math.abs(u), Math.abs(v)) + TUPF / 2;
      expect(hi, `${u},${v}`).toBeLessThanOrEqual(r + EPS);
      const next = HUT_LAGEN[layer + 1];
      if (next) expect(lo, `${u},${v}`).toBeGreaterThanOrEqual(1 - next.inset - EPS);
      // nicht in der abgeschnittenen Ecke: dort liegen beide Lagen weiter außen als r − cut
      expect(Math.min(Math.abs(u), Math.abs(v)) + TUPF / 2, `${u},${v}`).toBeLessThanOrEqual(r - cut + EPS);
    }
  });

  it('Rot nur auf Hüten (Fliegenpilzrot nur auf roten), nie golden; kleine Pilze im Feld, flach, ein bis drei', () => {
    for (const f of farben)
      for (const size of sizes) {
        const c = cellOf(size, f);
        const all = [...riesenBoxes(c, 0, 0), ...kleinBoxes({ ...c, deco: 'pilzchen', note: 3, solid: false }, 0, 0)];
        for (const b of all) {
          for (const col of [b[6], b[7]]) expect(GOLDS.includes(col.toLowerCase()), col).toBe(false);
          if (f !== 'rot') expect([b[6], b[7]].includes(FLIEGENPILZROT)).toBe(false);
        }
      }
    for (const note of [1, 2, 3]) {
      const c: Cell = { ...cellOf(0, 'orange'), deco: 'pilzchen', solid: false, note };
      const boxes = kleinBoxes(c, 4, 7);
      expect(boxes.length).toBe(2 * note); // Stiel und Hut je Pilz
      for (const [x, y, z, w, d, h] of boxes) {
        expect(x >= 4 && x + w <= 5 && y >= 7 && y + d <= 8).toBe(true);
        expect(z + h).toBeLessThan(c.h + 0.35);
      }
    }
  });

  it('2D und 3D dieselben Quader: 2D der Stiel auf seinem Feld und der Hut als großes Ding, 3D beides am Feld des Stiels', () => {
    const w = worldOf(1, [PILZE_PACK]);
    const anchors = riesenAnchors(w);
    expect(anchors.length).toBe(riesen.length);
    const deco = { picked: {}, packs: {} } as never;
    for (const [x, y] of anchors) {
      const c = w.cell(x, y);
      const flat = [...pack.view!.decos.riesenpilz!(w, c, x, y, deco)!, ...RIESEN_WIDE.draw(w, x, y)!];
      const three = view3d.decos.riesenpilz!(w, c, x, y, deco)!;
      const sort = (l: readonly Box[]) => l.map((b) => JSON.stringify(b)).sort();
      expect(sort(flat)).toEqual(sort(three));
    }
    expect(pack.view!.wide).toBe(RIESEN_WIDE);
    expect(pack.view!.crowns).toBe(true);
    // Karte: der Stiel hell wie der Stiel des Weltenpilzes; kleine Pilze bleiben Moos
    const [x, y] = anchors[0]!;
    expect(mapColor(w.cell(x, y))).toBe(PILZE_COLORS.stem[1]);
  });
});

/** Ausgleich in der Höhe für die Tupfen obenauf */
const PLATE_UP = 0.031;

describe.each([1, 2, 309])('Pilzwald, Riesenpilze gebaut (Seed %i)', (seed) => {
  let w: World;
  beforeAll(() => {
    w = worldOf(seed, [PILZE_PACK]);
  });

  it('jeder Riesenpilz steht fest mit Größe und Hutfarbe, die kleinen Pilze liegen begehbar auf freiem Moos, nie auf der Wiese am Bett', () => {
    const anchors = riesenAnchors(w);
    expect(anchors.length).toBe(riesen.length);
    for (const [x, y] of anchors) {
      const c = w.cell(x, y);
      expect(c.solid).toBe(true);
      expect([0, 1, 2]).toContain(c.note);
      expect(Object.values(PILZE_COLORS.hut).map((h) => h.cap[0])).toContain(c.color);
    }
    const [bx, by] = w.homes.pilze.bed;
    let n = 0;
    for (let y = by - 90; y <= by + 90; y++)
      for (let x = bx - 90; x <= bx + 90; x++) {
        const c = w.cell(x, y);
        if (c.deco !== 'pilzchen') continue;
        n++;
        expect(c.solid || c.garden || c.ground !== 'moss' || w.realm(x, y) !== 'pilze', `${x},${y}`).toBe(false);
        expect([1, 2, 3]).toContain(c.note);
      }
    expect(n).toBeGreaterThan(kleine.length * 0.9);
    expect(n).toBeLessThanOrEqual(kleine.length);
  });

  it('die Hutfarbe übersteht den Bau: jeder Riesenpilz der Welt trägt die Farbe seiner Lage im Grundriss', () => {
    const place = placeOf(seed);
    for (const r of riesen) {
      const c = w.cell(...place.at(r.u, r.v));
      expect(c.deco, key(r.u, r.v)).toBe('riesenpilz');
      expect(hutOf(c), key(r.u, r.v)).toBe(hutAt([r.u, r.v], r.u, r.v));
      expect(hutOf(c), key(r.u, r.v)).toBe(r.riese!.hut);
    }
  });

  /** Felder unter dem Hut und gleich dahinter, auf denen man steht */
  const spotsOf = (x: number, y: number) => {
    const out: [number, number][] = [];
    for (let dy = -3; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const c = w.cell(x + dx, y + dy);
        if (!c.solid && c.ground !== 'water' && w.realm(x + dx, y + dy) === 'pilze') out.push([x + dx, y + dy]);
      }
    return out;
  };

  /** Anteil eines Körpers in 2D, den Festes deckt, das nach ihm gezeichnet wird; Laub darüber muss durchscheinen */
  function solidOver(flat: readonly (readonly [number, readonly Box[]])[], body: Seen, bad: string[], name: string) {
    const r = body.rect;
    let solid = 0;
    for (const [row, b] of flat.flatMap(([row, boxes]) => boxes.map((b) => [row, b] as const))) {
      const q = boxRect(b);
      if (row <= body.row || !overlap(q, r)) continue;
      if (b[8] === 'see') {
        if (!covers(q, row, [body])) bad.push(`${name}: Hut nicht durchscheinend über ${r.join(',')}`);
        continue;
      }
      solid +=
        Math.max(0, Math.min(q[2], r[2]) - Math.max(q[0], r[0])) *
        Math.max(0, Math.min(q[3], r[3]) - Math.max(q[1], r[1]));
    }
    return solid / ((r[2] - r[0]) * (r[3] - r[1]));
  }

  it('2D: unter und gleich hinter jedem Riesenpilz verdeckt Festes die Figur kaum, jeder Hut über ihr scheint durch', () => {
    const bad: string[] = [];
    let checked = 0;
    for (const [x, y] of riesenAnchors(w)) {
      const hat = RIESEN_WIDE.draw(w, x, y)!;
      const row = Math.max(...hat.map((b) => Math.ceil(b[1] + b[4] - 1e-6) - 1));
      const flat = [[y, stielBoxes(w.cell(x, y), x, y)] as const, [row, hat] as const];
      for (const [sx, sy] of spotsOf(x, y))
        for (const k of [1, 0.6]) {
          const part = solidOver(flat, bodySeen(sx, sy, w.cell(sx, sy).h, k), bad, `${x},${y}`);
          checked++;
          if (part > 0.25) bad.push(`${x},${y}: Figur bei ${sx},${sy} zu ${Math.round(100 * part)} % verdeckt`);
        }
    }
    expect(checked).toBeGreaterThan(1000);
    expect(bad.slice(0, 20)).toEqual([]);
  });

  /** Trifft der Strahl e → q den Quader b (3D: x, Höhe, z)? Dann der Anteil des Wegs, an dem er hineingeht */
  function hit(e: V3, q: V3, [bx, by, bz, wd, d, h]: Box): number | null {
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

  it('3D: die Kamera sieht durch jeden Hut und Stiel auf die Figur darunter und dahinter (Durchblick)', () => {
    const bad: string[] = [];
    let checked = 0;
    for (const [x, y] of riesenAnchors(w)) {
      const boxes = riesenBoxes(w.cell(x, y), x, y);
      for (const [sx, sy] of spotsOf(x, y))
        for (const k of [1, 1.8]) {
          const z = w.cell(sx, sy).h;
          const { eye } = camPose([sx + 0.5, z, sy + 0.5], CAM_REST, k, [0, 0]);
          const target: V3 = [sx + 0.5, z + 0.9, sy + 0.5];
          const pts = [0.25, 0.6, 1.0, 1.3].flatMap((up) =>
            [-0.2, 0, 0.2].map((side): V3 => [sx + 0.5 + side, z + up, sy + 0.5]),
          );
          const blocked = (p: V3) =>
            boxes.some((b) => {
              const t = hit(eye, p, b);
              if (t === null) return false;
              if (b[8] !== 'see') return true;
              const q = [0, 1, 2].map((i) => eye[i]! + (p[i]! - eye[i]!) * t) as unknown as V3;
              return seeCut(eye, target, q, SEE.near) < 0.5;
            });
          const shown = pts.filter((p) => !blocked(p)).length / pts.length;
          checked++;
          if (shown < 0.5) bad.push(`${x},${y}: Figur bei ${sx},${sy} k ${k}: ${Math.round(100 * shown)} % zu sehen`);
        }
    }
    expect(checked).toBeGreaterThan(1000);
    expect(bad.slice(0, 20)).toEqual([]);
  });

  it('3D: die Hülle der Hüte (`riesenCanopy`) deckt jeden Hut und Stiel, nicht den Platz darunter', () => {
    for (const [x, y] of riesenAnchors(w).slice(0, 12)) {
      const c = w.cell(x, y);
      for (const [bx, by, bz, wd, d, h, , , kind] of riesenBoxes(c, x, y)) {
        if (kind !== 'see') continue;
        expect(riesenCanopy(w, bx + wd / 2, by + d / 2, bz + h / 2), `${x},${y}`).toBe(true);
      }
      const { base, half } = riesenMass(c.note ?? 0);
      // unter dem Hut neben dem Stiel, in Höhe der Figur: frei; über dem Hut: frei
      expect(riesenCanopy(w, x + 0.5 + half * 0.8, y + 0.5, c.h + 1)).toBe(false);
      expect(riesenCanopy(w, x + 0.5, y + 0.5, c.h + base + 2)).toBe(false);
      // der 3D-Teil fragt dieselbe Hülle (im Stiel: ja)
      expect(view3d.canopy?.(w, x + 0.5, y + 0.5, c.h + 1)).toBe(true);
    }
  });
});
