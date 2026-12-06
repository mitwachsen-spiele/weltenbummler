// Feuer der Lava-Welt (#137 Aufgabe 3 „Rot und Feuer“; Entscheidung des Vaters vom 06.12.2026: „es ist eine Lava- und
// Feuerwelt“, die alte Regel „kein Rot, keine Flamme“ gilt hier nicht mehr), gleich für 2D und 3D – rein, ohne DOM und
// Three.js. Bausteine: die Flammenzunge (`tongue`, unten Rot, darüber Orangerot und Honig, die Spitze gelbweiß, nach
// oben schmaler) und der Funke (`SPARK`). Damit:
// - Flammen auf den Kronen der Glutbäume (am Tag klein und fest in der Krone, `treeFlames`; am Abend groß über der
//   leuchtenden Krone, `litFlames`), die sich langsam wiegen (`sway`, alle `LAVA_TIMES.flacker` ms eine Stufe);
// - kleine Flammen über den Fontänen am Ufer des Glutsees, solange sie hüpfen (`hopFlames`);
// - Funkenschauer aus dem Herz des Glutsterns, etwa alle 10 bis 16 s (`sternFunken`);
// - Glutfunken, die über der Lava nah bei der Figur einzeln langsam aufsteigen und vergehen (`glutFunken`).
// Ruhig: wenige Teile, langsames Wiegen, kein Flackersturm; stumm (es klingt nur, was das Kind auslöst). Bei reduzierter
// Bewegung und „Kamera bewegen: aus“ keine Teilchen und stehende Flammen; im Schlaf ruhen Funken und Schauer. Nichts
// davon liegt auf Begehbarem oder macht Licht auf dem Boden. Teil des Welt-Pakets der Lava-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, „Feuer“)

import type { Part } from '../../../../lib/games/front';
import { hash } from '../../../../lib/games/rng';
import { dress } from '../../../../data/games/mitwachsen-fine';
import type { Point } from '../../../../data/games/mitwachsen';
import { LAVA, LAVA_COLORS as C, LAVA_TIMES as T } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import { LAVA_TOP, type World } from '../../mitwachsen-world';
import { fieldsOf, inLava } from './mitwachsen-lava-wetter';

const F = C.orte.flame;

/** Steht das Feuer still (reduzierte Bewegung, „Kamera bewegen: aus“)? Dann keine Teilchen, Flammen ohne Wiegen */
export const stillFire = (at: Pick<RideAt, 'reduced' | 'calm'>) => at.reduced || !!at.calm;

/** Stufe des Wiegens einer Flamme (0 … 2) zur Zeit `now`, `shift`: eigener Versatz; still immer die Mitte (1) */
export function sway(now: number, still: boolean, shift = 0): number {
  if (still) return 1;
  const k = Math.floor((now + shift) / T.flacker);
  return [0, 1, 2, 1][((k % 4) + 4) % 4]!; // hin, Mitte, her, Mitte: weich, nie ein Sprung über zwei Stufen
}

/**
 * Flammenzunge, `t` Blöcke hoch, `w` breit, Wiegen `f` (0 … 2): unten ein breiter roter Fuß, darüber Orangerot, Honig
 * und eine gelbweiße Spitze, nach oben schmaler; das Wiegen neigt die oberen Teile ein wenig. Nur die Spitze leuchtet
 * weich (`halo`, kompakt). Mitte unten bei (0, 0, 0); je Art einmal gebaut
 */
const TONGUES = new Map<string, readonly Part[]>();
export function tongue(t: number, f: number, w = 0.4): readonly Part[] {
  const k = `${t.toFixed(3)}:${f}:${w}`;
  let parts = TONGUES.get(k);
  if (parts) return parts;
  const lean = (f - 1) * 0.06 * w;
  const h = w / 2;
  parts = dress(
    [
      [-h, -h, 0, w, w, t * 0.4, F.red, F.ember],
      [-0.75 * h + lean, -0.75 * h, t * 0.3, 1.5 * h, 1.5 * h, t * 0.35, F.ember, F.honey],
      [-0.45 * h + 2 * lean, -0.45 * h, t * 0.6, 0.9 * h, 0.9 * h, t * 0.28, F.honey, F.tip],
      [-0.2 * h + 3 * lean, -0.2 * h, t * 0.85, 0.4 * h, 0.4 * h, t * 0.15 + 0.04, F.tip, F.tip],
    ],
    { [F.tip]: { halo: true } },
  );
  TONGUES.set(k, parts);
  return parts;
}

/** Ein Funke: ein Würfelchen in Honig mit gelbweißer Oberseite */
export const SPARK: readonly Part[] = [[-0.035, -0.035, 0, 0.07, 0.07, 0.07, C.orte.spark[0], C.orte.spark[1]]];
/** Ein Glutfunke, der vergeht (Stufe 0 hell … 2 klein und rot) */
const EMBERS: readonly (readonly Part[])[] = [
  [[-0.035, -0.035, 0, 0.07, 0.07, 0.07, C.orte.spark[0], C.orte.spark[1]]],
  [[-0.03, -0.03, 0, 0.06, 0.06, 0.06, C.orte.ember[0], C.orte.ember[1]]],
  [[-0.025, -0.025, 0, 0.05, 0.05, 0.05, F.red, C.orte.ember[0]]],
];
export const emberParts = (stage: number) => EMBERS[Math.max(0, Math.min(2, stage))]!;

/* ---------- Glutbäume ---------- */

/** Wo die drei Flammen auf der Krone eines Glutbaums stehen [quer, nach vorn, Größe] (Mitte des Felds) */
const CROWN_FIRE = [
  [0, 0, 1],
  [-0.2, 0.12, 0.7],
  [0.18, -0.1, 0.75],
] as const;
/** Oberkante der Krone eines Glutbaums über seinem Feld (`treeBoxes` in mitwachsen-lava-wetter-look.ts) */
export const CROWN_TOP = 1.85;

/**
 * Flammen der Krone am Tag (fest, klein, in den Kasten der Krone gesetzt; Quader im Feld wie `treeBoxes`): drei kurze
 * Zungen ohne Leuchten
 */
export function treeFlameBoxes(x: number, y: number, h: number): Part[] {
  return CROWN_FIRE.flatMap(([dx, dy, s]) =>
    tongue(0.32 * s, 1, 0.22 * s).map((p): Part => [
      x + 0.5 + dx + p[0],
      y + 0.5 + dy + p[1],
      h + CROWN_TOP - 0.06 + p[2],
      p[3],
      p[4],
      p[5],
      p[6],
      p[7],
    ]),
  );
}

/**
 * Flammen über der leuchtenden Krone am Abend (Teile eines Körpers in der Mitte des Felds): drei Zungen, die sich
 * langsam wiegen, die mittlere am größten (Wiegen `f`, je Zunge versetzt)
 */
const LIT = new Map<number, readonly Part[]>();
export function litFlames(f: number): readonly Part[] {
  let parts = LIT.get(f);
  if (parts) return parts;
  parts = CROWN_FIRE.flatMap(([dx, dy, s], i) =>
    tongue(0.62 * s, (f + i) % 3, 0.34 * s).map((p): Part => [
      dx + p[0],
      dy + p[1],
      CROWN_TOP + 0.02 + p[2],
      p[3],
      p[4],
      p[5],
      p[6],
      p[7],
      p[8],
      p[9],
    ]),
  );
  LIT.set(f, parts);
  return parts;
}

/* ---------- Fontänen am Ufer: kleine Flammen ---------- */

/**
 * Kleine Flamme über einer Fontäne am Ufer (x, y), solange ihre Würfelchen hüpfen: so hoch wie das höchste (`lift`,
 * 0 … 1, in vier Stufen), keine, wenn keins hüpft
 */
export function hopFlame(k: number, x: number, y: number, lifts: readonly (number | null)[], at: RideAt): RideBody[] {
  const top = Math.max(0, ...lifts.map((l) => l ?? 0));
  const s = Math.round(top * 4);
  if (!s) return [];
  const f = sway(at.now, false, k * 97);
  return [
    {
      id: `lava:huepfer:flamme:${k}`,
      key: `lava:huepfer:flamme:${s}:${f}`,
      x,
      y,
      z: LAVA_TOP,
      dir: 's',
      parts: tongue(0.15 * s, f, 0.3),
      foot: 0,
    },
  ];
}

/* ---------- Funkenschauer am Glutstern ---------- */

/**
 * Wie weit der Funkenschauer am Glutstern zur Zeit `now` ist (0 … 1 über `funken[2]` ms), null: gerade keiner. Runde r
 * beginnt bei r · `funken[0]` ms, versetzt um bis zu ± `funken[1]` ms (fest je Runde): nie im Takt
 */
export function funkenAt(now: number): number | null {
  const [every, jitter, show] = T.funken;
  const k = Math.floor(now / every);
  for (const r of [k + 1, k, k - 1]) {
    const start = r * every + ((hash(137, r, 3) % (2 * jitter + 1)) - jitter);
    const t = now - start;
    if (t >= 0 && t < show) return t / show;
  }
  return null;
}

/** So viele Funken hat ein Schauer */
export const SHOWER = 6;

/**
 * Funken eines Schauers aus dem Herz des Glutsterns (x, y, Höhe z) bei Fortschritt `p`: jeder steigt schräg auf (bis
 * 1,4 Blöcke) und geht dabei auseinander, je Funke etwas später; oben vergeht er
 */
export function showerBodies(x: number, y: number, z: number, p: number, id = 'lava:schauer'): RideBody[] {
  const out: RideBody[] = [];
  for (let i = 0; i < SHOWER; i++) {
    const r = (p - i * 0.06) / 0.65;
    if (r <= 0 || r >= 1) continue;
    const ang = (i * 2 * Math.PI) / SHOWER + 0.4;
    out.push({
      id: `${id}:${i}`,
      key: `lava:glutfunke:${Math.min(2, Math.floor(r * 3))}`,
      x: x + Math.cos(ang) * 0.4 * r,
      y: y + Math.sin(ang) * 0.4 * r,
      z: z + 0.3 + 1.4 * r - 0.5 * r * r,
      dir: 's',
      parts: emberParts(Math.floor(r * 3)),
      foot: 0,
    });
  }
  return out;
}

/** Lage des Glutsterns als Liste (fest, so merkt `fieldsOf` sie je Welt einmal) */
const STAR = [LAVA.orte.glutriss] as const;
/** Feld des Glutsterns in dieser Welt, null, wenn dort keiner steht */
export function sternOf(world: World): Point | null {
  const p = fieldsOf(world, STAR)[0];
  return p && world.cell(...p).deco === 'glutstern' ? p : null;
}

/* ---------- Glutfunken über der Lava ---------- */

/** So viele Glutfunken gibt es höchstens zugleich, so weit (Felder) um die Figur steigen sie auf */
export const EMBER_SLOTS = 6;
export const EMBER_REACH = 7;

/** Lavafelder der Lava-Welt nah um die Figur (je Welt und Feld der Figur einmal gesucht) */
const near = new WeakMap<World, { at: string; cells: readonly Point[] }>();
export function lavaNear(world: World, px: number, py: number): readonly Point[] {
  const at = `${px},${py}`;
  const known = near.get(world);
  if (known?.at === at) return known.cells;
  const cells: Point[] = [];
  for (let y = py - EMBER_REACH; y <= py + EMBER_REACH; y++)
    for (let x = px - EMBER_REACH; x <= px + EMBER_REACH; x++) {
      const c = world.cell(x, y);
      if (c.ground === 'lava' && c.region === 'lava') cells.push([x, y]);
    }
  near.set(world, { at, cells });
  return cells;
}

/**
 * Glutfunke `k` zur Zeit `now`: in welcher Runde und wie weit (0 … 1), null zwischen zwei Funken. Funke k kommt alle
 * `glut[0]` + k · `glut[1]` ms (je eigener Versatz) und steigt `glut[2]` ms lang: So steigen sie einzeln, nie zugleich
 */
export function emberAt(k: number, now: number): { round: number; p: number } | null {
  const [base, step, life] = T.glut;
  const period = base + k * step;
  const t = now + (hash(137, k, 5) % period);
  const round = Math.floor(t / period);
  const p = (t - round * period) / life;
  return p < 1 ? { round, p } : null;
}

/**
 * Glutfunken über der Lava nah bei der Figur: einzeln, langsam, leicht seitlich wiegend, oben vergehen sie (hell, dann
 * Orangerot, dann ein kleines Rot). Jede Runde sucht sich ein Funke ein anderes Lavafeld; keine, wo keine Lava ist
 */
export function glutFunken(state: State, world: World, at: RideAt): RideBody[] {
  const { x: px, y: py } = state.player;
  const cells = lavaNear(world, Math.round(px), Math.round(py));
  if (!cells.length) return [];
  const out: RideBody[] = [];
  for (let k = 0; k < EMBER_SLOTS; k++) {
    const e = emberAt(k, at.now);
    if (!e) continue;
    const h = hash(137, k, e.round);
    const [x, y] = cells[h % cells.length]!;
    const ox = ((h >>> 8) % 60) / 100 - 0.3;
    const oy = ((h >>> 16) % 60) / 100 - 0.3;
    out.push({
      id: `lava:glut:${k}`,
      key: `lava:glutfunke:${Math.min(2, Math.floor(e.p * 3))}`,
      x: x + ox + 0.12 * Math.sin(e.p * Math.PI * 2 + k),
      y: y + oy,
      z: LAVA_TOP + 0.15 + 1.9 * e.p,
      dir: 's',
      parts: emberParts(Math.floor(e.p * 3)),
      foot: 0,
    });
  }
  return out;
}

/**
 * Feuer der Lava-Welt je Bild: Funkenschauer am Glutstern und Glutfunken über der Lava (Flammen an Glutbäumen und
 * Fontänen zeichnen ihre Körper selbst). Stumm; keine bei reduzierter Bewegung, ruhiger Kamera, im Schlaf und außerhalb
 */
export function feuerBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  if (stillFire(at) || state.sleeping || !inLava(world, state)) return [];
  const out = glutFunken(state, world, at);
  const p = funkenAt(at.now);
  const star = p === null ? null : sternOf(world);
  if (p !== null && star) out.push(...showerBodies(star[0], star[1], world.cell(...star).h, p));
  return out;
}
