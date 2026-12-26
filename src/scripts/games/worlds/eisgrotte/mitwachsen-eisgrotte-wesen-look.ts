// Die Eisgrotte von innen – Bild und Ton der Wesen (#255 X3b), gleich für 2D und 3D – rein, ohne DOM und Three.js. Jedes
// Wesen ist ein Körper (`RideBody`, wie die Wesen der Pyramide und des Gartens): 2D zeichnet ihn drinnen von oben, 3D in
// der Szene drinnen über der Schulter und von oben (eine Engine). Eigene, runde, freundliche Formen, kein Rot, kein Gold.
// - Eiskrümel (Hub-Seite: „Kleine Schneeball-Wesen in den Ecken rollen einen Kreis und schlafen weiter“): ein runder
//   Schneeball aus drei Lagen, weiß mit einem Hauch Blau, hier und da ein glitzernder Eiskristall im Schnee, zwei
//   Strich-Augen (schlafend) und zwei kleine hellblaue Bäckchen. Er atmet langsam (zwei Stufen, je Krümel versetzt).
//   Antwort: Er öffnet die Augen (Punkte), rollt einmal einen kleinen Kreis um sein Feld (dreht sich dabei, so sieht man
//   das Rollen), kommt an seinem Platz an, schließt die Augen und schläft weiter. Das Krümelkind rollt auf seiner Bahn
//   langsam ein Feld weiter (es dreht sich dabei).
// Seit Schritt c (#255 X3c):
// - Silberfisch (Hub-Seite: „der schlafende Silberfisch hinter seinem Fenster“): ein schlanker Fisch von der Seite
//   hinter dem beschlagenen Fenster am Ende seines Nebenraums, dicht am Glas, bis das Fenster frei ist (Schritt d) nur
//   als blasser, blauer Schatten (durchscheinend) mit geschlossenem Auge; ist es frei gepustet, sieht man ihn deutlich. Antwort: Er kommt ans Glas (deutlich), das
//   Auge geht auf, die Schwanzflosse schlägt dreimal, eine Luftblase steigt am Glas; dann schläft er weiter.
// - Fisch unter dem Eis: ein flacher, dunkelblauer Schatten (Körper, Schwanz, Flossen) dicht unter der Oberfläche,
//   durchscheinend (`sheer`), ohne Fleck am Boden. Er gleitet von Feld zu Feld wie ein rollendes Wesen. Antwort: ein
//   kurzer Flossenschlag, ein Ring kleiner Blasen legt sich um ihn unter das Eis und vergeht.
// - Eiszapfen: hängen fest in der Halle (das Aussehen); klingt einer, leuchtet er von innen hell, ein Ring aus Glitzer
//   legt sich auf den Boden unter ihm, drei Glitzerkörner rieseln langsam herab.
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ steht jedes Bild still (ein festes Bild je Zustand; die Antwort mit
// offenen Augen an seinem Platz), der Ton bleibt. Ton: nur als Antwort, nichts im Takt: der Krümel ein leises, helles
// „flöck“ (zwei Sinus, fallend), der Silberfisch ein leises „blubb“ (zwei Sinus, steigend), ein Fisch ein kurzes
// „plopp“, jeder Eiszapfen ein eigener, leiser Glockenton aus der Pentatonik (so passt jeder zu jedem).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Eisgrotte: Tür und Zone 1 (#255 X3b)“ und „Eisgrotte: Zonen 2
// und 3 (#255 X3c)“)

import { DIRS, type Dir, type Fine, type Part } from '../../../../lib/games/front';
import { ROLL_SLIDE, beingsShown, type BeingShown } from '../../mitwachsen-inside-wesen';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { geschichteOf, isFree } from './mitwachsen-eisgrotte-geschichte';
import {
  EISGROTTE_ARTEN,
  EISGROTTE_WESEN,
  ZAPFEN_ARTEN,
  kruemelSize,
  type EisgrotteArt,
  type ZapfenArt,
} from './mitwachsen-eisgrotte-wesen';

/** Farben der Eiskrümel: Schnee mit einem Hauch Blau, Glitzer, dunkle Augen, hellblaue Bäckchen; kein Rot, kein Gold */
export const KRUEMEL_COLORS = {
  snow: '#f4f8fc',
  shade: '#d2e2f0',
  deep: '#a8c2da',
  glint: '#bff4ff',
  eye: '#2c3a4c',
  cheek: '#b8dcf4',
} as const;
const C = KRUEMEL_COLORS;

/** Größe eines großen Krümels (Felder): fast die Hälfte der Figur hoch, gut ein halbes Feld breit */
export const KRUEMEL_SIZE = { w: 0.62, h: 0.56 } as const;
/**
 * So weit rollt ein Krümel bei seiner Antwort höchstens von seinem Platz weg (Felder): ein Kreis durch seinen Platz mit
 * dem halben Maß als Halbmesser, so bleibt er auf seinem Feld
 */
export const KRUEMEL_CIRCLE = 0.36;

/** Offene Augen der Krümel: runde Punkte so breit und hoch (Felder), groß genug, dass man sie in 2D von oben sieht */
export const KRUEMEL_EYE = 0.1;

/** Ein Quader im Modell um die Mitte: vorn, rechts, unten, Länge, Breite, Höhe */
const bx = (f: number, r: number, z: number, lf: number, wr: number, h: number, color: string, top?: string): Part => [
  f - lf / 2,
  r - wr / 2,
  z,
  lf,
  wr,
  h,
  color,
  top ?? color,
];

/**
 * Die Teile eines Krümels in der Größe `size` (Anteil): ein runder Schneeball aus drei Lagen (unten schmaler, in der
 * Mitte am breitesten, oben schmaler), zwei Glitzer, vorn die Augen (`eyes` 'zu': Striche, 'auf': Punkte) und zwei
 * Bäckchen. `breath` (0 … 1): beim Einatmen ein wenig höher und schmaler
 */
export function kruemelParts(size: number, eyes: 'zu' | 'auf', breath = 0): Part[] {
  const w = KRUEMEL_SIZE.w * size;
  const h = KRUEMEL_SIZE.h * size * (1 + breath * 0.06);
  const lay = (z: number, ww: number, hh: number, color: string, top?: string) =>
    bx(0, 0, z * h, ww * w, ww * w, hh * h, color, top);
  // offen große, runde Punkte (#255 X3b Review: in 2D von oben waren sie zu klein, die Antwort war nicht zu sehen)
  const eyeH = eyes === 'zu' ? 0.02 : KRUEMEL_EYE;
  const eyeW = eyes === 'zu' ? 0.06 : KRUEMEL_EYE;
  return [
    lay(0, 0.7, 0.18, C.deep, C.shade),
    lay(0.18, 1, 0.5, C.shade, C.snow),
    lay(0.68, 0.74, 0.2, C.snow),
    lay(0.88, 0.42, 0.12, C.snow),
    // Glitzer im Schnee
    bx(0.18 * w, 0.3 * w, 0.72 * h, 0.05, 0.05, 0.05, C.glint),
    bx(-0.2 * w, -0.34 * w, 0.48 * h, 0.05, 0.05, 0.05, C.glint),
    // Augen und Bäckchen vorn
    [0.5 * w - 0.01, -0.18 * w - eyeW / 2, 0.58 * h - eyeH / 4, 0.02, eyeW, eyeH, C.eye, C.eye, 'f'],
    [0.5 * w - 0.01, 0.18 * w - eyeW / 2, 0.58 * h - eyeH / 4, 0.02, eyeW, eyeH, C.eye, C.eye, 'f'],
    [0.5 * w - 0.01, -0.3 * w - 0.04, 0.44 * h, 0.02, 0.08, 0.04, C.cheek, C.cheek, 'f'],
    [0.5 * w - 0.01, 0.3 * w - 0.04, 0.44 * h, 0.02, 0.08, 0.04, C.cheek, C.cheek, 'f'],
  ];
}

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;
const clamp01 = (p: number) => Math.max(0, Math.min(1, p));
const CLOCKWISE: readonly Dir[] = ['n', 'e', 's', 'w'];

/** Wie weit die Antwort ist (0 … 1), sonst undefined */
const answerOf = (b: BeingShown, kind: EisgrotteArt, state: State, at: RideAt) => {
  if (b.said === undefined) return undefined;
  const p = (state.tick - b.said + at.frac) / EISGROTTE_ARTEN[kind].answer;
  return p >= 0 && p < 1 ? p : undefined;
};

/**
 * Der Kreis der Antwort (`p` 0 … 1): erst Augen auf (bis 0,1), dann einmal im Kreis herum (bis 0,85, mit sanftem
 * Anfahren und Abbremsen), dann still am Platz; Versatz vom Feld (Felder) und wohin er dabei schaut. Bei stillem Bild am
 * Platz
 */
export function circleOf(p: number | undefined, quiet: boolean, dir: Dir): { dx: number; dy: number; dir: Dir } {
  if (p === undefined || quiet || p < 0.1 || p >= 0.85) return { dx: 0, dy: 0, dir };
  const u = (p - 0.1) / 0.75;
  const e = u * u * (3 - 2 * u);
  const a = e * Math.PI * 2;
  const start = CLOCKWISE.indexOf(dir);
  const turn = CLOCKWISE[(start + Math.floor(e * 4 + 0.5)) % 4]!;
  const r = KRUEMEL_CIRCLE / 2;
  return { dx: Math.sin(a) * r, dy: -(1 - Math.cos(a)) * r, dir: turn };
}

/** Ein Krümel im Bild: rollt von Feld zu Feld (`ROLL_SLIDE`), atmet langsam, antwortet mit einem kleinen Kreis */
function kruemel(b: BeingShown, world: World, state: State, at: RideAt): RideBody[] {
  const quiet = still(at);
  const q = quiet ? 1 : clamp01((state.tick - b.at + at.frac) / ROLL_SLIDE);
  const e = q * q * (3 - 2 * q);
  const x0 = b.from[0] + (b.x - b.from[0]) * e;
  const y0 = b.from[1] + (b.y - b.from[1]) * e;
  const moved = (b.from[0] !== b.x || b.from[1] !== b.y) && q < 1;
  const p = answerOf(b, 'kruemel', state, at);
  const ring = circleOf(p, quiet, b.plan.dir);
  const rollDir: Dir = b.x > b.from[0] ? 'e' : b.x < b.from[0] ? 'w' : b.y > b.from[1] ? 's' : 'n';
  // beim Rollen auf der Bahn dreht er sich zweimal ein Viertel weiter (so sieht man das Rollen)
  const dir: Dir = moved ? CLOCKWISE[(CLOCKWISE.indexOf(rollDir) + Math.floor(q * 2)) % 4]! : ring.dir;
  const eyes = p !== undefined && (quiet || p < 0.95) ? 'auf' : 'zu';
  const breath = quiet || p !== undefined || moved ? 0 : Math.sin(at.now / 1700 + b.x * 1.3) > 0.5 ? 1 : 0;
  const [x, y] = [x0 + ring.dx, y0 + ring.dy];
  const z = world.cell(Math.round(x0), Math.round(y0)).h;
  return [
    {
      id: `innen:${b.plan.id}`,
      key: `innen:kruemel:${kruemelSize(b.plan.id)}:${eyes}:${breath}`,
      x,
      y,
      z,
      dir,
      parts: kruemelParts(kruemelSize(b.plan.id), eyes, breath),
      landmark: true, // drinnen gibt es keinen Nebel: Wesen sind immer zu sehen
      foot: 0.22,
    },
  ];
}

/**
 * Farben des Silberfischs hinter dem Glas und der Fische unter dem Eis: ein blauer Schatten mit helleren Flossen, ein
 * helles Auge, helle Blasen; kein Rot, kein Gold
 */
export const FISCH_COLORS = {
  fin: '#9fbcd6',
  eye: '#2c3a4c',
  bubble: '#f4fbff',
  shadow: '#2f5f8c',
  shadowFin: '#3f73a2',
} as const;
const F = FISCH_COLORS;
const GLOW: Fine = { halo: true, noShadow: true };

/**
 * Wo der Silberfisch schwimmt (Felder, um die Mitte des Felds vor seinem Fenster): dicht am beschlagenen Glas
 * (`glass`: so weit zur Wand hin, das Glas beginnt bei 0,42), längs des Fensters, `z` über dem Boden in der Mitte des
 * Glases; Länge, Dicke und Höhe des Körpers. Groß genug, dass man ihn aus dem Gang davor erkennt
 */
export const SILBERFISCH = { l: 0.7, w: 0.16, h: 0.22, z: 0.78, glass: 0.33 } as const;

/**
 * Die Teile des Silberfischs hinter seinem Fenster, von der Seite (#255 X3c Review: Hub-Seite „der schlafende
 * Silberfisch hinter seinem Fenster“): ein schlanker Körper mit hellerem Bauch, Kopf, Rücken- und Bauchflosse, hinten
 * die Schwanzflosse (um `tail` auf und ab), das Auge auf der Seite zum Gang (`eye` 'zu': ein Strich, 'auf': ein heller
 * Punkt mit dunkler Mitte) und, wenn `bubble` (0 … 1) läuft, eine Luftblase, die am Glas aufsteigt. Längs: vorn,
 * quer: rechts ist die Wand mit dem Fenster
 */
export function silberfischParts(eye: 'zu' | 'auf', tail = 0, bubble?: number): Part[] {
  const { l, w, h, z, glass: r } = SILBERFISCH;
  const side = r - w / 2 - 0.012; // die Seite zum Gang
  const out: Part[] = [
    bx(0, r, z, l * 0.8, w, h * 0.4, F.shadowFin), // Bauch
    bx(-0.02, r, z + h * 0.4, l * 0.76, w, h * 0.6, F.shadow), // Rücken
    bx(l * 0.4 - 0.04, r, z + h * 0.12, 0.12, w * 0.7, h * 0.72, F.shadow), // Kopf, schmaler (von oben spitz)
    bx(-0.04, r, z + h, 0.2, w * 0.6, 0.07, F.shadowFin), // Rückenflosse
    bx(0.06, r, z - 0.05, 0.12, w * 0.6, 0.06, F.shadowFin), // Bauchflosse
    bx(-l / 2 + 0.01, r, z + h * 0.3 + tail, 0.08, w * 0.7, h * 0.4, F.shadowFin), // Stiel
    bx(-l / 2 - 0.07, r, z + h * 0.1 + tail * 1.6, 0.1, w * 1.1, h * 0.8, F.shadowFin), // Schwanzflosse, von oben breit
  ];
  if (eye === 'auf') {
    out.push(bx(l * 0.3, side, z + h * 0.5, 0.09, 0.012, 0.09, F.bubble));
    out.push(bx(l * 0.3 + 0.01, side - 0.006, z + h * 0.5 + 0.02, 0.045, 0.012, 0.045, F.eye));
  } else out.push(bx(l * 0.3, side, z + h * 0.62, 0.09, 0.012, 0.022, F.eye));
  if (bubble !== undefined) {
    const s = 0.09 + bubble * 0.04;
    const bz = z + h + 0.06 + bubble * 0.36; // bleibt im Glas (oben bei 1,6)
    out.push(bx(l * 0.36, side, bz, s, 0.012, s, F.bubble));
    out.push(bx(l * 0.36 + 0.015, side - 0.006, bz + s * 0.25, s * 0.35, 0.012, s * 0.35, F.fin)); // Glanz
  }
  return out;
}

/**
 * Die Antwort des Silberfischs (`p` 0 … 1): das Auge auf (bis 0,9), die Schwanzflosse schlägt dreimal (von 0,1 bis
 * 0,7), die Luftblase steigt am Glas (von 0,3 bis 0,9). Bei stillem Bild: Auge auf, Flosse still, keine Blase
 */
export function silberfischPose(
  p: number | undefined,
  quiet: boolean,
): { eye: 'zu' | 'auf'; tail: number; bubble?: number } {
  if (p === undefined) return { eye: 'zu', tail: 0 };
  if (quiet) return { eye: 'auf', tail: 0 };
  const tail = p >= 0.1 && p < 0.7 ? 0.05 * Math.sin(((p - 0.1) / 0.6) * Math.PI * 6) : 0;
  const bubble = p >= 0.3 && p < 0.9 ? (p - 0.3) / 0.6 : undefined;
  return { eye: p < 0.9 ? 'auf' : 'zu', tail, ...(bubble !== undefined && { bubble }) };
}

/**
 * Der Silberfisch im Bild: Sein Feld ist `D` (dort läuft Jonas hinein), gezeichnet wird er hinter dem Fenster daneben,
 * längs des Glases in dessen anderer Hälfte, die Seite mit dem Auge zum Gang (`look`). Bis das Fenster frei ist (seit
 * Schritt d: frei gepustet), sieht man ihn nur schwach durch das beschlagene Glas (`sheer`); antwortet er, kommt er ans
 * Glas und ist deutlich zu sehen; hinter dem freien Fenster immer
 */
function silberfisch(b: BeingShown, world: World, state: State, at: RideAt): RideBody[] {
  const p = answerOf(b, 'silberfisch', state, at);
  const pose = silberfischPose(p, still(at));
  const near = p !== undefined || isFree(geschichteOf(state.packs), 'silberfisch');
  const dir = CLOCKWISE[(CLOCKWISE.indexOf(b.plan.dir) + 1) % 4]!; // rechts liegt die Wand, gegenüber dem Blick
  const [ax, ay] = DIRS[dir];
  return [
    {
      id: `innen:${b.plan.id}`,
      key: `innen:silberfisch:${pose.eye}:${pose.tail.toFixed(2)}:${pose.bubble?.toFixed(2) ?? '-'}`,
      // in der anderen Hälfte seines Fensters (2 Felder breit): So verdeckt ihn die Figur nicht, die vor `D` steht
      x: b.x + ax,
      y: b.y + ay,
      z: world.cell(b.x, b.y).h,
      dir,
      parts: silberfischParts(pose.eye, pose.tail, pose.bubble),
      landmark: true,
      ...(!near && { sheer: true as const }), // schläft hinter dem beschlagenen Glas; antwortet er, ist er dicht dran
      foot: 0,
    },
  ];
}

/** Größe eines Fischs unter dem Eis (Anteil des Grundmaßes): fast ein Feld lang, so sieht man ihn auch von weitem */
export const FISCH_SIZE = 1.5;

/** Der Ring kleiner Blasen um einen Fisch, der antwortet (Felder vom Fisch, so viele Blasen) */
export const FISCH_RING = { r: 0.45, n: 8 } as const;

/**
 * Die Teile eines Fischs unter dem Eis: ein flacher Schatten dicht unter der Oberfläche (Körper, Kopf, Schwanzflosse
 * um `tail` quer, zwei Seitenflossen); mit `ring` (0 … 1) ein Ring kleiner Blasen um ihn, der wächst und vergeht
 */
export function fischParts(tail = 0, ring?: number): Part[] {
  // knapp über der Oberkante des Eises, flach und durchscheinend: so wirkt er wie ein Schatten darunter
  const [z, t, k] = [0.004, 0.006, FISCH_SIZE];
  const out: Part[] = [
    bx(0, 0, z, 0.42 * k, 0.16 * k, t, F.shadow),
    bx(0.22 * k, 0, z, 0.08 * k, 0.1 * k, t, F.shadow),
    bx(-0.26 * k, tail, z, 0.12 * k, 0.2 * k, t, F.shadowFin),
    bx(0.04 * k, -0.11 * k, z, 0.1 * k, 0.07 * k, t, F.shadowFin),
    bx(0.04 * k, 0.11 * k, z, 0.1 * k, 0.07 * k, t, F.shadowFin),
  ];
  if (ring !== undefined) {
    const r = FISCH_RING.r * (0.6 + ring * 0.4);
    for (let i = 0; i < FISCH_RING.n; i++) {
      const a = (i / FISCH_RING.n) * Math.PI * 2;
      out.push(bx(Math.cos(a) * r, Math.sin(a) * r, 0.012, 0.05, 0.05, 0.006, F.bubble));
    }
  }
  return out;
}

/** Ein Fisch unter dem Eis: gleitet von Feld zu Feld (`ROLL_SLIDE`), wedelt leise; Antwort: Flossenschlag, Blasenring */
function fisch(b: BeingShown, world: World, state: State, at: RideAt): RideBody[] {
  const quiet = still(at);
  const q = quiet ? 1 : clamp01((state.tick - b.at + at.frac) / ROLL_SLIDE);
  const e = q * q * (3 - 2 * q);
  const x = b.from[0] + (b.x - b.from[0]) * e;
  const y = b.from[1] + (b.y - b.from[1]) * e;
  const p = answerOf(b, 'fisch', state, at);
  const moved = b.from[0] !== b.x || b.from[1] !== b.y;
  const dir: Dir = !moved ? b.plan.dir : b.x > b.from[0] ? 'e' : b.x < b.from[0] ? 'w' : b.y > b.from[1] ? 's' : 'n';
  // leises Wedeln beim Schwimmen (zwei Stellungen), bei der Antwort ein schneller Schlag
  const swim = quiet ? 0 : Math.sin(at.now / 600 + b.x * 1.7 + b.y) > 0 ? 0.03 : -0.03;
  const tail = p !== undefined && !quiet ? 0.08 * Math.sin(p * Math.PI * 8) * (1 - p) : swim;
  const ring = p !== undefined && !quiet && p < 0.8 ? p / 0.8 : undefined;
  return [
    {
      id: `innen:${b.plan.id}`,
      key: `innen:fisch:${tail.toFixed(2)}:${ring?.toFixed(2) ?? '-'}`,
      x,
      y,
      z: world.cell(Math.round(x), Math.round(y)).h,
      dir,
      parts: fischParts(tail, ring),
      landmark: true,
      sheer: true, // unter dem Eis: durchscheinend
      flat: true,
      foot: 0,
    },
  ];
}

/** Wo ein Eiszapfen endet: Spitze über dem Boden (Felder); gleich im Aussehen (der Zapfen) und in seinem Schimmer */
export const ZAPFEN_TIP = 1.8;

/**
 * Der Schimmer eines klingenden Eiszapfens (`p` 0 … 1): ein heller Kern im Zapfen, ein Ring aus Glitzer am Boden, drei
 * Glitzerkörner rieseln von der Spitze herab. Bei stillem Bild nur der Kern
 */
export function zapfenGlanzParts(p: number, quiet: boolean): Part[] {
  const fade = 1 - p;
  const out: Part[] = [
    [-0.03, -0.03, ZAPFEN_TIP + 0.1, 0.06, 0.06, 0.7 * fade + 0.1, F.bubble, F.bubble, undefined, GLOW],
  ];
  if (quiet) return out;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + p;
    const r = 0.22 + p * 0.14;
    out.push([Math.cos(a) * r - 0.025, Math.sin(a) * r - 0.025, 0.01, 0.05, 0.05, 0.01, F.bubble, F.bubble]);
  }
  for (let i = 0; i < 3; i++) {
    const fall = Math.min(1, p * 1.3 + i * 0.12);
    const z = ZAPFEN_TIP - fall * (ZAPFEN_TIP - 0.1);
    out.push([(i - 1) * 0.08 - 0.02, (i % 2) * 0.06 - 0.03, z, 0.04, 0.04, 0.04, F.bubble, F.bubble, undefined, GLOW]);
  }
  return out;
}

/** Ein Eiszapfen im Bild: nur, solange er klingt (der Zapfen selbst hängt fest im Aussehen) */
function zapfen(b: BeingShown, kind: ZapfenArt, world: World, state: State, at: RideAt): RideBody[] {
  const p = answerOf(b, kind, state, at);
  if (p === undefined) return [];
  const quiet = still(at);
  return [
    {
      id: `innen:${b.plan.id}`,
      key: `innen:zapfen:${quiet ? 'still' : p.toFixed(2)}`,
      x: b.x,
      y: b.y,
      z: world.cell(b.x, b.y).h,
      dir: b.plan.dir,
      parts: zapfenGlanzParts(quiet ? 0 : p, quiet),
      landmark: true,
      shine: true,
      foot: 0,
    },
  ];
}

const isZapfen = (k: string): k is ZapfenArt => (ZAPFEN_ARTEN as readonly string[]).includes(k);

/** Ein Wesen im Bild nach seiner Art */
function bodyOf(b: BeingShown, world: World, state: State, at: RideAt): RideBody[] {
  const k = b.plan.kind;
  if (k === 'silberfisch') return silberfisch(b, world, state, at);
  if (k === 'fisch') return fisch(b, world, state, at);
  if (isZapfen(k)) return zapfen(b, k, world, state, at);
  return kruemel(b, world, state, at);
}

/** Alle Wesen der Eisgrotte im Bild, nur wenn die Figur in der Eisgrotte ist */
export function eisgrotteWesenBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!world.insides?.has('eisgrotte') || world.realm(state.player.x, state.player.y) !== 'eisgrotte') return [];
  return beingsShown(EISGROTTE_WESEN, world, state.packs, state.tick).flatMap((b) => bodyOf(b, world, state, at));
}

/**
 * Tonleiter der Eiszapfen: Pentatonik von C5 bis D6 (so passt jeder Ton zu jedem), je Zapfen in der Reihe des Plans
 * ein Ton, durcheinander (wer die Halle geradeaus quert, hört keine Tonleiter)
 */
export const ZAPFEN_TOENE: Readonly<Record<ZapfenArt, number>> = {
  'zapfen-1': 880,
  'zapfen-2': 587.33,
  'zapfen-3': 1174.66,
  'zapfen-4': 659.25,
  'zapfen-5': 1046.5,
  'zapfen-6': 523.25,
  'zapfen-7': 783.99,
};

/** Ein leiser Glockenton eines Eiszapfens: Grundton, der nachklingt, und ein sehr leiser Oberton */
const zapfenTon = (f: number): readonly Scored[] => [
  [f, 0.7, 'sine', 0.026, 1, 0],
  [f * 2, 0.25, 'sine', 0.007, 1, 0],
];

/**
 * Die Töne der Wesen (`View2D.score`; Liste „Alle Töne in der Eisgrotte“ in docs/games/eisgrotte.md): nur als Antwort.
 * Der Krümel macht „flöck“: ein heller, kurzer Sinus von E6 abwärts, dann ein leiseres A5, zusammen unter 0,3 s. Der
 * Silberfisch „blubb“: G4 und C5, beide aufwärts gleitend, leise. Ein Fisch „plopp“: D5 kurz aufwärts, dann ein leises
 * A5. Jeder Eiszapfen sein Glockenton (`ZAPFEN_TOENE`). Alles aus der C-Pentatonik (seit #255 X3e mit Test). Ein
 * anderes Ereignis: undefined
 */
export const EISGROTTE_WESEN_TOENE: Readonly<Record<EisgrotteArt, readonly Scored[]>> = {
  kruemel: [
    [1318.51, 0.1, 'sine', 0.022, 0.8, 0],
    [880, 0.12, 'sine', 0.014, 0.94, 0.12], // #255 X3e: A5 statt H5, aus der C-Pentatonik wie alle Töne
  ],
  silberfisch: [
    [392, 0.09, 'sine', 0.02, 1.5, 0],
    [523.25, 0.08, 'sine', 0.013, 1.5, 0.14],
  ],
  fisch: [
    // #255 X3e: in reinen Schritten gleitend, D5 hinauf zur A5, dann A5 hinauf zur D6 (bis dahin ins Ais und Dis)
    [587.33, 0.07, 'sine', 0.018, 1.5, 0],
    [880, 0.05, 'sine', 0.01, 1.335, 0.09],
  ],
  ...(Object.fromEntries(ZAPFEN_ARTEN.map((a) => [a, zapfenTon(ZAPFEN_TOENE[a])])) as Record<
    ZapfenArt,
    readonly Scored[]
  >),
};

export function eisgrotteWesenScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'innenwesen' || !(e.who in EISGROTTE_ARTEN)) return undefined;
  if (e.act === 'nah') return [];
  return [...EISGROTTE_WESEN_TOENE[e.who as EisgrotteArt]];
}
