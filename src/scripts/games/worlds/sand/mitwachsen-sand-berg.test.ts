// Rand der Wüstenwelt (#217 Aufgabe 2b „Rand Sandberge“, Plan docs/games/wuestenwelt.md; Nachbesserung „heller und
// runder“): hohe, runde Sandberge statt des Platzhalters. Geprüft: die Regel am Rand (innerste Reihe zwei über jedem
// begehbaren Nachbarn), Höhe im Süden 3 bis 4 und im Norden bis 6, runde Formen ohne Stufen (ein glatter Hang über
// alle Felder), die Figur vorn nie verdeckt (Dünen vor ihr niedrig und durchscheinend), helle Sandtöne mit Schatten
// nach Neigung, am Fuß zur Kamera kein Sockel mehr (der Hang läuft wie eine Düne in hellem Sand bis auf den Boden aus,
// „schwäche die Sockel“, 22.12.2026), Kontrast 3 : 1 zum begehbaren Sand an einem dünnen dunklen Saum am Fuß, so wie 2D
// und 3D ihn zeichnen, die Seiten in Sand, eine flache, durchlaufende Kammlinie, kein Weg hinaus
// (`WALLED`, nichts Fremdes aufgedeckt), die
// Antwort beim Dagegenlaufen (Sandrinnsal, leises „schhh“, höchstens alle 1,5 s) und die Sandfahnen auf einigen Gipfeln
// (wenige Modelle, still bei reduzierter Bewegung). Bis Aufgabe 14 nur mit Schalter (`tryLive('sand')`).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LEVEL_H, TILE_D } from '../../../../lib/games/front';
import { litColor, type Normal } from '../../../../lib/games/light';
import { vertexShade } from '../../../../lib/games/shade';
import { PAL_PATH, PAL_SAND, type Palette } from '../../../../lib/voxel/textures';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { SAND, SAND_COLORS as C } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import { BODY, boxRect, overlap, rectOf } from '../../mitwachsen-crowns';
import { EDGE_EVERY, edgeAnswer, edgeOf, type EdgeEvent } from '../../mitwachsen-edge';
import { Fog, REVEAL, WALLED, hideOf } from '../../mitwachsen-fog';
import { GRAINS, GRAIN_COLORS, edgeParticles, fly, sandTrickle } from '../../mitwachsen-glyphs';
import { SAND_MAP, mapColor } from '../../mitwachsen-map';
import type { RideAt } from '../../mitwachsen-ride-view';
import { initialState, step, type GameEvent, type State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import { kesselPlace, type World } from '../../mitwachsen-world';
import { SAND_PACK, reachable, worldOf } from '../../test-worlds';
import { SANDBERG, placeSand, sandPlan } from './mitwachsen-sand';
import { bergHeight, standOn } from './mitwachsen-sand-berg';
import {
  FRONT,
  HANG_MASS,
  atFoot,
  byPath,
  PLUME,
  duneBoxes,
  duneSurface,
  frontGround,
  groundOf,
  hangAt,
  hangTone,
  heightIn,
  inFront,
  needOf,
  plumeBodies,
  plumeFront,
  plumeParts,
  plumePeaks,
  rawSurface,
  ridgeLink,
  ridgeOf,
  ridgePath,
  TRICKLE,
  trickleTop,
} from './mitwachsen-sand-berg-look';
import { VEIL, opacityOf } from '../../mitwachsen-ride-view';
import { pack } from '.';

beforeAll(() => tryLive('sand'));
afterAll(() => tryLive('sand', false));

const key = (x: number, y: number) => `${x},${y}`;
/** Seeds: gerade hinter dem Gang (1), daneben (2, 7: quer gedreht), ohne Platz in Aufgabe 0 (140, schmaler Steg) */
const SEEDS = [1, 2, 7, 140];
const sandWorld = (seed: number) => worldOf(seed, [SAND_PACK]);
const placeOf = (seed: number) => kesselPlace(seed, SAND_PACK) as ReturnType<typeof placeSand>;

/** Alle Sandberge der Wüste eines Seeds (Grundriss, Sandspur und was beim Bau unerreichbar war) */
function bergsOf(w: World, seed: number): [number, number][] {
  const cells = placeOf(seed).cells;
  const xs = cells.map(([x]) => x);
  const ys = cells.map(([, y]) => y);
  const out: [number, number][] = [];
  for (let y = Math.min(...ys) - 200; y <= Math.max(...ys) + 200; y++)
    for (let x = Math.min(...xs) - 200; x <= Math.max(...xs) + 200; x++)
      if (w.cell(x, y).deco === 'sandberg' && w.realm(x, y) === 'sand') out.push([x, y]);
  return out;
}
/** Felder, auf denen man neben dem Wall steht: in der Wüste und auf Wegen (die Sandspur liegt in der Lichtung) */
function walkableAt(w: World, x: number, y: number): boolean {
  return standOn(w.cell(x, y)) && (w.realm(x, y) === 'sand' || w.cell(x, y).ground === 'path');
}
/** Felder der Wüste, auf denen man steht */
const standsIn = (w: World, x: number, y: number) => standOn(w.cell(x, y)) && w.realm(x, y) === 'sand';
/** Die Säule eines Sandbergs: der Quader unter dem Hang (alles andere sind glatte Stücke darauf) */
const columnOf = (boxes: readonly Box[]) => boxes.filter((b) => !b[10]);
/** Liegt vor dem Sandberg bei (x, y) (südlich, auch schräg: zur Kamera) ein Feld, auf dem man steht? */
const footToCamera = (w: World, x: number, y: number) => [-1, 0, 1].some((dx) => walkableAt(w, x + dx, y + 1));
/** Die vier Viertel des Hangs: glatte Stücke von einem halben Feld */
const quartersOf = (boxes: readonly Box[]) => boxes.filter((b) => b[10] && b[3] === 0.5 && b[4] === 0.5);

type Rgb = readonly [number, number, number];
const rgbOf = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;
/** Relative Luminanz wie WCAG */
const lum = (c: Rgb) => {
  const [r, g, b] = c.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as unknown as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [lum(rgbOf(a)), lum(rgbOf(b))];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
/** Die drei Töne eines Blocks (Hauptton zuerst), wie 2D und 3D ihn zeichnen */
const tones = (p: Palette) => ['D', 'd', 'e'].map((k) => p[k]![0]![0]);
/** Begehbarer Sand: die drei Töne des Sandblocks (`PAL_SAND`, dieselben in 2D und 3D) */
const SAND_2D = tones(PAL_SAND);
/** Sandspur und Ringweg: die drei Töne des Wegs (`PAL_PATH`) */
const PATH_2D = tones(PAL_PATH);
/** Kleinster Kontrast von `hex` gegen alle Töne eines Bodens */
const least = (hex: string, ground: readonly string[]) => Math.min(...ground.map((g) => contrast(hex, g)));
const notRed = (hex: string) => rgbOf(hex)[0] - Math.max(rgbOf(hex)[1], rgbOf(hex)[2]) < 90;
/** CIELAB (D65) aus sRGB */
const labOf = (hex: string) => {
  const [r, g, b] = rgbOf(hex).map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as unknown as Rgb;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  const [fx, fy, fz] = [
    (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047,
    0.2126 * r + 0.7152 * g + 0.0722 * b,
    (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883,
  ].map(f) as unknown as Rgb;
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)] as const;
};
/** Farbabstand ΔE (CIE 1976) */
const deltaE = (a: string, b: string) => Math.hypot(...labOf(a).map((v, i) => v - labOf(b)[i]!));
/** Das Gold des Spiels: Aktion (`ACTION_GOLD`) und die goldenen Portale (`GOLD`) */
const GOLDS = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light];
/** Deutlich kein Gold: mindestens ΔE 15 von jedem Gold des Spiels (gleich daneben läge Gold schon bei ΔE 5 bis 12) */
const NOT_GOLD = 15;
const notGold = (hex: string) => Math.min(...GOLDS.map((g) => deltaE(hex, g))) >= NOT_GOLD;

/** So weit liegen zwei Punkte des Hangs ein halbes Feld auseinander höchstens auseinander (Blöcke): keine Kante im Hang */
const HALF = 0.55;

/**
 * Stufen im Hang des Sandbergs bei (x, y): zwei Punkte ein halbes Feld auseinander liegen höchstens `HALF` Blöcke
 * auseinander; neben einer Düne der Wüste hebt die Regel am Rand den Hang an einer Kante (dort bis 1,05 wie zwischen
 * Feldern). Am Fuß läuft der Hang über bis zu drei Felder bis auf den Boden aus: dort je halbes Feld höchstens
 * `HANG_MASS.toeRise`, bei hohen Bergen seine Höhe über dem Boden durch `HANG_MASS.toeReach` (eine Düne, keine Kante)
 */
function hangSteps(w: World, x: number, y: number): string[] {
  const lifted = [-1, 0, 1].some((dy) =>
    [-1, 0, 1].some((dx) => {
      const n = w.cell(x + dx, y + dy);
      return n.deco === 'sandberg' && needOf(w, n, x + dx, y + dy) > SAND.berg.foot;
    }),
  );
  const p = duneSurface(w, x, y);
  const c = w.cell(x, y);
  const sunk = p.some((v, i) => v < rawSurface(w, x, y)[i]! - 1e-9);
  const toe = sunk ? Math.max(HANG_MASS.toeRise, (Math.max(...rawSurface(w, x, y)) - c.h) / HANG_MASS.toeReach) : 0;
  // je Punkt steigt der Fuß höchstens so steil, dazu der Unterschied im Hang ohne Fuß (`HALF`): Jeder Punkt richtet die
  // Steigung nach seiner eigenen Höhe
  const most = Math.max(lifted ? 1.05 : HALF, toe ? toe + HALF : 0) + 1e-9;
  const out: string[] = [];
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3; i++) {
      if (i < 2 && Math.abs(p[j * 3 + i]! - p[j * 3 + i + 1]!) > most) out.push(`${x},${y} Hang ${i},${j} quer`);
      if (j < 2 && Math.abs(p[j * 3 + i]! - p[j * 3 + i + 3]!) > most) out.push(`${x},${y} Hang ${i},${j} längs`);
    }
  return out;
}

describe('Wüstenwelt, Rand: Sandberge in der gebauten Welt', () => {
  it.each(SEEDS)(
    'Seed %i: Regel am Rand: die innerste Reihe liegt zwei über jedem begehbaren Nachbarn; zur Kamera läuft ihr Hang wie eine Düne bis auf den Boden aus',
    (seed) => {
      const w = sandWorld(seed);
      const bergs = bergsOf(w, seed);
      expect(bergs.length).toBeGreaterThan(1200);
      const bad: string[] = [];
      let [inner, toes] = [0, 0];
      for (const [x, y] of bergs) {
        const c = w.cell(x, y);
        const need = needOf(w, c, x, y);
        const s = duneSurface(w, x, y);
        // ausgelaufen nur am Fuß: jeder Punkt unter dem Hang ohne Fuß liegt nah (`toeReach`) an einem Punkt auf dem Boden
        // (`groundOf`: vor einem Feld zur Kamera oder an der Ecke daneben); sonst bleibt die Kante
        const raw = rawSurface(w, x, y);
        s.forEach((v, k) => {
          if (v >= raw[k]! - 1e-9) return;
          const [X, Y] = [2 * x + (k % 3), 2 * y + Math.floor(k / 3)];
          const R = HANG_MASS.toeReach;
          let foot = false;
          for (let dy = -R; dy <= R && !foot; dy++)
            for (let dx = -2 * R; dx <= 2 * R && !foot; dx++) foot = groundOf(w, X + dx, Y + dy) > -Infinity;
          if (!foot) bad.push(`${x},${y}: ausgelaufen ohne Fuß`);
        });
        if (!need) continue;
        inner++;
        // die Höhe des Felds bleibt (Welt und Höhen unverändert, nur das Bild)
        if (bergHeight(c) < need - 1e-9 || need < SAND.berg.foot)
          bad.push(`${x},${y}: Höhe ${bergHeight(c)} statt ${need}`);
        if (s.every((v, k) => v >= raw[k]! - 1e-9)) {
          // ohne Fuß (daneben, dahinter, weit von einem Fuß zur Kamera): der tiefste Punkt des Hangs zwei über dem Boden
          const low = Math.min(...s) - c.h;
          if (low < need - 1e-9) bad.push(`${x},${y}: ${low.toFixed(2)} statt ${need}`);
          continue;
        }
        if (!footToCamera(w, x, y)) continue;
        toes++;
        // zur Kamera: vorn auf dem Boden davor (direkt davor; an einer Stufe im Sand auch darunter, nie darüber), in der
        // Mitte mindestens ein halber Anstieg darüber, und höchstens vier Felder weiter ist der Hang zwei Blöcke hoch, wo
        // der Wall dahinter mindestens drei Felder dick und breit ist (sonst mindestens einen): Der Rand bleibt zu
        // erkennen. Ein dünner Wall oder ein schmaler Sporn, den der Fuß von mehreren Seiten erreicht, bleibt niedriger
        if (
          walkableAt(w, x, y + 1) &&
          frontGround(w, 2 * x + 1, 2 * y + 2) > -Infinity &&
          s[7]! > w.cell(x, y + 1).h + 1e-9
        )
          bad.push(`${x},${y}: vorn ${s[7]}`);
        if (s[4]! - c.h < Math.min(need, HANG_MASS.toeRise / 2) - 1e-9)
          bad.push(`${x},${y}: Mitte ${(s[4]! - c.h).toFixed(2)}`);
        let full = -Infinity;
        for (let dy = -4; dy <= 4; dy++)
          for (let dx = -4; dx <= 4; dx++)
            if (w.cell(x + dx, y + dy).deco === 'sandberg' && w.realm(x + dx, y + dy) === 'sand')
              full = Math.max(full, ...duneSurface(w, x + dx, y + dy));
        const deep = [1, 2, 3].every((k) =>
          [-1, 0, 1].every((dx) => w.cell(x + dx, y - k).deco === 'sandberg' && w.realm(x + dx, y - k) === 'sand'),
        );
        const want = deep ? Math.min(need, SAND.berg.foot) : 2 * HANG_MASS.toeRise;
        if (full - c.h < want - 1e-9) bad.push(`${x},${y}: nie ${want} hoch`);
      }
      expect(inner).toBeGreaterThan(200);
      expect(toes).toBeGreaterThan(50);
      expect(bad.slice(0, 4).join('\n'), `Seed ${seed}`).toEqual('');
    },
  );

  it.each(SEEDS)(
    'Seed %i: im Süden 3 bis 4 Blöcke, im Norden hinter der Pyramide bis 6; runde Formen ohne Stufen',
    (seed) => {
      const w = sandWorld(seed);
      const { at } = placeOf(seed);
      const [, cy] = SAND.centre;
      const south: number[] = [];
      const north: number[] = [];
      for (const c of sandPlan().values()) {
        const cell = w.cell(...at(c.u, c.v));
        if (cell.deco !== 'sandberg') continue;
        if (c.v < cy - SAND.shape.ry) south.push(bergHeight(cell));
        if (c.v > cy + SAND.shape.ry) north.push(bergHeight(cell));
      }
      expect(Math.max(...south), `Seed ${seed} Süden`).toBeGreaterThanOrEqual(3);
      expect(Math.max(...south), `Seed ${seed} Süden`).toBeLessThanOrEqual(4);
      expect(Math.max(...north), `Seed ${seed} Norden`).toBeGreaterThanOrEqual(5.5);
      expect(Math.max(...north), `Seed ${seed} Norden`).toBeLessThanOrEqual(6);
      // keine Stufe: Nachbarn höchstens `step` auseinander (schräg 1,4-mal; gespeichert in Zehnteln), nur die Regel am
      // Rand hebt einzelne Felder an einer Düne der Wüste um eins; im Hang liegen zwei Punkte ein halbes Feld
      // auseinander höchstens `HALF` Blöcke auseinander
      const bad: string[] = [];
      for (const [x, y] of bergsOf(w, seed)) {
        const c = w.cell(x, y);
        const h = c.h + bergHeight(c);
        for (const [dx, dy] of [
          [1, 0],
          [0, 1],
          [1, 1],
          [1, -1],
        ] as const) {
          const n = w.cell(x + dx, y + dy);
          if (n.deco !== 'sandberg' || w.realm(x + dx, y + dy) !== 'sand') continue;
          const most = SAND.berg.step * (dx && dy ? 1.4 : 1) + 0.1;
          const forced = Math.max(needOf(w, c, x, y), needOf(w, n, x + dx, y + dy)) > SAND.berg.foot;
          const d = Math.abs(n.h + bergHeight(n) - h);
          if (d > most && !(forced && d <= 1.05)) bad.push(`${x},${y} → ${dx},${dy}: ${d.toFixed(2)}`);
        }
        bad.push(...hangSteps(w, x, y));
      }
      expect(bad.slice(0, 4).join('\n'), `Seed ${seed}`).toEqual('');
    },
  );

  it('die Pyramide steht halb in den Sandbergen: hinter ihr und an ihren hinteren Seiten Sandberge, dahinter bis 6 hoch', () => {
    const w = sandWorld(1);
    const { at } = placeOf(1);
    const plan = sandPlan();
    const pyramid = [...plan.values()].filter((c) => c.kind === 'pyramid');
    const back = Math.max(...pyramid.map((c) => c.v)) - 10; // die hinteren gut 10 Reihen
    let beside = 0;
    for (const c of pyramid)
      for (const [du, dv] of [
        [1, 0],
        [-1, 0],
        [0, 1],
      ] as const) {
        const n = plan.get(key(c.u + du, c.v + dv));
        if (c.v < back || !n || n.kind === 'pyramid') continue;
        beside++;
        expect(w.cell(...at(n.u, n.v)).deco, `${n.u},${n.v}`).toBe('sandberg');
      }
    expect(beside).toBeGreaterThan(40);
    const behind = [...plan.values()].filter((c) => c.kind === 'rim' && c.v > Math.max(...pyramid.map((p) => p.v)));
    expect(Math.max(...behind.map((c) => bergHeight(w.cell(...at(c.u, c.v)))))).toBeGreaterThanOrEqual(5.5);
  });
});

/** Stetig: die Punkte an der Kante zum Nachbarn rechts und vorn sind dieselben (sonst die Kanten mit Sprung) */
function seams(w: World, x: number, y: number, s: readonly number[]): string[] {
  const out: string[] = [];
  if (w.cell(x + 1, y).deco === 'sandberg' && w.realm(x + 1, y) === 'sand') {
    const r = duneSurface(w, x + 1, y);
    for (const j of [0, 1, 2]) if (Math.abs(s[j * 3 + 2]! - r[j * 3]!) > 1e-9) out.push(`${x},${y} rechts`);
  }
  if (w.cell(x, y + 1).deco === 'sandberg' && w.realm(x, y + 1) === 'sand') {
    const f = duneSurface(w, x, y + 1);
    for (const i of [0, 1, 2]) if (Math.abs(s[6 + i]! - f[i]!) > 1e-9) out.push(`${x},${y} vorn`);
  }
  return out;
}

/** Höhen der vier Ecken oben eines Viertels (hinten links, hinten rechts, vorn links, vorn rechts), wie es gezeichnet wird */
const quarterTops = (b: Box) => [0, 3, 6, 9].map((k) => b[2] + b[10]!.pts[k + 2]! + b[10]!.h);

describe('Wüstenwelt, Rand: ein glatter Hang statt Stufen', () => {
  it.each(SEEDS)(
    'Seed %i: der Hang geht stetig von Feld zu Feld, die Viertel liegen genau auf ihm, die Säule knapp darunter (3D nur am Rand)',
    (seed) => {
      const w = sandWorld(seed);
      const bad: string[] = [];
      let [open, inner, toes] = [0, 0, 0];
      for (const [x, y] of bergsOf(w, seed)) {
        const c = w.cell(x, y);
        const s = duneSurface(w, x, y);
        bad.push(...seams(w, x, y, s));
        const boxes = duneBoxes(w, c, x, y);
        const column = columnOf(boxes);
        const quarters = quartersOf(boxes);
        // in 2D unter jedem Feld eine Säule, in 3D nur am Rand des Walls (keine Platten, keine Terrassen); vier Viertel,
        // darauf nur Kammlinie und Saum (flach); 3D sonst dieselben Quader
        const rim = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].some(([dx, dy]) => w.cell(x + dx!, y + dy!).deco !== 'sandberg' || w.realm(x + dx!, y + dy!) !== 'sand');
        // läuft der Hang zur Kamera bis auf den Boden aus, steht keine Säule darunter (kein Sockel)
        const toe = Math.min(...s) < c.h + HANG_MASS.sink;
        if (toe) toes++;
        expect(column, `${x},${y}`).toHaveLength(toe ? 0 : 1);
        expect(quarters, `${x},${y}`).toHaveLength(4);
        expect(duneBoxes(w, c, x, y, '3d')).toEqual(rim ? boxes : boxes.filter((b) => b[10]));
        if (!rim) inner++;
        const low = Math.min(...s);
        if (
          column[0] &&
          (column[0][2] !== c.h || Math.abs(column[0][2] + column[0][5] - (low - HANG_MASS.sink)) > 1e-9)
        )
          bad.push(`${x},${y} Säule`);
        for (const q of quarters) {
          const [i, j] = [(q[0] - x) * 2, (q[1] - y) * 2];
          const want = [s[j * 3 + i]!, s[j * 3 + i + 1]!, s[(j + 1) * 3 + i]!, s[(j + 1) * 3 + i + 1]!];
          quarterTops(q).forEach((z, k) => {
            if (Math.abs(z - want[k]!) > 1e-9) bad.push(`${x},${y} Viertel ${i},${j}`);
          });
          // am Rand des Hangs reichen die Seiten bis auf die Säule (kein Spalt), innen und zum begehbaren Feld davor (dort
          // liegt der Hang auf dem Boden) genügt eine dünne Fläche
          const free = [
            [i ? 1 : -1, 0],
            [0, j ? 1 : -1],
          ].some(
            ([dx, dy]) =>
              (w.cell(x + dx!, y + dy!).deco !== 'sandberg' || w.realm(x + dx!, y + dy!) !== 'sand') &&
              !(dy! > 0 && walkableAt(w, x + dx!, y + dy!)),
          );
          if (free) {
            open++;
            if (q[2] > low - HANG_MASS.sink + 1e-9) bad.push(`${x},${y} Spalt ${i},${j}`);
          } else if (q[10]!.h !== 0) bad.push(`${x},${y} innen mit Seiten`);
        }
      }
      expect(open).toBeGreaterThan(300);
      expect(inner).toBeGreaterThan(500); // in 3D gut die Hälfte der Felder ohne Säule (Füllrate)
      expect(toes).toBeGreaterThan(50);
      expect(bad.slice(0, 10), `Seed ${seed}`).toEqual([]);
    },
  );

  it('Kammlinien: flach auf dem Hang, quer im Bild auf Kämmen, die weiterlaufen, auch schräg; Stücke treffen sich; nie am Fuß', () => {
    const w = sandWorld(1);
    let [ridges, linked, joins] = [0, 0, 0];
    /** Ecken (Welt x, y, z unten) eines Paars des Bands, so wie es gezeichnet wird */
    const cornersOf = (b: Box, k: number) =>
      [0, 3].map((o) => [b[0] + b[10]!.pts[k + o]!, b[1] + b[10]!.pts[k + o + 1]!, b[2] + b[10]!.pts[k + o + 2]!]);
    const lineOf = (x: number, y: number) => duneBoxes(w, w.cell(x, y), x, y).filter((b) => b[7] === C.kamm);
    for (const [x, y] of bergsOf(w, 1)) {
      const lines = lineOf(x, y);
      expect(lines.length).toBe(ridgeOf(w, x, y) ? 1 : 0);
      if (!lines.length) continue;
      ridges++;
      const [b] = lines;
      expect(b![3]).toBe(1); // von links nach rechts über das ganze Feld
      expect(b![4]).toBeLessThanOrEqual(1 + HANG_MASS.ridge); // schmal (schräg höchstens bis in die Ecke)
      expect(b![10]!.h).toBe(HANG_MASS.crestThin);
      expect(atFoot(w, x, y)).toBe(false);
      expect(bergHeight(w.cell(x, y))).toBeGreaterThanOrEqual(HANG_MASS.ridgeFrom);
      // läuft weiter: ein Nachbar links oder rechts (auch schräg) trägt auch eine
      expect([-1, 1].some((dx) => [-1, 0, 1].some((dy) => ridgeOf(w, x + dx, y + dy)))).toBe(true);
      // flach: jede Ecke liegt `crestLift` über dem Hang an ihrer Stelle; die Mitte folgt `ridgePath`
      const s = duneSurface(w, x, y);
      const path = ridgePath(w, x, y);
      path.forEach(([u, v], i) => {
        for (const [cx, cy, cz] of cornersOf(b!, i * 6)) {
          const [cu, cv] = [cx! - x, cy! - y];
          expect(cu).toBeCloseTo(u, 9);
          expect(cz! - hangAt(w, x, y, cu, cv)).toBeCloseTo(HANG_MASS.crestLift, 9);
          // im eigenen Feld der Hang dieses Felds
          if (cv >= 0 && cv <= 1) expect(hangAt(w, x, y, cu, cv)).toBeCloseTo(heightIn(s, cu, cv), 9);
        }
        const mid = (cornersOf(b!, i * 6)[0]![1]! + cornersOf(b!, i * 6)[1]![1]!) / 2;
        expect(mid - y).toBeCloseTo(v, 9);
      });
      // Stücke treffen sich: läuft die Linie nach rechts weiter, teilt das letzte Paar mit dem ersten des Nachbarn eine
      // Ecke (gleiche Stelle, gleiche Höhe)
      const right = ridgeLink(w, x, y, 1);
      if (right !== undefined || ridgeLink(w, x, y, -1) !== undefined) linked++;
      if (right === undefined) continue;
      expect(ridgeLink(w, x + 1, y + right, -1)).toBe(right ? -right : 0);
      const [n] = lineOf(x + 1, y + right);
      const mine = cornersOf(b!, (path.length - 1) * 6);
      const theirs = cornersOf(n!, 0);
      const shared = mine.filter((p) => theirs.some((q) => p.every((v, i) => Math.abs(v - q[i]!) < 1e-9)));
      expect(shared.length, `${x},${y} → ${x + 1},${y + right}`).toBeGreaterThanOrEqual(1);
      joins++;
    }
    expect(ridges).toBeGreaterThan(40);
    expect(linked / ridges).toBeGreaterThan(0.9); // fast jede Kammlinie hängt an einer anderen
    expect(joins).toBeGreaterThan(ridges / 3);
  });

  it('Farbe oben nach Neigung zur Sonne (links oben vorn) und Höhe: Schattenseite dunkler, Kamm etwas heller', () => {
    const flat = hangTone(3, 3, 3, 3, 3.5);
    // die Sonne steht hoch (knapp 18° vor dem Lot): Neigung zu ihr hin macht kaum heller, von ihr weg deutlich dunkler
    expect(hangTone(3.15, 3.15, 3, 3, 3.5)).toBeGreaterThanOrEqual(flat); // fällt nach vorn ab: zur Sonne
    expect(hangTone(3.4, 3.4, 3, 3, 3.5)).toBeGreaterThan(hangTone(3, 3, 3.4, 3.4, 3.5)); // Sonnen- vor Schattenseite
    expect(hangTone(3, 3, 3.4, 3.4, 3.5)).toBeLessThan(flat); // steigt nach vorn: Schattenseite
    expect(hangTone(3, 3.2, 3.2, 3, 3.5)).toBeGreaterThanOrEqual(flat); // fällt nach links ab: zur Sonne (links)
    expect(hangTone(3.4, 3, 3, 3.4, 3.5)).toBeLessThan(flat); // fällt nach rechts ab: von der Sonne weg
    expect(hangTone(3, 3, 3, 3, 5.5)).toBeGreaterThan(hangTone(3, 3, 3, 3, 2)); // oben heller als unten
    expect(hangTone(3, 3, 3, 3, 9)).toBe(C.bergHang.length - 1); // eben und hoch: der hellste Ton
    expect(hangTone(0, 0, 9, 9, 0)).toBe(0);
  });
});

/** Felder der Wüste, auf denen man steht, bis `FRONT` Reihen hinter (x, y) (nach Norden, auch die Spalten daneben) */
const figuresBehind = (w: World, x: number, y: number) =>
  Array.from({ length: FRONT }, (_, i) => [-1, 0, 1].map((dx) => [x + dx, y - 1 - i] as const))
    .flat()
    .filter(([fx, fy]) => standsIn(w, fx, fy));
/** Rechteck der Figur in 2D auf dem Feld (x, y) (`BODY` wie beim Laub der Wald-Welt) */
function figureRect(w: World, x: number, y: number) {
  const h = w.cell(x, y).h;
  return rectOf(x + 0.5 - BODY.r, y + 0.5 - BODY.r, h, x + 0.5 + BODY.r, y + 0.5 + BODY.r, h + BODY.h);
}

describe('Wüstenwelt, Rand: die Figur vorn nie verdeckt', () => {
  it.each(SEEDS)(
    'Seed %i: vor jedem Feld, auf dem man steht, sind die Sandberge niedrig wie andere Ränder und durchscheinend, wo sie die Figur decken',
    (seed) => {
      const w = sandWorld(seed);
      const bergs = bergsOf(w, seed);
      const { foot, slope } = SAND.berg;
      const bad: string[] = [];
      let covering = 0;
      for (const [x, y] of bergs) {
        const c = w.cell(x, y);
        const boxes = duneBoxes(w, c, x, y);
        // so hoch wie die anderen Ränder vorn: zur Kamera hin nur so steil wie die Sichtlinie in 2D
        for (let s = 1; s <= FRONT; s++)
          if (standsIn(w, x, y - s)) {
            const most = Math.max(foot + slope * (s - 1), needOf(w, c, x, y)) + 0.05;
            if (bergHeight(c) > most) bad.push(`${x},${y}: ${bergHeight(c)} vor ${s}`);
            break;
          }
        // was im Bild über der Figur auf einem Feld dahinter liegt (2D, `covers` wie bei Laub), ist durchscheinend
        for (const [fx, fy] of figuresBehind(w, x, y))
          for (const b of boxes.filter((q) => overlap(boxRect(q), figureRect(w, fx, fy)))) {
            covering++;
            if (b[8] !== 'see') bad.push(`${x},${y} deckt ${fx},${fy}`);
          }
        // durchscheinend nur, was vor einem Feld der Wüste liegt (hinten bleibt der Wall fest)
        expect(boxes.every((b) => (b[8] === 'see') === inFront(w, x, y))).toBe(true);
      }
      expect(covering).toBeGreaterThan(100);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('die Wüste lässt Durchscheinendes über Körpern zu (`crowns`, 2D und 3D), 2D und 3D zeichnen denselben Hang (3D ohne die Säulen innen)', async () => {
    expect(pack.view!.crowns).toBe(true);
    const w = sandWorld(1);
    const v3 = await pack.view3d!();
    expect(v3.crowns).toBe(true); // auch vor Tieren und Fahrzeugen durchscheinend, wie in 2D
    const at = { now: 0, reduced: false, picked: {}, packs: {} };
    for (const [x, y] of bergsOf(w, 1).filter((_, i) => i % 7 === 0)) {
      const c = w.cell(x, y);
      expect(pack.view!.decos.sandberg!(w, c, x, y, at)).toEqual(duneBoxes(w, c, x, y));
      expect(v3.decos.sandberg!(w, c, x, y, at)).toEqual(duneBoxes(w, c, x, y, '3d'));
      expect(duneBoxes(w, c, x, y, '3d').filter((b) => b[10])).toEqual(duneBoxes(w, c, x, y).filter((b) => b[10]));
    }
  });
});

/** Mischung von `hex` mit `to` (Anteil `a`), wie eine halb durchsichtige Fläche darüber */
const mix = (hex: string, to: string, a: number) =>
  `#${rgbOf(hex)
    .map((v, i) => Math.round(v * (1 - a) + rgbOf(to)[i]! * a))
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')}`;
/**
 * Wie 2D einen Quader zeichnet (front.ts): oben `box` mit Maler 10 % bis 2 % Weiß (das Hellste zählt), ein glattes Stück
 * (`ribbon`) 5 % Weiß; die Seiten `box` 14 % bis 30 % Schwarz, `ribbon` 18 % (das Hellste zählt)
 */
const drawnTop = (b: Box) => mix(b[7], '#ffffff', b[10] ? 0.05 : 0.1);
const drawnSide = (b: Box) => mix(b[6], '#000000', b[10] ? 0.18 : 0.14);
/** Wie 2D den Boden zeichnet (`frontBlock`: oben 5 % Weiß über den Tönen des Blocks) */
const drawnGround = (tones: readonly string[]) => tones.map((t) => mix(t, '#ffffff', 0.05));

/**
 * Böden, auf denen man ringsum (auch schräg) neben dem Sandberg bei (x, y) steht: in der Wüste und auf Wegen (die
 * Sandspur liegt bis zum Sandtor in der Lichtung); hinter dem Wall liegt fremdes Land
 */
function groundsBeside(w: World, x: number, y: number): Set<string> {
  const out = new Set<string>();
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const n = w.cell(x + dx, y + dy);
      if ((dx || dy) && standOn(n) && (w.realm(x + dx, y + dy) === 'sand' || n.ground === 'path')) out.add(n.ground);
    }
  return out;
}
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;

/**
 * Farben am Fuß des Sandbergs bei (x, y) neben den Böden `grounds`, so wie 2D sie zeichnet: der dünne Saum 3 : 1 gegen
 * den Boden daneben; sonst nichts Dunkles, alle Seiten in Sand, kein Sockel (Fehler als Text)
 */
function footColours(x: number, y: number, grounds: Set<string>, boxes: readonly Box[]): string[] {
  const out: string[] = [];
  const dark = grounds.has('path') ? C.bergPfad : C.bergFuss;
  const lips = boxes.filter((b) => b[10] && b[7] === dark[1]);
  // was 2D vom dunklen Rand zeichnet: Saum oben und seine Seiten
  const drawn = [...lips.map(drawnTop), ...lips.map(drawnSide)];
  for (const g of grounds) {
    const pal = drawnGround(g === 'sand' ? SAND_2D : PATH_2D);
    for (const col of drawn) if (least(col, pal) < 3) out.push(`${col} gegen ${g}`);
  }
  // nur der Saum ist dunkel, und er ist dünn: Seiten (Säule, Viertel) in Sand, kein dunkles Band, kein Sockel
  const sand: readonly string[] = [C.berg[0], C.kamm];
  for (const b of boxes) {
    if (lips.includes(b)) {
      if (Math.min(b[3], b[4]) > HANG_MASS.lip + 1e-9) out.push(`${x},${y} Saum zu breit`);
    } else if (!sand.includes(b[6])) out.push(`${x},${y} Seite ${b[6]}`);
    else if ([...C.bergFuss, ...C.bergPfad].includes(b[7] as never)) out.push(`${x},${y} dunkel oben`);
  }
  return out;
}

/**
 * Richtung der Oberseite eines glatten Stücks in 3D (x, Höhe, z nach vorn), aus seinen Ecken (je Paar links, rechts):
 * quer und längs gemittelt, nach oben gedreht
 */
function normalOf(b: Box): Normal {
  const p = b[10]!.pts;
  const pt = (k: number) => [p[k]!, p[k + 1]!, p[k + 2]!] as const;
  const last = p.length - 6;
  const [l0, r0, l1, r1] = [pt(0), pt(3), pt(last), pt(last + 3)];
  const u = [0, 1, 2].map((i) => r0[i]! - l0[i]! + r1[i]! - l1[i]!);
  const v = [0, 1, 2].map((i) => l1[i]! - l0[i]! + r1[i]! - r0[i]!);
  // Kreuzprodukt in (x, y nach vorn, z Höhe), dann als (x, Höhe, vorn)
  const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
  const sign = n[2]! < 0 ? -1 : 1;
  const l = Math.hypot(...n) * sign;
  return [n[0]! / l, n[2]! / l, n[1]! / l];
}
/** Kleinster Kontrast des Saums auf diesen Quadern gegen den beleuchteten Sand `sand`, wie 3D ihn beleuchtet */
function lipLit(boxes: readonly Box[], sand: readonly string[]): number {
  const { topFront, topBack } = vertexShade();
  let out = Infinity;
  for (const lip of boxes.filter((b) => b[10] && b[7] === C.bergFuss[1]))
    for (const k of [topFront, topBack]) out = Math.min(out, least(litColor(lip[7], normalOf(lip), k), sand));
  return out;
}

/**
 * Seiten des Viertels `q` des Sandbergs bei (x, y) mit dem Hang `s` zu einem Feld, auf dem man steht (Westen, Osten,
 * Süden; nach Norden sieht die Kamera nicht), die die Kamera sieht: Richtung und Nachbar. Sichtbar ist, was über dem
 * Boden daneben steht; an der Seite eines vorderen Viertels deckt der Boden schräg davor (höher an einer Stufe im Sand)
 * die Ecke zur Kamera
 */
function sidesSeen(w: World, x: number, y: number, s: readonly number[], q: Box): [number, number, Normal][] {
  if (!q[10]!.h) return [];
  const [i, j] = [(q[0] - x) * 2, (q[1] - y) * 2];
  const P = (u: number, v: number) => s[v * 3 + u]!;
  const outer: [number, number, Normal, number][] = [];
  if (!i) outer.push([-1, 0, [-1, 0, 0], Math.max(P(0, j), P(0, j + 1))]);
  if (i) outer.push([1, 0, [1, 0, 0], Math.max(P(2, j), P(2, j + 1))]);
  if (j) outer.push([0, 1, [0, 0, 1], Math.max(P(i, 2), P(i + 1, 2))]);
  return outer
    .filter(([dx, dy, , top]) => {
      const n = w.cell(x + dx, y + dy);
      if ((n.deco === 'sandberg' && w.realm(x + dx, y + dy) === 'sand') || !walkableAt(w, x + dx, y + dy)) return false;
      const front = dx && j && standOn(w.cell(x + dx, y + 1)) ? w.cell(x + dx, y + 1).h : -Infinity;
      return top - Math.max(n.h, front) >= 0.05;
    })
    .map(([dx, dy, n]) => [dx, dy, n]);
}

/**
 * So viel dunkler als der begehbare Sand ist der Fuß zur Kamera in 3D fast überall höchstens (Kontrast): Sand im Licht,
 * nur wenig schattiert; vorher war die zwei Blöcke hohe Seite dort 2,4 : 1 (der Sockel). `TOE_MAX`: nirgends mehr
 */
const TOE_MOST = 1.6;
const TOE_MAX = 2;
/**
 * So viel dunkler als das Viertel darüber (nach Norden) darf ein Viertel am Fuß in 3D höchstens sein (Kontrast): Eine
 * Düne ist unten so hell wie oben; vorher war der Fuß dunkler als der Hang darüber (1,38 gegen 1,08 : 1 zum Sand) und las
 * sich als helleres Band, ein Sockel
 */
const ABOVE = 1.15;
/**
 * Höchstens so viel dunkler als das Viertel darüber an Ecken, wo der Fuß schräg nach Osten zeigt, und weiter oben, wo der
 * ausgelaufene Fuß als Rampe gegen den flachen Hang dahinter stößt (zwei bis vier Felder über dem Boden): Beide tragen
 * dort schon den hellsten Ton (`bergHang` am Ende), die Rampe ist steiler und liegt in 3D etwas weniger im Licht
 * (gemessen höchstens 1,26 : 1). Flacher ginge nur, wenn der Fuß die Sandberge weiter abtrüge
 */
const RAMP = 1.3;

describe('Wüstenwelt, Rand: Farben', () => {
  it('der Prüfstein selbst: Gold erkennt er, Kontrast rechnet er wie WCAG, gemischt wird wie in 2D', () => {
    for (const g of ['#e0b23c', '#ffd98a', '#f2d14b', ...GOLDS]) expect(notGold(g), g).toBe(false);
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(SAND_2D).toHaveLength(3);
    expect(PATH_2D).toHaveLength(3);
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(drawnTop([0, 0, 0, 1, 1, 1, '#000000', '#646464'])).toBe('#747474');
  });

  it('der Hang in hellen, warmen Sandtönen: etwas tiefer und wärmer als der begehbare Sand, kein Braun, nie rot, nie Gold', () => {
    const [sand] = SAND_2D;
    const warmth = (hex: string) => rgbOf(hex)[0] - rgbOf(hex)[2];
    // die Körnchen des Sandrinnsals in Vanille und hellem Bernstein: Schmuck, nie Gold
    for (const t of GRAIN_COLORS) expect(notRed(t) && notGold(t), t).toBe(true);
    for (const t of [...C.bergHang, ...C.berg, C.kamm, ...C.fahne]) {
      expect(notRed(t), t).toBe(true);
      expect(notGold(t), t).toBe(true);
      const [r, g, b] = rgbOf(t);
      expect(r > g && g > b, t).toBe(true); // Sand: Rot vor Grün vor Blau
    }
    for (const t of [...C.bergHang, ...C.berg]) {
      expect(lum(rgbOf(t)), `${t} hell, kein Braun`).toBeGreaterThan(0.3);
      expect(lum(rgbOf(t)), `${t} nicht heller als der Sand`).toBeLessThanOrEqual(lum(rgbOf(sand!)));
      expect(warmth(t), `${t} wärmer als der Sand`).toBeGreaterThan(warmth(sand!));
    }
    // vom Schatten zum Licht immer heller; der Kamm heller als jeder Ton des Hangs, aber nur wenig (kein weißer Strich)
    C.bergHang.slice(1).forEach((t, i) => expect(lum(rgbOf(t))).toBeGreaterThan(lum(rgbOf(C.bergHang[i]!))));
    expect(lum(rgbOf(C.kamm))).toBeGreaterThan(lum(rgbOf(C.bergHang.at(-1)!)));
    expect(contrast(C.kamm, C.bergHang.at(-1)!)).toBeLessThan(1.15);
  });

  it('der dünne Saum am Fuß hat 3 : 1 gegen jeden Ton des Sands, am Weg des Wegs, so wie 2D ihn zeichnet', () => {
    const sand = drawnGround(SAND_2D);
    const path = drawnGround(PATH_2D);
    // der Saum ist ein glattes Stück (oben 5 % Weiß, Seiten 18 % Schwarz)
    const lip = (side: string, top: string) => [mix(top, '#ffffff', 0.05), mix(side, '#000000', 0.18)];
    for (const c of lip(...C.bergFuss)) expect(least(c, sand), `${c} gegen Sand`).toBeGreaterThanOrEqual(3);
    for (const c of lip(...C.bergPfad)) expect(least(c, path), `${c} gegen Weg`).toBeGreaterThanOrEqual(3);
    for (const c of [...C.bergFuss, ...C.bergPfad]) {
      expect(notRed(c), c).toBe(true);
      expect(notGold(c), c).toBe(true);
    }
    // der helle Hang allein hätte es nicht, auch nicht seine Seiten: darum der dunkle Saum
    expect(least(drawnTop([0, 0, 0, 1, 1, 1, C.berg[0], C.bergHang[0]]), sand)).toBeLessThan(3);
    expect(least(drawnSide([0, 0, 0, 1, 1, 1, C.berg[0], C.berg[1]]), sand)).toBeLessThan(3);
  });

  it('der dünne Saum am Fuß hat 3 : 1 auch so, wie 3D ihn zeichnet: oben flach und seine Seiten nach jeder Richtung im Licht der Szene', () => {
    const UP: Normal = [0, 1, 0];
    // Seiten nach Süden (zur Kamera), Westen (zur Sonne, die hellste), Osten und Norden; je oben und unten an der Seite
    const SIDES: Normal[] = [
      [0, 0, 1],
      [-1, 0, 0],
      [1, 0, 0],
      [0, 0, -1],
    ];
    const { sideTop, sideBottom, topFront, topBack } = vertexShade();
    const lit = (ground: readonly string[]) => ground.map((t) => litColor(t, UP));
    const [sand, path] = [lit(SAND_2D), lit(PATH_2D)];
    for (const [dark, ground] of [
      [C.bergFuss, sand],
      [C.bergPfad, path],
    ] as const) {
      const drawn = [
        ...[topFront, topBack].map((k) => litColor(dark[1], UP, k)),
        ...SIDES.flatMap((n) => [sideTop, sideBottom].map((k) => litColor(dark[0], n, k))), // Seiten des Saums
      ];
      for (const c of drawn) expect(least(c, ground), `${c} gegen ${ground.join()}`).toBeGreaterThanOrEqual(3);
    }
    // die Rechnung trifft das Bild: Sand oben in 3D wie gemessen (#d5c690 im Mittel über eine Fläche, ±12)
    const mid = rgbOf(sand[0]!);
    rgbOf('#d5c690').forEach((v, i) => expect(Math.abs(mid[i]! - v)).toBeLessThanOrEqual(12));
  });

  it.each(SEEDS)(
    'Seed %i: kein Sockel in 3D: um den Fuß zur Kamera (ein Feld weit) ist alles, was die Kamera sieht, heller Sand, nur wenig schattiert, keine dunkle Seite; der Saum darauf hat 3 : 1, so wie die Szene ihn beleuchtet',
    (seed) => {
      const w = sandWorld(seed);
      const UP: Normal = [0, 1, 0];
      const sand = SAND_2D.map((t) => litColor(t, UP));
      const { topFront, topBack, sideTop } = vertexShade();
      const bad: string[] = [];
      let [toeMost, lipLeast, toes, sides] = [0, Infinity, 0, 0];
      const ratios: number[] = [];
      const bergs = bergsOf(w, seed);
      // Fuß zur Kamera: ein Punkt des Hangs liegt auf dem Boden eines Felds direkt davor (`frontGround`)
      const toe = new Set(
        bergs
          .filter(([x, y]) =>
            [0, 1, 2].some((j) => [0, 1, 2].some((i) => frontGround(w, 2 * x + i, 2 * y + j) > -Infinity)),
          )
          .map(([x, y]) => key(x, y)),
      );
      for (const [x, y] of bergs) {
        const c = w.cell(x, y);
        const s = duneSurface(w, x, y);
        const boxes = duneBoxes(w, c, x, y, '3d');
        if (toe.has(key(x, y))) {
          toes++;
          // kein Quader steht senkrecht am Fuß: keine Säule, kein Band
          if (Math.min(...s) < c.h + HANG_MASS.sink && columnOf(boxes).length) bad.push(`${x},${y}: Säule am Fuß`);
          // am Weg: noch dunkler (gegen den Weg geprüft, flach)
          if (!byPath(w, x, y)) lipLeast = Math.min(lipLeast, lipLit(boxes, sand));
        }
        if (![-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => toe.has(key(x + dx, y + dy))))) continue;
        for (const q of quartersOf(boxes)) {
          // oben: was nach vorn zeigt (nach hinten: steiler als der Blick, die Kamera sieht es nicht)
          if (normalOf(q)[2] >= 0) {
            const ratio = Math.max(...[topFront, topBack].map((k) => least(litColor(q[7], normalOf(q), k), sand)));
            ratios.push(ratio);
            toeMost = Math.max(toeMost, ratio);
          }
          // Seiten zu einem Feld, auf dem man steht (Westen, Osten, Süden), die über seinem Boden stehen
          for (const [dx, dy, n] of sidesSeen(w, x, y, s, q)) {
            sides++;
            const ratio = least(litColor(q[6], n, sideTop), sand);
            if (ratio > TOE_MAX) bad.push(`${x},${y} Seite ${dx},${dy}: ${ratio.toFixed(2)}`);
          }
        }
      }
      expect(toes, `Seed ${seed}`).toBeGreaterThan(50);
      expect(bad.slice(0, 10)).toEqual([]);
      expect(sides, `Seed ${seed}: keine Seite am Fuß`).toBe(0);
      // der Saum auf dem Fuß zur Kamera (geneigt, im Licht der Szene): mindestens 3 : 1 gegen jeden Ton des Sands
      expect(lipLeast, `Seed ${seed} Saum`).toBeGreaterThanOrEqual(3);
      // der Fuß und alles ein Feld um ihn: Sand, nur wenig dunkler als der begehbare (vorher die senkrechte Seite im
      // Schatten: 2,4 : 1, im Bild 3,4 : 1; die Seiten an den Stufen daneben bis 3,0 : 1); fast überall unter
      // `TOE_MOST`, nirgends über `TOE_MAX`
      expect(toeMost, `Seed ${seed} Fuß`).toBeLessThan(TOE_MAX);
      expect(ratios.filter((r) => r < TOE_MOST).length / ratios.length, `Seed ${seed} Fuß`).toBeGreaterThan(0.85);
    },
  );

  it.each(SEEDS)(
    'Seed %i: der Fuß ist in 3D so hell wie der Hang darüber oder heller (am Fuß und im Feld dahinter fast überall höchstens `ABOVE` dunkler, nirgends mehr als `RAMP`), kein Band unter dem Hang',
    (seed) => {
      const w = sandWorld(seed);
      const { topBack } = vertexShade();
      const lumOf = (q: Box) => lum(rgbOf(litColor(q[7], normalOf(q), topBack)));
      const quarter = (x: number, y: number, i: number, j: number) =>
        quartersOf(duneBoxes(w, w.cell(x, y), x, y, '3d')).find((b) => b[0] === x + i / 2 && b[1] === y + j / 2);
      const bad: string[] = [];
      let [pairs, most, foot, footOver] = [0, 0, 0, 0];
      /** Fuß zur Kamera: ein Punkt des Hangs liegt auf dem Boden eines Felds direkt davor (`frontGround`) */
      const toe = (x: number, y: number) =>
        [0, 1, 2].some((j) => [0, 1, 2].some((i) => frontGround(w, 2 * x + i, 2 * y + j) > -Infinity));
      for (const [x, y] of bergsOf(w, seed)) {
        const s = duneSurface(w, x, y);
        const raw = rawSurface(w, x, y);
        if (s.every((v, k) => v >= raw[k]! - 1e-9)) continue; // kein Fuß
        const atToe = toe(x, y) || toe(x, y + 1); // der Fuß und das Feld dahinter
        for (const q of quartersOf(duneBoxes(w, w.cell(x, y), x, y, '3d'))) {
          const [i, j] = [(q[0] - x) * 2, (q[1] - y) * 2];
          // nur was am Fuß unter dem Hang ohne Fuß liegt, und was die Kamera sieht
          const corner = [j * 3 + i, j * 3 + i + 1, (j + 1) * 3 + i, (j + 1) * 3 + i + 1];
          if (normalOf(q)[2] < 0 || corner.every((n) => s[n]! >= raw[n]! - 1e-9)) continue;
          // das Viertel darüber (nach Norden): im selben Feld oder im Feld dahinter
          const above = j
            ? quarter(x, y, i, 0)
            : w.cell(x, y - 1).deco === 'sandberg'
              ? quarter(x, y - 1, i, 1)
              : undefined;
          if (!above) continue;
          pairs++;
          const [me, up] = [lumOf(q), lumOf(above)];
          const ratio = me < up ? (up + 0.05) / (me + 0.05) : 1;
          most = Math.max(most, ratio);
          if (atToe) [foot, footOver] = [foot + 1, footOver + (ratio > ABOVE ? 1 : 0)];
          if (ratio > RAMP) bad.push(`${x},${y} ${i},${j}: ${ratio.toFixed(2)}`);
        }
      }
      expect(pairs, `Seed ${seed}`).toBeGreaterThan(200);
      expect(foot, `Seed ${seed}`).toBeGreaterThan(100);
      expect(bad.slice(0, 5).join('\n'), `Seed ${seed}, höchstens ${most.toFixed(2)}`).toEqual('');
      // am Fuß und im Feld dahinter fast überall höchstens `ABOVE` (darüber nur Ecken, die schräg nach Osten zeigen)
      expect(footOver / foot, `Seed ${seed}: ${footOver} von ${foot} über ${ABOVE}`).toBeLessThan(0.05);
    },
  );

  it.each(SEEDS)(
    'Seed %i: am Fuß (neben einem Feld, auf dem man steht) an jeder Kante zu ihm ein dünner Saum, 3 : 1 gegen den Boden daneben, wie gezeichnet; kein dunkles Band, die Seiten Sand',
    (seed) => {
      const w = sandWorld(seed);
      const bad = new Set<string>();
      let [byWay, feet] = [0, 0];
      for (const [x, y] of bergsOf(w, seed)) {
        const grounds = groundsBeside(w, x, y);
        expect(atFoot(w, x, y)).toBe(grounds.size > 0);
        expect(byPath(w, x, y)).toBe(grounds.has('path'));
        expect(
          [...grounds].every((g) => g === 'sand' || g === 'path'),
          `${x},${y}: ${[...grounds].join()}`,
        ).toBe(true);
        if (!grounds.size) continue;
        feet++;
        if (grounds.has('path')) byWay++;
        const c = w.cell(x, y);
        const boxes = duneBoxes(w, c, x, y);
        const lips = boxes.filter((b) => b[10] && b[7] === (grounds.has('path') ? C.bergPfad : C.bergFuss)[1]);
        footColours(x, y, grounds, boxes).forEach((b) => bad.add(b));
        // oben an jeder Kante zu einem Feld, auf dem man steht, ein Saum über die ganze Kante, knapp über dem Hang
        const s = duneSurface(w, x, y);
        for (const [dx, dy] of [
          [0, -1],
          [0, 1],
          [-1, 0],
          [1, 0],
        ] as const) {
          if (!walkableAt(w, x + dx, y + dy)) continue;
          const lip = lips.find((b) =>
            dx
              ? near(b[3], HANG_MASS.lip) && near(b[4], 1) && near(b[0], dx < 0 ? x : x + 1 - HANG_MASS.lip)
              : near(b[4], HANG_MASS.lip) && near(b[3], 1) && near(b[1], dy < 0 ? y : y + 1 - HANG_MASS.lip),
          );
          if (!lip) {
            bad.add(`${x},${y} ohne Saum ${dx},${dy}`);
            continue;
          }
          // die Ecken an der Kante (je Paar die linke oder rechte) liegen `lift` über dem Hang an dieser Kante
          const edge = dx ? (dx < 0 ? [0, 3, 6] : [2, 5, 8]) : dy < 0 ? [0, 1, 2] : [6, 7, 8];
          const side = dx < 0 || dy < 0 ? 0 : 3;
          [0, 6, 12].forEach((k, i) => {
            const z = lip[2] + lip[10]!.pts[k + side + 2]! + lip[10]!.h;
            if (Math.abs(z - s[edge[i]!]! - HANG_MASS.lift) > 1e-6)
              bad.add(`${x},${y} Saum ${dx},${dy} liegt nicht auf`);
          });
        }
      }
      expect(feet, `Seed ${seed}`).toBeGreaterThan(200);
      expect(byWay, `Seed ${seed}`).toBeGreaterThan(10); // die Sandspur entlang (in Seed 1 kurz: 20 Felder)
      expect([...bad].slice(0, 10)).toEqual([]);
    },
  );

  it('von oben hell: der Hang in den Tönen von `bergHang`, nach Neigung und Höhe verschieden; auf der Karte im Ton des Saums', () => {
    const w = sandWorld(1);
    const used = new Map<string, number>();
    for (const [x, y] of bergsOf(w, 1))
      for (const q of quartersOf(duneBoxes(w, w.cell(x, y), x, y))) used.set(q[7], (used.get(q[7]) ?? 0) + 1);
    expect([...used.keys()].every((t) => (C.bergHang as readonly string[]).includes(t))).toBe(true);
    expect(used.size).toBeGreaterThanOrEqual(5); // nach Neigung und Höhe, nicht eine Fläche
    // überwiegend hell: höchstens ein Viertel der Flächen im dunkelsten Ton
    const all = [...used.values()].reduce((a, b) => a + b, 0);
    expect((used.get(C.bergHang[0]) ?? 0) / all).toBeLessThan(0.25);
    expect(mapColor(SANDBERG)).toBe(SAND_MAP.berg);
    expect(SAND_MAP.berg).toBe(C.bergFuss[1]);
  });
});

describe('Wüstenwelt, Rand: kein Weg hinaus, nichts Fremdes sichtbar (`WALLED`)', () => {
  it.each(SEEDS)(
    'Seed %i: vom Zeltbett aus nur die Wüste und ihr Gang bis zum Sandtor; die Sandberge schließen sie ringsum',
    (seed) => {
      const w = sandWorld(seed);
      expect(WALLED.has('sand')).toBe(true);
      const reach = reachable(w, [], w.homes.sand.wake[0]!);
      expect(reach.length).toBeGreaterThan(3000);
      // außer der Wüste nur die vordere Hälfte ihres Gangs hinter dem geschlossenen Sandtor (sie gehört zur Lichtung)
      const out = reach.filter(([x, y]) => w.realm(x, y) !== 'sand');
      expect(out.every(([x, y]) => w.realm(x, y) === 'lichtung')).toBe(true);
      expect(out.length, `Seed ${seed}`).toBeLessThan(100);
      expect(reach.some(([x, y]) => x === w.homes.lichtung.bed[0] && y === w.homes.lichtung.bed[1])).toBe(false);
    },
  );

  it('hinter den Sandbergen wird nichts Fremdes aufgedeckt: an jedem Feld am Rand nur Felder der Wüste', () => {
    const w = sandWorld(1);
    const edge = new Set<string>();
    for (const [x, y] of bergsOf(w, 1))
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const)
        if (standsIn(w, x + dx, y + dy)) edge.add(key(x + dx, y + dy));
    expect(edge.size).toBeGreaterThan(150);
    let outside = 0;
    for (const k of [...edge].filter((_, i) => i % 4 === 0)) {
      const [x, y] = k.split(',').map(Number) as [number, number];
      const fog = new Fog();
      fog.reveal(x, y, REVEAL, hideOf(w, x, y));
      for (let dy = -REVEAL; dy <= REVEAL; dy++)
        for (let dx = -REVEAL; dx <= REVEAL; dx++)
          if (fog.has(x + dx, y + dy) && w.realm(x + dx, y + dy) !== 'sand') outside++;
      expect(fog.has(x, y)).toBe(true);
    }
    expect(outside).toBe(0);
  });
});

const DIRS = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] } as const;
type Dir = keyof typeof DIRS;

/** Ein freies Feld der Wüste am Sandberg (nicht auf der Wiese), nah am Zeltbett gesucht, mit dem Schritt dagegen */
function besideBerg(w: World, [fx, fy]: readonly [number, number]) {
  for (let d = 1; d < 40; d++)
    for (let y = fy - d; y <= fy + d; y++)
      for (let x = fx - d; x <= fx + d; x++) {
        if (!standsIn(w, x, y) || w.cell(x, y).garden) continue;
        const hit = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
          ([, [dx, dy]]) => w.cell(x + dx, y + dy).deco === 'sandberg',
        );
        if (hit) return { x, y, dir: hit[0], tx: x + hit[1][0], ty: y + hit[1][1] };
      }
  throw new Error('kein Sandberg');
}

describe('Wüstenwelt, Rand: Sand rieselt beim Dagegenlaufen', () => {
  const edges = (events: readonly GameEvent[]) => events.filter((e): e is EdgeEvent => e.type === 'edge');

  it('der Sandberg ist ein Rand (`duene`): leises „schhh“ statt des Rand-Tons, ein Sandrinnsal, auch bei reduzierter Bewegung (still)', () => {
    expect(edgeOf(SANDBERG)).toBe('duene');
    expect(edgeOf({ ...SANDBERG, deco: 'pyramide' })).toBeNull(); // die Pyramide und die Feuerschalen sind kein Rand
    expect(edgeOf({ ...SANDBERG, deco: 'sandfels', region: 'sand' })).toBeNull();
    expect(edgeAnswer('duene', SANDBERG, false)).toEqual({ sound: 'rieseln', warm: false, show: 'sand' });
    expect(edgeAnswer('duene', SANDBERG, true)).toEqual({ sound: 'rieseln', warm: false, show: 'sand' });
  });

  it('im Spiel: `edge` statt Anstoßen, die Figur bleibt stehen, höchstens alle 1,5 s', () => {
    const w = sandWorld(1);
    const b = besideBerg(w, w.homes.sand.bed);
    const s0 = initialState(w, {});
    const s: State = { ...s0, sleeping: false, wokeAt: -100, player: { x: b.x, y: b.y, dir: b.dir }, animals: [] };
    const first = step(s, w, { type: 'move', dir: b.dir, fresh: true });
    expect(edges(first.events)).toEqual([{ type: 'edge', kind: 'duene', x: b.tx, y: b.ty }]);
    expect(first.events.some((e) => e.type === 'bump')).toBe(false);
    expect(first.state.player).toMatchObject({ x: b.x, y: b.y });
    const again = step(first.state, w, { type: 'move', dir: b.dir, fresh: true });
    expect(again.events.filter((e) => e.type === 'edge' || e.type === 'bump')).toEqual([]);
    let t = first.state;
    for (let i = 0; i < EDGE_EVERY; i++) t = step(t, w, { type: 'tick' }).state;
    expect(edges(step(t, w, { type: 'move', dir: b.dir, fresh: true }).events)).toHaveLength(1);
  });

  it('das Sandrinnsal: 3 bis 5 Körnchen rieseln langsam und gleichmäßig von der Flanke vor die Füße und verblassen', () => {
    expect(GRAINS).toBeGreaterThanOrEqual(3);
    expect(GRAINS).toBeLessThanOrEqual(5);
    const [top, foot] = [[100, 20] as const, [100, 96] as const];
    const grains = sandTrickle(top, foot, 1, false);
    expect(grains).toHaveLength(GRAINS);
    for (const g0 of grains) {
      const g = { ...g0, leaf: { ...g0.leaf! } };
      let y = g.y;
      let last = g.y;
      for (let i = 0; i < 400 && fly([g], 1 / 60).length; i++) {
        expect(g.y).toBeGreaterThan(y); // fällt
        expect(g.vy).toBe(g0.vy); // gleichmäßig, ohne Schwerkraft
        expect(Math.abs(g.x - g0.x)).toBeLessThan(4); // eine schmale Spur, kaum pendelnd
        y = g.y;
        last = g.y;
      }
      expect(last).toBeLessThanOrEqual(foot[1] + 2); // verblasst, wenn es unten ankommt
      expect(last).toBeGreaterThan(foot[1] - 4);
      expect(g0.vy).toBeLessThan(1); // langsam
    }
    // am Rand: von der Flanke (fast zwei Blöcke hoch) bis knapp über den Boden
    const at = (dz: number) => [10, 100 - dz * 40] as const;
    expect(edgeParticles('sand', at, 1, false)).toEqual(sandTrickle(at(1.9), at(0.1), 1, false));
    // mit `top` (knapp über dem gezeichneten Hang, `View2D.edgeTop`) beginnt es dort
    expect(edgeParticles('sand', at, 1, false, [12, 70])).toEqual(sandTrickle([12, 70], at(0.1), 1, false));
    // reduzierte Bewegung: still an der Flanke, kurz
    const still = sandTrickle(top, foot, 1, true);
    expect(still).toHaveLength(GRAINS);
    const moved = fly(
      still.map((p) => ({ ...p })),
      1 / 60,
    );
    expect(moved.map((p) => [p.x, p.y])).toEqual(still.map((p) => [p.x, p.y]));
  });
});

describe('Wüstenwelt, Rand: das Sandrinnsal beginnt am Hang', () => {
  it.each(SEEDS)(
    'Seed %i: ein Viertel Feld am Hang hinauf, nie höher als knapp über dem gezeichneten Hang (vor dem ausgelaufenen Fuß tief, nie in der Luft vor der Düne), höchstens 1,9 über dem Boden',
    (seed) => {
      const w = sandWorld(seed);
      const bad: string[] = [];
      let [contacts, low] = [0, 0];
      for (const [x, y] of bergsOf(w, seed))
        for (const [dx, dy] of Object.values(DIRS)) {
          // die Figur steht daneben (x + dx, y + dy) und läuft dagegen: wie larmic-mitwachsen.ts (`edge`) den Punkt wählt
          if (!standsIn(w, x + dx, y + dy)) continue;
          contacts++;
          const [u, v] = [0.5 + dx * 0.25, 0.5 + dy * 0.25];
          const c = w.cell(x, y);
          const z = trickleTop(w, x, y, u, v)!;
          expect(pack.view!.edgeTop?.(w, x, y, u, v)).toBe(z); // so fragt der Kern das Paket (`View2D.edgeTop`)
          const hang = heightIn(duneSurface(w, x, y), u, v);
          if (z > hang + TRICKLE.lift + 1e-9) bad.push(`${x},${y} ${dx},${dy}: ${z} über ${hang}`);
          if (z > c.h + TRICKLE.most + 1e-9 || z < c.h) bad.push(`${x},${y} ${dx},${dy}: ${z - c.h} über dem Boden`);
          if (z < c.h + 1) low++;
        }
      expect(trickleTop(w, ...w.homes.sand.bed, 0.5, 0.5)).toBeUndefined(); // kein Sandberg
      expect(contacts).toBeGreaterThan(200);
      expect(low).toBeGreaterThan(20); // vor dem ausgelaufenen Fuß beginnt es tief
      expect(bad.slice(0, 10)).toEqual([]);
    },
  );
});

describe('Wüstenwelt, Rand: Sandfahnen auf einigen Gipfeln', () => {
  const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };
  /** Alle Gipfel mit Fahne der Wüste eines Seeds */
  const peaksOf = (w: World, seed: number) => {
    const blocks = new Set(
      bergsOf(w, seed).map(([x, y]) => key(Math.floor(x / PLUME.block), Math.floor(y / PLUME.block))),
    );
    return [...blocks].flatMap((k) => {
      const [bx, by] = k.split(',').map(Number) as [number, number];
      return plumePeaks(w, bx, by);
    });
  };

  /** Ist der Sandberg bei (x, y) mindestens so hoch wie jeder in 3 Feldern ringsum? */
  const highestAround = (w: World, x: number, y: number) => {
    const top = w.cell(x, y).h + bergHeight(w.cell(x, y));
    for (let dy = -3; dy <= 3; dy++)
      for (let dx = -3; dx <= 3; dx++) {
        const n = w.cell(x + dx, y + dy);
        if (n.deco === 'sandberg' && n.h + bergHeight(n) > top) return false;
      }
    return true;
  };

  /** Querformat wie beim Messen (960 × 540): Zoom und Lage der Figur auf dem Bild (wie `frame` und `drawScene`) */
  const LAND = { w: 960, h: 540, zoom: 960 / (18 * 64) } as const;
  /** Bildzeile (Pixel von oben) eines Punkts in Höhe z, Reihe y, wenn die Figur in Reihe fy steht (Kamera auf ihr) */
  const rowOnScreen = (y: number, z: number, fy: number) =>
    LAND.h / 2 + 30 * LAND.zoom + ((y - fy) * TILE_D - z * LEVEL_H) * LAND.zoom;

  /**
   * Höchstens so viele Fahnen je Welt: gemessen in den Seeds 1–20 13 bis 16 Gipfel tief im Wall und (seit der
   * Nachbesserung, auch auf niedrigeren, näheren Buckeln) 2 bis 9 Buckel vorn, zusammen 15 bis 24 (eine auf gut 65
   * Feldern Sandberg)
   */
  const PEAKS_MOST = 25;

  it.each([1, 2, 7, 140])(
    'Seed %i: nur auf einigen Gipfeln tief im Wall (höher als alles ringsum) und Buckeln vorn am Wall, weit auseinander',
    (seed) => {
      const w = sandWorld(seed);
      const peaks = peaksOf(w, seed);
      expect(peaks.length).toBeGreaterThanOrEqual(3);
      expect(peaks.length).toBeLessThanOrEqual(PEAKS_MOST);
      for (const [x, y] of peaks) {
        const c = w.cell(x, y);
        expect(c.deco).toBe('sandberg');
        const front = plumeFront(w, x, y);
        expect(bergHeight(c)).toBeGreaterThanOrEqual(front ? PLUME.front : PLUME.min);
        if (!front) expect(highestAround(w, x, y), `${x},${y}`).toBe(true);
        for (const [px, py] of peaks) if (px !== x || py !== y) expect(Math.hypot(px - x, py - y)).toBeGreaterThan(3);
      }
    },
  );

  it.each([1, 2, 7, 140])(
    'Seed %i: im Querformat (960 × 540) vor den Sandbergen im Bild: wer vor dem Wall darunter steht, sieht die Fahne',
    (seed) => {
      const w = sandWorld(seed);
      const front = peaksOf(w, seed).filter(([x, y]) => plumeFront(w, x, y));
      expect(front.length, `Seed ${seed}`).toBeGreaterThanOrEqual(2);
      const low = Math.min(...plumeParts(0).map((q) => q[2]));
      for (const [x, y] of front) {
        // die Figur auf dem ersten Feld davor (zur Kamera hin), der Fuß der Fahne liegt im Bild
        const fy = Array.from({ length: PLUME.rows }, (_, i) => y + 1 + i).find((r) => standsIn(w, x, r))!;
        const c = w.cell(x, y);
        const row = rowOnScreen(y, c.h + bergHeight(c) - 0.1 + low, fy);
        expect(row, `${x},${y}`).toBeGreaterThan(0);
        expect(row, `${x},${y}`).toBeLessThan(LAND.h / 2);
      }
    },
  );

  /** Ecken der Schweife einer Stufe (vorn, rechts, oben; je Schweif Paar für Paar links und rechts) */
  const cornersOf = (stage: number) =>
    plumeParts(stage).map((p) => {
      const pts = p[10]!.pts;
      return Array.from({ length: pts.length / 3 }, (_, i) => [
        p[0] + pts[i * 3]!,
        p[1] + pts[i * 3 + 1]!,
        p[2] + pts[i * 3 + 2]!,
      ]);
    });

  it('klein: wenige Schweife, knapp zwei Felder lang und höchstens anderthalb Blöcke über dem Gipfel; je Stufe ein Modell', () => {
    for (let s = 0; s < PLUME.stages; s++) {
      expect(plumeParts(s)).toHaveLength(PLUME.bands);
      for (const p of plumeParts(s)) {
        expect(p[10]!.h).toBe(PLUME.thin);
        expect(p[2] + p[5]).toBeLessThanOrEqual(1.5);
      }
      for (const [f, r, z] of cornersOf(s).flat()) {
        expect(f).toBeGreaterThanOrEqual(-0.5);
        expect(f).toBeLessThanOrEqual(1.7);
        expect(Math.abs(r!)).toBeLessThan(0.5);
        expect(z).toBeGreaterThanOrEqual(0);
      }
    }
    expect(PLUME.bands).toBeGreaterThanOrEqual(2);
    expect(PLUME.bands).toBeLessThanOrEqual(4);
  });

  it('ein weicher Schweif: glatt, vorn breit, zur Spitze spitz, flach steigend, unten Ocker, darüber hell; zieht in kleinen Schritten, ruhig', () => {
    for (let s = 0; s < PLUME.stages; s++) {
      const parts = plumeParts(s);
      cornersOf(s).forEach((cs, j) => {
        const widths = Array.from({ length: cs.length / 2 }, (_, i) => cs[i * 2 + 1]![1]! - cs[i * 2]![1]!);
        widths.slice(1).forEach((wd, i) => expect(wd).toBeLessThan(widths[i]!)); // zur Spitze schmaler …
        expect(widths.at(-1)).toBeCloseTo(0, 9); // … und spitz
        expect(widths[0]).toBeGreaterThanOrEqual(0.2); // vorn breit genug, dass man ihn sieht
        expect(cs.at(-1)![2]! - cs[0]![2]!).toBeGreaterThan(0.4); // steigt
        expect(cs.at(-1)![0]! - cs[0]![0]!).toBeGreaterThan(1); // weht mit dem Wind
        expect(parts[j]![6]).toBe(C.fahne[j ? 1 : 0]);
      });
    }
    // von Stufe zu Stufe rückt jede Ecke nur ein kleines Stück (kein Sprung), eine Runde dauert gut 3 s
    for (let s = 0; s < PLUME.stages; s++) {
      const [a, b] = [cornersOf(s).flat(), cornersOf((s + 1) % PLUME.stages).flat()];
      a.forEach((p, i) => expect(Math.hypot(...p.map((v, k) => v - b[i]![k]!))).toBeLessThanOrEqual(0.1));
    }
    expect(PLUME.stages * PLUME.stepMs).toBeGreaterThanOrEqual(3000);
  });

  it('Seed 1, im Querformat vor den Sandbergen im Norden (wo die Bildrate gemessen wird): eine Fahne im Bild', () => {
    const w = sandWorld(1);
    const [bx, by] = w.homes.sand.bed;
    // wie `toRim` in scripts/measure-sand.ts: das freie Feld der Wüste am weitesten im Norden vor den Sandbergen
    let best: [number, number] | undefined;
    for (let y = by - 100; y <= by + 100; y++)
      for (let x = bx - 60; x <= bx + 60; x++) {
        const c = w.cell(x, y);
        if (c.solid || c.ground === 'water' || w.realm(x, y) !== 'sand' || w.cell(x, y - 1).deco !== 'sandberg')
          continue;
        if (!best || y < best[1] || (y === best[1] && Math.abs(x - bx) < Math.abs(best[0] - bx))) best = [x, y];
      }
    const [fx, fy] = best!;
    const low = Math.min(...plumeParts(0).map((q) => q[2]));
    const seen = plumeBodies(w, fx, fy, AT).filter((b) => {
      const row = rowOnScreen(b.y, b.z + low, fy);
      return Math.abs(b.x + 0.5 - (fx + 0.5)) * 64 * LAND.zoom < LAND.w / 2 - 40 && row > 40 && row < LAND.h / 2;
    });
    expect(seen.length, `${fx},${fy}`).toBeGreaterThanOrEqual(1);
  });

  it('als Körper ein Schleier, nur nah um die Figur, oben auf dem Gipfel; wenige Modelle, nie alle im Gleichschritt, still bei reduzierter Bewegung', () => {
    const w = sandWorld(1);
    const peaks = peaksOf(w, 1);
    const [px, py] = peaks[0]!;
    const near = (now: number, o: Partial<RideAt> = {}) => plumeBodies(w, px, py + 3, { ...AT, now, ...o });
    const bodies = near(0);
    expect(bodies.length).toBeGreaterThanOrEqual(1);
    for (const b of bodies) {
      expect(Math.hypot(b.x - px, b.y - py - 3)).toBeLessThanOrEqual(PLUME.near);
      const c = w.cell(b.x, b.y);
      expect(b.z).toBeCloseTo(c.h + bergHeight(c) - 0.1, 5);
      expect(b.foot).toBe(0);
      expect(b.sheer).toBe(true); // durchscheinend, ein Schleier wie im Entwurf …
      expect(b.veil).toBe(true); // … etwas deckender als eine Dachplatte, so sieht man ihn vor dem hellen Hang
      expect(opacityOf(b)).toBe(VEIL);
    }
    expect(plumeBodies(w, w.homes.sand.bed[0], w.homes.sand.bed[1] + 200, AT)).toEqual([]); // weit weg keine
    const keys = new Set<string>();
    for (let now = 0; now < 20_000; now += 37) for (const b of near(now)) keys.add(b.key);
    expect(keys.size).toBeLessThanOrEqual(PLUME.stages);
    expect(near(5000, { reduced: true }).map((b) => b.key)).toEqual(near(0, { reduced: true }).map((b) => b.key));
    expect(near(5000, { calm: true }).map((b) => b.key)).toEqual(near(0, { calm: true }).map((b) => b.key));
    expect(near(5000).map((b) => b.key)).not.toEqual(near(0).map((b) => b.key));
    // die Probe der Sandfahnen aus Aufgabe 0 gibt es nicht mehr: das Paket zeichnet die echten (`bodies`; daneben seit
    // Aufgabe 5 die Knospen im Kakteengarten)
    const s = { ...initialState(w, {}), player: { x: px, y: py + 3, dir: 's' as const } };
    const fahnen = pack.view!.bodies!(s, w, AT).filter((b) => b.id.startsWith('sand:fahne:'));
    expect(fahnen.map((b) => b.id)).toEqual(bodies.map((b) => b.id));
  });
});
