// Die Tür zur Eisgrotte im Bild (#255 X3b), gleich für 2D und 3D – rein, ohne DOM und Three.js: der Spalt im Fuß des
// Eisfalls hinter dem Eis-Portal und das Eisbärkind davor, als Körper (`View2D.bodies`, wie die Tür zum Garten oben).
// Eigene Formen, kein Gold (Gold nur für Aktionen), kein Rot.
// - Schlafend (Hub-Seite: „Schlafend ist der Spalt mit Raureif zu, das Eisbärkind schläft davor“): ein Block aus dem Eis
//   des Falls mit einem schmalen, dunkelblauen Spalt in der Mitte, über ihm eine Decke aus Raureif (weiße Kristalle).
//   Rechts davor liegt das Eisbärkind eingerollt, die Augen zu.
// - Wach (über Schlaf, Tür-Kette #255 K2; „Wach schimmert er türkis, das Eisbärkind winkt“): Der Raureif ist fort, der
//   Spalt leuchtet von innen türkis (weicher Schein), davor ein türkiser Schimmer auf dem Eis. Das Eisbärkind sitzt und
//   winkt langsam mit einer Tatze (zwei Bilder, nie im Takt eines Tons); bei reduzierter Bewegung und „Kamera bewegen:
//   aus“ hält es die Tatze still oben. Über dem Spalt der weiße Wach-Stern wie an jeder wachen Tür
//   (mitwachsen-inside-stern.ts).
// - Das Andenken (#255 X3d, Hub-Seite: „Ruhiges Ende: Andenken draußen: Der Eisfall schimmert von da an türkis“): Hat
//   Jonas drinnen die große Flocke zum Leuchten gebracht (`keepsakes`), ziehen für immer türkise, leuchtende Adern durch
//   den Eisfall links, rechts und über dem Spalt, dazwischen ein paar helle Glitzer. Nur Bild, kein Feld ändert sich, kein
//   Tier.
// Nur mit dem Schalter `EISGROTTE_LIVE` (sonst gibt es den Spalt nicht, `spaltOn`). Wo er sitzt, sagt die Tür, die die
// Welt gelegt hat (`World.insides`, `spaltOf`), nicht ein zweites Suchen auf der Karte.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Eisgrotte: Tür und Zone 1 (#255 X3b)“)

import type { Point } from '../../../../data/games/mitwachsen';
import type { Dir, Fine, Part } from '../../../../lib/games/front';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { starStep, sternParts } from '../../mitwachsen-inside-stern';
import { keepsakes } from '../../mitwachsen-stage-door';
import { spaltOn, spaltWach, type Spalt } from './mitwachsen-eisgrotte-tuer';

/** Farben der Tür: Eis des Falls (schlafend blasser), Spalt, Raureif, Schimmer, das Eisbärkind; kein Gold, kein Rot */
export const SPALT_COLORS = {
  ice: ['#9cc8e4', '#a8d8f0'],
  iceTop: ['#d8ecf8', '#e4f6ff'],
  vein: '#7fe0e0',
  crack: ['#2f5f88', '#5fe6e0'],
  crackCore: '#c8fff8',
  frost: '#f4faff',
  frostDim: '#dbe9f4',
  shimmer: '#8ff0e8',
  keepsake: '#7fe8e0',
  keepsakeGlint: '#e8fffc',
  fur: '#f6f4ee',
  furShade: '#e2ded4',
  nose: '#3a4250',
  eye: '#2c3440',
  paw: '#e8e4da',
} as const;
const C = SPALT_COLORS;
const GLOW: Fine = { halo: true, noShadow: true };
const ICE: Fine = { skin: 'eisblock' };

/** Ein Quader im Körper (Blick nach vorn, zum Becken): vorn, rechts, unten, tief, breit, hoch */
const q = (
  f: number,
  r: number,
  z: number,
  d: number,
  w: number,
  h: number,
  color: string,
  top?: string,
  fine?: Fine,
  face?: 'f',
): Part => [f, r, z, d, w, h, color, top ?? color, face, fine];

/**
 * Maße des Blocks im Fuß des Falls (Felder, um die Mitte der zwei Felder des Spalts, vorn zum Becken): hinten bündig mit
 * dem Fall, `depth` tief, `h` hoch (der Fall dahinter ist 5 über dem Boden, so ist der Block ein Stück von ihm); der
 * Spalt `crack` breit und hoch, mitten im Block
 */
export const SPALT_BLOCK = { depth: 0.62, h: 3.1, crack: { w: 0.34, h: 2.3 } } as const;

/**
 * Der Block mit dem Spalt (zwei Felder breit): Eis des Falls mit türkisen Adern, in der Mitte der Spalt. Schlafend dunkel
 * und mit Raureif verhangen (weiße Platten und kleine Kristalle), wach leuchtet der Spalt von innen türkis
 */
export function spaltParts(wach: boolean): Part[] {
  const i = wach ? 1 : 0;
  const { depth, h, crack } = SPALT_BLOCK;
  const front = -0.5 + depth; // Vorderseite des Blocks
  const out: Part[] = [
    // der Block in zwei Stufen (unten breit, oben etwas schmaler), so wirkt er wie herabgeflossenes Eis
    q(-0.5, -1, 0, depth, 2, h * 0.62, C.ice[i], C.iceTop[i], ICE),
    q(-0.5, -0.9, h * 0.62, depth - 0.12, 1.8, h * 0.38, C.ice[i], C.iceTop[i], ICE),
    // drei türkise Adern im Eis (schräg versetzt), nur Bild
    q(front - 0.01, -0.82, 0.5, 0.02, 0.05, 1.4, C.vein),
    q(front - 0.01, 0.62, 0.9, 0.02, 0.05, 1.1, C.vein),
    q(front - 0.13, -0.6, h * 0.62 + 0.3, 0.02, 0.05, 0.7, C.vein),
    // der Spalt: eine schmale, hohe Öffnung in der Mitte, innen tief
    q(front - 0.05, -crack.w / 2, 0, 0.07, crack.w, crack.h, C.crack[i], C.crack[i], wach ? GLOW : undefined),
  ];
  if (wach) {
    // innen hell, der Schein des Bergs (leuchtet weich), davor ein flacher Schimmer auf dem Eis
    out.push(q(front - 0.02, -crack.w / 4, 0.2, 0.05, crack.w / 2, crack.h - 0.5, C.crackCore, C.crackCore, GLOW));
    out.push(q(front, -0.45, 0, 0.42, 0.9, 0.012, C.shimmer, C.shimmer, GLOW));
    return out;
  }
  // der Raureif: eine helle Decke vor dem Spalt, darauf kleine Kristalle, verschieden hoch
  out.push(q(front - 0.02, -crack.w / 2 - 0.06, 0, 0.06, crack.w + 0.12, crack.h + 0.08, C.frostDim, C.frost));
  for (let k = 0; k < 6; k++) {
    const r = -0.28 + k * 0.11;
    const z = 0.25 + ((k * 37) % 5) * 0.4;
    out.push(q(front + 0.03, r, z, 0.06, 0.08, 0.08, C.frost));
  }
  return out;
}

/** Wo das Eisbärkind liegt oder sitzt: rechts vor dem Block, auf dem rechten Feld des Spalts (vorn, rechts) */
export const BAER_AT = { f: 0.3, r: 0.62 } as const;

/** Das Eisbärkind winkt so langsam: ein Bild je `BAER_WAVE` ms (Tatze oben, Tatze halb), nie im Takt eines Tons */
export const BAER_WAVE = 900;

/**
 * Das Eisbärkind als Teile um seinen Platz (Blick nach vorn): schlafend eingerollt (ein runder Rücken, der Kopf auf den
 * Tatzen, die Augen zu), wach sitzend mit runden Ohren, schwarzer Nase und Punkt-Augen; `paw` hebt die rechte Tatze
 * (0 unten, 1 halb, 2 oben)
 */
export function baerParts(wach: boolean, paw: 0 | 1 | 2 = 0): Part[] {
  if (!wach)
    return [
      q(-0.2, -0.24, 0, 0.36, 0.48, 0.2, C.furShade, C.fur),
      q(-0.16, -0.2, 0.2, 0.28, 0.4, 0.08, C.fur),
      // der Kopf auf den Tatzen, vorn links, die Augen zu (Striche), die Nase
      q(0.1, -0.26, 0, 0.18, 0.2, 0.16, C.fur),
      q(0.27, -0.21, 0.09, 0.02, 0.05, 0.015, C.eye, C.eye, undefined, 'f'),
      q(0.27, -0.12, 0.09, 0.02, 0.05, 0.015, C.eye, C.eye, undefined, 'f'),
      q(0.27, -0.18, 0.04, 0.03, 0.04, 0.03, C.nose, C.nose, undefined, 'f'),
      q(0.18, -0.29, 0.16, 0.05, 0.05, 0.04, C.furShade), // Ohr
      q(0.18, -0.13, 0.16, 0.05, 0.05, 0.04, C.furShade),
      q(0.14, 0.02, 0, 0.12, 0.14, 0.06, C.paw), // Tatzen vorn
    ];
  const up = paw * 0.18;
  return [
    q(-0.16, -0.16, 0, 0.3, 0.32, 0.34, C.furShade, C.fur), // Körper sitzend
    q(-0.1, -0.12, 0.34, 0.22, 0.24, 0.06, C.fur),
    q(-0.08, -0.12, 0.38, 0.22, 0.24, 0.22, C.fur), // Kopf
    q(-0.02, -0.15, 0.58, 0.06, 0.07, 0.06, C.furShade), // Ohren
    q(-0.02, 0.08, 0.58, 0.06, 0.07, 0.06, C.furShade),
    q(0.14, -0.06, 0.44, 0.06, 0.12, 0.08, C.fur), // Schnauze
    q(0.2, -0.02, 0.48, 0.02, 0.04, 0.03, C.nose, C.nose, undefined, 'f'),
    q(0.13, -0.09, 0.53, 0.02, 0.035, 0.04, C.eye, C.eye, undefined, 'f'),
    q(0.13, 0.05, 0.53, 0.02, 0.035, 0.04, C.eye, C.eye, undefined, 'f'),
    q(0.1, -0.14, 0, 0.1, 0.1, 0.08, C.paw), // Füße
    q(0.1, 0.04, 0, 0.1, 0.1, 0.08, C.paw),
    q(0.04, -0.22, 0.14, 0.09, 0.08, 0.16, C.fur), // linke Tatze unten
    q(0.04, 0.16, 0.14 + up, 0.09, 0.08, 0.18, C.fur), // rechte Tatze, winkt
  ];
}

/**
 * Die Adern des Andenkens im Eisfall (Felder um die Mitte des Spalts, quer `r`, Unterkante und Höhe): vor allem über
 * dem Block (dort sieht man den Fall in jeder Ansicht), dazu links und rechts von ihm; verschieden hoch
 */
export const ANDENKEN_ADERN: readonly (readonly [r: number, z: number, h: number])[] = [
  // über dem Block, wo man den Fall von oben und über der Schulter sieht: dicht, verschieden hoch
  [-0.85, 3.2, 1.2],
  [-0.5, 3.25, 1.6],
  [-0.15, 3.15, 1.0],
  [0.2, 3.3, 1.5],
  [0.55, 3.2, 1.25],
  [0.85, 3.3, 1.6],
  // links und rechts neben dem Block, so weit der Fall dort reicht
  [-1.6, 0.5, 3.6],
  [1.6, 0.8, 3.4],
];

/**
 * Das Andenken der Eisgrotte (#255 X3d): türkise, leuchtende Adern im Eisfall dicht vor seiner Wand (hinten bündig mit
 * dem Block, `-0.5`), jede mit einem hellen Glitzer; flach, so liegen sie wie im Eis
 */
export function andenkenParts(): Part[] {
  return ANDENKEN_ADERN.flatMap(([r, z, h], i): Part[] => [
    q(-0.5, r - 0.09, z, 0.03, 0.18, h, C.keepsake, C.keepsake, GLOW),
    q(-0.47, r - 0.07, z + h * (0.3 + (i % 3) * 0.2), 0.03, 0.14, 0.14, C.keepsakeGlint, C.keepsakeGlint, GLOW),
  ]);
}

/** Wo der Wach-Stern schwebt: über dem Spalt, ein Stück davor (Felder) und so hoch über dem Boden */
export const STERN_AT = { out: 0.5, z: 2.9 } as const;

const STEP: Readonly<Record<Dir, readonly [number, number]>> = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
const BACK: Readonly<Record<Dir, Dir>> = { n: 's', s: 'n', e: 'w', w: 'e' };

/**
 * Der Spalt einer Welt, wie sie ihn gelegt hat: die Tür der Eisgrotte (`World.insides`, gemeldet von `spaltDoors` beim Bau
 * des Tals), Blick hinein gegen `outward` (wie die Regeln drinnen); ohne Tür (Schalter aus, Paket noch nicht da) undefined.
 * Eine Quelle für Bau, Regeln und Bild, kein zweites Suchen auf der Karte
 */
export function spaltOf(world: Pick<World, 'insides'>): Spalt | undefined {
  const way = world.insides?.get('eisgrotte');
  return way && { gate: way.gate, porch: way.porch, inward: BACK[way.outward] };
}

const body = (
  id: string,
  key: string,
  [x, y]: readonly [number, number],
  z: number,
  dir: Dir,
  parts: readonly Part[],
) => ({ id, key, x, y, z, dir, parts, foot: 0, fixed: true }) satisfies RideBody;

/**
 * Die Tür zur Eisgrotte je Bild: der Block mit dem Spalt, das Eisbärkind, wach dazu der Wach-Stern, nach der Geschichte
 * das Andenken im Eisfall (alles nur mit `EISGROTTE_LIVE`)
 */
export function spaltBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!spaltOn()) return [];
  const spalt = spaltOf(world);
  if (!spalt) return [];
  const wach = spaltWach(state.packs, state.age);
  const out = BACK[spalt.inward]; // der Block schaut zum Becken
  const [g0, g1] = spalt.gate as [Point, Point];
  const mid: [number, number] = [(g0[0] + g1[0]) / 2, (g0[1] + g1[1]) / 2];
  const z = world.cell(...spalt.porch[0]!).h;
  const [fx, fy] = STEP[out];
  const [rx, ry] = [-fy, fx]; // rechts vom Blick des Blocks
  const along = (f: number, r: number): [number, number] => [mid[0] + fx * f + rx * r, mid[1] + fy * f + ry * r];
  const still = at.reduced || !!at.calm;
  const paw: 0 | 1 | 2 = !wach ? 0 : still ? 2 : Math.floor(at.now / BAER_WAVE) % 2 ? 1 : 2;
  const bodies: RideBody[] = [
    body('eis:spalt', `eis:spalt:${wach}`, mid, z, out, spaltParts(wach)),
    ...(keepsakes(state.packs).includes('eisgrotte')
      ? [body('eis:andenken', 'eis:andenken', mid, z, out, andenkenParts())]
      : []),
    body(
      'eis:eisbaerkind',
      `eis:eisbaerkind:${wach}:${paw}`,
      along(BAER_AT.f, BAER_AT.r),
      z,
      out,
      baerParts(wach, paw),
    ),
  ];
  if (!wach) return bodies;
  const step = starStep(at.now, still, 300);
  const star = body('eis:stern', `eis:stern:${step}`, along(STERN_AT.out, 0), z + STERN_AT.z, out, sternParts(step));
  return [...bodies, star];
}
