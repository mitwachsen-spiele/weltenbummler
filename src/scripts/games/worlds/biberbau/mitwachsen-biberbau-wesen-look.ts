// Der Biberbau von innen – Bild und Ton der Wesen (#255 X6b), gleich für 2D und 3D – rein, ohne DOM und Three.js. Jedes
// Wesen ist ein Körper (`RideBody`, wie die Wesen der Glutküche und des Wolkenschlosses): 2D zeichnet ihn drinnen von
// oben, 3D in der Szene drinnen über der Schulter und von oben (eine Engine). Eigene, runde, freundliche Formen, kein
// Gold.
// - Moospuschel (Hub-Seite: „kleine Moosbällchen mit Augen, die … schlafen und sich umdrehen, wenn Jonas vorbeigeht“):
//   ein rundes Bällchen aus Moos in zwei Grüntönen, obenauf drei kleine Büschel, vorn zwei Augen (schlafend Striche).
//   Es atmet sacht (zwei Stufen, je Puschel versetzt, langsam; nur Bild). Geht Jonas vorbei, dreht es sich einmal zu ihm
//   um, öffnet die Augen und schaut ihm eine Weile nach (`PUSCHEL_SCHAU`), dann schläft es in seiner alten Lage weiter.
//   Läuft Jonas hinein: Es blinzelt, plustert sich ein wenig auf (breiter, niedriger) und macht ein leises „mpf“.
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ steht jedes Bild still (ein festes Bild je Zustand), der Ton
// bleibt. Töne nur als Antwort, nichts im Takt (Liste „Alle Töne im Biberbau“ in docs/games/biberbau.md).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Biberbau: Tür und Zone 1 (#255 X6b)“)

import type { Dir, Fine, Part } from '../../../../lib/games/front';
import { beingsShown, type BeingShown } from '../../mitwachsen-inside-wesen';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { BIBERBAU_ARTEN, BIBERBAU_WESEN, puschelSize, type BiberbauArt } from './mitwachsen-biberbau-wesen';

/** Farben der Moospuschel: zwei Moosgrün, ein helles Grün obenauf, dunkle Augen mit einem hellen Glanz; kein Gold */
export const WESEN_COLORS = {
  moss: '#5f8a3e',
  mossTop: '#7aa64e',
  tuft: '#93bf62',
  belly: '#4e7634',
  eye: '#2a2418',
  shine: '#f4f0e0',
} as const;
const C = WESEN_COLORS;
const MOOS: Fine = { skin: 'fell' };

/** Größe eines großen Moospuschels (Felder): ein knappes halbes Feld breit, gut ein Drittel so hoch wie Jonas */
export const PUSCHEL_SIZE = { w: 0.5, h: 0.38 } as const;
/** Offene Augen: runde Punkte so breit und hoch (Felder), groß genug, dass man sie in 2D von oben sieht */
export const PUSCHEL_EYE = 0.08;
/** So viele Takte (100 ms) schaut ein Moospuschel Jonas nach, nachdem es sich umgedreht hat */
export const PUSCHEL_SCHAU = 40;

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
 * Die Teile eines Moospuschels in der Größe `size` (Anteil): ein rundes Bällchen aus drei Lagen (unten schmal, in der
 * Mitte breit, oben schmal), obenauf drei Büschel, vorn die Augen (`eyes` 'zu': Striche, 'auf': Punkte mit Glanz).
 * `puff` (0 … 1): wie sehr es sich gerade aufplustert (breiter, niedriger); `breath` (0 oder 1): es atmet ein
 */
export function puschelParts(size: number, eyes: 'zu' | 'auf', puff = 0, breath = 0): Part[] {
  const w = PUSCHEL_SIZE.w * size * (1 + puff * 0.16);
  const h = PUSCHEL_SIZE.h * size * (1 - puff * 0.12 + breath * 0.05);
  const out: Part[] = [
    bx(0, 0, 0, w * 0.74, w * 0.74, h * 0.22, C.belly, C.moss, MOOS),
    bx(0, 0, h * 0.22, w, w, h * 0.5, C.moss, C.mossTop, MOOS),
    bx(0, 0, h * 0.72, w * 0.72, w * 0.72, h * 0.28, C.mossTop, C.tuft, MOOS),
    // drei Büschel obenauf, nicht in einer Reihe
    bx(-0.06 * size, -0.1 * size, h, 0.08, 0.08, 0.07 * size, C.tuft),
    bx(0.04 * size, 0.08 * size, h, 0.07, 0.07, 0.09 * size, C.tuft),
    bx(0.1 * size, -0.02 * size, h - 0.01, 0.06, 0.06, 0.05 * size, C.mossTop, C.tuft),
  ];
  // Augen vorn auf der breiten Mitte
  const eyeZ = h * 0.46;
  const eyeH = eyes === 'zu' ? 0.02 : PUSCHEL_EYE;
  const eyeW = eyes === 'zu' ? 0.07 : PUSCHEL_EYE;
  for (const side of [-1, 1]) {
    out.push([w / 2 - 0.01, side * 0.1 * size - eyeW / 2, eyeZ, 0.02, eyeW, eyeH, C.eye, C.eye, 'f']);
    if (eyes === 'auf')
      out.push([w / 2, side * 0.1 * size - 0.01, eyeZ + eyeH * 0.55, 0.02, 0.025, 0.025, C.shine, C.shine, 'f']);
  }
  return out;
}

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;

/** Wie weit die Antwort ist (0 … 1), sonst undefined */
const answerOf = (b: BeingShown, kind: BiberbauArt, state: State, at: RideAt) => {
  if (b.said === undefined) return undefined;
  const p = (state.tick - b.said + at.frac) / BIBERBAU_ARTEN[kind].answer;
  return p >= 0 && p < 1 ? p : undefined;
};

/** Wie sehr ein Moospuschel sich bei der Antwort aufplustert (`p` 0 … 1): sanft hinauf und wieder hinab, in Vierteln */
export function puffOf(p: number | undefined, quiet: boolean): number {
  if (p === undefined) return 0;
  if (quiet) return 1;
  const u = p < 0.5 ? p / 0.5 : (1 - p) / 0.5;
  return Math.round(u * u * (3 - 2 * u) * 4) / 4;
}

/**
 * Augen eines Moospuschels: bei der Antwort auf, einmal kurz zu (das Blinzeln, zwischen 0,35 und 0,45), am Ende zu;
 * während es Jonas nachschaut auf; sonst zu (es schläft). Still: auf, sobald es antwortet oder schaut
 */
export function puschelEyes(p: number | undefined, schaut: boolean, quiet: boolean): 'zu' | 'auf' {
  if (p !== undefined) return quiet ? 'auf' : (p >= 0.35 && p < 0.45) || p >= 0.92 ? 'zu' : 'auf';
  return schaut ? 'auf' : 'zu';
}

/** Richtung von einem Feld zum anderen (die größere Achse; gleich weit: quer zuerst) */
export function dirTo(from: readonly [number, number], to: readonly [number, number]): Dir {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 'e' : 'w';
  return dy >= 0 ? 's' : 'n';
}

/**
 * Ein Moospuschel im Bild: schläft und atmet, dreht sich nach dem Vorbeigehen zu Jonas um und schaut ihm eine Weile
 * nach, antwortet beim Hineinlaufen mit Blinzeln und Aufplustern; es bleibt an seinem Platz
 */
function puschel(b: BeingShown, world: World, state: State, at: RideAt): RideBody {
  const quiet = still(at);
  const p = answerOf(b, 'moospuschel', state, at);
  const schaut = b.near !== undefined && state.tick - b.near < PUSCHEL_SCHAU;
  const dir = schaut || p !== undefined ? dirTo([b.x, b.y], [state.player.x, state.player.y]) : b.plan.dir;
  const eyes = puschelEyes(p, schaut, quiet);
  const puff = puffOf(p, quiet);
  const breath = quiet || p !== undefined || schaut ? 0 : Math.sin(at.now / 2300 + b.x * 1.3 + b.y) > 0.3 ? 1 : 0;
  const size = puschelSize(b.plan.id);
  return {
    id: `innen:${b.plan.id}`,
    key: `innen:moospuschel:${size}:${eyes}:${puff}:${breath}`,
    x: b.x,
    y: b.y,
    z: world.cell(b.x, b.y).h,
    dir,
    parts: puschelParts(size, eyes, puff, breath),
    landmark: true, // drinnen gibt es keinen Nebel: Wesen sind immer zu sehen
    foot: 0.22,
  };
}

/** Alle Wesen des Biberbaus im Bild, nur wenn die Figur im Biberbau ist */
export function biberbauWesenBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!world.insides?.has('biberbau') || world.realm(state.player.x, state.player.y) !== 'biberbau') return [];
  return beingsShown(BIBERBAU_WESEN, world, state.packs, state.tick).map((b) => puschel(b, world, state, at));
}

/**
 * Die Töne der Wesen (`View2D.score`; Liste „Alle Töne im Biberbau“ in docs/games/biberbau.md): nur als Antwort. Das
 * Moospuschel macht ein leises, weiches „mpf“: ein kurzer, tiefer Sinus D4, gleich darauf ein leiserer A3, zusammen
 * unter 0,3 s. Das Umdrehen beim Vorbeigehen ist stumm. Ein anderes Ereignis: undefined
 */
export const BIBERBAU_WESEN_TOENE: Readonly<Record<BiberbauArt, readonly Scored[]>> = {
  moospuschel: [
    [293.66, 0.1, 'sine', 0.016, 0.9, 0],
    [220.0, 0.14, 'sine', 0.01, 1, 0.08],
  ],
};

export function biberbauWesenScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'innenwesen' || !(e.who in BIBERBAU_ARTEN)) return undefined;
  if (e.act === 'nah') return [];
  return [...BIBERBAU_WESEN_TOENE[e.who as BiberbauArt]];
}
