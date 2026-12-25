// Weiche Dünen im Inneren der Wüstenwelt (#217 Review B; Hub-Seite „Wüste im Review“, Vorschlag 3 „Weiche Dünen im
// Inneren wie am Rand“, Pflicht vor dem Freischalten, vom Vater am 24.12.2026 entschieden: „erst nachziehen, dann
// freischalten“) – rein, ohne DOM und Three.js. Die Dünen bleiben im Grundriss, wie sie sind (begehbar, je Stufe ein
// Block, `h` zählt fürs Gehen und für die Höhe der Wesen); nur ihr Bild ist keine Terrasse aus Blöcken mehr, sondern ein
// glatter Hang in der Bauart der Sandberge am Rand: ein Raster aus halben Feldern (3 × 3 Punkte je Feld, `touching` und
// `heightIn` aus mitwachsen-sand-hang.ts), jeder Punkt das Mittel der Felder, die er berührt. Die Mitte eines Felds liegt
// so genau auf seiner Höhe `h`: Dort steht die Figur, und auf dem Weg von Mitte zu Mitte gleitet sie längs des Hangs.
// Hier der Teil für den Bau (ohne die Regeln der Rutsche, wie mitwachsen-sand-rutsche-place.ts): Beim Bau (`swellUp`)
// bekommt jede Düne `Cell.swell` (die Ansichten zeichnen ihre Säule nur bis zum Boden der Wüste) und jedes Feld freier
// Sand neben einer Düne `swell` in seiner eigenen Höhe (dort läuft der Hang auf dem Sand aus). Den Hang rechnet
// mitwachsen-sand-duene-hang.ts, die Quader baut mitwachsen-sand-duene-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Weiche Dünen)

import { SAND } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import type { Cell } from '../../mitwachsen-cell';
import { key } from './mitwachsen-sand-hang';

const AROUND = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

/**
 * Freier Sand der Wüste: Boden Sand, kein Ding (nur die Platten der Treppe auf der großen Düne, `duenenstufe`: Sie liegen
 * als waagrechte Stufen auf dem Hang), nicht fest, kein Gleis, keine Wiese, kein Dach, kein Tor. Nur solche Felder gehören zum
 * weichen Hang
 */
export const loose = (c: Cell | undefined): c is Cell =>
  !!c &&
  c.region === 'sand' &&
  c.biome === 'sand' &&
  c.ground === 'sand' &&
  (!c.deco || c.deco === 'duenenstufe') &&
  !c.solid &&
  !c.ride &&
  !c.garden &&
  !c.roof &&
  !c.gate &&
  !c.portal;

/** Ist das Feld eine Düne: freier Sand über dem Boden der Wüste? */
export const isDune = (c: Cell | undefined): c is Cell => loose(c) && c.h > SAND.floor;

/**
 * Den weichen Hang beim Bau der Wüste setzen (nach allem anderen, `buildSand`): jede Düne bekommt `swell` = Boden der
 * Wüste, jedes Feld freier Sand neben einer Düne (auch schräg) `swell` in seiner Höhe. Neue Felder, nie geteilte ändern
 */
export function swellUp(map: Map<string, Cell>, realm: ReadonlySet<string>) {
  const at = (x: number, y: number) => (realm.has(key(x, y)) ? map.get(key(x, y)) : undefined);
  const marks: [string, Cell][] = [];
  for (const k of realm) {
    const c = map.get(k);
    if (!loose(c)) continue;
    const [x, y] = k.split(',').map(Number) as [number, number];
    if (c.h > SAND.floor) marks.push([k, { ...c, swell: SAND.floor }]);
    else if (AROUND.some(([dx, dy]) => isDune(at(x + dx, y + dy)))) marks.push([k, { ...c, swell: c.h }]);
  }
  for (const [k, c] of marks) map.set(k, c);
}
