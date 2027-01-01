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
// Den Spalt gibt es seit #327 immer (ohne den Schalter `EISGROTTE_LIVE` schlafend, verschlossen); das Andenken nur mit
// dem Schalter (`spaltOn`). Wo er sitzt, sagt die Tür, die die Welt gelegt hat (`World.insides`, ohne Schalter
// `World.doors`; `spaltOf`), nicht ein zweites Suchen auf der Karte.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Eisgrotte: Tür und Zone 1 (#255 X3b)“)

import type { Point } from '../../../../data/games/mitwachsen';
import type { Dir, Fine, Part } from '../../../../lib/games/front';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { BACK, STEP } from '../../mitwachsen-inside-turn';
import { doorOf } from '../../mitwachsen-inside-tuer';
import { starStep, sternParts } from '../../mitwachsen-inside-stern';
import { keepsakes } from '../../mitwachsen-stage-door';
import { fitTor, torFree, torLage, torRoom, torShown, walkOf, type TorLage } from '../../mitwachsen-inside-tor';
import { isFall, spaltOn, spaltWach, type Spalt } from './mitwachsen-eisgrotte-tuer';

/** Farben der Tür: Eis des Falls (schlafend blasser), Spalt, Raureif, Schimmer, das Eisbärkind; kein Gold, kein Rot */
export const SPALT_COLORS = {
  ice: ['#9cc8e4', '#a8d8f0'],
  torIce: ['#b6dcf0', '#c4e8fa'],
  torTop: ['#e2f2fa', '#eef9ff'],
  trim: ['#eaf6fd', '#f6fdff'],
  iceTop: ['#d8ecf8', '#e4f6ff'],
  vein: '#7fe0e0',
  crack: ['#2f5f88', '#5fe6e0'],
  crackCore: '#c8fff8',
  frost: '#f4faff',
  // Schnee auf dem großen Tor (#355), nicht der Raureif vor dem Spalt: der sagt „schläft“
  snow: '#eef6fc',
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
 * Das hohe Eistor im Eisfall (#355, Vater 31.12.2026: „Das Tor zur Eisgrotte ist ziemlich klein. Schau mal die Pyramide
 * an.“): Maße in Feldern und Blöcken um die Mitte der zwei Felder des Spalts, vorn zum Becken. Die Vorderseite steht
 * einen Hauch (`lip`) vor der Wand des Falls, so sieht man sie in 2D und 3D; zwei Säulen (`saeule` breit, `hoch` hoch)
 * rechts und links der Öffnung, darüber der Sturz mit Eiszapfen, oben auf der Wand des Falls (5 Blöcke) ein breiter
 * Aufbau aus Eis bis `hoch`, in der Mitte ein Giebel bis `spitze` mit Eiszacken, außen niedrigere Schultern (`schulter`).
 * Die Öffnung (`oeffnung`) ist so breit wie die zwei Felder des Spalts und gut drei Blöcke hoch, oben spitz
 */
export const EISTOR = {
  lip: 0.04,
  tief: 1.2,
  saeule: 2.5,
  hoch: 9.2,
  spitze: 10.8,
  schulter: { breit: 1.2, hoch: 5.8 },
  oeffnung: { w: 1.7, h: 3.3 },
  oben: { tief: 3.3, ab: 4.8 },
} as const;

/** Kompatibel zu den Tests von X3b: die Öffnung (`crack`) in der Vorderseite, so hoch wie der Sturz (`h`) */
export const SPALT_BLOCK = { depth: EISTOR.tief, h: EISTOR.oeffnung.h + 0.5, crack: EISTOR.oeffnung } as const;

/** Vorderseite des Tors im Rahmen der Tür (vorn zum Becken) */
const FRONT = 0.5 + EISTOR.lip;
const TOR_FINE: Fine = { skin: 'eisblock', noShadow: true };
const PLAIN: Fine = { noShadow: true };

/**
 * Das große Eistor (#355) ohne die Öffnung: Säulen, Sturz, Aufbau über dem Fall, Giebel, Schultern, Eiszacken, Adern
 * und Schneekappen. Schlafend blasser, wach heller. Gleich für 2D und 3D; wo unten kein Platz ist (Becken neben dem
 * Spalt), schneidet `fitTor` die Teile zu
 */
export function eistorParts(wach: boolean): Part[] {
  const i = wach ? 1 : 0;
  const { tief, saeule, hoch, spitze, schulter, oeffnung: o, oben } = EISTOR;
  const half = o.w / 2 + saeule; // halbe Breite der Vorderseite
  const f0 = FRONT - tief;
  const ice = C.torIce[i];
  const top = C.torTop[i];
  const out: Part[] = [
    // zwei Säulen rechts und links der Öffnung, bis zur Kante des Sturzes
    q(f0, -half, 0, tief, saeule, hoch - 1.6, ice, top, TOR_FINE),
    q(f0, o.w / 2, 0, tief, saeule, hoch - 1.6, ice, top, TOR_FINE),
    // der Sturz über der Öffnung: erst schmal (spitzer Bogen), dann voll
    q(f0, -o.w / 2, o.h - 0.55, tief, 0.35, 0.55, ice, top, TOR_FINE),
    q(f0, o.w / 2 - 0.35, o.h - 0.55, tief, 0.35, 0.55, ice, top, TOR_FINE),
    q(f0, -o.w / 2, o.h, tief, o.w, hoch - 1.6 - o.h, ice, top, TOR_FINE),
    // ein Sims über der Vorderseite, hell wie Schnee
    q(f0 - 0.1, -half - 0.15, hoch - 1.6, tief + 0.14, 2 * half + 0.3, 0.35, C.frostDim, C.snow, PLAIN),
    // der Aufbau über dem Fall: breit und tief, bis `hoch`
    q(FRONT - oben.tief, -half + 0.3, oben.ab, oben.tief - tief, 2 * half - 0.6, hoch - oben.ab, ice, top, TOR_FINE),
    q(f0, -half + 0.2, hoch - 1.25, tief - 0.2, 2 * half - 0.4, 1.25, ice, top, TOR_FINE),
    // der Giebel in der Mitte bis zur Spitze
    q(FRONT - 2.6, -1.6, hoch, 2.2, 3.2, (spitze - hoch) * 0.55, ice, top, TOR_FINE),
    q(FRONT - 2.3, -0.95, hoch + (spitze - hoch) * 0.55, 1.6, 1.9, (spitze - hoch) * 0.45, C.frostDim, C.snow, PLAIN),
    // die Schultern außen, niedriger, mit Schnee obenauf
    q(f0 - 0.4, -half - schulter.breit, 0, tief, schulter.breit, schulter.hoch, ice, top, TOR_FINE),
    q(f0 - 0.4, half, 0, tief, schulter.breit, schulter.hoch, ice, top, TOR_FINE),
    q(
      f0 - 0.45,
      -half - schulter.breit - 0.05,
      schulter.hoch,
      tief + 0.1,
      schulter.breit + 0.1,
      0.25,
      C.snow,
      C.snow,
      PLAIN,
    ),
    q(f0 - 0.45, half - 0.05, schulter.hoch, tief + 0.1, schulter.breit + 0.1, 0.25, C.snow, C.snow, PLAIN),
  ];
  // ein heller Rahmen aus Raureif um die Öffnung, ein Stück vor der Vorderseite: so liest man das Tor von weit
  const t = 0.2;
  out.push(q(FRONT - 0.02, -o.w / 2 - t, 0, 0.08, t, o.h - 0.55, C.trim[i], C.trim[i], PLAIN));
  out.push(q(FRONT - 0.02, o.w / 2, 0, 0.08, t, o.h - 0.55, C.trim[i], C.trim[i], PLAIN));
  out.push(q(FRONT - 0.02, -o.w / 2 - t, o.h - 0.55, 0.08, 0.35 + t, t, C.trim[i], C.trim[i], PLAIN));
  out.push(q(FRONT - 0.02, o.w / 2 - 0.35, o.h - 0.55, 0.08, 0.35 + t, t, C.trim[i], C.trim[i], PLAIN));
  out.push(q(FRONT - 0.02, -o.w / 2 + 0.35 - t, o.h - 0.35, 0.08, t, 0.35 + t, C.trim[i], C.trim[i], PLAIN));
  out.push(q(FRONT - 0.02, o.w / 2 - 0.35, o.h - 0.35, 0.08, t, 0.35 + t, C.trim[i], C.trim[i], PLAIN));
  out.push(q(FRONT - 0.02, -o.w / 2 + 0.35 - t, o.h, 0.08, o.w - 0.7 + 2 * t, t, C.trim[i], C.trim[i], PLAIN));
  // Eiszacken auf dem Aufbau: verschieden hoch, hell wie Kristall
  for (const [r, h] of [
    [-2.9, 1.5],
    [-2.1, 2.1],
    [1.6, 2.2],
    [2.5, 1.4],
  ] as const)
    out.push(q(FRONT - 1.5, r, hoch, 0.55, 0.55, h, C.frostDim, C.snow, PLAIN));
  // Eiszapfen am Sturz über der Öffnung (hängen herab, bleiben über Kopfhöhe der Figur)
  for (const [r, h] of [
    [-0.62, 0.5],
    [-0.22, 0.32],
    [0.18, 0.45],
    [0.55, 0.3],
  ] as const)
    out.push(q(FRONT - 0.18, r, o.h - h, 0.14, 0.1, h, C.frostDim, C.snow, PLAIN));
  // türkise Adern in den Säulen (nur Bild, schlafend blass)
  for (const [r, z, h] of [
    [-half + 0.5, 0.6, 3.2],
    [-o.w / 2 - 0.7, 2.2, 3.6],
    [o.w / 2 + 0.9, 0.9, 3.9],
    [half - 0.6, 3.0, 2.6],
  ] as const)
    out.push(q(FRONT - 0.01, r, z, 0.03, 0.12, h, wach ? C.vein : C.frostDim, undefined, PLAIN));
  return out;
}

/**
 * Die Öffnung des Eistors (zwei Felder breit, `EISTOR.oeffnung` hoch): innen tief und dunkelblau. Schlafend mit Raureif
 * verhangen (eine helle Decke aus Eis, darauf Kristalle), wach leuchtet sie von innen türkis, davor ein Schimmer
 */
export function spaltParts(wach: boolean): Part[] {
  const i = wach ? 1 : 0;
  const o = EISTOR.oeffnung;
  const back = FRONT - EISTOR.tief;
  const out: Part[] = [
    // der Grund der Öffnung: tief im Eis, dunkel; der Boden darin
    q(back, -o.w / 2, 0, 0.08, o.w, o.h, C.crack[i], C.crack[i], wach ? GLOW : PLAIN),
    q(back, -o.w / 2, 0, EISTOR.tief - 0.05, o.w, 0.04, C.crack[i], C.crack[i], PLAIN),
  ];
  if (wach) {
    out.push(q(back + 0.08, -o.w / 4, 0.2, 0.06, o.w / 2, o.h - 0.7, C.crackCore, C.crackCore, GLOW));
    out.push(q(FRONT - 0.4, -o.w / 2 + 0.1, 0, 0.4, o.w - 0.2, 0.012, C.shimmer, C.shimmer, GLOW));
    return out;
  }
  // der Raureif: eine helle Decke aus Eis in der Öffnung, darauf kleine Kristalle, verschieden hoch
  out.push(q(FRONT - 0.5, -o.w / 2, 0, 0.08, o.w, o.h - 0.3, C.frostDim, C.frost, PLAIN));
  for (let k = 0; k < 8; k++) {
    const r = -o.w / 2 + 0.15 + k * ((o.w - 0.3) / 7);
    const z = 0.3 + ((k * 37) % 7) * 0.38;
    out.push(q(FRONT - 0.43, r - 0.05, z, 0.07, 0.1, 0.1, C.frost, C.frost, PLAIN));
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
 * Die Adern des Andenkens im Eistor (Felder um die Mitte des Spalts, quer `r`, Unterkante und Höhe): in den Säulen
 * rechts und links der Öffnung und im Sturz darüber, so sieht man sie in jeder Ansicht; verschieden hoch (#355: seit dem
 * großen Tor auf seiner Vorderseite statt im Fall)
 */
export const ANDENKEN_ADERN: readonly (readonly [r: number, z: number, h: number])[] = [
  // im Sturz über der Öffnung: dicht, verschieden hoch
  [-0.6, 3.9, 1.6],
  [-0.15, 4.2, 2.0],
  [0.3, 3.8, 1.5],
  [0.7, 4.3, 1.9],
  // in den Säulen rechts und links
  [-2.6, 0.6, 4.6],
  [-1.5, 1.8, 4.2],
  [1.5, 1.2, 4.4],
  [2.6, 2.4, 3.8],
];

/**
 * Das Andenken der Eisgrotte (#255 X3d): türkise, leuchtende Adern im Eis dicht auf der Vorderseite des Tors, jede mit
 * einem hellen Glitzer; flach, so liegen sie wie im Eis
 */
export function andenkenParts(): Part[] {
  return ANDENKEN_ADERN.flatMap(([r, z, h], i): Part[] => [
    q(FRONT - 0.02, r - 0.09, z, 0.04, 0.18, h, C.keepsake, C.keepsake, GLOW),
    q(FRONT - 0.01, r - 0.07, z + h * (0.3 + (i % 3) * 0.2), 0.04, 0.14, 0.14, C.keepsakeGlint, C.keepsakeGlint, GLOW),
  ]);
}

/** Wo der Wach-Stern schwebt: vor der Öffnung, über ihr (Felder, Blöcke über dem Boden) */
export const STERN_AT = { out: 0.9, z: EISTOR.oeffnung.h + 0.6 } as const;

/**
 * Der Spalt einer Welt, wie sie ihn gelegt hat: die Tür der Eisgrotte (`World.insides`, gemeldet von `spaltDoors` beim Bau
 * des Tals), Blick hinein gegen `outward` (wie die Regeln drinnen); ohne Tür (Schalter aus, Paket noch nicht da) undefined.
 * Eine Quelle für Bau, Regeln und Bild, kein zweites Suchen auf der Karte
 */
export const spaltOf = (world: Pick<World, 'insides' | 'doors'>): Spalt | undefined => doorOf(world, 'eisgrotte');

/**
 * Das Eistor samt Öffnung, unten auf den Platz der Welt zugeschnitten (#355): unten steht es nur auf dem Eisfall
 * (`isFall`), nie auf dem Becken, einem Weg oder einem Tierplatz (`torFree`)
 */
export function eistorOf(world: World, spalt: Spalt, l: TorLage, wach: boolean): Part[] {
  const free = torFree((x, y) => world.cell(x, y), walkOf(world, 'eis', l), isFall);
  return fitTor([...eistorParts(wach), ...spaltParts(wach)], torRoom(l, free, spalt.gate));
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
 * das Andenken im Eisfall (das nur mit `EISGROTTE_LIVE`; ohne ihn schläft der Spalt, #327)
 */
export function spaltBodies(state: State, world: World, at: RideAt): RideBody[] {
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
  const l = torLage(spalt.gate, spalt.inward, z);
  const tor = torShown(
    world,
    'eis:spalt',
    wach ? 'wach' : 'zu',
    l,
    () => eistorOf(world, spalt, l, wach),
    at,
    [state.player.x, state.player.y],
    wach ? [] : spalt.porch,
  );
  const bodies: RideBody[] = [
    ...tor,
    ...(spaltOn() && keepsakes(state.packs).includes('eisgrotte')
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
