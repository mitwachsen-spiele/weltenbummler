// Eigene Antwort am Rand einer Welt (Issue 41) – rein: Läuft die Figur gegen den Rand (die Hecke am Felsring der
// Lichtung, die Eisklippen des Gletschertals, die Felswand der Grotte, der Wolkenwulst am Rand einer Wolkeninsel, das
// Tannendickicht der Wald-Welt, die Sandberge der Wüstenwelt, das Riff der Wasserwelt, der Pilzwall des Pilzwalds), antwortet er anders als ein Baum oder ein Stein:
// ein weicher, tiefer Ton und je Welt etwas Kleines (Ereignis `edge`; Bild und Ton in larmic-mitwachsen.ts und sfx.ts).
// Höchstens alle `EDGE_EVERY` Takte; dazwischen bleibt es still, die Figur bleibt einfach stehen. Nie ein Fehlerton, kein
// Wackeln: Der Rand sagt freundlich „hier geht es nicht weiter“.
// Spezifikation: docs/specs/mitwachsen.md („Weltrand: eigene Antwort“)

import type { Cell } from './mitwachsen-cell';
import { isRing } from './mitwachsen-rim';
import { handsFree, type Carry } from './mitwachsen-carry';

/** So viele Takte liegen mindestens zwischen zwei Antworten des Rands (1,5 s) */
export const EDGE_EVERY = 15;
/**
 * Art des Rands: Hecke der Lichtung, Eisklippe der Eis-Welt, Felswand der Grotte, Wolkenwulst der Wolkenwelt, Lava und
 * Basaltklippen der Lava-Welt (eine Art für beide, #96), Tannendickicht der Wald-Welt (#147 Aufgabe 2), Sandberge der
 * Wüstenwelt (#217 Aufgabe 2b), Riff der Wasserwelt (#235 W2), Pilzwall des Pilzwalds (#298 PZ2)
 */
export type EdgeKind = 'hedge' | 'ice' | 'cave' | 'cloud' | 'lava' | 'wald' | 'duene' | 'riff' | 'pilz';
export type EdgeEvent = { type: 'edge'; kind: EdgeKind; x: number; y: number };

/** Welcher Rand das Feld ist; null: keiner (Baum, Stein, Wasser, Zaun antworten wie immer) */
export function edgeOf(c: Cell): EdgeKind | null {
  if (isRing(c)) return 'hedge';
  if (c.solid && c.region === 'border' && c.biome === 'eis') return 'ice';
  if (c.solid && c.ground === 'grotto' && c.deco === 'rock') return 'cave';
  // Wolkenwelt: der feste Wulst am Inselrand und der Himmel dahinter (nie die lockeren Puffs der Landschaft draußen)
  if (c.biome === 'wolken' && c.region !== 'wild' && ((c.solid && c.deco === 'cloudpuff') || c.ground === 'sky'))
    return 'cloud';
  // Lava-Welt: die Lava (eine Stufe unter dem Krustensaum, nie begehbar) und die Basaltklippen ringsum (nie die Lava der
  // Landschaft draußen); ohne `LAVA_LIVE` gibt es beides nicht (Gegend `lava` ohne Platz, mitwachsen-behind.ts)
  if (c.biome === 'lava' && ((c.ground === 'lava' && c.region === 'lava') || (c.solid && c.region === 'border')))
    return 'lava';
  return packEdge(c);
}

/**
 * Ränder aus den Paketen späterer Welten, nach ihrem festen Ding: das Tannendickicht der Wald-Welt ringsum und am Waldweg,
 * die Sandberge der Wüstenwelt ringsum und an der Sandspur, das Riff der Wasserwelt ringsum und am Sandweg, der Pilzwall
 * des Pilzwalds ringsum und am Erdpfad (es gibt sie nur dort; ohne ihren Schalter nie)
 */
const PACK_EDGES: Partial<Record<NonNullable<Cell['deco']>, EdgeKind>> = {
  dickicht: 'wald',
  sandberg: 'duene',
  riff: 'riff',
  pilzwall: 'pilz',
};
const packEdge = (c: Cell): EdgeKind | null => (c.solid && c.deco && PACK_EDGES[c.deco]) || null;

/**
 * Die Figur läuft gegen das feste Feld `c` bei (x, y): Ist es ein Rand, antwortet er (`edge`), wenn die letzte Antwort
 * `EDGE_EVERY` Takte her ist (`edgeAt`, nicht gespeichert); true: Der Rand hat den Schritt genommen (auch still), es
 * gibt kein gewöhnliches Anstoßen
 */
export function bumpEdge(
  s: { tick: number; edgeAt?: number },
  c: Cell,
  x: number,
  y: number,
  events: { push(e: EdgeEvent): unknown },
): boolean {
  const kind = edgeOf(c);
  if (!kind) return false;
  if (s.tick - (s.edgeAt ?? -EDGE_EVERY) >= EDGE_EVERY) {
    s.edgeAt = s.tick;
    events.push({ type: 'edge', kind, x, y });
  }
  return true;
}

/**
 * Wie der Rand `kind` am Feld `c` antwortet (Bild und Ton in larmic-mitwachsen.ts): Ton (`sound`), ob die Figur die
 * Hände wärmt (`warm`) und was dort kurz zu sehen ist (`show`). Nur die Lava selbst antwortet mit „blubb“, warmen
 * Händen und einem Dampfwölkchen; die Basaltklippen der Lava-Welt (dieselbe Art) mit dem weichen Ton wie jeder Rand.
 * Aus dem Tannendickicht der Wald-Welt fallen zwei Blätter (`leaves`), dazu der weiche Ton wie an jedem Rand. Am
 * Sandberg der Wüstenwelt rieselt ein Sandrinnsal (`sand`) mit leisem „schhh“ (`rieseln`) statt des Tons. Am Riff der
 * Wasserwelt stieben ein paar weiße Schaumflocken auf (`puffs`, wie die Wölkchen am Wolkenwulst) mit dem weichen Ton,
 * ebenso am Pilzwall des Pilzwalds ein paar helle Sporen (dieselben Flocken, #298 PZ2).
 * Bei reduzierter Bewegung fliegt nichts auf (nur das stille Glitzern am Eis und die still verblassenden Blätter im
 * Wald und Körnchen am Sandberg bleiben), die Hände wärmen trotzdem; mit
 * vollen Händen (`carry`: Eimer, Netz, Laterne; `handsFree`) wärmt sie nicht, „blubb“ und Dampf bleiben. Nie ein
 * Fehlerton, nie Anstoßen
 */
export function edgeAnswer(
  kind: EdgeKind,
  c: Pick<Cell, 'ground'>,
  reduced: boolean,
  carry: Partial<Carry> = {},
): {
  sound: 'blubb' | 'boing' | 'soft' | 'echo' | 'rieseln';
  warm: boolean;
  show: 'steam' | 'glint' | 'puffs' | 'bird' | 'leaves' | 'sand' | null;
} {
  if (kind === 'lava' && c.ground === 'lava')
    return { sound: 'blubb', warm: handsFree(carry), show: reduced ? null : 'steam' };
  if (kind === 'duene') return { sound: 'rieseln', warm: false, show: 'sand' };
  const sound = kind === 'cloud' ? 'boing' : kind === 'cave' ? 'echo' : 'soft';
  const show =
    kind === 'ice'
      ? 'glint'
      : kind === 'cloud' || kind === 'riff' || kind === 'pilz'
        ? 'puffs'
        : kind === 'hedge'
          ? 'bird'
          : kind === 'wald'
            ? 'leaves'
            : null;
  return { sound, warm: false, show: reduced && show === 'puffs' ? null : show };
}
