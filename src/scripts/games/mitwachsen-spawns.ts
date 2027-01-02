// Wohnorte der Tiere einer Gegend – rein und deterministisch: Derselbe Seed ergibt dieselben Wohnorte.
// Die Welt reicht die erreichbaren Felder der Gegend (ohne Wiese) und ihr Bett herein; Wunschorte sind relativ zum Bett.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Welt“)

import { hash } from '../../lib/games/rng';
import { regionAnimalList, type Point, type Region, type RegionId } from '../../data/games/mitwachsen';

/**
 * Abstände der weiteren Tiere zueinander, von groß nach klein (ist kein Platz mehr frei, rücken sie enger), und wie weit
 * sie mindestens vom Bett wohnen (in Feldern, nach Chebyshev). Das Gletschertal ist fast so groß wie die Lichtung.
 */
const SPREAD: Record<RegionId, { gaps: readonly number[]; bed: number; salt: number }> = {
  lichtung: { gaps: [9, 5, 1], bed: 6, salt: 77 },
  eis: { gaps: [9, 5, 1], bed: 6, salt: 78 },
  wolken: { gaps: [7, 4, 1], bed: 6, salt: 80 }, // Wolkeninseln: klein, dazwischen Himmel
  lava: { gaps: [9, 5, 1], bed: 6, salt: 81 }, // Lava-Welt: etwa 48 × 72, die Tiere kommen mit Aufgabe 3 (#96)
  wald: { gaps: [9, 5, 1], bed: 6, salt: 82 }, // Wald-Welt: etwa 70 × 74, die Tiere kommen mit Aufgabe 4 (#147)
  sand: { gaps: [9, 5, 1], bed: 6, salt: 83 }, // Wüstenwelt: etwa 64 × 80 samt Pyramide, die Tiere kommen mit Aufgabe 4 (#217)
  pyramide: { gaps: [9, 5, 1], bed: 6, salt: 84 }, // Pyramide von innen (#234 P3): keine Tiere der Leiste
  garten: { gaps: [9, 5, 1], bed: 6, salt: 85 }, // Garten oben (#255 X1b): keine Tiere der Leiste
  eisgrotte: { gaps: [9, 5, 1], bed: 6, salt: 87 }, // Eisgrotte (#255 X3b): keine Tiere der Leiste
  glutkueche: { gaps: [9, 5, 1], bed: 6, salt: 88 }, // Glutküche (#255 X4b): keine Tiere der Leiste
  wolkenschloss: { gaps: [9, 5, 1], bed: 6, salt: 89 }, // Wolkenschloss (#255 X5b): keine Tiere der Leiste
  biberbau: { gaps: [9, 5, 1], bed: 6, salt: 90 }, // Biberbau (#255 X6b): keine Tiere der Leiste
  lichternetz: { gaps: [9, 5, 1], bed: 6, salt: 91 }, // Lichternetz (#255 X7b): keine Tiere der Leiste
  riff: { gaps: [9, 5, 1], bed: 6, salt: 92 }, // Riff (#255 X2b): keine Tiere der Leiste
  wasser: { gaps: [9, 5, 1], bed: 6, salt: 86 }, // Wasserwelt: etwa 72 × 84 samt See, die Tiere kommen mit W5 (#235)
  pilze: { gaps: [9, 5, 1], bed: 6, salt: 91 }, // Pilzwald: etwa 74 × 84 samt Pilzwall, die Tiere kommen mit PZ6 (#298)
  hoehle: { gaps: [9, 5, 1], bed: 6, salt: 79 }, // Grotte: etwa 9.000 Felder, kleiner als das Tal
};

/**
 * Wohnorte der Tiere einer Gegend auf ihren erreichbaren Feldern (`land`). Das erste Tier jeder Art wohnt nah an seinem
 * Wunschort (relativ zum Bett), die weiteren verteilt der Seed über die ganze Gegend, mit Abstand zueinander und zum Bett.
 */
export function findSpawns(seed: number, region: Region, land: readonly Point[], bed: Point): Map<string, Point> {
  const { gaps, bed: fromBed, salt } = SPREAD[region.id];
  const spawns = new Map<string, Point>();
  const taken: Point[] = [];
  const free = (p: Point, gap: number) => taken.every(([x, y]) => (x - p[0]) ** 2 + (y - p[1]) ** 2 >= gap * gap);
  const all = regionAnimalList(region);
  for (const { id, species, n } of all) {
    if (n !== 1) continue;
    const want = region.animals.find((a) => a.species === species)?.at; // das Welt-Paket reicht die Wunschorte herein
    if (!want) continue;
    const at: Point = [bed[0] + want[0], bed[1] + want[1]];
    let best: Point | null = null,
      bestD = Infinity;
    for (const p of land) {
      const d = (p[0] - at[0]) ** 2 + (p[1] - at[1]) ** 2;
      if (d < bestD && free(p, 1)) [best, bestD] = [p, d];
    }
    if (!best) continue;
    taken.push(best);
    spawns.set(id, best);
  }
  // Die weiteren: Felder in einer Reihenfolge aus dem Seed, jedes mit Abstand zu allen anderen
  const shuffled = [...land].sort((a, b) => hash(seed, a[0], a[1], salt) - hash(seed, b[0], b[1], salt));
  const rest = all.filter((a) => a.n !== 1);
  for (const gap of gaps) {
    for (const p of shuffled) {
      if (!rest.length) break;
      const [dx, dy] = [p[0] - bed[0], p[1] - bed[1]]; // Abstand zum Bett
      if (Math.max(Math.abs(dx), Math.abs(dy)) < fromBed || !free(p, gap)) continue;
      const { id } = rest.shift()!;
      taken.push(p);
      spawns.set(id, p);
    }
  }
  return spawns;
}
