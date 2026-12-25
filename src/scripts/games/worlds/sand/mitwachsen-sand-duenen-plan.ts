// Dünen im Grundriss der Wüstenwelt (aus mitwachsen-sand.ts gelöst, #217 Review B) – rein und deterministisch: wo eine
// Düne liegt (`duneAt`: die Ellipsen `SAND.dunes` und der Kamm der singenden Düne), wie hoch sie ist (`hillAt`: die
// große Düne ein runder Hügel in Ringen, die kleinen Dünen und die singende Düne mit einem Grat eine Stufe höher,
// `crestAt`), wo die Treppe der großen Düne liegt (`stairAt`) und welche Düne antwortet (`duneNote`). Das Bild der
// Dünen ist ein weicher Hang (mitwachsen-sand-duene.ts), keine Terrasse. Teil des Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Grundriss und Weiche Dünen)

import { SAND, type Spot } from '../../../../data/games/worlds/sand/mitwachsen-sand';

/** `note` auf einer Düne: der Kamm der singenden Düne, der Gipfel der großen Düne; auf der Pyramide: die Tür */
export const DUNE_NOTE = { kamm: 1, gipfel: 2 } as const;

/** Abstand eines Punkts von der Strecke a–b */
export function segDist(u: number, v: number, a: Spot, b: Spot): number {
  const [du, dv] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(0, Math.min(1, ((u - a[0]) * du + (v - a[1]) * dv) / (du * du + dv * dv || 1)));
  return Math.hypot(u - a[0] - t * du, v - a[1] - t * dv);
}

/** Liegt [quer, nach Norden] auf dem Kamm der singenden Düne? */
const ridgeAt = (u: number, v: number) => segDist(u, v, SAND.ridge.from, SAND.ridge.to) <= SAND.ridge.half;

/** Liegt [quer, nach Norden] auf einer Düne (eine Stufe höher) oder dem Kamm der singenden Düne? */
export function duneAt(u: number, v: number): boolean {
  if (ridgeAt(u, v)) return true;
  return SAND.dunes.some((d) => ((u - d.at[0]) / d.rx) ** 2 + ((v - d.at[1]) / d.ry) ** 2 < 1);
}

/**
 * So viele Stufen liegt [quer, nach Norden] über dem Sand der Dünen (eine Stufe): auf der großen Düne je Ring eine mehr
 * (`SAND.hill.tiers`, Aufgabe 6: ein runder Hügel für die Rutsche); seit #217 Review B auf den kleinen Dünen innen und
 * auf dem Grat der singenden Düne eine mehr (`crestAt`), sonst keine
 */
export function hillAt(u: number, v: number): number {
  const big = SAND.dunes[0];
  const r = Math.hypot((u - big.at[0]) / big.rx, (v - big.at[1]) / big.ry);
  return r < 1 ? SAND.hill.tiers.filter((t) => r < t).length : crestAt(u, v);
}

/**
 * Liegt [quer, nach Norden] auf dem Grat einer kleinen Düne (innen in ihrer Ellipse, `SAND.duneCrest`) oder der
 * singenden Düne (bis `SAND.ridge.crest` neben ihrer Linie)? Dann eine Stufe höher (#217 Review B: Dünen mit Kamm)
 */
export function crestAt(u: number, v: number): number {
  if (segDist(u, v, SAND.ridge.from, SAND.ridge.to) <= SAND.ridge.crest) return 1;
  return SAND.dunes
    .slice(1)
    .some((d) => ((u - d.at[0]) / d.rx) ** 2 + ((v - d.at[1]) / d.ry) ** 2 < SAND.duneCrest ** 2)
    ? 1
    : 0;
}

/** Liegt [quer, nach Norden] auf der Treppe aus Sandsteinplatten an der Rückseite der großen Düne (Aufgabe 6)? */
export function stairAt(u: number, v: number): boolean {
  const { from, to } = SAND.hill.stair;
  return segDist(u, v, from, to) < 0.5;
}

/**
 * Welche Düne an [quer, nach Norden] antwortet (Aufgabe 5): der Kamm der singenden Düne summt, auf dem Gipfel der großen
 * Düne (innen in ihrer Ellipse, `SAND.orte.gipfel`) zieht eine Glitzerspur zur Pyramide; sonst keine eigene Note
 */
export function duneNote(u: number, v: number): number | undefined {
  if (ridgeAt(u, v)) return DUNE_NOTE.kamm;
  const big = SAND.dunes[0];
  return ((u - big.at[0]) / big.rx) ** 2 + ((v - big.at[1]) / big.ry) ** 2 < SAND.orte.gipfel
    ? DUNE_NOTE.gipfel
    : undefined;
}
