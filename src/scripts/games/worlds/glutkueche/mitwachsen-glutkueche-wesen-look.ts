// Die Glutküche von innen – Bild und Ton der Wesen (#255 X4b), gleich für 2D und 3D – rein, ohne DOM und Three.js. Jedes
// Wesen ist ein Körper (`RideBody`, wie die Wesen der Pyramide, des Gartens und der Eisgrotte): 2D zeichnet ihn drinnen
// von oben, 3D in der Szene drinnen über der Schulter und von oben (eine Engine). Eigene, runde, freundliche Formen, kein
// Gold.
// - Fünkchen (Hub-Seite: „kleine Flammenwesen … Läuft Jonas vorbei, blinzelt eins und leuchtet kurz heller“): eine
//   runde, kleine Flamme in Orange mit einem honiggelben Schopf, zwei Strich-Augen (dösend), auf einem grauen
//   Aschekissen. Es glimmt sacht (zwei Stufen, je Fünkchen versetzt, langsam). Antwort: Es öffnet die Augen (Punkte),
//   blinzelt einmal und leuchtet kurz heller (ein heller Kern, der Schopf etwas höher), dann döst es weiter. Es bleibt an
//   seinem Platz.
// - Kupfertöpfe der Topf-Orgel: je ein runder Kupfertopf mit Henkel an einem Haken unter der Stange (die Stange zeichnet
//   das Aussehen des Gangs), über dem Feld `o`. Tritt Jonas darunter, schwingt der Topf sacht an seinem Haken aus und
//   klingt tief und warm.
// - Seit Schritt c (#255 X4c) die Mühle der Mühlenkammer: ein Holzbock mit zwei runden Mühlsteinen, oben ein Trichter
//   aus Holz und eine Kurbel, daneben ein Mehlsack. Läuft Jonas hinein, dreht sich die Kurbel zweimal herum (vier
//   Stellungen je Runde) und ein wenig Mehl stäubt vorn aus dem Spalt der Steine. Die Fünkchen auf den Bänken im Saal
//   sitzen auf der Bank (so hoch wie ihr Sitz), die im Aschenest in ihrer Mulde.
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ steht jedes Bild still (ein festes Bild je Zustand: das Fünkchen
// mit offenen Augen hell, der Topf in der Mitte, die Kurbel vorn mit Mehl), der Ton bleibt. Töne nur als Antwort, nichts im Takt (Liste „Alle Töne
// in der Glutküche“ in docs/games/glutkueche.md).
// Seit Schritt d (#255 X4d) Oma Glimm auf ihrer Ofenbank und der Blasebalg (Bild in mitwachsen-glutkueche-glimm-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Glutküche: Tür und Zone 1 (#255 X4b)“, „Glutküche: Zonen 2
// und 3 (#255 X4c)“ und „Glutküche: Zone 4 und die Geschichte (#255 X4d)“)

import type { Fine, Part } from '../../../../lib/games/front';
import { beingsShown, type BeingShown } from '../../mitwachsen-inside-wesen';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { RAUSCHEN, type Scored } from '../../sfx';
import { SAAL_MOEBEL } from './mitwachsen-glutkueche-dinge';
import { balgOf, balgParts, glimmParts, glimmPose } from './mitwachsen-glutkueche-glimm-look';
import {
  GLUTKUECHE_ARTEN,
  GLUTKUECHE_WESEN,
  TOPF_ARTEN,
  fuenkchenSize,
  type GlutkuecheArt,
  type TopfArt,
} from './mitwachsen-glutkueche-wesen';

/** Farben der Fünkchen und Töpfe: Orange, Honig, Creme, Asche, Kupfer; kein Gold */
export const WESEN_COLORS = {
  flame: '#ff9a3a',
  flameTop: '#ffc04a',
  tuft: '#ffe08a',
  core: '#fff0c8',
  eye: '#3a2418',
  ash: '#8a7a70',
  ashTop: '#a69688',
  copper: '#c47a3a',
  copperTop: '#d88e4e',
  copperDark: '#9a5a2a',
  hook: '#5e4a3c',
  wood: '#8a5a34',
  woodTop: '#a87444',
  stone: '#9a8e86',
  stoneTop: '#b4a89e',
  flour: '#fff4e2',
  flourShade: '#ecd8bc',
} as const;
const C = WESEN_COLORS;
const GLOW: Fine = { halo: true, noShadow: true };
/** Der Leib der Flamme ohne Schein: so behält sie in 2D ihr Orange und Honig und ihre Augen wie in 3D (Review X4b) */
const BODY: Fine = { noShadow: true };

/**
 * Größe eines großen Fünkchens (Felder): knapp ein halbes Feld breit und gut halb so hoch wie Jonas, auf seinem Kissen
 * (Bildprüfung X4b: kleiner las es sich über der Schulter als Klötzchen, nicht als Flamme)
 */
export const FUENKCHEN_SIZE = { w: 0.46, h: 0.62, cushion: 0.07 } as const;
/** Offene Augen der Fünkchen: runde Punkte so breit und hoch (Felder), groß genug, dass man sie in 2D von oben sieht */
export const FUENKCHEN_EYE = 0.08;

/** Ein Quader im Modell um die Mitte: vorn, rechts, unten, Länge, Breite, Höhe */
const bx = (
  f: number,
  r: number,
  z: number,
  lf: number,
  wr: number,
  h: number,
  color: string,
  top?: string,
  fine?: Fine,
): Part => [f - lf / 2, r - wr / 2, z, lf, wr, h, color, top ?? color, undefined, fine];

/**
 * Die Lagen der Flamme von unten nach oben: Anteil der Breite, Anteil der Höhe, Farbe (Seite, oben); unten rund und
 * breit, nach oben spitz wie eine Kerzenflamme, die Spitze ein wenig nach hinten geneigt
 */
const FLAMME = [
  [0.82, 0.16, 'flame', 'flame'],
  [1, 0.22, 'flame', 'flameTop'],
  [0.8, 0.18, 'flameTop', 'flameTop'],
  [0.56, 0.16, 'flameTop', 'tuft'],
  [0.34, 0.14, 'tuft', 'tuft'],
  [0.16, 0.14, 'tuft', 'core'],
] as const;

/** Die Farben der Flamme von dunkel nach hell: Bei der Antwort (ab halber Helligkeit) wird jede Lage eine Stufe heller */
const HELLER = ['flame', 'flameTop', 'tuft', 'core'] as const;
const brighter = (c: (typeof HELLER)[number], glow: number) =>
  glow >= 0.5 ? HELLER[Math.min(HELLER.length - 1, HELLER.indexOf(c) + 1)]! : c;

/**
 * Die Teile eines Fünkchens in der Größe `size` (Anteil): ein graues Aschekissen, darauf die Flamme aus sechs Lagen (unten
 * rund, oben spitz), vorn die Augen (`eyes` 'zu': Striche, 'auf': Punkte). `glow` (0 … 1): wie hell es gerade leuchtet
 * (0 dösend, 1 hell bei der Antwort: ein heller Kern, die Flamme höher und ab halber Helligkeit jede Lage eine Stufe
 * heller, so sieht man die Antwort auch in 3D, wo der Kern in der Flamme steckt); `flicker` (0 oder 1) glimmt es sacht
 */
export function fuenkchenParts(size: number, eyes: 'zu' | 'auf', glow = 0, flicker = 0): Part[] {
  const w = FUENKCHEN_SIZE.w * size;
  const h = FUENKCHEN_SIZE.h * size * (1 + flicker * 0.05 + glow * 0.14);
  const z0 = FUENKCHEN_SIZE.cushion;
  const eyeH = eyes === 'zu' ? 0.02 : FUENKCHEN_EYE;
  const eyeW = eyes === 'zu' ? 0.06 : FUENKCHEN_EYE;
  const out: Part[] = [bx(0, 0, 0, w * 1.25, w * 1.25, z0, C.ash, C.ashTop)]; // das Aschekissen
  let z = z0;
  FLAMME.forEach(([wide, high, side, top], i) => {
    const lean = i >= 4 ? -0.04 * (i - 3) : 0; // die Spitze neigt sich ein wenig nach hinten
    // Schein nur an der Spitze (und am Kern bei der Antwort), nicht am Leib: sonst wird es in 2D ein heller Würfel wie
    // die Lampen an der Wand, und Dösen und Antworten sähen gleich aus
    const fine = i === FLAMME.length - 1 ? GLOW : BODY;
    out.push(bx(lean, 0, z, w * wide, w * wide, h * high, C[brighter(side, glow)], C[brighter(top, glow)], fine));
    z += h * high;
  });
  // Augen vorn auf dem Bauch
  const eyeZ = z0 + h * 0.24;
  out.push([0.5 * w - 0.01, -0.2 * w - eyeW / 2, eyeZ, 0.02, eyeW, eyeH, C.eye, C.eye, 'f']);
  out.push([0.5 * w - 0.01, 0.2 * w - eyeW / 2, eyeZ, 0.02, eyeW, eyeH, C.eye, C.eye, 'f']);
  if (glow > 0) out.push(bx(0, 0, z0 + h * 0.3, w * 0.55 * glow, w * 0.55 * glow, h * 0.36, C.core, C.core, GLOW));
  return out;
}

/** Wie hoch ein Topf hängt (Felder über dem Boden, Unterkante) und wie groß er ist */
export const TOPF_FORM = { z: 1.55, w: 0.42, h: 0.34, hook: 0.42 } as const;
/** So weit schwingt ein Topf bei seiner Antwort höchstens zur Seite aus (Felder) */
export const TOPF_SWING = 0.12;

/** Die Teile eines Kupfertopfs (Größe je Topf etwas anders, `size`): Bauch, Rand, zwei Henkel, der Haken darüber */
export function topfParts(size: number): Part[] {
  const w = TOPF_FORM.w * size;
  const h = TOPF_FORM.h * size;
  const z = TOPF_FORM.z;
  return [
    bx(0, 0, z, w * 0.8, w * 0.8, h * 0.25, C.copperDark, C.copper),
    bx(0, 0, z + h * 0.25, w, w, h * 0.6, C.copper, C.copperTop),
    bx(0, 0, z + h * 0.85, w * 1.06, w * 1.06, h * 0.15, C.copperTop, C.copperDark), // der Rand, innen dunkel
    bx(0, -w * 0.6, z + h * 0.6, 0.06, 0.08, 0.06, C.copperDark), // Henkel links und rechts
    bx(0, w * 0.6, z + h * 0.6, 0.06, 0.08, 0.06, C.copperDark),
    bx(0, 0, z + h, 0.03, 0.03, TOPF_FORM.hook, C.hook), // der Haken hinauf zur Stange
  ];
}

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;

/** Wie weit die Antwort ist (0 … 1), sonst undefined */
const answerOf = (b: BeingShown, kind: GlutkuecheArt, state: State, at: RideAt) => {
  if (b.said === undefined) return undefined;
  const p = (state.tick - b.said + at.frac) / GLUTKUECHE_ARTEN[kind].answer;
  return p >= 0 && p < 1 ? p : undefined;
};

/**
 * Wie hell ein Fünkchen bei der Antwort leuchtet (`p` 0 … 1): sanft hinauf bis zur Mitte, dann wieder hinab; still: hell
 * (ein festes Bild der Antwort); ohne Antwort 0
 */
export function glowOf(p: number | undefined, quiet: boolean): number {
  if (p === undefined) return 0;
  if (quiet) return 1;
  const u = p < 0.5 ? p / 0.5 : (1 - p) / 0.5;
  return Math.round(u * u * (3 - 2 * u) * 4) / 4; // in Vierteln, so bleiben die Körper wenige
}

/**
 * Augen eines Fünkchens bei der Antwort: auf, einmal kurz zu (das Blinzeln, zwischen 0,35 und 0,45), wieder auf, am Ende
 * zu (es döst weiter); still: auf
 */
export function eyesOf(p: number | undefined, quiet: boolean): 'zu' | 'auf' {
  if (p === undefined) return 'zu';
  if (quiet) return 'auf';
  return (p >= 0.35 && p < 0.45) || p >= 0.92 ? 'zu' : 'auf';
}

/** Ein Fünkchen im Bild: döst und glimmt, antwortet mit Blinzeln und hellem Leuchten; es bleibt an seinem Platz */
function fuenkchen(b: BeingShown, world: World, state: State, at: RideAt): RideBody {
  const quiet = still(at);
  const p = answerOf(b, 'fuenkchen', state, at);
  const glow = glowOf(p, quiet);
  const eyes = eyesOf(p, quiet);
  const flicker = quiet || p !== undefined ? 0 : Math.sin(at.now / 1900 + b.x * 1.7 + b.y) > 0.4 ? 1 : 0;
  const size = fuenkchenSize(b.plan.id);
  return {
    id: `innen:${b.plan.id}`,
    key: `innen:fuenkchen:${size}:${eyes}:${glow}:${flicker}`,
    x: b.x,
    y: b.y,
    // auf einer Bank im Saal (fest) sitzt es auf dem Sitz, sonst auf dem Boden
    z: world.cell(b.x, b.y).h + (world.cell(b.x, b.y).solid ? SAAL_MOEBEL.bench : 0),
    dir: b.plan.dir,
    parts: fuenkchenParts(size, eyes, glow, flicker),
    landmark: true, // drinnen gibt es keinen Nebel: Wesen sind immer zu sehen
    foot: 0.2,
  };
}

/** Größe eines Topfs nach seiner Stelle in der Reihe (nicht alle gleich: groß im Süden, kleiner nach Norden) */
export const topfSize = (kind: TopfArt): number => 0.8 + (TOPF_ARTEN.indexOf(kind) / (TOPF_ARTEN.length - 1)) * 0.3;

/** Ausschlag eines Topfs bei der Antwort (`p` 0 … 1): zweimal hin und her, immer kleiner; still in der Mitte */
export function swingOf(p: number | undefined, quiet: boolean): number {
  if (p === undefined || quiet) return 0;
  return Math.round(Math.sin(p * Math.PI * 4) * (1 - p) * TOPF_SWING * 100) / 100;
}

/** Ein Topf im Bild: hängt still über seinem Feld, schwingt bei der Antwort sacht quer zum Gang aus */
function topf(b: BeingShown, world: World, state: State, at: RideAt): RideBody {
  const kind = b.plan.kind as TopfArt;
  const swing = swingOf(answerOf(b, kind, state, at), still(at));
  // quer zum Blick (der Topf schaut in den Gang): nach Norden oder Süden, also längs des Gangs
  const [dx, dy] = b.plan.dir === 'w' || b.plan.dir === 'e' ? [0, swing] : [swing, 0];
  return {
    id: `innen:${b.plan.id}`,
    key: `innen:topf:${kind}`,
    x: b.x + dx,
    y: b.y + dy,
    z: world.cell(b.x, b.y).h,
    dir: b.plan.dir,
    parts: topfParts(topfSize(kind)),
    landmark: true,
    foot: 0,
  };
}

/** Maße der Mühle (Felder): der Bock, die Steine, wie weit sie an der Wand steht (hinter der Mitte ihrer Felder) */
export const MUEHLE_FORM = { back: 0.28, stand: 0.36, stone: 0.62, crank: 0.24 } as const;

/** Die vier Stellungen der Kurbel (vorn, rechts, hinten, links) als Schritt im Modell (vorn, rechts) */
const KURBEL: readonly (readonly [number, number])[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

/**
 * Die Teile der Mühle: ein Bock aus Holz, darauf zwei runde Mühlsteine (Lagen, in der Mitte breiter), oben ein Trichter
 * aus Holz, daneben die Kurbel in Stellung `turn` (0 … 3, 0 vorn) mit einem Griff; rechts daneben ein Mehlsack. Mit
 * `dust` stäubt vorn ein wenig Mehl aus dem Spalt der Steine (0 nichts, 1 und 2 zwei Bilder)
 */
export function muehleParts(turn: number, dust: number): Part[] {
  const f0 = -MUEHLE_FORM.back;
  const st = MUEHLE_FORM.stone;
  const z0 = MUEHLE_FORM.stand;
  const out: Part[] = [
    bx(f0, 0, 0, 0.5, 0.7, z0, C.wood, C.woodTop),
    // der untere Stein, rund aus zwei Lagen, dann der obere
    bx(f0, 0, z0, st * 0.8, st, 0.12, C.stone, C.stoneTop),
    bx(f0, 0, z0, st, st * 0.8, 0.12, C.stone, C.stoneTop),
    bx(f0, 0, z0 + 0.13, st * 0.74, st * 0.92, 0.11, C.stone, C.stoneTop),
    bx(f0, 0, z0 + 0.13, st * 0.92, st * 0.74, 0.11, C.stone, C.stoneTop),
    // der Trichter oben aus Holz, mit Körnern
    bx(f0, 0, z0 + 0.24, 0.2, 0.2, 0.12, C.wood, C.woodTop),
    bx(f0, 0, z0 + 0.36, 0.3, 0.3, 0.06, C.wood, C.flourShade),
    // ein Mehlsack rechts daneben
    bx(f0 + 0.05, 0.62, 0, 0.34, 0.32, 0.4, C.flourShade, C.flour),
    bx(f0 + 0.05, 0.62, 0.4, 0.18, 0.16, 0.08, C.flour, C.flour),
  ];
  // die Kurbel: ein Arm vom Rand des oberen Steins nach außen, am Ende ein Griff nach oben
  const [kf, kr] = KURBEL[((turn % 4) + 4) % 4]!;
  const reach = st / 2 + MUEHLE_FORM.crank / 2;
  const [af, ar] = [f0 + kf * reach, kr * reach];
  out.push(
    bx(af, ar, z0 + 0.2, kf ? MUEHLE_FORM.crank : 0.05, kr ? MUEHLE_FORM.crank : 0.05, 0.05, C.woodTop, C.woodTop),
    bx(f0 + kf * (st / 2 + MUEHLE_FORM.crank), kr * (st / 2 + MUEHLE_FORM.crank), z0 + 0.2, 0.06, 0.06, 0.2, C.wood),
  );
  // Mehl stäubt vorn aus dem Spalt: kleine Wölkchen, im zweiten Bild etwas höher und weiter
  if (dust > 0) {
    const f = f0 + st / 2 + 0.04 + dust * 0.06;
    out.push(bx(f, -0.1, z0 + 0.04 + dust * 0.06, 0.08, 0.08, 0.08, C.flour, C.flour, BODY));
    out.push(bx(f + 0.04, 0.12, z0 + 0.1 + dust * 0.08, 0.06, 0.06, 0.06, C.flour, C.flour, BODY));
    out.push(bx(f0 + st / 2 + 0.06, 0, 0, 0.2, 0.3, 0.03, C.flourShade, C.flour));
  }
  return out;
}

/** Stellung der Kurbel bei der Antwort (`p` 0 … 1): zweimal herum, vier Stellungen je Runde; still vorn */
export function turnOf(p: number | undefined, quiet: boolean): number {
  if (p === undefined || quiet) return 0;
  return Math.floor(p * 8) % 4;
}

/** Mehlstaub bei der Antwort: in der ersten Hälfte zwei Bilder, dann keiner mehr; still ein Bild */
export function dustOf(p: number | undefined, quiet: boolean): number {
  if (p === undefined) return 0;
  if (quiet) return 1;
  return p < 0.6 ? 1 + (Math.floor(p * 8) % 2) : 0;
}

/** Die Mühle im Bild: steht still an der Wand, dreht bei der Antwort ihre Kurbel und stäubt ein wenig Mehl */
function muehle(b: BeingShown, world: World, state: State, at: RideAt): RideBody {
  const p = answerOf(b, 'muehle', state, at);
  const turn = turnOf(p, still(at));
  const dust = dustOf(p, still(at));
  return {
    id: `innen:${b.plan.id}`,
    key: `innen:muehle:${turn}:${dust}`,
    x: b.x,
    y: b.y,
    z: world.cell(b.plan.cells[0]![0], b.plan.cells[0]![1]).h,
    dir: b.plan.dir,
    parts: muehleParts(turn, dust),
    landmark: true,
    foot: 0,
  };
}

/**
 * Oma Glimm im Bild (#255 X4d): sitzt auf ihrer Ofenbank, döst, gähnt, rührt und kichert bei der Antwort. Der Kessel
 * steht rechts von ihr, wenn ihr rechtes Feld näher an ihm liegt (der Kessel steht im Plan links neben der Bank)
 */
function glimm(b: BeingShown, world: World, state: State, at: RideAt): RideBody {
  const pose = glimmPose(answerOf(b, 'glimm', state, at), still(at));
  const [c0, c1] = [b.plan.cells[0]!, b.plan.cells[1] ?? b.plan.cells[0]!];
  // ihr rechtes Feld liegt vom Blick aus rechts; der Kessel liegt auf der Seite ihres ersten Felds (im Plan links)
  const RIGHT = { n: [1, 0], e: [0, 1], s: [-1, 0], w: [0, -1] } as const;
  const [rx, ry] = RIGHT[b.plan.dir];
  const toFirst = Math.sign((c0[0] - c1[0]) * rx + (c0[1] - c1[1]) * ry) || 1;
  const kessel = toFirst > 0 ? 1 : -1;
  return {
    id: `innen:${b.plan.id}`,
    key: `innen:glimm:${pose}:${kessel}`,
    x: b.x,
    y: b.y,
    z: world.cell(c0[0], c0[1]).h,
    dir: b.plan.dir,
    parts: glimmParts(pose, kessel),
    landmark: true,
    foot: 0,
  };
}

/** Der Blasebalg im Bild (#255 X4d): steht still an der Wand, zieht sich bei der Antwort dreimal zusammen */
function blasebalg(b: BeingShown, world: World, state: State, at: RideAt): RideBody {
  const squeeze = balgOf(answerOf(b, 'blasebalg', state, at), still(at));
  return {
    id: `innen:${b.plan.id}`,
    key: `innen:blasebalg:${squeeze}`,
    x: b.x,
    y: b.y,
    z: world.cell(b.plan.cells[0]![0], b.plan.cells[0]![1]).h,
    dir: b.plan.dir,
    parts: balgParts(squeeze),
    landmark: true,
    foot: 0,
  };
}

/** Alle Wesen der Glutküche im Bild, nur wenn die Figur in der Glutküche ist */
export function glutkuecheWesenBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!world.insides?.has('glutkueche') || world.realm(state.player.x, state.player.y) !== 'glutkueche') return [];
  const draw = { fuenkchen, muehle, glimm, blasebalg } as const;
  return beingsShown(GLUTKUECHE_WESEN, world, state.packs, state.tick).map((b) =>
    (draw[b.plan.kind as keyof typeof draw] ?? topf)(b, world, state, at),
  );
}

/**
 * Die Töne der Wesen (`View2D.score`; Liste „Alle Töne in der Glutküche“ in docs/games/glutkueche.md): nur als Antwort.
 * Das Fünkchen macht ein leises, warmes „fff“: ein kurzer Sinus G4, dann ein leiserer C5, zusammen unter 0,3 s. Jeder Topf
 * klingt tief und warm: ein Sinus mit einem leisen Oberton, knapp eine Sekunde, von Süden nach Norden aufsteigend (wer
 * zur Treppe geht, hört eine kleine Leiter, die Abstände sind ungleich: nie im Takt). Seit Schritt c klappert die Mühle
 * leise und hölzern: drei kurze, tiefe Töne in ungleichen Abständen. Ein anderes Ereignis: undefined
 */
const TOPF_HZ: Readonly<Record<TopfArt, number>> = {
  'topf-1': 293.66, // D4, ganz im Norden an der Treppe
  'topf-2': 261.63, // C4
  'topf-3': 220.0, // A3
  'topf-4': 196.0, // G3
  'topf-5': 164.81, // E3
  'topf-6': 146.83, // D3
  'topf-7': 130.81, // C3, ganz im Süden
};

export const GLUTKUECHE_WESEN_TOENE: Readonly<Record<GlutkuecheArt, readonly Scored[]>> = {
  fuenkchen: [
    [392.0, 0.12, 'sine', 0.018, 0.92, 0],
    [523.25, 0.16, 'sine', 0.011, 1, 0.1],
  ],
  // die Mühle: ein leises, hölzernes Klappern, drei kurze tiefe Töne in ungleichen Abständen, zusammen gut 1 s
  muehle: [
    [220.0, 0.09, 'sine', 0.016, 0.9, 0],
    [196.0, 0.09, 'sine', 0.013, 0.9, 0.38],
    [220.0, 0.09, 'sine', 0.011, 0.9, 1.0],
  ],
  // Oma Glimm (#255 X4d): ein leises Gähnen (gleitet hinab), dann kichert sie „hi-hi-hi“ in drei kurzen Tönen
  glimm: [
    [329.63, 0.5, 'sine', 0.014, 0.8, 0],
    [523.25, 0.07, 'sine', 0.011, 1, 2.1],
    [587.33, 0.07, 'sine', 0.01, 1, 2.26],
    [523.25, 0.07, 'sine', 0.009, 1, 2.46],
  ],
  // der Blasebalg (#255 X4d): dreimal ein weiches Pusten, in ungleichen Abständen
  blasebalg: [
    [320, 0.4, RAUSCHEN, 0.012, 1, 0],
    [320, 0.4, RAUSCHEN, 0.011, 1, 0.9],
    [320, 0.45, RAUSCHEN, 0.01, 1, 1.98],
  ],
  ...(Object.fromEntries(
    TOPF_ARTEN.map((a): [TopfArt, readonly Scored[]] => [
      a,
      [
        [TOPF_HZ[a], 0.9, 'sine', 0.032, 1, 0],
        [TOPF_HZ[a] * 2, 0.5, 'sine', 0.008, 1, 0.01],
      ],
    ]),
  ) as Record<TopfArt, readonly Scored[]>),
};

export function glutkuecheWesenScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'innenwesen' || !(e.who in GLUTKUECHE_ARTEN)) return undefined;
  if (e.act === 'nah') return [];
  return [...GLUTKUECHE_WESEN_TOENE[e.who as GlutkuecheArt]];
}
