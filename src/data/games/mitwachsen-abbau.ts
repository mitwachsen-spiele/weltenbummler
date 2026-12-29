// Abbau der Portal-Plattformen (#187 Aufgabe E2): welche Plattformen in einer Welt zu ihrem Tor gehören, wer die Steine
// wegträgt und welche Blumen an der Stelle wachsen. Regeln: src/scripts/games/mitwachsen-abbau.ts, Bild:
// src/scripts/games/mitwachsen-abbau-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Regel 9a „Portal-Plattformen“, Abbau)

import type { GateId, GateTheme, SpeciesId } from './mitwachsen';
import { CLOUD_PORTAL, GRID, ICE_PORTAL, type PlatformVoxel, type PortalId } from './mitwachsen-portals';

/**
 * Das Gegenstück eines Tors in seiner Welt (#187 E2): die Plattformen, über die man zu Fuß vom Tor her zum Bett der Welt
 * kam (Eis-Welt: vom Talende an der Gangmündung zum Schneebett; Wolkenwelt: von der Ankunftswolke zum Wolkenbett). Ist
 * die Welt mit ihrem Fahrzeug verbunden, braucht es sie nicht mehr; sie werden abgebaut wie die Plattformen ihres Tors
 * auf der Lichtung. Das Portal am stillen See der Grotte (`hoehlensee`) ist kein Rückweg, sondern ein kurzer Weg innerhalb
 * der Grotte, und bleibt (sonst wäre der See weit, Regel „keine langen Wege“). Lava- und Wald-Welt haben keins.
 */
export const WAY_BACK: Readonly<Partial<Record<GateId, PortalId>>> = { eis: ICE_PORTAL, wolken: CLOUD_PORTAL };

/**
 * Wer die Steine einer abgebauten Plattform wegträgt (#187 E2, Vorschlag aus dem Issue): das Tier, das die Welt geöffnet
 * hat oder sie zeigt. Eis: der Pinguin, Höhle: Tok, Lava: Pünktchen, Wald: der alte Specht, Wüste: ein Erdmännchen
 * (#217 Aufgabe 10), Wasserwelt: ein Otter (#235 W11, vorher Platzhalter Ente), Pilzwald: Schnirkel (#298 PZ11, vorher
 * Platzhalter Igel). Wolkenwelt: Glitzi ist der Begleiter und fliegt ohnehin neben der Figur, darum trägt ein
 * Wolkenalpaka. Welten, die nie aufgehen, brauchen keins;
 * ihr Eintrag ist nur der Vollständigkeit halber da. Sein Modell bringt meist das Paket seiner Welt (`addModels`); fehlt
 * es, blendet die Plattform nur aus.
 */
export const CARRIER: Readonly<Record<GateId, SpeciesId>> = {
  eis: 'pinguin',
  hoehle: 'tok',
  lava: 'salamander',
  wald: 'specht',
  wolken: 'wolkenalpaka',
  sand: 'erdmaennchen',
  wasser: 'otter',
  pilze: 'schnirkel',
};

/**
 * Blumen an der Stelle einer abgebauten Plattform, in den Farben ihrer Welt (#187 E2): zwei Blütenfarben je Welt. Kein
 * Gold und nichts in seiner Nähe (Gold heißt „hier kannst du etwas tun“, und an der Stelle stand eben noch ein goldener
 * Rahmen): Gelb nur blass (Zitrone, Creme), Orange nur warm zum Roten hin; im Wald kein Rot (das Rot dort haben nur Lichterkette, Äpfel und die
 * Kappe des Spechts).
 */
export const MEADOW_FLOWERS: Readonly<Record<GateTheme, readonly [string, string]>> = {
  eis: ['#9fe3ff', '#ffffff'],
  hoehle: ['#a07cff', '#6fd6f0'],
  lava: ['#ff7a33', '#f6d6c4'],
  wald: ['#eef59a', '#fbfdff'],
  wolken: ['#f4a7b9', '#a9c9ea'],
  sand: ['#f6e7c1', '#e8743a'],
  wasser: ['#4fb3ff', '#ffffff'],
  pilze: ['#e08cff', '#f3efe6'],
};
/** Stängel und Blätter der Blumen, Mitte der Blüte */
export const MEADOW_STEM = '#4f9a3a';
export const MEADOW_HEART = '#fff6cc';
/** So viele Blumen wachsen an der Stelle (auf den 3 × 3 Feldern verteilt) */
export const MEADOW_COUNT = 6;

/**
 * Die Blumen an der Stelle einer abgebauten Plattform als Voxel im Raster der Plattform (24 × 24, Mitte bei 12): je Blume
 * ein Stängel aus zwei Lagen mit einem Blatt, darauf eine Blüte aus vier Blättern um eine helle Mitte. Wo sie stehen,
 * kommt aus `seed` (Lage der Plattform), so blüht jede Stelle anders, aber immer gleich. Nie am äußersten Rand.
 */
export function meadowVoxels(theme: GateTheme, seed: number): PlatformVoxel[] {
  const out: PlatformVoxel[] = [];
  const v = (x: number, z: number, layer: number, color: string): PlatformVoxel => ({
    x,
    z,
    layer,
    color,
    glow: false,
    role: 'deco',
  });
  let h = (seed ^ 0x9e3779b9) >>> 0;
  const next = (n: number) => {
    h = (Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) + 0x6b43a9b5) >>> 0;
    return h % n;
  };
  const taken: [number, number][] = [];
  for (let i = 0, tries = 0; i < MEADOW_COUNT && tries < 200; tries++) {
    const [x, z] = [3 + next(GRID - 6), 3 + next(GRID - 6)];
    if (taken.some(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - z)) < 5)) continue;
    taken.push([x, z]);
    const petal = MEADOW_FLOWERS[theme][i % 2]!;
    out.push(v(x, z, 0, MEADOW_STEM), v(x, z, 1, MEADOW_STEM), v(x + (i % 2 ? 1 : -1), z, 0, MEADOW_STEM));
    out.push(v(x, z, 2, MEADOW_HEART));
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const)
      out.push(v(x + dx, z + dz, 2, petal));
    i++;
  }
  return out;
}
