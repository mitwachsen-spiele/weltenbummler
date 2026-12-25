// Weiche Dünen, heller Pfad und runder Felsen der Wüstenwelt (#217 Review B; Hub-Seite „Wüste im Review“, Vorschlag 3,
// Pflicht vor dem Freischalten): Die Dünen im Inneren sind ein glatter Hang in der Bauart des Rands statt Terrassen aus
// Blöcken (die Säulen nur bis zum Boden, darüber vier geneigte Viertel je Feld, die Mitte jedes Felds auf seiner Höhe,
// ohne Stufe von Feld zu Feld, auf dem Sand am Fuß auslaufend), die große Düne ein runder Hügel mit gegrabener Rinne,
// nichts deckt Weg, Gleis, Treppe oder Dinge zu, die Figur hinter einer Düne scheint durch; Sandspur und Ringweg ein
// heller Pfad mit Kamel-Hufen; der Sandsteinfelsen rund und geschichtet statt aus Kisten. Alles bleibt erreichbar.
// Bis Aufgabe 14 nur mit Schalter (`tryLive('sand')`).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PAL_SAND } from '../../../../lib/voxel/textures';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { SAND, SAND_COLORS as C } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import { SAND_TRAIL, flatColors } from '../../mitwachsen-ground-2d';
import { mapColor } from '../../mitwachsen-map';
import type { Box } from '../../mitwachsen-view';
import { kesselPlace, standHeight, type World } from '../../mitwachsen-world';
import { SAND_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import type { placeSand } from './mitwachsen-sand';
import { isDune, loose } from './mitwachsen-sand-duene';
import { swellAt, swellSurface, swellVertex } from './mitwachsen-sand-duene-hang';
import { DUENE, FLAT_TONE, SEE_ROWS, TONE_3D, duneTone, hidesBehind, swellBoxes } from './mitwachsen-sand-duene-look';
import { hangTone } from './mitwachsen-sand-berg-look';
import { sandBoxes, ROCK } from './mitwachsen-sand-look';
import { HUF, hufBox, hufDot, pfadOf } from './mitwachsen-sand-pfad';
import { slideCells, slideZ } from './mitwachsen-sand-rutsche';
import { BANK } from './mitwachsen-dattelbahn-place';
import { soft } from './mitwachsen-sand-spuren';
import { view } from './view-2d';
import { view3d } from './view-3d';

beforeAll(() => tryLive('sand'));
afterAll(() => tryLive('sand', false));

const key = (x: number, y: number) => `${x},${y}`;
/** Seeds: gerade hinter dem Gang (1), daneben (2, 7: quer gedreht), schmaler Steg (140) */
const SEEDS = [1, 2, 7, 140];
const sandWorld = (seed: number) => worldOf(seed, [SAND_PACK]);
const cellsOf = (seed: number) => (kesselPlace(seed, SAND_PACK) as ReturnType<typeof placeSand>).cells;
const AROUND = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;
const AT = { now: 0, reduced: false, picked: {}, packs: {} };

/** Felder der Wüste eines Seeds samt Welt */
function desert(seed: number) {
  const w = sandWorld(seed);
  const all = cellsOf(seed).filter(([x, y]) => w.realm(x, y) === 'sand');
  return { w, all };
}

/** Relative Helligkeit (wie WCAG) einer Farbe "#rrggbb" */
function lum(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

/** Helligkeit der Töne des Sands, auf dem man steht (`PAL_SAND`) */
const SAND_TONES = Object.values(PAL_SAND).flatMap((p) => p.map(([hex]) => lum(hex)));

/** Punkte des weichen Hangs, die das Feld (x, y) berührt (3 × 3 je halbes Feld), wo es sie gibt */
function pointsOf(w: World, x: number, y: number): number[] {
  const out: number[] = [];
  for (let Y = 2 * y; Y <= 2 * y + 2; Y++)
    for (let X = 2 * x; X <= 2 * x + 2; X++) {
      const v = swellVertex(w, X, Y);
      if (v !== undefined) out.push(v);
    }
  return out;
}

/** Ecken (x, y, z) der Fläche eines Viertels (Box mit glattem Stück) in Feldern und Blöcken */
function corners(b: Box): [number, number, number][] {
  const pts = b[10]!.pts;
  const out: [number, number, number][] = [];
  for (let i = 0; i < pts.length; i += 3) out.push([b[0] + pts[i]!, b[1] + pts[i + 1]!, b[2] + b[10]!.h + pts[i + 2]!]);
  return out;
}

/** Eine Platte der Treppe auf dem Hang des Felds (x, y): waagrecht, knapp über jedem Punkt darunter, unten im Hang */
function plateOnSlope(w: World, x: number, y: number, b: Box, at: string) {
  expect(b[10], 'waagrecht: ein Quader, kein geneigtes Stück').toBeUndefined();
  const s = swellSurface(w, x, y);
  const [top, low] = [b[2] + b[5], b[2]];
  // die Punkte der Viertel unter der Platte: jede Fläche eines Viertels liegt zwischen ihren Ecken
  const [u0, u1, v0, v1] = [b[0] - x, b[0] - x + b[3], b[1] - y, b[1] - y + b[4]];
  const inside = (k: number, a: number, z: number) => k / 2 >= Math.floor(a * 2) / 2 && k / 2 <= Math.ceil(z * 2) / 2;
  const under = s.filter((_, n) => inside(n % 3, u0, u1) && inside(Math.floor(n / 3), v0, v1));
  expect(under.length).toBeGreaterThanOrEqual(4);
  expect(top, `${at} über dem Hang`).toBeGreaterThan(Math.max(...under));
  expect(top - Math.max(...under), `${at} knapp darüber`).toBeLessThanOrEqual(0.05 + 1e-9);
  expect(low, `${at} reicht in den Hang`).toBeLessThan(Math.min(...under));
  for (const [pu, pv] of [
    [u0, v0],
    [u1, v0],
    [u0, v1],
    [u1, v1],
  ] as const)
    expect(top, `${at} Ecke ${pu},${pv}`).toBeGreaterThan(swellAt(w, x, y, pu, pv));
}

describe('Wüstenwelt, weiche Dünen (#217 Review B): wo der Hang liegt', () => {
  it('jede Düne liegt unter dem Hang (Säule bis zum Boden), freier Sand daneben in seiner Höhe, sonst nichts', () => {
    for (const seed of SEEDS) {
      const { w, all } = desert(seed);
      let [dunes, feet] = [0, 0];
      for (const [x, y] of all) {
        const c = w.cell(x, y);
        const nearDune = AROUND.some(
          ([dx, dy]) => w.realm(x + dx, y + dy) === 'sand' && isDune(w.cell(x + dx, y + dy)),
        );
        const [dune, free] = [isDune(c), loose(c)];
        if (dune) {
          expect(c.swell, `${seed}: ${key(x, y)}`).toBe(SAND.floor);
          dunes++;
        } else if (free && nearDune) {
          expect(c.swell, `${seed}: ${key(x, y)}`).toBe(c.h);
          feet++;
        } else expect(c.swell, `${seed}: ${key(x, y)} ${c.deco} ${c.ground}`).toBeUndefined();
      }
      expect(dunes, `${seed}`).toBeGreaterThan(150);
      expect(feet, `${seed}`).toBeGreaterThan(80);
    }
  });

  it('nichts unter dem Hang ist Weg, Gleis, Rinne, Wiese oder ein Ding (nur die Platten der Treppe liegen darauf)', () => {
    for (const seed of SEEDS) {
      const { w, all } = desert(seed);
      let stairs = 0;
      for (const [x, y] of all) {
        const c = w.cell(x, y);
        if (c.deco === 'duenenstufe') {
          expect(c.swell, key(x, y)).toBe(SAND.floor);
          stairs++;
        }
        if (c.swell === undefined) continue;
        expect(c.ground, key(x, y)).toBe('sand');
        expect(!c.ride && !c.garden && !c.solid && !c.trail, key(x, y)).toBe(true);
        expect(c.deco === null || c.deco === 'duenenstufe', `${key(x, y)} ${c.deco}`).toBe(true);
      }
      expect(stairs, `${seed}`).toBe(6);
    }
  });

  it('die Dattelbahn liegt überall eben im Sand: quer durch eine Düne ein Durchstich, kein Damm aus Blöcken', () => {
    for (const seed of SEEDS) {
      const { w, all } = desert(seed);
      const ride = all.filter(([x, y]) => w.cell(x, y).ride === 'dattelbahn');
      expect(ride.length, `${seed}`).toBeGreaterThan(100);
      for (const p of ride) expect(w.cell(...p).h, key(...p)).toBe(SAND.floor);
      // durch die singende Düne: Dünen liegen neben dem Gleis, ihr Hang fällt bis auf die Bohlen ab
      const cut = ride.filter(([x, y]) => AROUND.some(([dx, dy]) => isDune(w.cell(x + dx, y + dy))));
      expect(cut.length, `${seed}`).toBeGreaterThan(0);
      // gleich neben dem Gleis eine Böschung: die Düne höchstens eine Stufe hoch (kein Grat an den Bohlen)
      const banks = cut.flatMap(([x, y]) => AROUND.map(([dx, dy]) => w.cell(x + dx, y + dy)).filter(isDune));
      for (const c of banks) expect(c.h).toBeLessThanOrEqual(SAND.floor + BANK);
      for (const [x, y] of cut) for (const v of pointsOf(w, x, y)) expect(v, key(x, y)).toBe(SAND.floor);
    }
  });

  it('alles bleibt erreichbar: jede Düne und jedes Feld am Fuß vom Zeltbett aus', () => {
    for (const seed of SEEDS) {
      const { w, all } = desert(seed);
      const seen = new Set(reachable(w, ['sand'], w.homes.sand.wake[0]!, 60000).map(([x, y]) => key(x, y)));
      for (const [x, y] of all) if (w.cell(x, y).swell !== undefined) expect(seen.has(key(x, y)), key(x, y)).toBe(true);
    }
  });
});

describe('Wüstenwelt, weiche Dünen: gebaut (nach dem Gleis, `placeBahn` senkt Durchstich und Böschung)', () => {
  /** Seeds wie die übrigen Bau-Tests der Wüste (mitwachsen-sand.test.ts) */
  const BUILT = [...new Set([...seedsFor(seedRange(1, 20)), 140, 320, 628])];

  it.each(BUILT)(
    'Seed %i: zwischen Nachbarn im freien Sand und am Gleis höchstens eine Stufe, alles Erhöhte erreichbar',
    (seed) => {
      const { w, all } = desert(seed);
      const open = ['sand'] as const;
      const ground = (x: number, y: number) => {
        const c = w.cell(x, y);
        return w.realm(x, y) === 'sand' && (c.ride === 'dattelbahn' || loose(c)) ? standHeight(w, open, x, y) : null;
      };
      const bad: string[] = [];
      for (const [x, y] of all) {
        const h = ground(x, y);
        if (h === null) continue;
        for (const [dx, dy] of [
          [1, 0],
          [0, 1],
        ] as const) {
          const n = ground(x + dx, y + dy);
          if (n !== null && Math.abs(n - h) > 1) bad.push(`${key(x, y)} ${h} → ${key(x + dx, y + dy)} ${n}`);
        }
      }
      expect(bad, `Seed ${seed}: Stufen über einen Block`).toEqual([]);
      const seen = new Set(reachable(w, [...open], w.homes.sand.wake[0]!, 60000).map(([x, y]) => key(x, y)));
      const lost = all.filter(([x, y]) => {
        const h = standHeight(w, open, x, y);
        return h !== null && h > SAND.floor && !seen.has(key(x, y));
      });
      expect(
        lost.map(([x, y]) => key(x, y)),
        `Seed ${seed}: nicht erreichbar`,
      ).toEqual([]);
    },
  );
});

describe('Wüstenwelt, weiche Dünen: der Hang', () => {
  it('die Mitte jedes Felds liegt auf seiner Höhe (dort steht die Figur), nie ein Punkt unter dem Fuß der Säule', () => {
    for (const seed of SEEDS) {
      const { w, all } = desert(seed);
      for (const [x, y] of all) {
        const c = w.cell(x, y);
        if (c.swell === undefined) continue;
        const s = swellSurface(w, x, y);
        expect(s[4], key(x, y)).toBe(c.h);
        expect(Math.min(...s), key(x, y)).toBeGreaterThanOrEqual(c.swell);
      }
    }
  });

  it('keine Terrasse: zwischen zwei Punkten auf dem Hang höchstens ein halber Block je halbes Feld, keine Wand', () => {
    for (const seed of SEEDS) {
      const { w, all } = desert(seed);
      let steep = 0;
      for (const [x, y] of all) {
        const c = w.cell(x, y);
        if (c.swell === undefined) continue;
        const s = swellSurface(w, x, y);
        for (let j = 0; j < 3; j++)
          for (let i = 0; i < 2; i++) steep = Math.max(steep, Math.abs(s[j * 3 + i + 1]! - s[j * 3 + i]!));
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 3; i++) steep = Math.max(steep, Math.abs(s[(j + 1) * 3 + i]! - s[j * 3 + i]!));
        // jedes Viertel eine glatte Fläche ohne Seiten (Dicke 0): kein Quader, keine Stufe
        for (const b of swellBoxes(w, c, x, y, '3d')) expect(b[10]?.h, key(x, y)).toBe(0);
      }
      // nur neben der Rinne der Rutsche (in den Hügel gegraben) darf der Hang auf einem halben Feld steiler fallen
      expect(steep, `${seed}`).toBeLessThanOrEqual(1.5);
    }
  });

  it('ohne Fuge: Nachbarn teilen ihre Punkte, die Viertel zweier Felder treffen sich an der Kante genau', () => {
    const { w, all } = desert(1);
    for (const [x, y] of all) {
      const c = w.cell(x, y);
      if (c.swell === undefined || c.h === c.swell) continue;
      const e = w.cell(x + 1, y);
      if (e.swell === undefined) continue;
      const [a, b] = [swellSurface(w, x, y), swellSurface(w, x + 1, y)];
      expect([a[2], a[5], a[8]], key(x, y)).toEqual([b[0], b[3], b[6]]);
    }
  });

  it('auf dem Hang ohne Ding daneben: höchstens ein halber Block zwischen Nachbarpunkten (rund wie der Rand)', () => {
    const { w, all } = desert(1);
    const softAt = (X: number, Y: number) => {
      const xs = X % 2 ? [(X - 1) / 2] : [X / 2 - 1, X / 2];
      const ys = Y % 2 ? [(Y - 1) / 2] : [Y / 2 - 1, Y / 2];
      return ys.every((fy) => xs.every((fx) => w.cell(fx, fy).swell !== undefined));
    };
    let worst = 0;
    for (const [x, y] of all)
      for (const [X, Y] of [
        [2 * x, 2 * y],
        [2 * x + 1, 2 * y],
        [2 * x, 2 * y + 1],
      ] as const) {
        if (!softAt(X, Y) || !softAt(X + 1, Y) || !softAt(X, Y + 1)) continue;
        const v = swellVertex(w, X, Y)!;
        worst = Math.max(worst, Math.abs(swellVertex(w, X + 1, Y)! - v), Math.abs(swellVertex(w, X, Y + 1)! - v));
      }
    expect(worst).toBeLessThanOrEqual(0.5);
  });

  it('deckt nichts zu: Punkte an Weg, Gleis, Treppe und Dingen liegen höchstens auf deren Boden, an der Rinne auf ihrem Boden', () => {
    for (const seed of SEEDS) {
      const { w, all } = desert(seed);
      const rinne = new Map(slideCells(w).map(([x, y], i) => [key(x, y), slideZ(w, i)]));
      expect(rinne.size, `${seed}`).toBeGreaterThan(5);
      let byRinne = 0;
      for (const [x, y] of all) {
        const c = w.cell(x, y);
        if (c.swell !== undefined || w.realm(x, y) !== 'sand') continue;
        const top = c.ground === 'water' ? 0 : Math.max(c.h, rinne.get(key(x, y)) ?? c.h);
        const points = pointsOf(w, x, y);
        if (rinne.has(key(x, y))) byRinne += points.length;
        // nie über dem Boden daneben (am Wasser nie unter dem Sand: dort hält der Fuß der Säule den Hang)
        for (const v of points)
          expect(v, `${seed}: ${key(x, y)} ${c.deco ?? c.ground}`).toBeLessThanOrEqual(
            Math.max(top, SAND.floor) + 1e-9,
          );
      }
      expect(byRinne, `${seed}: die Rinne liegt im Hügel`).toBeGreaterThan(10);
    }
  });

  it('die große Düne ist ein runder Hügel: vom Gipfel fällt der Hang in alle Richtungen ohne Stufe bis auf den Sand', () => {
    const w = sandWorld(1);
    const place = kesselPlace(1, SAND_PACK) as ReturnType<typeof placeSand>;
    // ein Feld des Gipfels unter dem Hang (die Mitte der Ellipse trägt die Rinne der Rutsche)
    const big = SAND.dunes[0];
    const top: (readonly [number, number])[] = [];
    for (let v = big.at[1] - big.ry; v <= big.at[1] + big.ry; v++)
      for (let u = big.at[0] - big.rx; u <= big.at[0] + big.rx; u++) {
        const p = place.at(u, v);
        if (w.cell(...p).swell !== undefined && w.cell(...p).h === SAND.floor + 3) top.push(p);
      }
    expect(top.length).toBeGreaterThanOrEqual(6);
    const [cx, cy] = top[0]!;
    for (const [dx, dy] of AROUND.slice(0, 4)) {
      // längs eines Strahls vom Gipfel: die Mitten fallen in Stufen von höchstens eins, die Punkte dazwischen halbieren sie
      let [x, y, last] = [cx, cy, SAND.floor + 3];
      for (let n = 0; n < 12 && w.cell(x, y).swell !== undefined; n++) {
        const c = w.cell(x, y);
        if (c.deco) break;
        expect(last - c.h, `${x},${y}`).toBeLessThanOrEqual(1);
        last = c.h;
        x += dx;
        y += dy;
      }
    }
  });
});

describe('Wüstenwelt, weiche Dünen: Bild', () => {
  it('die Platten der Treppe auf der großen Düne sind waagrechte Stufen über dem Hang, keine sinkt ein, keine schwebt', () => {
    for (const seed of SEEDS) {
      const { w, all } = desert(seed);
      const stairs = all.filter(([x, y]) => w.cell(x, y).deco === 'duenenstufe');
      expect(stairs.length).toBe(6);
      for (const [x, y] of stairs)
        for (const v of [view, view3d]) {
          const plates = v.decos.duenenstufe!(w, w.cell(x, y), x, y, AT)!;
          expect(plates.length).toBe(2);
          for (const b of plates) plateOnSlope(w, x, y, b, `${seed}: ${key(x, y)}`);
        }
    }
  });

  it('die Stufen heben sich vom Sand der Düne ab: oben mindestens 3 : 1 gegen jeden Ton, kein Gold', () => {
    const contrast = (a: string, b: string) => {
      const [hi, lo] = [Math.max(lum(a), lum(b)), Math.min(lum(a), lum(b))];
      return (hi + 0.05) / (lo + 0.05);
    };
    const { w, all } = desert(1);
    const [x, y] = all.find(([x, y]) => w.cell(x, y).deco === 'duenenstufe')!;
    for (const b of view.decos.duenenstufe!(w, w.cell(x, y), x, y, AT)!) {
      for (const tone of C.duene) expect(contrast(b[7], tone), tone).toBeGreaterThanOrEqual(3);
      expect([b[6], b[7]]).not.toContain(ACTION_GOLD);
    }
  });

  it('2D und 3D zeichnen den Hang am Haken `swell` (2D mit Säule unter der Düne), ein Feld ohne `swell` nichts', () => {
    const { w, all } = desert(1);
    const dune = all.find(([x, y]) => isDune(w.cell(x, y)))!;
    const c = w.cell(...dune);
    const two = view.swell!(w, c, ...dune, AT)!;
    const three = view3d.swell!(w, c, ...dune, AT)!;
    expect(two.length).toBeGreaterThanOrEqual(4);
    expect(three.length).toBeGreaterThanOrEqual(1);
    expect(three.length).toBeLessThanOrEqual(4);
    // dieselbe Fläche über denselben Punkten (3D in weniger Stücken, `merged`), nur der Ton oben näher am ebenen
    const area = (bs: readonly Box[]) => bs.filter((b) => b[10]).reduce((a, b) => a + b[3] * b[4], 0);
    expect(area(three)).toBeCloseTo(area(two), 9);
    for (const b of three)
      for (const [px, py, pz] of corners(b)) expect(pz).toBeCloseTo(swellAt(w, ...dune, px - dune[0], py - dune[1]), 9);
    const flat = all.find(([x, y]) => w.cell(x, y).swell === undefined)!;
    expect(swellBoxes(w, w.cell(...flat), ...flat)).toEqual([]);
  });

  it('3D legt den Hang in weniger Stücken (Bildrate): gleiche Fläche und dieselben Punkte wie die Viertel in 2D', () => {
    let [pieces, quarters] = [0, 0];
    for (const seed of SEEDS) {
      const { w, all } = desert(seed);
      for (const [x, y] of all) {
        const c = w.cell(x, y);
        if (c.swell === undefined) continue;
        const two = swellBoxes(w, c, x, y, '2d').filter((b) => b[10]);
        const three = swellBoxes(w, c, x, y, '3d');
        quarters += two.length;
        pieces += three.length;
        const area = (bs: readonly Box[]) => bs.reduce((a, b) => a + b[3] * b[4], 0);
        expect(area(three), key(x, y)).toBeCloseTo(area(two), 9);
        for (const b of three) {
          expect(b[10]?.h, key(x, y)).toBe(0);
          for (const [px, py, pz] of corners(b)) expect(pz, key(x, y)).toBeCloseTo(swellAt(w, x, y, px - x, py - y), 9);
        }
      }
    }
    // gemessen mit Seed 1, 2, 7, 140: gut ein Drittel weniger Stücke
    expect(pieces / quarters).toBeLessThan(0.75);
  });

  it('am Fuß nur die Viertel, die steigen; eben zeichnet der Kern den Sand', () => {
    const { w, all } = desert(1);
    let some = 0;
    for (const [x, y] of all) {
      const c = w.cell(x, y);
      if (c.swell === undefined || c.swell !== c.h) continue;
      for (const b of swellBoxes(w, c, x, y, '3d')) {
        expect(Math.max(...corners(b).map((p) => p[2])), key(x, y)).toBeGreaterThan(c.h);
        some++;
      }
    }
    expect(some).toBeGreaterThan(100);
  });

  it('Töne aus dem Sand: eben der Ton des Sands, nach der Neigung zur Sonne heller oder dunkler, kein Gold', () => {
    expect(C.duene.length).toBe(C.bergHang.length);
    expect(C.duene[hangTone(1, 1, 1, 1, 3.5)]).toBe(C.duene[FLAT_TONE]);
    for (const view of ['2d', '3d'] as const) expect(duneTone(2, 2, 2, 2, view)).toBe(FLAT_TONE);
    // ein Hang im Schatten (nach Osten und hinten fallend): in 3D halb so weit vom ebenen Ton wie in 2D
    const [shade2, shade3] = [duneTone(2, 1, 0.5, 1.5, '2d'), duneTone(2, 1, 0.5, 1.5, '3d')];
    expect(shade2).toBeLessThan(FLAT_TONE);
    expect(shade3).toBe(Math.round(FLAT_TONE + (shade2 - FLAT_TONE) * TONE_3D));
    // der ebene Ton liegt zwischen den Tönen des Sands, auf dem man steht (`PAL_SAND`)
    const sand = SAND_TONES;
    expect(lum(C.duene[3])).toBeGreaterThanOrEqual(Math.min(...sand));
    expect(lum(C.duene[3])).toBeLessThanOrEqual(Math.max(...sand));
    for (let i = 1; i < C.duene.length; i++) expect(lum(C.duene[i]!)).toBeGreaterThan(lum(C.duene[i - 1]!));
    for (const hex of [...C.duene, ...C.rock, ...C.rockBand, SAND_TRAIL.top, SAND_TRAIL.side, SAND_TRAIL.huf])
      for (const g of [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light])
        expect(hex.toLowerCase()).not.toBe(g.toLowerCase());
  });

  it('die Figur hinter einer Düne scheint durch: der Hang vor einem tieferen Feld, auf dem man steht, ist durchscheinend', () => {
    const { w, all } = desert(1);
    let see = 0;
    for (const [x, y] of all) {
      const c = w.cell(x, y);
      if (c.swell === undefined) continue;
      const top = Math.max(...swellSurface(w, x, y));
      const boxes = swellBoxes(w, c, x, y, '3d');
      const want = hidesBehind(w, x, y, top);
      for (const b of boxes) expect(b[8], key(x, y)).toBe(want ? 'see' : undefined);
      // vor einem Feld `s` Reihen nördlich (bis `SEE_ROWS`), mindestens `s` Blöcke tiefer: immer durchscheinend
      for (let s = 1; s <= SEE_ROWS; s++) {
        const n = w.cell(x, y - s);
        if (!n.solid && !n.gate && n.ground !== 'water' && n.h <= top - s) expect(want, key(x, y)).toBe(true);
      }
      // ohne Schattenwurf (flach; in 3D spart das Bildrate)
      for (const b of boxes) expect(b[9]).toEqual(DUENE);
      if (want) see++;
    }
    expect(see).toBeGreaterThan(20);
  });

  it('keine Fußspuren auf dem weichen Hang (ein flacher Abdruck läge halb im Hang)', () => {
    const { w, all } = desert(1);
    for (const [x, y] of all) {
      const c = w.cell(x, y);
      if (c.swell !== undefined) expect(soft(c), key(x, y)).toBe(false);
    }
  });
});

describe('Wüstenwelt, heller Pfad (#217 Review B)', () => {
  it('Sandspur und Ringweg sind ein zusammenhängender heller Pfad: jedes Feld Weg der Wüste ist `trail`', () => {
    for (const seed of SEEDS) {
      const { w, all } = desert(seed);
      const paths = all.filter(([x, y]) => w.cell(x, y).ground === 'path');
      expect(paths.length, `${seed}`).toBeGreaterThan(300);
      for (const p of paths) expect(w.cell(...p).trail, key(...p)).toBe(true);
    }
  });

  it('heller als der Sand ringsum, in 2D, 3D und auf der Karte gleich, auf gut jedem dritten Feld ein Kamel-Huf', () => {
    const { w, all } = desert(1);
    const path = all.find(([x, y]) => w.cell(x, y).ground === 'path')!;
    const c = w.cell(...path);
    expect(flatColors(c)).toEqual([SAND_TRAIL.side, SAND_TRAIL.top]);
    expect(mapColor(c)).toBe(SAND_TRAIL.top);
    expect(view3d.ground(c, [], ...path)?.top).toBe(SAND_TRAIL.top);
    const sand = SAND_TONES;
    expect(lum(SAND_TRAIL.top)).toBeGreaterThan(Math.max(...sand));
    // der Huf: dunkler als der Pfad, aber hell (warmer Sand, kein Loch)
    expect(lum(SAND_TRAIL.huf)).toBeLessThan(lum(SAND_TRAIL.top));
    expect(lum(SAND_TRAIL.huf)).toBeGreaterThan(Math.min(...sand) * 0.8);
    // der dunkle Saum der Sandberge am Weg (`bergPfad`) hebt sich vom hellen Pfad erst recht ab (3 : 1)
    const ratio = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
    for (const t of C.bergPfad) expect(ratio(t, SAND_TRAIL.top)).toBeGreaterThanOrEqual(3);
    const paths = all.filter(([x, y]) => w.cell(x, y).ground === 'path');
    const hoofs = paths.filter(([x, y]) => hufDot(x, y));
    expect(hoofs.length / paths.length).toBeGreaterThan(0.25);
    expect(hoofs.length / paths.length).toBeLessThan(0.42);
    for (const [x, y] of hoofs) {
      const b = hufBox(w.cell(x, y), x, y)!;
      expect(b[0] >= x && b[0] + HUF.w <= x + 1 && b[1] >= y && b[1] + HUF.d <= y + 1).toBe(true);
      expect(view.ground(w.cell(x, y), x, y, false)).toEqual(b);
      expect(pfadOf(x, y).inlay?.color).toBe(SAND_TRAIL.huf);
    }
  });
});

describe('Wüstenwelt, Sandsteinfelsen rund und geschichtet (#217 Review B)', () => {
  it('keine Kisten: je Feld zwei oder drei runde Schichten aus Quadern über Kreuz, jede schmaler, Seiten im Wechsel; zu Nachbarn verbunden', () => {
    const { w, all } = desert(1);
    const rocks = all.filter(([x, y]) => w.cell(x, y).deco === 'sandfels');
    expect(rocks.length).toBe(SAND.rocks.length);
    let [tall, bridged] = [0, 0];
    for (const [x, y] of rocks) {
      const boxes = sandBoxes(w, w.cell(x, y), x, y, '3d')!;
      const zs = [...new Set(boxes.map((b) => b[2]))].sort((a, b) => a - b);
      expect(zs.length === 2 || zs.length === 3, key(x, y)).toBe(true);
      if (zs.length === 3) tall++;
      zs.forEach((z, k) => {
        const layer = boxes.filter((b) => b[2] === z);
        // drei Quader über Kreuz, rund (Ecken auf einem Kreis), dazu je Nachbar im Felsen ein Steg bis an die Kante
        const round = layer.slice(0, 3);
        for (const b of round) expect(Math.hypot(b[3], b[4]) / 2).toBeCloseTo(ROCK.r - k * ROCK.narrow, 5);
        for (const b of layer) expect(Math.min(b[3], b[4]), key(x, y)).toBeLessThan(0.95); // kein Block übers Feld
        for (const b of layer.slice(3)) {
          const edge = [b[0] === x, b[0] + b[3] === x + 1, b[1] === y, b[1] + b[4] === y + 1];
          expect(edge.some(Boolean), key(x, y)).toBe(true);
          bridged++;
        }
        expect(layer.every((b) => b[6] === (k % 2 ? C.rockBand : C.rock)[0])).toBe(true);
      });
      // alles im eigenen Feld
      for (const b of boxes) expect(b[0] >= x - 1e-9 && b[0] + b[3] <= x + 1 + 1e-9).toBe(true);
      for (const b of boxes) expect(b[1] >= y - 1e-9 && b[1] + b[4] <= y + 1 + 1e-9).toBe(true);
    }
    expect(tall).toBeGreaterThan(0); // wo der Felsen dicht ist, höher
    expect(bridged).toBeGreaterThan(4); // ein Stück, nicht fünf Säulen
  });
});

/** Die Welt ist ohne Schalter gebaut, wenn sie keine Wüste hat: keine weichen Dünen außerhalb der Wüste */
describe('Wüstenwelt, weiche Dünen: nur in der Wüste', () => {
  it('kein Feld außerhalb der Wüste hat `swell`', () => {
    const w: World = sandWorld(1);
    const all = cellsOf(1);
    const xs = all.map(([x]) => x);
    const ys = all.map(([, y]) => y);
    for (let y = Math.min(...ys) - 30; y <= Math.max(...ys) + 30; y += 2)
      for (let x = Math.min(...xs) - 30; x <= Math.max(...xs) + 30; x += 2)
        if (w.realm(x, y) !== 'sand') expect(w.cell(x, y).swell, key(x, y)).toBeUndefined();
  });
});
