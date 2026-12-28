// Das Wolkenschloss von innen – die Dinge im Schloss (#255 X5c „Zonen 2 und 3“), gleich für 2D und 3D – rein, ohne DOM
// und Three.js. Hub-Seite „Das Wolkenschloss“: „2 Schlosshof (5): ein weiter Hof ohne Decke, auf den Simsen sitzen die
// Pusteln. 3 Zwei Türme: im rosa Turm das Sternenzimmer (6), über einen Wandelgang im lila Turm die Windharfe (7).
// Hinauf geht es über eine breite Wendeltreppe“; „Gleich hinter dem Tor liegt das Gästezimmer mit dem Himmelbett (A)“;
// Nebenräume Kissenkammer (C) und Sternbild-Kammer (D).
// - Die Übergänge: Wo ein Übergang offen ist (Tor `U`, Wendeltreppe `V`), steht ein Rundbogen aus Wolkenstein über ihm;
//   am Tor der Wolkenwege dazu die zwei Flügel, weit aufgeschwenkt an der Wand, an der Wendeltreppe drei Stufen, die in
//   die Wand hinauf drehen. Wo er noch zu ist (bis Schritt d die Treppe `W` in den Glockensaal), stehen die zwei Flügel
//   aus Wolkenstein zu, wie das Tor in Schritt b.
// - Zinnen: auf jeder Mauer des Schlosses neben einem Boden jedes zweite Feld ein Zahn (ohne Decke: oben ist Himmel).
// - Das Himmelbett im Gästezimmer: weißer Rahmen, Laken, Kissen, eine himmelblaue Decke, vier lila Pfosten, oben ein
//   rosa Himmel als Volant rundum, offen nach oben (von oben sieht man den Schläfer), wie das der Pyramide.
// - Die Simse `p` im Hof: ein heller Sims vor der Wand, auf ihm sitzt eine Pustel (ein Wesen,
//   mitwachsen-wolkenschloss-wesen-look.ts).
// - Das Sternenzimmer: Auf den vier Feldern der Mitte `m` ein Stern aus kleinen Platten im Boden; darüber leuchtet das
//   Sternbild, wenn Jonas sich hineinstellt (ein Wesen). Die Sternbild-Kammer `D`: an ihrer Wand ein gemaltes Sternbild.
// - Die Kissenkammer `C`: Kissen in Pastell wie im Kissengarten (`kissenAt` in mitwachsen-wolkenschloss-look.ts).
// - Hinter dem Hof ragen die zwei Türme als Kulisse auf (rosa und lila, mit spitzen Dächern): Wohin es weitergeht, sieht
//   Jonas von Anfang an (Hub-Seite: „Das Schloss mit seinen Türmen ist von Anfang an zu sehen“). Seit dem Review nur in
//   3D und nur aus Hof und Wolkenwegen (`InsideLook3D.backdrop`): von oben deckte sie Boden und Wände der Türme, und in
//   einem Turm stünde ein Abbild von ihm.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Wolkenschloss: Zonen 2 und 3 (#255 X5c)“)

import type { Point } from '../../../../data/games/mitwachsen';
import type { Dir, Part } from '../../../../lib/games/front';
import { STEP, across, faceBox, floorsBeside, type LookGrid } from '../../mitwachsen-inside-look';
import { placeMap, stairsClosed, zoneOf } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { STERNMITTE, SIMS, WOLKENSCHLOSS_PLACE, WOLKENSCHLOSS_STAIRS } from './mitwachsen-wolkenschloss';
import { OFFEN, WOLKENSCHLOSS_BUILT } from './mitwachsen-wolkenschloss-bau';
import { WOLKENSCHLOSS_COLORS as C, SHINE, SOFT, cellsOn, wallSide } from './mitwachsen-wolkenschloss-teile';

/** Quer zu einer Richtung (rechts herum) */
const QUER: Readonly<Record<Dir, Dir>> = { n: 'e', e: 's', s: 'w', w: 'n' };

/** Die Felder eines Übergangs (Tür, Treppe, Tor) je Zone: zwei Felder nebeneinander, mit der Seite zur Wand */
function gruppen(world: World, grid: LookGrid, ch: string): { cells: readonly Point[]; to: Dir }[] {
  const out: { cells: readonly Point[]; to: Dir }[] = [];
  for (const f of WOLKENSCHLOSS_BUILT) {
    const cells = cellsOn(world, ch, f.id);
    const to = cells.length ? wallSide(grid, cells) : undefined;
    if (to) out.push({ cells, to });
  }
  return out;
}

/**
 * Ein Rundbogen über den Feldern `cells` an ihrer Wand `to`: zwei Pfeiler links und rechts, oben ein Bogen aus drei
 * Lagen, die zur Mitte hin steigen; dazu am Boden die helle Schwelle
 */
function bogen(cells: readonly (readonly [number, number])[], to: Dir, h: number): Part[] {
  const { x0, x1, y0, y1, flat } = across(cells, to);
  const [dx, dy] = STEP[to];
  const depth = 0.34;
  // vorn an der Wand: von `lo` bis `hi` quer, in der Höhe `z`, `dz` hoch
  const face = (lo: number, hi: number, z: number, dz: number, color: string, top: string): Part =>
    flat
      ? [lo, dy > 0 ? y1 - depth : y0, z, hi - lo, depth, dz, color, top, undefined, SOFT]
      : [dx > 0 ? x1 - depth : x0, lo, z, depth, hi - lo, dz, color, top, undefined, SOFT];
  const [a, b] = flat ? [x0, x1] : [y0, y1];
  return [
    face(a - 0.3, a + 0.12, h, 2.2, C.stoneShade, C.stone),
    face(b - 0.12, b + 0.3, h, 2.2, C.stoneShade, C.stone),
    face(a - 0.3, b + 0.3, h + 2.2, 0.3, C.stoneShade, C.stone),
    face(a + 0.15, b - 0.15, h + 2.0, 0.22, C.lilac, C.lilac),
    face(a + 0.5, b - 0.5, h + 1.85, 0.18, C.pink, C.pink),
  ];
}

/** Die zwei Flügel eines offenen Tors, weit aufgeschwenkt: an jeder Seite eine Platte quer zur Wand, in den Gang hinein */
function fluegelOffen(cells: readonly (readonly [number, number])[], to: Dir, h: number): Part[] {
  const { x0, x1, y0, y1, flat } = across(cells, to);
  const [dx, dy] = STEP[to];
  const w = 0.12;
  const reach = 0.9; // so weit steht ein Flügel in den Gang
  if (flat) {
    const y = dy > 0 ? y1 - reach : y0;
    return [
      [x0 + 0.02, y, h, w, reach, 2.0, C.gate, C.gateTop, undefined, SOFT],
      [x1 - 0.02 - w, y, h, w, reach, 2.0, C.gate, C.gateTop, undefined, SOFT],
    ];
  }
  const x = dx > 0 ? x1 - reach : x0;
  return [
    [x, y0 + 0.02, h, reach, w, 2.0, C.gate, C.gateTop, undefined, SOFT],
    [x, y1 - 0.02 - w, h, reach, w, 2.0, C.gate, C.gateTop, undefined, SOFT],
  ];
}

/** Drei Stufen, die an der Wand `to` hinaufdrehen (die breite Wendeltreppe beginnt hier) */
function wendel(cells: readonly (readonly [number, number])[], to: Dir, h: number): Part[] {
  const q = QUER[to];
  return cells.flatMap(([x, y], i): Part[] =>
    [0, 1, 2].map((k): Part => {
      const [bx, by, bw, bd] = faceBox(x, y, to, 0.22 + k * 0.08, 0.9);
      const [qx, qy] = STEP[q];
      const shift = (i - 0.5) * 0.1 * (k + 1);
      return [bx + qx * shift, by + qy * shift, h + 0.18 * (k + 1), bw, bd, 0.16, C.stair, C.stone, undefined, SOFT];
    }),
  );
}

/**
 * Die Übergänge im Schloss: offene Tore und Treppen mit Bogen (am Tor `U` der Wolkenwege dazu die offenen Flügel, an der
 * Wendeltreppe `V` die Stufen hinauf), die noch zu sind mit geschlossenen Flügeln
 */
export function uebergaenge(world: World, grid: LookGrid): Part[] {
  const closed = stairsClosed(WOLKENSCHLOSS_STAIRS, WOLKENSCHLOSS_BUILT);
  const out: Part[] = [];
  for (const { ch } of WOLKENSCHLOSS_STAIRS)
    for (const g of gruppen(world, grid, ch)) {
      const h = grid.cell(g.cells[0]![0], g.cells[0]![1]).h;
      if (closed.has(ch)) {
        out.push(...zu(g.cells, g.to, h));
        continue;
      }
      out.push(...bogen(g.cells, g.to, h));
      const zone = zoneOf(world, 'wolkenschloss', WOLKENSCHLOSS_PLACE, g.cells[0]!);
      if (ch === 'U' && zone === OFFEN) out.push(...fluegelOffen(g.cells, g.to, h));
      if (ch === 'V') out.push(...wendel(g.cells, g.to, h));
    }
  return out;
}

/** Ein Übergang, der noch zu ist: zwei Flügel aus Wolkenstein zu, darüber ein Sturz, quer zwei lila Beschläge */
function zu(cells: readonly (readonly [number, number])[], to: Dir, h: number): Part[] {
  const out: Part[] = [];
  for (const [x, y] of cells) {
    const [bx, by, bw, bd] = faceBox(x, y, to, 0.3);
    out.push([bx, by, h, bw, bd, 2.0, C.gate, C.gateTop]);
    const [sx, sy, sw, sd] = faceBox(x, y, to, 0.32, 0.8);
    out.push([sx, sy, h + 2.0, sw, sd, 0.35, C.stone, C.stone]);
    const [rx, ry, rw, rd] = faceBox(x, y, to, 0.33);
    out.push([rx, ry, h + 0.6, rw, rd, 0.08, C.lilac, C.lilac]);
    out.push([rx, ry, h + 1.4, rw, rd, 0.08, C.lilac, C.lilac]);
  }
  return out;
}

/**
 * Zinnen: auf jeder Mauer des Schlosses neben einem Boden jedes zweite Feld (schachbrettartig) ein Zahn; nicht auf der
 * niedrigen Brüstung am Balkon (seit Schritt d)
 */
export function zinnen(world: World, grid: LookGrid): Part[] {
  const seen = new Set<string>();
  const out: Part[] = [];
  for (const [x, y] of grid.floors)
    for (const [dx, dy] of Object.values(STEP)) {
      const [wx, wy] = [x + dx, y + dy];
      const k = `${wx},${wy}`;
      if (seen.has(k) || !grid.cell(wx, wy).wall || (wx + wy) % 2 !== 0) continue;
      seen.add(k);
      if (zoneOf(world, 'wolkenschloss', WOLKENSCHLOSS_PLACE, [wx, wy]) === OFFEN) continue;
      const h = grid.cell(wx, wy).h;
      // die Brüstung am Balkon (#255 X5d) bleibt ohne Zahn: kaum höher als der höchste Boden neben ihr
      const top = Math.max(
        ...Object.values(STEP).map(([ex, ey]) => {
          const n = grid.cell(wx + ex, wy + ey);
          return n.wall ? -Infinity : n.h;
        }),
      );
      if (h - top < 1) continue;
      out.push([wx + 0.18, wy + 0.18, h, 0.64, 0.64, 0.42, C.mauer, C.mauerTop, undefined, SOFT]);
    }
  return out;
}

/** Höhe des Himmelbetts: Oberkante der Pfosten über dem Boden */
export const HIMMELBETT_Z = 1.5;

/**
 * Das Himmelbett im Gästezimmer (das Kopfende im Norden wie jedes Bett): weißer Rahmen, Laken, Kissen, himmelblaue
 * Decke, vier lila Pfosten, oben Leisten und ringsum ein rosa Volant (der Himmel), offen nach oben. Kein Gold
 */
export function himmelbettParts(x: number, y: number, h: number): Part[] {
  const top = h + HIMMELBETT_Z;
  const posts: [number, number][] = [
    [x + 0.03, y + 0.03],
    [x + 0.9, y + 0.03],
    [x + 0.03, y + 0.9],
    [x + 0.9, y + 0.9],
  ];
  return [
    [x + 0.06, y + 0.06, h, 0.88, 0.9, 0.3, C.bedFrame, C.bedFrame],
    [x + 0.09, y + 0.1, h + 0.3, 0.82, 0.84, 0.08, C.sheet, C.sheet],
    [x + 0.22, y + 0.13, h + 0.38, 0.56, 0.2, 0.08, C.sheet, C.sheet],
    [x + 0.1, y + 0.44, h + 0.36, 0.8, 0.5, 0.07, C.blanket, C.blanket, undefined, { skin: 'quilt', noShadow: true }],
    [x + 0.05, y + 0.02, h, 0.9, 0.08, 0.9, C.bedFrame, C.bedFrame],
    ...posts.map(([px, py]): Part => [px, py, h, 0.07, 0.07, HIMMELBETT_Z, C.post, C.post]),
    [x + 0.02, y + 0.02, top - 0.28, 0.96, 0.06, 0.28, C.canopy, C.canopyTop],
    [x + 0.02, y + 0.92, top - 0.28, 0.96, 0.06, 0.28, C.canopy, C.canopyTop],
    [x + 0.02, y + 0.02, top - 0.28, 0.06, 0.96, 0.28, C.canopy, C.canopyTop],
    [x + 0.92, y + 0.02, top - 0.28, 0.06, 0.96, 0.28, C.canopy, C.canopyTop],
  ];
}

/** Das Himmelbett und ein runder Teppich davor (Felder der Gegend mit dem Bett) */
export function bett(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [x, y] of grid.floors) {
    const c = world.cell(x, y);
    if (c.deco !== 'bed') continue;
    out.push(...himmelbettParts(x, y, c.h));
    out.push([x - 0.3, y + 1.15, c.h, 1.6, 1.2, 0.02, C.pink, C.pink, undefined, SOFT]);
  }
  return out;
}

/** Die Simse im Hof: je Sims ein heller Sims vor der Wand, auf Höhe der Brust, mit einer Kante darunter */
export function simse(world: World, grid: LookGrid): Part[] {
  return cellsOn(world, SIMS).flatMap(([wx, wy]) =>
    floorsBeside(grid, wx, wy).flatMap((f): Part[] => {
      const h = grid.cell(f.x, f.y).h;
      const [bx, by, bw, bd] = faceBox(f.x, f.y, f.to, 0.4, 0.9);
      const [ex, ey, ew, ed] = faceBox(f.x, f.y, f.to, 0.3, 0.7);
      return [
        [bx, by, h + 0.75, bw, bd, 0.12, C.simsShade, C.sims, undefined, SOFT],
        [ex, ey, h + 0.6, ew, ed, 0.15, C.simsShade, C.simsShade, undefined, SOFT],
      ];
    }),
  );
}

/** Die Mitte des Sternenzimmers: ein Stern aus kleinen Platten im Boden über den vier Feldern `m` (blasses Gelb, kein Gold) */
export function sternMitte(world: World, grid: LookGrid): Part[] {
  const cells = cellsOn(world, STERNMITTE);
  if (!cells.length) return [];
  const { x0, x1, y0, y1 } = across(cells, 'n');
  const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const h = grid.cell(cells[0]![0], cells[0]![1]).h;
  const out: Part[] = [[x0 + 0.1, y0 + 0.1, h, x1 - x0 - 0.2, y1 - y0 - 0.2, 0.02, C.starDeep, C.starDeep]];
  // fünf Zacken und die Mitte
  out.push([mx - 0.25, my - 0.25, h + 0.02, 0.5, 0.5, 0.02, C.star, C.star, undefined, SHINE]);
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    const [px, py] = [mx + Math.cos(a) * 0.6, my + Math.sin(a) * 0.6];
    out.push([px - 0.12, py - 0.12, h + 0.02, 0.24, 0.24, 0.02, C.star, C.star, undefined, SHINE]);
  }
  return out;
}

/**
 * Die Sternbild-Kammer `D`: an der Wand am Ende ein gemaltes Sternbild (sieben helle Punkte auf Blau, wie ein kleiner
 * Wagen), dort, wo die Kammer endet
 */
export function sternbildKammer(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [x, y] of cellsOn(world, 'D')) {
    const h = grid.cell(x, y).h;
    const f = endWall(grid, x, y);
    if (f) {
      const [bx, by, bw, bd] = faceBox(x, y, f, 0.05, 0.96);
      out.push([bx, by, h + 0.3, bw, bd, 1.4, C.starDeep, C.starDeep, undefined, SOFT]);
      const pts: [number, number][] = [
        [0.15, 1.3],
        [0.3, 1.15],
        [0.45, 1.2],
        [0.6, 1.0],
        [0.62, 0.7],
        [0.85, 0.65],
        [0.86, 0.95],
      ];
      for (const [u, z] of pts) {
        const [sx, sy, sw, sd] = faceBox(x, y, f, 0.07, 0.1);
        const [qx, qy] = STEP[QUER[f]];
        const off = (u - 0.5) * 0.9;
        out.push([sx + qx * off, sy + qy * off, h + z, sw, sd, 0.1, C.star, C.star, undefined, SHINE]);
      }
    }
  }
  return out;
}

/**
 * Die Wand am Ende einer Kammer, in der (x, y) liegt: die Richtung zu einer Wand daneben, gegenüber der am meisten Boden
 * liegt (bis 3 Felder; von dort kommt man herein)
 */
function endWall(grid: LookGrid, x: number, y: number): Dir | undefined {
  let best: Dir | undefined;
  let most = 0;
  for (const d of ['s', 'n', 'e', 'w'] as const) {
    const [dx, dy] = STEP[d];
    if (!grid.cell(x + dx, y + dy).wall) continue;
    let n = 0;
    while (n < 3 && !grid.cell(x - dx * (n + 1), y - dy * (n + 1)).wall) n++;
    if (n > most) [best, most] = [d, n];
  }
  return best;
}

/**
 * Die zwei Türme als Kulisse hinter dem Hof: jenseits seiner nördlichen Spitze ein rosa und ein lila Turm mit spitzen
 * Dächern, hoch über der Mauer (kein Feld, nur Bild)
 */
export function tuermeKulisse(world: World, grid: LookGrid): Part[] {
  const at = placeMap(world, 'wolkenschloss', WOLKENSCHLOSS_PLACE);
  if (!at || !WOLKENSCHLOSS_BUILT.some((f) => f.id === 'schlosshof')) return [];
  const [tx, ty] = at('schlosshof', 20, 5);
  const base = grid.cell(tx, ty).h;
  const out: Part[] = [];
  const turm = (c: number, r: number, w: number, tall: number, wall: string, roof: string) => {
    const [x, y] = at('schlosshof', c, r);
    out.push([x - w / 2, y - w / 2, base - 1, w, w, tall, wall, wall, undefined, SOFT]);
    out.push([
      x - w / 2 - 0.2,
      y - w / 2 - 0.2,
      base - 1 + tall,
      w + 0.4,
      w + 0.4,
      0.3,
      C.stone,
      C.stone,
      undefined,
      SOFT,
    ]);
    for (let i = 0; i < 4; i++) {
      const s = (w + 0.3) * (1 - i * 0.24);
      out.push([x - s / 2, y - s / 2, base - 0.7 + tall + i * 0.6, s, s, 0.6, roof, roof, undefined, SOFT]);
    }
  };
  turm(14, 1, 3, 8, C.rosa, C.roof[0]);
  turm(27, 2, 2.4, 6.5, C.lila, C.roof[1]);
  return out;
}
