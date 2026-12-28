// Der Biberbau von innen – Bild und Ton der Wesen (#255 X6b), gleich für 2D und 3D – rein, ohne DOM und Three.js. Jedes
// Wesen ist ein Körper (`RideBody`, wie die Wesen der Glutküche und des Wolkenschlosses): 2D zeichnet ihn drinnen von
// oben, 3D in der Szene drinnen über der Schulter und von oben (eine Engine). Eigene, runde, freundliche Formen, kein
// Gold.
// - Moospuschel (Hub-Seite: „kleine Moosbällchen mit Augen, die … schlafen und sich umdrehen, wenn Jonas vorbeigeht“):
//   ein rundes Bällchen aus Moos in zwei Grüntönen, obenauf drei kleine Büschel, vorn zwei Augen (schlafend Striche).
//   Es atmet sacht (zwei Stufen, je Puschel versetzt, langsam; nur Bild). Geht Jonas vorbei, dreht es sich einmal zu ihm
//   um, öffnet die Augen und schaut ihm eine Weile nach (`PUSCHEL_SCHAU`), dann schläft es in seiner alten Lage weiter.
//   Läuft Jonas hinein: Es blinzelt, plustert sich ein wenig auf (breiter, niedriger) und macht ein leises „mpf“.
//   Seit Schritt c (#255 X6c) schlafen drei weitere auf den Moosregalen der Vorratskammer: oben auf dem Moospolster
//   des Bretts, dicht an der Wand (ihr Feld ist der Boden davor).
// - Der große Biber und die Teichfische (seit Schritt c): Bild in mitwachsen-biberbau-tiere-look.ts, Töne hier.
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ steht jedes Bild still (ein festes Bild je Zustand), der Ton
// bleibt. Töne nur als Antwort, nichts im Takt (Liste „Alle Töne im Biberbau“ in docs/games/biberbau.md).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Biberbau: Tür und Zone 1 (#255 X6b)“ und „Biberbau: Zonen 2
// und 3 (#255 X6c)“)

import { DIRS, type Fine, type Part } from '../../../../lib/games/front';
import { dirTo } from '../../mitwachsen-free';
import { beingsShown, type BeingShown } from '../../mitwachsen-inside-wesen';
import { answerEyes, answerProgress, answerPulse } from '../../mitwachsen-inside-wesen-look';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { REGAL_BRETT } from './mitwachsen-biberbau-dinge';
import { biber, biberkind, teichfisch } from './mitwachsen-biberbau-tiere-look';
import { BIBERBAU_ARTEN, BIBERBAU_WESEN, onShelf, puschelSize, type BiberbauArt } from './mitwachsen-biberbau-wesen';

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

/**
 * Augen eines Moospuschels: bei der Antwort wie jedes Wesen drinnen (`answerEyes`: auf, einmal blinzeln, am Ende zu);
 * während es Jonas nachschaut auf; sonst zu (es schläft)
 */
export function puschelEyes(p: number | undefined, schaut: boolean, quiet: boolean): 'zu' | 'auf' {
  if (p !== undefined) return answerEyes(p, quiet);
  return schaut ? 'auf' : 'zu';
}

/**
 * Wo ein Moospuschel auf seinem Regal sitzt (seit Schritt c): so weit von der Mitte seines Felds zur Wand hin (mitten
 * auf dem Brett) und so hoch über dem Boden (auf dem Moospolster)
 */
export const AUF_DEM_REGAL = {
  back: 0.5 - REGAL_BRETT.tief / 2,
  z: REGAL_BRETT.z + REGAL_BRETT.dick + REGAL_BRETT.moos,
} as const;

/**
 * Ein Moospuschel im Bild: schläft und atmet, dreht sich nach dem Vorbeigehen zu Jonas um und schaut ihm eine Weile
 * nach, antwortet beim Hineinlaufen mit Blinzeln und Aufplustern; es bleibt an seinem Platz (seit Schritt c auch oben auf
 * einem Moosregal, die Wand im Rücken seines Plans)
 */
function puschel(b: BeingShown, world: World, state: State, at: RideAt): RideBody {
  const quiet = still(at);
  const p = answerProgress(b, BIBERBAU_ARTEN.moospuschel.answer, state, at);
  const schaut = b.near !== undefined && state.tick - b.near < PUSCHEL_SCHAU;
  const dir = schaut || p !== undefined ? dirTo(state.player.x - b.x, state.player.y - b.y) : b.plan.dir;
  const eyes = puschelEyes(p, schaut, quiet);
  const puff = answerPulse(p, quiet); // aufplustern: sanft hinauf und wieder hinab
  const breath = quiet || p !== undefined || schaut ? 0 : Math.sin(at.now / 2300 + b.x * 1.3 + b.y) > 0.3 ? 1 : 0;
  const size = puschelSize(b.plan.id);
  const shelf = onShelf(b.plan.id);
  const [bx0, by0] = DIRS[b.plan.dir];
  const back = shelf ? AUF_DEM_REGAL.back : 0;
  return {
    id: `innen:${b.plan.id}`,
    key: `innen:moospuschel:${size}:${eyes}:${puff}:${breath}`,
    x: b.x - bx0 * back,
    y: b.y - by0 * back,
    z: world.cell(b.x, b.y).h + (shelf ? AUF_DEM_REGAL.z : 0),
    dir,
    parts: puschelParts(size, eyes, puff, breath),
    landmark: true, // drinnen gibt es keinen Nebel: Wesen sind immer zu sehen
    foot: 0.22,
  };
}

/** Alle Wesen des Biberbaus im Bild, nur wenn die Figur im Biberbau ist */
export function biberbauWesenBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!world.insides?.has('biberbau') || world.realm(state.player.x, state.player.y) !== 'biberbau') return [];
  return beingsShown(BIBERBAU_WESEN, world, state.packs, state.tick).map((b) =>
    b.plan.kind === 'biber'
      ? biber(b, world, state, at)
      : b.plan.kind === 'teichfisch'
        ? teichfisch(b, world, state, at)
        : b.plan.kind === 'biberkind'
          ? biberkind(b, world, state, at)
          : puschel(b, world, state, at),
  );
}

/**
 * Die Töne der Wesen (`View2D.score`; Liste „Alle Töne im Biberbau“ in docs/games/biberbau.md): nur als Antwort. Das
 * Moospuschel macht ein leises, weiches „mpf“: ein kurzer, tiefer Sinus D4, gleich darauf ein leiserer A3, zusammen
 * unter 0,3 s. Der große Biber kichert im Schlaf „hihi“: E5, dann nach ungleicher Pause ein leiseres G5, sehr leise. Ein
 * Teichfisch „blubb“: A4 kurz aufwärts gleitend, dann ein leises D5. Ein Biberkind kichert höher und noch leiser „hihi“:
 * G5, dann A5 (seit Schritt d). Alles aus der C-Pentatonik wie in der Eisgrotte.
 * Das Umdrehen beim Vorbeigehen ist stumm. Ein anderes Ereignis: undefined
 */
export const BIBERBAU_WESEN_TOENE: Readonly<Record<BiberbauArt, readonly Scored[]>> = {
  moospuschel: [
    [293.66, 0.1, 'sine', 0.016, 0.9, 0],
    [220.0, 0.14, 'sine', 0.01, 1, 0.08],
  ],
  biber: [
    [659.25, 0.07, 'sine', 0.012, 1, 0],
    [783.99, 0.06, 'sine', 0.008, 1, 0.13],
  ],
  teichfisch: [
    [440, 0.08, 'sine', 0.016, 1.335, 0],
    [587.33, 0.06, 'sine', 0.009, 1, 0.12],
  ],
  biberkind: [
    [783.99, 0.06, 'sine', 0.009, 1, 0],
    [880.0, 0.05, 'sine', 0.006, 1, 0.11],
  ],
};

export function biberbauWesenScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'innenwesen' || !(e.who in BIBERBAU_ARTEN)) return undefined;
  if (e.act === 'nah') return [];
  return [...BIBERBAU_WESEN_TOENE[e.who as BiberbauArt]];
}
