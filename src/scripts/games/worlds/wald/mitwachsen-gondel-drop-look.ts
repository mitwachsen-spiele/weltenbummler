// Die Eichelgondel sinkt zum Aussteigen per Antippen (#168 Aufgabe C5, mitwachsen-gondel-look.ts) – rein, ohne DOM und
// Three.js: Die Klemme bleibt oben am Seil der Runde, ein dünnes Seil führt hinab zum Bügel der Gondel.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Eichelgondel)

import { CLAMP, DROP, DROP_PARTS, ROPE } from '../../../../data/games/worlds/wald/mitwachsen-gondel-model';
import type { RideBody } from '../../mitwachsen-ride-view';

/** Hängt sie tiefer als so viel unter dem Seil, bleibt die Klemme oben am Seil und ein Seil führt zu ihr hinab */
export const LOW = 0.01;

/**
 * Sinkt die Gondel zum Aussteigen per Antippen (#168 Aufgabe C5): oben die Klemme am Seil der Runde, darunter Stücke
 * eines dünnen Seils bis zum Bügel der Gondel (je `DROP` hoch, das oberste reicht in die Klemme). Sonst nichts
 */
export function dropBodies(body: RideBody, drop: number, id: string): RideBody[] {
  if (drop <= LOW) return [];
  const top = body.z + ROPE.z + drop; // dort läuft das Seil der Runde
  const n = Math.ceil(drop / DROP);
  const pos = { x: body.x, y: body.y, dir: body.dir, ...(body.yaw !== undefined && { yaw: body.yaw }) };
  const air = body.aloft ? { aloft: true as const } : {};
  return [
    { id: `${id}:klemme`, key: 'krone:klemme', ...pos, z: top, parts: CLAMP, foot: 0, ...air },
    ...Array.from({ length: n }, (_, i): RideBody => ({
      id: `${id}:seil:${i}`,
      key: 'krone:seil',
      ...pos,
      z: Math.min(body.z + ROPE.z + i * DROP, top - DROP),
      parts: DROP_PARTS,
      foot: 0,
      ...air,
    })),
  ];
}
