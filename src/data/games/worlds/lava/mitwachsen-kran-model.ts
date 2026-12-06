// Modell des Hebekrans der Lava-Welt (#125 Aufgabe 3; bis dahin der Drehkran aus #96 Aufgabe 8), nur im Welt-Paket der
// Lava-Welt (Teile wie in `front.ts`: vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben; eigene Voxel-Grafik, fein).
// Der Topf ist der Kupfertopf des Topfboots ohne Deckel (`potParts`): geschlossen, der Rand reicht der Figur bis zur Brust, sie
// sitzt auf dem weichen Kissen. Über ihm ein runder Bügel aus Messing (wie der Henkel eines Korbs, hoch über dem Kopf der
// Figur), daran das Seil hinauf bis in das letzte Glied des Arms; obenauf auf diesem Glied eine runde Messingkugel
// (`tipParts`, sie gehört zum Glied, seit Aufgabe 17 „Kran ohne Ruckeln“: so bleibt sie fest am Arm, während der Topf
// stufenlos steigt und sinkt), auf der Glitzi sitzt (`kranSpare`): Kugel und Glitzi liegen über dem Arm, nichts verdeckt sie.
// Der Arm ist eine Reihe runder Glieder aus blaugrauem Metall (`linkParts`, je ein Körper, so liegt er in 2D und 3D
// gleich, wie weit und wohin er auch zeigt). Der Mast steht fest am Fuß des Terrassenbergs (`mastBoxes`, Quader wie die
// Dinge der Welt): runder Fuß aus Basalt, eine hohe glatte Säule mit Messingringen, obenauf ein runder Drehkranz. Gold nur am Rand des Topfs
// und nur bis zur ersten Fahrt. Stahl und Messing, keine Spitzen, keine Haken mit Spitze.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Hebekran)

import type { Part } from '../../../../lib/games/front';
import { fine } from '../../mitwachsen-fine';
import { RIDES } from '../../mitwachsen-rides';
import { POT_SIZE, TOPF_COLORS, potParts } from './mitwachsen-topf-model';

const STEEL = [RIDES.find((r) => r.id === 'kran')!.color, '#8aa6b6'] as const;
export const KRAN_COLORS = {
  steel: STEEL, // Mast und Arm: blaugraues Metall
  dark: ['#55707f', '#6d8a9c'], // jedes zweite Glied etwas dunkler (der Arm liest sich als Gitter)
  brass: TOPF_COLORS.brass, // Ringe am Mast, Bügel und Kugel an der Spitze
  base: ['#3e302a', '#5a4840'], // runder Fuß aus Basalt (wie der Kreis am Halt)
  rope: ['#5e4a3e', '#7a6250'], // Seil
} as const;

/** Metall glänzt, der Fuß bleibt schlicht */
const metal = (p: Part): Part => fine(p, { skin: 'metall' });

// ---------- Höhen (Felder über dem Boden am Mast) ----------

/**
 * So hoch hängt der Topf, wenn er schwenkt (Unterkante des Bauchs über dem Boden am Mast): über dem Gipfel des
 * Terrassenbergs, vier Stufen über dem Fuß, und noch 0,7 darüber (`LAVA.crane.clear`; gleich gehalten durch den Test)
 */
export const HANG = 4.7;
/** Oberkante des Bügels über der Unterkante des Topfs (über dem Kopf der Figur) */
export const BAIL = 1.4;
/** Länge des Seils unterwegs, vom Bügel bis zur Spitze des Arms */
export const ROPE = 0.4;
/** Höhe des Arms (seine Mitte) über dem Boden am Mast */
export const ARM_Z = HANG + BAIL + ROPE;
/** Größe der Kugel an der Spitze */
export const BALL = 0.2;
/** Höhe eines Glieds des Arms (es liegt mit seiner Mitte auf `ARM_Z`) */
export const LINK_H = 0.24;

// ---------- Topf am Seil ----------

const { hw: HW, top: TOP } = POT_SIZE;
/** Bügel: zwei Stangen an den Seiten hinauf, oben quer über den Topf, in der Mitte die Öse */
const BAIL_PARTS: readonly Part[] = [
  metal([-0.03, -HW - 0.05, TOP, 0.06, 0.05, BAIL - TOP, ...KRAN_COLORS.brass]),
  metal([-0.03, HW, TOP, 0.06, 0.05, BAIL - TOP, ...KRAN_COLORS.brass]),
  metal([-0.03, -HW - 0.05, BAIL - 0.05, 0.06, 2 * HW + 0.1, 0.05, ...KRAN_COLORS.brass]),
];

/**
 * Länge des Seils im Modell in festen Stufen von 0,1 Feldern (die 3D-Ansicht baut jede Form nur einmal), aufgerundet:
 * Der Topf selbst hängt stufenlos (Aufgabe 17), das Stück Seil zu viel (unter 0,1) steckt im Glied an der Spitze
 */
export const ropeStep = (len: number) => Math.max(ROPE, Math.ceil(len * 10 - 1e-9) / 10);

/**
 * Der hängende Topf, die Unterkante des Bauchs bei 0: Topf (`potParts`, goldener Rand bis zur ersten Fahrt, die Figur
 * darin), Bügel und Seil hinauf bis zum Glied an der Spitze (`rope` Felder bis zur Mitte des Arms, `ropeStep`)
 */
export const kranParts = (k: { gold?: boolean; rider?: boolean; rope: number }): Part[] => {
  const low = POT_SIZE.low - 0.02; // Unterkante des Bauchs im Modell des Topfs
  const pot = potParts(k).map(([f, r, z, ...rest]): Part => [f, r, z - low, ...rest]);
  return [...pot, ...BAIL_PARTS, [-0.025, -0.025, BAIL, 0.05, 0.05, k.rope - LINK_H / 2, ...KRAN_COLORS.rope]];
};

/**
 * Glitzi sitzt oben auf der Kugel an der Spitze des Arms (#96: `RideSpec.perch`, `RideBody.spare`): verkleinert wie auf
 * dem Deckelknauf des Stapftopfs, die Höhe über dem Topf hängt an der Länge des Seils (`rope` genau, nicht in Stufen:
 * über dem Glied an der Spitze, nichts verdeckt ihn)
 */
export const kranSpare = (rope: number) => ({ f: 0, r: 0, z: BAIL + rope + LINK_H / 2 + BALL, scale: 0.36 }) as const;

// ---------- Arm ----------

/** Abstand der Glieder des Arms (Felder) */
export const LINK = 0.34;
/** Ein Glied des Arms: ein rundes Stück Rohr (zwei gekreuzte Quader), hell oder dunkel im Wechsel */
export const linkParts = (dark: boolean): Part[] => {
  const [s, t] = dark ? KRAN_COLORS.dark : KRAN_COLORS.steel;
  return [metal([-0.16, -0.12, 0, 0.32, 0.24, LINK_H, s, t]), metal([-0.12, -0.16, 0, 0.24, 0.32, LINK_H, s, t])];
};

/** Das Glied an der Spitze: hell, obenauf die Messingkugel (ihre Unterkante auf seiner Oberkante, der Arm verdeckt sie nie) */
export const tipParts = (): Part[] => [
  ...linkParts(false),
  metal([-BALL / 2, -BALL / 2, LINK_H, BALL, BALL, BALL, ...KRAN_COLORS.brass]),
];

// ---------- Mast ----------

/** Ein Quader in Lage der Welt: x, y, z, Breite, Tiefe, Höhe, Seite, oben (wie `Box` der Ansichten) */
type Box = [number, number, number, number, number, number, string, string];
const box = (x: number, y: number, z: number, w: number, d: number, h: number, [s, t]: readonly [string, string]) =>
  [x, y, z, w, d, h, s, t] as Box;

/**
 * Der Mast auf dem Feld (x, y) mit Boden `h`: runder Fuß aus Basalt, die Säule bis unter den Arm, vier Messingringe,
 * obenauf ein runder Drehkranz (zwei gekreuzte flache Quader), auf dessen Höhe der Arm ansetzt
 */
export function mastBoxes(h: number, x: number, y: number): Box[] {
  const top = h + ARM_Z - 0.2;
  return [
    box(x + 0.08, y + 0.18, h, 0.84, 0.64, 0.22, KRAN_COLORS.base),
    box(x + 0.18, y + 0.08, h, 0.64, 0.84, 0.22, KRAN_COLORS.base),
    box(x + 0.32, y + 0.32, h + 0.22, 0.36, 0.36, top - h - 0.22, KRAN_COLORS.steel),
    ...[1.2, 2.4, 3.6, 4.8].map((z) => box(x + 0.28, y + 0.28, h + z, 0.44, 0.44, 0.08, KRAN_COLORS.brass)),
    box(x + 0.14, y + 0.24, top, 0.72, 0.52, 0.4, KRAN_COLORS.steel),
    box(x + 0.24, y + 0.14, top, 0.52, 0.72, 0.4, KRAN_COLORS.steel),
    box(x + 0.34, y + 0.34, top + 0.4, 0.32, 0.32, 0.08, KRAN_COLORS.brass),
  ];
}
