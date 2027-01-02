// Das Lichternetz von innen – Bild und Ton der Wesen (#255 X7b), gleich für 2D und 3D – rein, ohne DOM und Three.js. Jedes
// Wesen ist ein Körper (`RideBody`, wie die Wesen des Biberbaus): 2D zeichnet ihn drinnen von oben, 3D in der Szene
// drinnen über der Schulter und von oben (eine Engine). Eigene, runde, freundliche Formen, kein Gold.
// - Glimmer (Hub-Seite: „eine kleine, warme Lichtperle mit Augen, hüpft auf den Fäden voraus und wartet“; Skizze:
//   #fff4c8 mit Augen #241a33 und einem Schein rgba(255,240,190,.5)): eine kleine, runde Perle aus warmem Licht, die über
//   dem Boden schwebt, mit zwei dunklen Augen vorn und einem weichen Schein (glimmt: eine kleine Lichtinsel von oben,
//   `beacon`). Wartend schwebt sie sacht auf und ab (zwei Stufen, langsam; nur Bild) und schaut Jonas an, wenn er nah
//   ist. Hüpft sie zum nächsten Halt, gleitet sie in vier kleinen Bögen dorthin (`GLIMMER_HUEPFEN` Takte), den Blick
//   voraus. Läuft Jonas zu ihr: Sie blinzelt, hüpft einmal auf der Stelle und macht ein leises, helles „pling“.
// - Seit Schritt c (#255 X7c) die Knollos in ihren Mulden (Bild in mitwachsen-lichternetz-knollo-look.ts): Sie dösen,
//   rollen sich um, wenn Jonas vorbeigeht, und kichern, wenn er in die Mulde läuft (ein leises „hihi“).
// - Seit Schritt d (#255 X7d) die Schleierdame im Herz (Bild in mitwachsen-lichternetz-dame-look.ts): Sie döst, gähnt,
//   wenn Jonas nah kommt, nickt und summt leise („hmm“), wenn er in sie hineinläuft, und öffnet am Ende der Geschichte
//   ihren Schleier.
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ steht jedes Bild still (ein festes Bild je Zustand: sie ist schon
// am Halt), der Ton bleibt. Töne nur als Antwort, nichts im Takt (Liste „Alle Töne im Lichternetz“ in
// docs/games/lichternetz.md).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Lichternetz: Tür und Zone 1 (#255 X7b)“, „Lichternetz:
// Zonen 2 und 3 (#255 X7c)“ und „Lichternetz: Zone 4 und die Geschichte (#255 X7d)“)

import type { Dir, Fine, Part } from '../../../../lib/games/front';
import { dirTo } from '../../mitwachsen-free';
import { beingsShown, type BeingShown } from '../../mitwachsen-inside-wesen';
import { answerEyes, answerProgress, answerPulse } from '../../mitwachsen-inside-wesen-look';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { dameBody } from './mitwachsen-lichternetz-dame-look';
import { knolloBody } from './mitwachsen-lichternetz-knollo-look';
import { LICHTERNETZ_ARTEN, LICHTERNETZ_WESEN, type LichternetzArt } from './mitwachsen-lichternetz-wesen';

/** Farben von Glimmer: warmes Licht in zwei Tönen, ein Schein darum, dunkle Augen mit hellem Glanz; kein Gold */
export const WESEN_COLORS = {
  pearl: '#fff4c8',
  pearlSide: '#f4dca0',
  core: '#fffbe8',
  glow: '#f8ecc0',
  eye: '#241a33',
  shine: '#ffffff',
} as const;
const C = WESEN_COLORS;
const SHINE: Fine = { halo: true, noShadow: true };

/** Größe der Perle (Felder) und wie hoch sie über dem Boden schwebt */
export const GLIMMER_SIZE = { w: 0.34, h: 0.32, float: 0.42 } as const;
/** Offene Augen: Punkte so breit und hoch (Felder), groß genug, dass man sie in 2D von oben sieht */
export const GLIMMER_EYE = 0.07;
/** So viele Takte (100 ms) hüpft Glimmer zum nächsten Halt: vier kleine Bögen in 2,4 s, ruhig, nie hastig */
export const GLIMMER_HUEPFEN = 24;
/** So hoch ist ein Bogen beim Hüpfen und die Antwort auf der Stelle (Felder) */
export const GLIMMER_BOGEN = 0.35;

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
 * Die Teile von Glimmer: eine runde Perle aus drei Lagen (unten und oben schmal, in der Mitte breit), darin ein hellerer
 * Kern, um sie ein flacher Schein (leuchtet), vorn zwei Augen (`eyes` 'zu': Striche, 'auf': Punkte mit Glanz). `lift`:
 * so hoch über dem Boden (Schweben, Bögen)
 */
export function glimmerParts(eyes: 'zu' | 'auf', lift: number): Part[] {
  const { w, h } = GLIMMER_SIZE;
  const z = lift;
  const out: Part[] = [
    // der Schein: eine flache, breite Scheibe um die Mitte, leuchtet
    bx(0, 0, z + h * 0.3, w * 1.7, w * 1.7, h * 0.4, C.glow, C.glow, SHINE),
    bx(0, 0, z, w * 0.66, w * 0.66, h * 0.22, C.pearlSide, C.pearl, SHINE),
    bx(0, 0, z + h * 0.22, w, w, h * 0.56, C.pearl, C.core, SHINE),
    bx(0, 0, z + h * 0.78, w * 0.66, w * 0.66, h * 0.22, C.pearl, C.core, SHINE),
  ];
  const eyeZ = z + h * 0.48;
  const eyeH = eyes === 'zu' ? 0.02 : GLIMMER_EYE;
  const eyeW = eyes === 'zu' ? 0.06 : GLIMMER_EYE;
  for (const side of [-1, 1]) {
    out.push([w / 2 - 0.01, side * 0.08 - eyeW / 2, eyeZ, 0.02, eyeW, eyeH, C.eye, C.eye, 'f']);
    if (eyes === 'auf')
      out.push([w / 2, side * 0.08 - 0.01, eyeZ + eyeH * 0.55, 0.02, 0.02, 0.02, C.shine, C.shine, 'f']);
  }
  return out;
}

const clamp01 = (p: number) => Math.max(0, Math.min(1, p));
/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;

/**
 * Wo Glimmer beim Hüpfen ist (`q` 0 … 1 der Reise von `from` nach `to`): auf der Geraden dorthin, in Vierteln gestuft
 * (so bleiben die Körper wenige), darüber vier kleine Bögen
 */
export function hopAt(from: readonly [number, number], to: readonly [number, number], q: number) {
  const e = q * q * (3 - 2 * q);
  const step = Math.round(e * 16) / 16;
  const arc = Math.round(Math.abs(Math.sin(e * Math.PI * 4)) * 4) / 4;
  return { x: from[0] + (to[0] - from[0]) * step, y: from[1] + (to[1] - from[1]) * step, up: arc * GLIMMER_BOGEN };
}

/**
 * Glimmer im Bild: schwebt wartend sacht auf und ab, hüpft in kleinen Bögen zum nächsten Halt, schaut Jonas an, wenn er
 * nah ist; antwortet beim Hineinlaufen mit Blinzeln und einem Hüpfer auf der Stelle
 */
function glimmer(b: BeingShown, world: World, state: State, at: RideAt): RideBody {
  const quiet = still(at);
  const q = quiet ? 1 : clamp01((state.tick - b.at + at.frac) / GLIMMER_HUEPFEN);
  const moving = (b.from[0] !== b.x || b.from[1] !== b.y) && q < 1;
  const hop = moving ? hopAt(b.from, [b.x, b.y], q) : { x: b.x, y: b.y, up: 0 };
  const p = answerProgress(b, LICHTERNETZ_ARTEN.glimmer.answer, state, at);
  const eyes = moving ? 'auf' : p !== undefined ? answerEyes(p, quiet) : 'auf';
  const jump = answerPulse(p, quiet) * GLIMMER_BOGEN;
  const bob = quiet || moving || p !== undefined ? 0 : Math.sin(at.now / 1900 + b.x * 0.7) > 0.2 ? 0.04 : 0;
  const near = Math.hypot(state.player.x - b.x, state.player.y - b.y) < 6;
  const dir: Dir = moving
    ? dirTo(b.x - b.from[0], b.y - b.from[1])
    : near || p !== undefined
      ? dirTo(state.player.x - b.x, state.player.y - b.y)
      : b.plan.dir;
  const lift = GLIMMER_SIZE.float + hop.up + jump + bob;
  return {
    id: `innen:${b.plan.id}`,
    key: `innen:glimmer:${eyes}:${lift.toFixed(3)}`,
    x: hop.x,
    y: hop.y,
    z: world.cell(Math.round(hop.x), Math.round(hop.y)).h,
    dir,
    parts: glimmerParts(eyes, lift),
    landmark: true, // drinnen gibt es keinen Nebel: Wesen sind immer zu sehen
    beacon: true, // Glimmer glimmt: eine kleine Lichtinsel von oben
    foot: 0,
  };
}

/** Alle Wesen des Lichternetzes im Bild, nur wenn die Figur im Lichternetz ist */
export function lichternetzWesenBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!world.insides?.has('lichternetz') || world.realm(state.player.x, state.player.y) !== 'lichternetz') return [];
  return beingsShown(LICHTERNETZ_WESEN, world, state.packs, state.tick).map((b) =>
    b.plan.kind === 'knollo'
      ? knolloBody(b, world, state, at)
      : b.plan.kind === 'schleierdame'
        ? dameBody(b, world, state, at)
        : glimmer(b, world, state, at),
  );
}

/**
 * Die Töne der Wesen (`View2D.score`; Liste „Alle Töne im Lichternetz“ in docs/games/lichternetz.md): nur als Antwort.
 * Glimmer macht ein leises, helles „pling“: G5 kurz, gleich darauf ein leiseres C6, zusammen unter 0,3 s (C-Pentatonik
 * wie in Eisgrotte und Biberbau). Das Hüpfen zum nächsten Halt ist stumm. Ein Knollo kichert „hihi“: zweimal kurz E5,
 * das zweite leiser, zusammen unter 0,25 s (seit Schritt c). Das Umrollen ist stumm. Die Schleierdame summt leise
 * „hmm“: ein tiefes G3, gleich darauf C4, sehr leise (seit Schritt d); ihr Gähnen ist stumm. Ein anderes Ereignis:
 * undefined
 */
export const LICHTERNETZ_WESEN_TOENE: Readonly<Record<LichternetzArt, readonly Scored[]>> = {
  glimmer: [
    [783.99, 0.07, 'sine', 0.012, 1, 0],
    [1046.5, 0.09, 'sine', 0.007, 1, 0.08],
  ],
  knollo: [
    [659.25, 0.05, 'sine', 0.01, 1, 0],
    [659.25, 0.05, 'sine', 0.006, 1, 0.12],
  ],
  schleierdame: [
    [196.0, 0.3, 'sine', 0.01, 1, 0],
    [261.63, 0.4, 'sine', 0.008, 1, 0.22],
  ],
};

export function lichternetzWesenScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'innenwesen' || !(e.who in LICHTERNETZ_ARTEN)) return undefined;
  if (e.act === 'nah') return [];
  return [...LICHTERNETZ_WESEN_TOENE[e.who as LichternetzArt]];
}
