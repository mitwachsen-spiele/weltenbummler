import { describe, expect, it } from 'vitest';
import { GRASS_SIDE, GRASS_TOP, PAL_GRASS } from '../voxel/textures';
import {
  DIRS,
  LEVEL_H,
  TILE_D,
  TILE_W,
  box,
  cellAt,
  drawModel,
  eyes,
  frontBlock,
  projection,
  ribbon,
  ribbonFringe,
  type FaceRect,
  type Fine,
  type FinePainter,
  type HaloAt,
  type Part,
  paintWith,
  painterOf,
} from './front';
import { rectSheets, type Ribbon } from './ribbon';

/** Kontext, der mitschreibt, was gezeichnet wird: Füllungen und Striche samt Farbe */
function recorder() {
  const log: string[] = [];
  const ctx = {
    fillStyle: '' as unknown,
    strokeStyle: '' as unknown,
    lineWidth: 1,
    globalAlpha: 1,
    fillRect(x: number, y: number, w: number, h: number) {
      log.push(`fill ${String(ctx.fillStyle)} ${[x, y, w, h].map((v) => +v.toFixed(2)).join(',')}`);
    },
    strokeRect(x: number, y: number, w: number, h: number) {
      log.push(
        `stroke ${String(ctx.strokeStyle)} ${ctx.lineWidth} ${[x, y, w, h].map((v) => +v.toFixed(2)).join(',')}`,
      );
    },
    setTransform() {},
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, log };
}

/** Maler, der mitschreibt, welche Flächen und Leuchten er bekommt */
function painter(withHalo = true) {
  const faces: [FaceRect, Fine | undefined][] = [];
  const halos: HaloAt[] = [];
  const p: FinePainter = { face: (_ctx, f, fine) => faces.push([f, fine]) };
  if (withHalo) p.halo = (at) => halos.push(at);
  return { p, faces, halos };
}

describe('Ansicht von vorn', () => {
  it('bildet den Kamerapunkt auf den Ursprung ab und rückt je Feld um eine Kachel weiter', () => {
    const p = projection(5, 7, 100, 200);
    expect(p(5, 7, 0)).toEqual([100, 200]);
    expect(p(6, 7, 0)).toEqual([100 + TILE_W, 200]);
    expect(p(5, 8, 0)).toEqual([100, 200 + TILE_D]);
    expect(p(5, 7, 1)).toEqual([100, 200 - LEVEL_H]); // eine Ebene höher liegt weiter oben
    expect(projection(0, 0, 0, 0, 2)(1, 1, 0)).toEqual([2 * TILE_W, 2 * TILE_D]);
  });

  it('findet unter einem Bildschirmpunkt das Feld wieder, auch gezoomt und auf Höhe', () => {
    for (const scale of [1, 0.75, 1.5])
      for (const z of [0, 1, 2])
        for (const [x, y] of [
          [0, 0],
          [3, -2],
          [-4, 5],
        ] as const) {
          const [sx, sy] = projection(1, 2, 320, 240, scale)(x + 0.5, y + 0.5, z);
          expect(cellAt(sx, sy, z, 1, 2, 320, 240, scale)).toEqual([x, y]);
        }
  });

  it('kennt vier Blickrichtungen mit je einem Schritt', () => {
    for (const [dx, dy] of Object.values(DIRS)) expect(Math.abs(dx) + Math.abs(dy)).toBe(1);
  });

  it('setzt Augen spiegelgleich auf alle drei sichtbaren Seiten, mit Glanzpunkt', () => {
    const parts = eyes(0.5, 0.3, 1, 0.1, 0.12, 0.08);
    expect(parts).toHaveLength(8);
    expect(parts.filter((p) => p[6] === '#ffffff')).toHaveLength(4);
    expect(new Set(parts.map((p) => p[8]))).toEqual(new Set(['f', 'r', 'l']));
  });
});

describe('Quader von vorn: flach und fein', () => {
  const P = projection(0, 0, 0, 0);

  it('zeichnet ohne Maler wie immer: Oberseite mit 5 % Weiß, Vorderseite mit 18 % Schwarz', () => {
    const { ctx, log } = recorder();
    box(ctx, P, 0, 0, 0, 1, 1, 1, '#808080', '#a0a0a0');
    expect(log).toEqual([
      `fill #a0a0a0 0,${-LEVEL_H},${TILE_W},${TILE_D}`,
      `fill rgba(255,255,255,.05) 0,${-LEVEL_H},${TILE_W},${TILE_D}`,
      `fill #808080 0,${TILE_D - LEVEL_H},${TILE_W},${LEVEL_H}`,
      `fill rgba(0,0,0,.18) 0,${TILE_D - LEVEL_H},${TILE_W},${LEVEL_H}`,
    ]);
  });

  it('gibt mit Maler jede Fläche samt ihrer Größe in Feldern weiter und zieht die helle Oberkante', () => {
    const { ctx, log } = recorder();
    const { p, faces, halos } = painter();
    const fine: Fine = { skin: 'holz' };
    box(ctx, P, 0, 0, 0, 0.5, 0.25, 0.75, '#808080', null, fine, p);
    expect(faces.map(([f, k]) => [f.side, f.lu, f.lv, k])).toEqual([
      [false, 0.5, 0.25, fine],
      [true, 0.5, 0.75, fine],
    ]);
    const [top, side] = faces.map(([f]) => f);
    expect(top!.w).toBeCloseTo(0.5 * TILE_W);
    expect(top!.h).toBeCloseTo(0.25 * TILE_D);
    expect(side!.y).toBeCloseTo(top!.y + top!.h); // Vorderseite schließt unten an
    expect(side!.h).toBeCloseTo(0.75 * LEVEL_H);
    expect(log.filter((l) => l.startsWith('fill rgba'))).toEqual([]); // keine flache Schattierung mehr
    expect(log.filter((l) => l.startsWith('stroke'))).toEqual([
      `stroke rgba(255,255,255,0.38) 0.9 0,${-0.75 * LEVEL_H},${0.5 * TILE_W},${0.25 * TILE_D}`,
    ]);
    expect(halos).toEqual([]); // leuchtet nicht
  });

  it('lässt die Oberkante an kleinen Teilen weg und passt ihre Breite dem Maßstab an', () => {
    const { ctx, log } = recorder();
    box(ctx, P, 0, 0, 0, 0.1, 0.1, 0.1, '#000000', null, undefined, painter().p);
    expect(log.some((l) => l.startsWith('stroke'))).toBe(false);
    const big = recorder();
    box(big.ctx, projection(0, 0, 0, 0, 2), 0, 0, 0, 1, 1, 1, '#000000', null, undefined, painter().p);
    expect(big.log.find((l) => l.startsWith('stroke'))).toContain(' 1.8 ');
  });

  it('misst die Breite der Oberkante am Quader, nicht am Ursprung (Perspektive über 3D)', () => {
    // Perspektive: je weiter vom Auge (y), desto kleiner; der Ursprung liegt fast im Auge und wäre riesig
    const eye = -0.02;
    const persp: typeof P = (x, y, z) => {
      const k = 1 / (y - eye);
      return [x * TILE_W * k, (y * TILE_D - z * LEVEL_H) * k];
    };
    const { ctx, log } = recorder();
    box(ctx, persp, 3, 4, 0, 0.5, 0.5, 0.5, '#000000', null, undefined, painter().p);
    const local = (1 / (4 - eye)) * 1; // ein Feld am Quader in Kacheln
    const width = +log.find((l) => l.startsWith('stroke'))!.split(' ')[2]!;
    expect(width).toBeCloseTo(Math.max(0.6, 0.9 * local));
    expect(width).toBeLessThan(1);
  });

  it('meldet kompakte leuchtende Teile mit Mitte und Größe, lange Streifen nicht', () => {
    const { ctx, log } = recorder();
    const { p, halos } = painter();
    box(ctx, P, 1, 1, 0, 0.2, 0.2, 0.4, '#ffe08a', null, { halo: true }, p);
    expect(halos).toHaveLength(1);
    const { x, y, z, size, color } = halos[0]!;
    expect([x, y, z]).toEqual([1.1, 1.1, 0.2]); // Mitte in der Welt, die Ansicht projiziert selbst
    expect(size).toBeCloseTo(0.4);
    expect(color).toBe('#ffe08a');
    expect(log.find((l) => l.startsWith('stroke'))).toContain('rgba(255,255,255,0.6)'); // hellere Kante
    box(ctx, P, 0, 0, 0, 2, 0.2, 0.2, '#ffe08a', null, { halo: true }, p);
    expect(halos).toHaveLength(1);
    // ohne Leuchten-Haken kein Fehler
    box(ctx, P, 0, 0, 0, 0.2, 0.2, 0.2, '#ffe08a', null, { halo: true }, painter(false).p);
  });

  it('reicht die Feinheit der Teile eines Modells weiter, Umrisse (mono) bleiben scharf', () => {
    const fur: Fine = { skin: 'fell' };
    const parts: Part[] = [
      [-0.2, -0.2, 0, 0.4, 0.4, 0.4, '#c08a55', null, undefined, fur],
      [0.2, -0.1, 0.2, 0.1, 0.2, 0.1, '#2e2b33'],
    ];
    const a = painter();
    drawModel(recorder().ctx, P, parts, 0, 0, 0, 's', 1, undefined, a.p);
    expect(a.faces.map(([, k]) => k)).toEqual([fur, fur, undefined, undefined]);
    const b = painter();
    const flat = recorder();
    drawModel(flat.ctx, P, parts, 0, 0, 0, 's', 1, '#000000', b.p);
    expect(b.faces).toEqual([]);
    expect(flat.log.filter((l) => l.includes('rgba(0,0,0,.18)'))).toHaveLength(2);
  });

  it('malt mit dem Maler des Kontexts, bis er weggenommen wird; null bleibt flach', () => {
    const { ctx, log } = recorder();
    const a = painter();
    paintWith(ctx, a.p);
    expect(painterOf(ctx)).toBe(a.p);
    box(ctx, P, 0, 0, 0, 0.5, 0.5, 0.5, '#808080');
    expect(a.faces).toHaveLength(2);
    box(ctx, P, 0, 0, 0, 0.5, 0.5, 0.5, '#808080', null, undefined, null); // Gelände: flach trotz Maler
    expect(a.faces).toHaveLength(2);
    expect(log.filter((l) => l.includes('rgba(0,0,0,.18)'))).toHaveLength(1);
    drawModel(ctx, P, [[0, 0, 0, 0.3, 0.3, 0.3, '#808080']], 0, 0, 0, 's', 1, '#000000'); // Umriss bleibt scharf
    expect(a.faces).toHaveLength(2);
    paintWith(ctx, null);
    expect(painterOf(ctx)).toBeUndefined();
    box(ctx, P, 0, 0, 0, 0.5, 0.5, 0.5, '#808080');
    expect(a.faces).toHaveLength(2);
  });
});

describe('Blöcke des Geländes', () => {
  it('bleiben 8 × 8 mit feiner Körnung: Bild aus Oberseite und Vorderseite', () => {
    const fills: number[] = [];
    const ctx = {
      fillStyle: '',
      globalAlpha: 1,
      setTransform() {},
      fillRect() {
        fills.push(1);
      },
    };
    const doc = globalThis as { document?: unknown };
    const before = doc.document;
    doc.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
    try {
      const c = frontBlock(GRASS_TOP, GRASS_SIDE, PAL_GRASS);
      expect([c.width, c.height]).toEqual([TILE_W * 2, (TILE_D + LEVEL_H) * 2]);
      // je Fläche 64 Texel (mit Farbschichten), 256 Unterpixel Körnung und eine Schattierung
      expect(fills.length).toBeGreaterThanOrEqual(2 * (64 + 256 + 1));
    } finally {
      doc.document = before;
    }
  });
});

/** Kontext, der Pfade mitschreibt: je `fill` und `stroke` die Teilpfade (Punkte) samt Farbe, Strichbreite, Deckkraft */
function pathRecorder() {
  const ops: { op: 'fill' | 'stroke'; style: string; width: number; alpha: number; paths: [number, number][][] }[] = [];
  let paths: [number, number][][] = [];
  const ctx = {
    fillStyle: '' as unknown,
    strokeStyle: '' as unknown,
    lineWidth: 1,
    lineJoin: 'miter',
    globalAlpha: 1,
    beginPath() {
      paths = [];
    },
    moveTo(x: number, y: number) {
      paths.push([[x, y]]);
    },
    lineTo(x: number, y: number) {
      paths.at(-1)!.push([x, y]);
    },
    closePath() {},
    fill() {
      ops.push({ op: 'fill', style: String(ctx.fillStyle), width: ctx.lineWidth, alpha: ctx.globalAlpha, paths });
    },
    stroke() {
      ops.push({ op: 'stroke', style: String(ctx.strokeStyle), width: ctx.lineWidth, alpha: ctx.globalAlpha, paths });
    },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, ops };
}

/** Band längs x von 0 bis 1, quer von 0,4 (links, hinten) bis 0,6 (rechts, vorn), flach auf Höhe 0, Dicke 0,05 */
const EAST: Ribbon = { pts: [0, 0.4, 0, 0, 0.6, 0, 1, 0.4, 0, 1, 0.6, 0], h: 0.05 };
const round = (pts: readonly [number, number][]) => pts.map(([x, y]) => `${+x.toFixed(3)},${+y.toFixed(3)}`).sort();

describe('glatte Bänder von vorn (#188 F2)', () => {
  const P = projection(0, 0, 0, 0);

  it('füllt die Oberseite als ein Vieleck in der Dicke über den Ecken, davor die Seite zur Kamera', () => {
    const { ctx, ops } = pathRecorder();
    ribbon(ctx, P, 2, 3, 1, EAST, '#111111', '#eeeeee', undefined, null);
    const top = ops.find((o) => o.op === 'fill' && o.style === '#eeeeee')!;
    expect(top.paths).toHaveLength(1);
    const at = (x: number, y: number) => P(2 + x, 3 + y, 1 + EAST.h);
    expect(round(top.paths[0]!)).toEqual(round([at(0, 0.4), at(1, 0.4), at(1, 0.6), at(0, 0.6)]));
    // die Seite vorn (rechts, y = 0,6) in der Farbe der Seiten, dann dunkler; die hintere nie
    const side = ops.find((o) => o.op === 'fill' && o.style === '#111111')!;
    expect(ops.indexOf(side)).toBeLessThan(ops.indexOf(top));
    expect(side.paths).toHaveLength(1);
    const foot = (x: number, up: number) => P(2 + x, 3.6, 1 + up);
    expect(round(side.paths[0]!)).toEqual(round([foot(0, 0), foot(1, 0), foot(1, EAST.h), foot(0, EAST.h)]));
    expect(ops[ops.indexOf(side) + 1]).toMatchObject({ op: 'fill', style: 'rgba(0,0,0,.18)' });
    // der Strich in der Farbe der Oberseite deckt die Fugen
    expect(ops.find((o) => o.op === 'stroke')).toMatchObject({ style: '#eeeeee', width: 0.75 });
  });

  it('mit ebenem Boden (`base`, der Keil unter einer Rutsche, #352 F4): die Seite vorn reicht von ihm bis zur schrägen Oberseite', () => {
    // oben von 0,8 auf 0,3 fallend, unten eben auf 0
    const keil: Ribbon = { pts: [0, 0.4, 0.8, 0, 0.6, 0.8, 1, 0.4, 0.3, 1, 0.6, 0.3], h: 0, base: 0 };
    const { ctx, ops } = pathRecorder();
    ribbon(ctx, P, 2, 3, 1, keil, '#111111', '#eeeeee', undefined, null);
    const side = ops.find((o) => o.op === 'fill' && o.style === '#111111')!;
    expect(side.paths).toHaveLength(1);
    const at = (x: number, z: number) => P(2 + x, 3.6, 1 + z);
    expect(round(side.paths[0]!)).toEqual(round([at(0, 0), at(1, 0), at(1, 0.3), at(0, 0.8)]));
  });

  it('zeigt die lange Kante vorn einer Schwelle auf einem Gleis von Nord nach Süd (echte Enden, `caps`)', () => {
    // Schwelle quer zu einem Gleis längs y: halb 0,06 längs, halb 0,4 quer; ihre lange Kante vorn liegt bei y + 0,06
    const [piece] = rectSheets({ x: 0, y: 0, yaw: Math.PI / 2, along: 0.06, across: 0.4 }, 0, 0, [[0, 0]], {});
    const band: Ribbon = { pts: piece!.sheet.pts, h: 0.04, ...(piece!.sheet.caps && { caps: piece!.sheet.caps }) };
    expect(band.caps).toEqual([true, true]);
    const sides = (r: Ribbon) => {
      const { ctx, ops } = pathRecorder();
      ribbon(ctx, P, 0, 0, 0, r, '#222222', '#dddddd', undefined, null);
      return ops.filter((o) => o.op === 'fill' && o.style === '#222222').flatMap((o) => o.paths);
    };
    const front = sides(band);
    expect(front).toHaveLength(1);
    const yFront = P(0, 0.06 + 0.5, 0)[1]; // Ecken relativ zur linken oberen Ecke des Felds
    expect(front[0]!.filter(([, y]) => Math.abs(y - yFront) < 1e-6)).toHaveLength(2);
    // die Kante quer zum Gleis ist breit wie die Schwelle (0,8 Felder)
    const xs = front[0]!.map(([x]) => x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(0.8 * TILE_W, 6);
    // ohne echte Enden (ein Stück mitten im Band) bleibt diese Kante weg
    expect(sides({ pts: band.pts, h: band.h })).toHaveLength(0);
  });

  it('legt das Muster eines Bands über Seite und Oberseite, wenn ein Maler malt (wie 3D); flach ohne Maler oder Muster', () => {
    const run = (fine: Fine | undefined, pen: FinePainter | null | undefined, ctxPen?: FinePainter) => {
      const { ctx, ops } = pathRecorder();
      if (ctxPen) paintWith(ctx, ctxPen);
      const covers: [Fine | undefined, number][] = [];
      if (pen) pen.cover = (_c, _P, f) => covers.push([f, ops.length]);
      if (ctxPen) ctxPen.cover = (_c, _P, f) => covers.push([f, ops.length]);
      ribbon(ctx, P, 0, 0, 0, EAST, '#333333', '#cccccc', fine, pen);
      paintWith(ctx, null);
      return { covers, ops };
    };
    const metal: Fine = { skin: 'metall' };
    const { covers, ops } = run(metal, { face: () => {} });
    expect(covers.map(([f]) => f)).toEqual([metal, metal]);
    // je direkt nach der Farbe der Seite und der Oberseite
    expect(ops[covers[0]![1] - 1]).toMatchObject({ op: 'fill', style: '#333333' });
    expect(ops[covers[1]![1] - 1]).toMatchObject({ op: 'stroke', style: '#cccccc' });
    // ohne Angabe malt der Maler des Kontexts (wie `box`)
    expect(run(metal, undefined, { face: () => {} }).covers).toHaveLength(2);
    // flach: ausdrücklich ohne Maler, ohne Muster
    expect(run(metal, null, { face: () => {} }).covers).toHaveLength(0);
    expect(run({ halo: true }, { face: () => {} }).covers).toHaveLength(0);
  });

  it('zieht den Saum einer Kufenspur als halb durchsichtigen Strich um den Umriss, so breit wie der Saum', () => {
    const { ctx, ops } = pathRecorder();
    ribbonFringe(ctx, projection(0, 0, 0, 0, 2), 0, 0, 0, EAST, '#abcdef', 0.4, 0.02);
    const stroke = ops.find((o) => o.op === 'stroke')!;
    expect(stroke).toMatchObject({ style: '#abcdef', alpha: 0.4 });
    expect(stroke.width).toBeCloseTo(2 * 0.02 * TILE_W * 2, 9);
    expect(stroke.paths[0]).toHaveLength(4);
    expect(ops.find((o) => o.op === 'fill')).toMatchObject({ style: '#abcdef', alpha: 0.4 });
    expect((ctx as unknown as { globalAlpha: number }).globalAlpha).toBe(1);
  });

  it('dreht das Band eines Modells mit ihm (vorn, rechts, unten) und skaliert es mit', () => {
    const band: Ribbon = { pts: [0, 0, 0, 0, 0.2, 0, 0.5, 0, 0, 0.5, 0.2, 0], h: 0.1 };
    const part: Part = [0.1, -0.1, 0, 0.5, 0.2, 0.1, '#444444', '#bbbbbb', undefined, undefined, band];
    for (const dir of ['e', 's', 'w', 'n'] as const) {
      const { ctx, ops } = pathRecorder();
      // Bild = (x, y) der Welt: so zeigt das Vieleck der Oberseite die gedrehten Ecken unverkürzt
      drawModel(ctx, (x, y) => [x, y], [part], 5, 7, 0, dir, 2, undefined, null);
      const top = ops.find((o) => o.op === 'fill' && o.style === '#bbbbbb')!;
      const [fx, fy] = DIRS[dir];
      const [rx, ry] = ({ e: [0, 1], w: [0, -1], s: [-1, 0], n: [1, 0] } as const)[dir];
      const want = [0, 1, 3, 2].map((k) => {
        const [df, dr] = [0.1 + band.pts[k * 3]!, -0.1 + band.pts[k * 3 + 1]!];
        return [5 + (fx * df + rx * dr) * 2, 7 + (fy * df + ry * dr) * 2] as [number, number];
      });
      expect(round(top.paths[0]!), dir).toEqual(round(want));
    }
  });
});
