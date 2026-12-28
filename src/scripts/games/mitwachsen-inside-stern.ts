// Der Wach-Stern an jeder wachen Tür (#255 K1 „Baukasten für alle“; Hub-Seite „Geheimorte“, „Ein Zeichen für alle“:
// „Die Tür ist in jeder Welt eine andere: Spalt, Ofenklappe, Wölkchen, Tauchsteg, Wurzeltreppe. Das Aufwachen ist
// überall gleich: ein kleiner weißer Glitzi-Stern mit sanftem Funkeln, dazu einmal die zwei Töne der Pyramidentür. Weiß,
// nicht Gold, denn der Stern ist kein Knopf.“) – rein, ohne DOM und Three.js, gleich für 2D und 3D, nur für Welt-Pakete
// (Architektur-Regel `inside-is-for-packs`): Jede Welt mit einer Tür zu einem Geheimort setzt ihn über ihre Tür, solange
// sie wach ist, die Wüste über die Tür der Pyramide. Er funkelt langsam in drei Stufen (`starStep`), nie im Takt eines
// Tons; bei reduzierter Bewegung und „Kamera bewegen: aus“ steht er still. Die zwei Töne (`WACH_TOENE`, C4 und E4, bis K1
// nur im Paket der Wüste) klingen nur als Antwort, wenn Jonas gegen die wache Tür läuft, einmal je Annäherung.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Baukasten für alle (#255 K1)“)

import type { Fine, Part } from '../../lib/games/front';
import type { Scored } from './sfx';

/** Farben des Wach-Sterns: weiß mit einem Hauch Blau in der Mitte, keine Aktionsfarbe (Gold nur für Knöpfe) */
export const STERN_COLORS = { arm: '#ffffff', core: '#eef4ff' } as const;

/** So lange (ms) bleibt das Funkeln auf einer Stufe: klein, mittel, groß, mittel, wieder von vorn (ganz herum 4,8 s) */
export const STERN_EVERY = 1200;

/** Größe des Sterns (Felder): Länge eines Arms je Stufe, Dicke der Arme und Kantenlänge der Mitte */
export const STERN_SIZE = { arm: [0.2, 0.25, 0.3], thick: 0.06, core: 0.12 } as const;

/** Die Mitte leuchtet weich (wie Glitzi und die Funken), die Arme bleiben scharf; nichts wirft Schatten */
const GLOW: Fine = { halo: true, noShadow: true };
const SHARP: Fine = { noShadow: true };

/**
 * Stufe des Funkelns zur Zeit `now` (0 klein, 1 mittel, 2 groß): klein, mittel, groß, mittel, nie ein Sprung über zwei
 * Stufen; still (reduzierte Bewegung, „Kamera bewegen: aus“) immer die Mitte. `shift`: eigener Versatz je Tür
 */
export function starStep(now: number, still: boolean, shift = 0): 0 | 1 | 2 {
  if (still) return 1;
  const k = Math.floor((now + shift) / STERN_EVERY);
  return ([0, 1, 2, 1] as const)[((k % 4) + 4) % 4]!;
}

/** Ein Quader um die Mitte (0, 0, `z`), `w` quer, `d` tief, `h` hoch, als Teil eines Körpers mit Blick nach Norden */
const box = (w: number, d: number, h: number, z: number, color: string, fine: Fine, top = color): Part => [
  -d / 2,
  -w / 2,
  z - h / 2,
  d,
  w,
  h,
  color,
  top,
  undefined,
  fine,
];

/**
 * Teile des Wach-Sterns um seine Mitte auf Höhe `z` über dem Fuß des Körpers: eine helle Mitte und sechs Arme entlang
 * der drei Achsen, so liest er sich aus jeder Richtung als Stern, in 2D von oben wie in 3D über der Schulter; nur die
 * Mitte leuchtet weich, die Arme bleiben scharf. Funkeln:
 * Die Arme wachsen und schrumpfen mit der Stufe (`starStep`). `edge` (#255 X5b, vor weißem Grund wie den Wolken): Die
 * Seiten der Arme in dieser Farbe, obenauf bleiben sie weiß; so hebt sich der weiße Stern als Umriss vom Weiß ab
 */
export function sternParts(step: 0 | 1 | 2, z = 0, edge?: string): Part[] {
  const arm = STERN_SIZE.arm[step];
  const t = STERN_SIZE.thick;
  const c = STERN_SIZE.core;
  const side = edge ?? STERN_COLORS.arm;
  return [
    box(c, c, c, z, STERN_COLORS.core, GLOW),
    box(2 * arm, t, t, z, side, SHARP, STERN_COLORS.arm), // quer
    box(t, 2 * arm, t, z, side, SHARP, STERN_COLORS.arm), // tief
    box(t, t, 2 * arm, z, side, SHARP, STERN_COLORS.arm), // hoch
  ];
}

/**
 * Die zwei Töne der wachen Tür (bis K1 nur die Tür der Pyramide, seitdem an jeder wachen Tür eines Geheimorts): C4,
 * dann E4, Sinus, leise, zusammen unter einer Sekunde; nur als Antwort, wenn Jonas gegen die wache Tür läuft
 */
export const WACH_TOENE: readonly Scored[] = [
  [261.63, 0.5, 'sine', 0.04, 1, 0],
  [329.63, 0.6, 'sine', 0.035, 1, 0.14],
];
