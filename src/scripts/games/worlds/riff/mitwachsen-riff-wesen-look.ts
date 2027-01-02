// Das Riff von innen – Bild und Ton der Wesen (#255 X2b), gleich für 2D und 3D – rein, ohne DOM und Three.js. Jedes
// Wesen ist ein Körper (`RideBody`, wie die Wesen des Lichternetzes): 2D zeichnet ihn drinnen von oben, 3D in der Szene
// drinnen über der Schulter und von oben (eine Engine). Eigene, runde, freundliche Formen, kein Gold.
// - Die Lichterfische (Hub-Seite: „ein Schwarm, der schon auf dem Platz ist; bleibt Jonas stehen, leuchten sie heller,
//   sie kommen nicht zu ihm“; Seite „Wasserwelt öffnen“: „Alle leuchten sanft, bewegen sich langsam. Nichts jagt“): sieben
//   kleine, runde Fische aus hellem Türkis mit weißem Bauch und einem weichen Schein, die in einem weiten Kreis hoch über
//   der Mitte des Platzes ziehen (eine Runde in `LICHTER_RUNDE` ms, in kleinen Schritten, je zwei Fische auf anderer
//   Höhe). Antworten sie (Jonas steht bei ihnen still oder schwebt unter ihnen durch), leuchten sie heller und rücken im
//   Kreis ein wenig zusammen, nie zu Jonas hin, und ein leiser, heller Ton klingt. Der Schwarm ist eine kleine Lichtinsel
//   von oben (`beacon`).
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ steht jedes Bild still (ein festes Bild je Zustand), der Ton bleibt.
// Töne nur als Antwort, nichts im Takt (Liste „Alle Töne im Riff“ in docs/games/riff.md).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Riff: Tür und Zone 1 (#255 X2b)“)

import type { Fine, Part } from '../../../../lib/games/front';
import { beingsShown, type BeingShown } from '../../mitwachsen-inside-wesen';
import { answerProgress, answerPulse } from '../../mitwachsen-inside-wesen-look';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { RIFF_ARTEN, RIFF_WESEN, type RiffArt } from './mitwachsen-riff-wesen';

/** Farben der Lichterfische: Türkis mit weißem Bauch, ein Schein, heller beim Antworten; dunkle Augen. Kein Gold */
export const RIFF_WESEN_COLORS = {
  fisch: '#7fd8e6',
  fischTop: '#a6ecf4',
  bauch: '#eafcff',
  flosse: '#5fbcd0',
  schein: '#c8f4ff',
  hell: '#f2feff',
  auge: '#1f3a4a',
} as const;
const C = RIFF_WESEN_COLORS;
const SHINE: Fine = { halo: true, noShadow: true };

/**
 * Der Schwarm: so viele Fische, so weit um die Mitte (Felder), so hoch über dem Boden (über Jonas' Kopf), eine Runde in
 * so vielen ms, in so vielen Schritten je Runde
 */
export const LICHTER = { n: 7, r: 1.35, z: 1.45, runde: 26000, schritte: 96 } as const;
/** So weit rückt der Kreis beim Antworten zusammen (Anteil) */
export const LICHTER_ENGER = 0.25;

/** Ein Quader um die Mitte (vorn `f`, rechts `r`), unten `z`, Länge `lf`, Breite `wr`, Höhe `h` */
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
 * Die Teile des Schwarms um seine Mitte: `turn` die Stelle in der Runde (0 … 1), `glow` wie hell (0 … 1, beim
 * Antworten). Jeder Fisch ein runder Körper mit weißem Bauch und einem Schwanz entgegen der Richtung, in der er zieht,
 * darum ein flacher Schein; hell leuchtend mit weißem Kern
 */
export function schwarmParts(turn: number, glow: number): Part[] {
  const { n, r, z } = LICHTER;
  const rr = r * (1 - LICHTER_ENGER * glow);
  const out: Part[] = [];
  for (let i = 0; i < n; i++) {
    const a = (turn + i / n) * Math.PI * 2;
    const [f, q] = [Math.cos(a) * rr, Math.sin(a) * rr];
    const zz = z + (i % 3) * 0.14;
    // die Richtung, in der er zieht (gegen den Uhrzeiger), auf die nähere Achse gerundet: dorthin der Kopf
    const [tf, tq] = [-Math.sin(a), Math.cos(a)];
    const [hf, hq] = Math.abs(tf) >= Math.abs(tq) ? [Math.sign(tf), 0] : [0, Math.sign(tq)];
    const body = glow > 0.5 ? C.hell : C.fisch;
    const glowW = 0.5 * (0.8 + glow * 0.4);
    out.push(bx(f, q, zz - 0.04, glowW, glowW, 0.05, C.schein, C.schein, SHINE));
    out.push(bx(f, q, zz, 0.28, 0.28, 0.16, body, glow > 0.5 ? C.hell : C.fischTop, SHINE));
    out.push(bx(f, q, zz - 0.03, 0.2, 0.2, 0.04, C.bauch, C.bauch));
    out.push(bx(f - hf * 0.2, q - hq * 0.2, zz + 0.03, hf ? 0.13 : 0.05, hq ? 0.13 : 0.05, 0.11, C.flosse, C.flosse));
    out.push(bx(f + hf * 0.14, q + hq * 0.14, zz + 0.09, 0.04, 0.04, 0.04, C.auge, C.auge));
  }
  return out;
}

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;

/** Der Schwarm im Bild: zieht langsam im Kreis, leuchtet beim Antworten heller und rückt dabei ein wenig zusammen */
function schwarm(b: BeingShown, world: World, state: State, at: RideAt): RideBody {
  const quiet = still(at);
  const step = quiet ? 0 : Math.floor(((at.now % LICHTER.runde) / LICHTER.runde) * LICHTER.schritte);
  const p = answerProgress(b, RIFF_ARTEN.lichterfische.answer, state, at);
  const glow = answerPulse(p, quiet);
  return {
    id: `innen:${b.plan.id}`,
    key: `innen:lichterfische:${step}:${glow}`,
    x: b.x,
    y: b.y,
    z: world.cell(Math.round(b.x), Math.round(b.y)).h,
    dir: 'e',
    parts: schwarmParts(step / LICHTER.schritte, glow),
    landmark: true, // drinnen gibt es keinen Nebel: Wesen sind immer zu sehen
    beacon: true, // der Schwarm leuchtet: eine kleine Lichtinsel von oben
    foot: 0,
  };
}

/** Alle Wesen des Riffs im Bild, nur wenn die Figur im Riff ist */
export function riffWesenBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!world.insides?.has('riff') || world.realm(state.player.x, state.player.y) !== 'riff') return [];
  return beingsShown(RIFF_WESEN, world, state.packs, state.tick).map((b) => schwarm(b, world, state, at));
}

/**
 * Die Töne der Wesen (`View2D.score`; Liste „Alle Töne im Riff“ in docs/games/riff.md): nur als Antwort. Die
 * Lichterfische klingen hell und leise, wenn sie heller leuchten: E6 kurz, gleich darauf ein leiseres G6, Sinus, zusammen
 * unter 0,3 s (C-Pentatonik wie in Eisgrotte, Biberbau und Lichternetz). Ein anderes Ereignis: undefined
 */
export const RIFF_WESEN_TOENE: Readonly<Record<RiffArt, readonly Scored[]>> = {
  lichterfische: [
    [1318.51, 0.1, 'sine', 0.006, 1, 0],
    [1567.98, 0.12, 'sine', 0.004, 1, 0.11],
  ],
};

export function riffWesenScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'innenwesen' || !(e.who in RIFF_ARTEN)) return undefined;
  if (e.act === 'nah') return [];
  return [...RIFF_WESEN_TOENE[e.who as RiffArt]];
}
