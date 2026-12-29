// Bild der festen Gruppen der Wüstenwelt (#336 R2, Rückmeldung vom 28.12.2026, Vorschlag B), gleich für 2D und 3D
// (Quader `Box` und Körper, Entwurf „Feine Grafik“) – rein, ohne DOM und Three.js:
// - Schirmakazie (`akazie`): schlanker Stamm, der sich oben in zwei Äste teilt, darauf die flache, breite Krone in zwei
//   Lagen Olivgrün; die Krone ist durchscheinend über der Figur (`see`) und wirft keinen Schatten (wie die Wedel der
//   Dattelpalme, `WEDEL`). Von Weitem ein Wegzeichen.
// - Umgefallene Sandsteinsäule (`sandsaeule`, drei Felder): eine runde Säule, halb im Sand, Bänder am Kapitell, das
//   andere Ende gebrochen; oben auf dem mittleren Stück die eigene Hieroglyphe der Wüste: ein Erdmännchen unter einer
//   Sonne (Umbra und Türkis, kein Gold). Sie liegt längs der drei Felder (in jeder Lage der Welt richtig herum).
// - Säulenkaktus (`saeulenkaktus`): schlank, gerippt, mit runden Armen, ohne Stacheln, je Stück anders hoch.
// - Runder Stein (`rundstein`) und Wüstengras (`wuestengras`): drei Büschel feiner Halme in Ocker; das Gras ist ein Körper
//   und wiegt sich, wenn die Figur hineinläuft (sonst still; bei reduzierter Bewegung nie).
// Gold nirgends (Gold nur für Aktion), still, keine Sehenswürdigkeit. Teil des Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Boden und Gruppen)

import type { Fine, Part } from '../../../../lib/games/front';
import { SAND_COLORS as C } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import type { Cell } from '../../mitwachsen-cell';
import { WEDEL } from '../../mitwachsen-home-roof';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import { cellsOf } from '../../mitwachsen-sight';
import type { State } from '../../mitwachsen-state';
import type { Box, DrawDeco } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';

/** Die Arten der Gruppen, die das Paket zeichnet */
export const GRUPPEN_DECOS = ['akazie', 'sandsaeule', 'saeulenkaktus', 'rundstein', 'wuestengras'] as const;

const RINDE: Fine = { skin: 'rinde' },
  SANDSTEIN: Fine = { skin: 'sandstein' },
  BLATT: Fine = { skin: 'blatt' },
  GLATT: Fine = { noShadow: true },
  STEIN: Fine = {};

type Pair = readonly [string, string];
const q = (
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  [side, top]: Pair,
  fine?: Fine,
  see?: true,
): Box => [x, y, z, w, d, h, side, top, see ? 'see' : undefined, fine];
const flat = (c: string): Pair => [c, c];

/* ---------- Schirmakazie ---------- */

/** Maße der Schirmakazie (Blöcke, Felder): Höhe der Gabel, Unterkante der Krone, Dicke einer Lage, Halbmesser quer und tief */
export const AKAZIE = { fork: 1.15, crown: 2.25, layer: 0.12, rx: 1.6, ry: 1.2 } as const;

/**
 * Schirmakazie auf dem Feld (x, y): Stamm aus der Mitte, ab der Gabel zwei Äste schräg nach links und rechts hinauf, die
 * Krone flach und breit wie ein Schirm (unten die große Lage, oben eine kleinere, je aus drei Streifen gestuft rund).
 * Die Krone ist `see` (durchscheinend über der Figur) ohne Schatten (`WEDEL`)
 */
export function akazieBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const [cx, cy] = [x + 0.5, y + 0.5];
  const out: Box[] = [q(cx - 0.11, cy - 0.11, h, 0.22, 0.22, AKAZIE.fork, C.akazieStamm, RINDE)];
  // zwei Äste: kleine Stücke, die nach außen und oben wandern, bis unter die Krone
  const steps = 6;
  const rise = (AKAZIE.crown - AKAZIE.fork) / steps;
  for (const side of [-1, 1])
    for (let i = 0; i < steps; i++) {
      const off = side * (0.1 + i * 0.13);
      out.push(
        q(cx + off - 0.08, cy - 0.08, h + AKAZIE.fork + i * rise, 0.16, 0.16, rise + 0.04, C.akazieStamm, RINDE),
      );
    }
  // die Krone: zwei Lagen, je drei Streifen von breit und flach bis schmal und tief (rund von oben)
  const disc = (z: number, sx: number, sy: number, [side, top]: Pair) => {
    for (const [fx, fy] of [
      [1, 0.45],
      [0.8, 0.78],
      [0.5, 1],
    ] as const) {
      const [w, d] = [2 * AKAZIE.rx * sx * fx, 2 * AKAZIE.ry * sy * fy];
      out.push(q(cx - w / 2, cy - d / 2, z, w, d, AKAZIE.layer, [side, top], WEDEL, true));
    }
  };
  disc(h + AKAZIE.crown, 1, 1, [C.akazieKrone[0], C.akazieKrone[0]]);
  disc(h + AKAZIE.crown + AKAZIE.layer, 0.72, 0.7, [C.akazieKrone[0], C.akazieKrone[1]]);
  return out;
}

/* ---------- Umgefallene Säule ---------- */

/** Halbmesser der Säule (Felder), so hoch liegt ihre Achse über dem Boden (halb im Sand) */
export const SAEULE = { r: 0.4, axis: 0.12 } as const;

/** Liegt die Säule auf diesem Feld von West nach Ost (sonst von Nord nach Süd)? */
const eastWest = (world: World, x: number, y: number) =>
  world.cell(x - 1, y).deco === 'sandsaeule' || world.cell(x + 1, y).deco === 'sandsaeule';

/**
 * Stück der umgefallenen Säule auf dem Feld (x, y) (`note` 0 gebrochener Fuß, 1 Mitte mit der Hieroglyphe obenauf,
 * 2 Kapitell mit Bändern): runder Querschnitt in drei Stufen, der untere Teil im Sand (abgeschnitten am Boden)
 */
export function saeuleBoxes(world: World, c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const ew = eastWest(world, x, y);
  const part = c.note ?? 1;
  // ein Stück längs der Säule: `a0` … `a1` längs (0 … 1), quer `half` um die Mitte, von `z0` bis `z1` über dem Boden
  const along = (a0: number, a1: number, half: number, z0: number, z1: number, colors: Pair, fine?: Fine): Box =>
    ew
      ? q(x + a0, y + 0.5 - half, h + z0, a1 - a0, 2 * half, z1 - z0, colors, fine)
      : q(x + 0.5 - half, y + a0, h + z0, 2 * half, a1 - a0, z1 - z0, colors, fine);
  const { r, axis } = SAEULE;
  const [a0, a1] = part === 0 ? [0.12, 1] : [0, part === 2 ? 0.86 : 1]; // gebrochener Fuß, sonst bis an die Kante
  const out: Box[] = [
    along(a0, a1, r, 0, axis + r * 0.45, C.saeule, SANDSTEIN), // breit unten (im Sand)
    along(a0, a1, r * 0.8, axis + r * 0.45, axis + r * 0.8, C.saeule, SANDSTEIN), // gerundet
    along(a0 + 0.02, a1 - 0.02, r * 0.5, axis + r * 0.8, axis + r, C.saeule, SANDSTEIN), // oben schmal
  ];
  if (part === 0) out.push(along(0.04, 0.16, r * 0.6, 0, axis + r * 0.55, C.saeuleBand, SANDSTEIN)); // Bruchkante
  if (part === 2)
    out.push(
      along(0.1, 0.18, r * 0.88, 0, axis + r * 0.9, C.saeuleBand, SANDSTEIN), // Band
      along(0.26, 0.32, r * 0.86, 0, axis + r * 0.88, C.saeuleBand, SANDSTEIN), // Band
      along(0.82, 1, r * 1.15, 0, axis + r * 1.05, C.saeule, SANDSTEIN), // Kapitell, breiter
    );
  if (part === 1) out.push(...glyphe(x, y, h + axis + r, ew));
  return out;
}

/**
 * Die eigene Hieroglyphe obenauf auf dem mittleren Stück: ein Erdmännchen (Kopf, Leib, Füße, Schwanz) unter einer Sonne,
 * als flache Plättchen in Umbra und Türkis; längs der Säule gelesen
 */
function glyphe(x: number, y: number, z: number, ew: boolean): Box[] {
  const [umbra, tuerkis] = C.glyphe;
  // [längs, quer, lang, breit] auf dem Rücken der Säule (quer −0,2 … 0,2), Farbe
  const bits: readonly (readonly [number, number, number, number, string])[] = [
    [0.18, -0.06, 0.12, 0.12, tuerkis], // Sonne
    [0.38, -0.04, 0.08, 0.08, umbra], // Kopf
    [0.46, -0.05, 0.22, 0.1, umbra], // Leib
    [0.68, -0.12, 0.06, 0.08, umbra], // Fuß
    [0.68, 0.03, 0.06, 0.08, umbra], // Fuß
    [0.56, 0.05, 0.05, 0.12, umbra], // Schwanz
  ];
  return bits.map(([a, b, l, w, color]) =>
    ew
      ? q(x + a, y + 0.5 + b, z, l, w, 0.006, flat(color), GLATT)
      : q(x + 0.5 + b, y + a, z, w, l, 0.006, flat(color), GLATT),
  );
}

/* ---------- Säulenkaktus ---------- */

/** Höhe je Säulenkaktus (`note` 0 … 2) */
export const KAKTUS_HOCH = [1.45, 1.85, 1.1] as const;

/**
 * Schlanker Säulenkaktus: ein gerippter Stamm mit rundem Kopf, ein oder zwei runde Arme (erst zur Seite, dann hinauf),
 * ohne Stacheln
 */
export function saeulenkaktusBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const n = c.note ?? 0;
  const tall = KAKTUS_HOCH[n % KAKTUS_HOCH.length]!;
  const [cx, cy] = [x + 0.5, y + 0.5];
  const [side, top] = C.saeulenkaktus;
  const g = (bx: number, by: number, z: number, w: number, d: number, hh: number) =>
    q(cx + bx, cy + by, h + z, w, d, hh, [side, top], BLATT);
  const out: Box[] = [
    g(-0.15, -0.15, 0, 0.3, 0.3, tall - 0.1), // Stamm
    g(-0.11, -0.11, tall - 0.1, 0.22, 0.22, 0.1), // runder Kopf
    q(cx - 0.03, cy + 0.15, h + 0.1, 0.06, 0.004, tall - 0.3, flat(top), GLATT), // Rippe vorn, heller
  ];
  // Arme: rechts (alle), links (die beiden höheren); je ein Stück zur Seite, dann hinauf mit rundem Ende
  const arm = (dir: number, at: number, up: number) =>
    out.push(
      g(dir > 0 ? 0.15 : -0.37, -0.09, at, 0.22, 0.18, 0.18),
      g(dir > 0 ? 0.25 : -0.43, -0.09, at + 0.18, 0.18, 0.18, up),
      g(dir > 0 ? 0.27 : -0.41, -0.07, at + 0.18 + up, 0.14, 0.14, 0.06),
    );
  arm(1, tall * 0.4, tall * 0.28);
  if (n !== 2) arm(-1, tall * 0.55, tall * 0.2);
  return out;
}

/* ---------- Runder Stein ---------- */

/** Runder Stein: drei Lagen, jede schmaler (rund von der Seite und von oben) */
export function rundsteinBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  return [
    q(x + 0.2, y + 0.28, h, 0.6, 0.48, 0.18, C.rundstein, STEIN),
    q(x + 0.26, y + 0.32, h + 0.18, 0.48, 0.4, 0.12, C.rundstein, STEIN),
    q(x + 0.34, y + 0.38, h + 0.3, 0.32, 0.28, 0.06, C.rundstein, STEIN),
  ];
}

/** Dinge der Gruppen in 2D und 3D (das Wüstengras ist ein Körper, `grasBodies`) */
export const gruppenDeco: DrawDeco = (world, c, x, y) => {
  switch (c.deco) {
    case 'akazie':
      return akazieBoxes(c, x, y);
    case 'sandsaeule':
      return saeuleBoxes(world, c, x, y);
    case 'saeulenkaktus':
      return saeulenkaktusBoxes(c, x, y);
    case 'rundstein':
      return rundsteinBoxes(c, x, y);
    case 'wuestengras':
      return [];
    default:
      return null;
  }
};

/* ---------- Wüstengras ---------- */

/** So weit (Schachbrett, Felder) um die Figur zeichnet das Bild das Gras (am Zeltbett keins: Bildrate) */
export const GRAS_SEE = 12;
/** So lange (ms) wiegt sich das Gras, nachdem die Figur hineingelaufen ist, so schnell, so weit (Felder oben) */
export const SWAY = { ms: 1600, period: 620, lean: 0.12, steps: 4 } as const;

/** Halme eines Büschels: [quer, tief, Höhe, Ton] relativ zur Mitte */
const HALME: readonly (readonly [number, number, number, number])[] = [
  [-0.2, -0.04, 0.42, 0],
  [-0.1, -0.14, 0.6, 1],
  [0.02, 0.02, 0.52, 2],
  [0.12, -0.1, 0.64, 1],
  [0.22, 0.06, 0.4, 0],
  [-0.04, -0.22, 0.46, 2],
  [0.08, 0.14, 0.36, 1],
  [-0.16, 0.12, 0.38, 2],
  [0.18, -0.2, 0.44, 0],
];

const grasMemo = new Map<number, readonly Part[]>();
/**
 * Ein Büschel Wüstengras, um `lean` (Stufe −steps … steps) geneigt: jeder Halm aus zwei Stücken, das obere seitlich
 * versetzt (so neigt er sich, ohne schief zu sein)
 */
export function grasModel(lean: number): readonly Part[] {
  let parts = grasMemo.get(lean);
  if (parts) return parts;
  const off = (lean / SWAY.steps) * SWAY.lean;
  parts = HALME.flatMap(([r, f, tall, tone]): Part[] => {
    const color = C.gras[tone]!;
    const low = tall * 0.55;
    return [
      [f - 0.03, r - 0.03, 0, 0.06, 0.06, low, color, color, undefined, BLATT],
      [f - 0.025, r - 0.025 + off, low, 0.05, 0.05, tall - low, color, color, undefined, BLATT],
    ];
  });
  grasMemo.set(lean, parts);
  return parts;
}

/** Stufe der Neigung (−steps … steps), `t` ms nachdem die Figur hineingelaufen ist: schwingt aus, dann still */
export function swayStep(t: number): number {
  if (t < 0 || t >= SWAY.ms) return 0;
  const fade = 1 - t / SWAY.ms;
  return Math.round(SWAY.steps * fade * Math.sin((2 * Math.PI * t) / SWAY.period));
}

/** Die Büschel Wüstengras dieser Welt (Felder, vom Zeltbett aus gesucht, je Welt einmal) */
export const grasOf = (world: World) => cellsOf(world, 'sand', 'sand:wuestengras', (c) => c.deco === 'wuestengras');

const entered = new WeakMap<World, { at: string; since: number }>();
/**
 * Körper des Wüstengrases je Bild: je Büschel bis `GRAS_SEE` um die Figur; läuft die Figur auf ein Büschel, wiegt es
 * sich (`swayStep`), sonst steht es still. Bei reduzierter Bewegung und „Kamera bewegen: aus“ immer still
 */
export function grasBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const { x: px, y: py } = state.player;
  const [fx, fy] = [Math.round(px), Math.round(py)];
  const here = `${fx},${fy}`;
  const was = entered.get(world);
  if (world.cell(fx, fy).deco === 'wuestengras' && was?.at !== here) entered.set(world, { at: here, since: at.now });
  else if (world.cell(fx, fy).deco !== 'wuestengras' && was && at.now - was.since > SWAY.ms) entered.delete(world);
  const still = at.reduced || !!at.calm;
  const out: RideBody[] = [];
  for (const [x, y] of grasOf(world)) {
    if (Math.max(Math.abs(x - fx), Math.abs(y - fy)) > GRAS_SEE) continue;
    const mine = entered.get(world);
    const lean = !still && mine?.at === `${x},${y}` ? swayStep(at.now - mine.since) : 0;
    const z = world.cell(x, y).h;
    out.push({
      id: `sand:gras:${x},${y}`,
      key: `sand:gras:${lean}`,
      x,
      y,
      z,
      dir: 'e',
      parts: grasModel(lean),
      foot: 0,
    });
  }
  return out;
}
