// Die Sonnenkugel in der Hand (#234 P11, Pyramide von innen, Konzeptseite „Kurz für dich“: „Skarabäen rollen kleine
// Sonnenkugeln durch die Gänge. Jonas nimmt eine mit, wie die Laterne“): Die Figur trägt sie links vor sich, dort, wo
// sie in der Grotte die Kristall-Laterne hält (`LANTERN_PARTS`), gleich für 2D und 3D. Warm orange, etwas heller als die Kugeln der
// Skarabäen, mit hellem Glanz und einem dunkleren Streifen; sie leuchtet leise (`halo`). Kein Gold: In der Hand ist sie
// keine Aktion. Welche Gegend welches Licht in die Hand gibt: `LAMPS` in mitwachsen-carry.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Geheimgänge und die Geschichte des Pharaos (#234 P11)“)

import type { Part } from '../../lib/games/front';
import { dress } from './mitwachsen-fine';

/** Farben der Sonnenkugel: heller als die Kugeln der Skarabäen, sie leuchtet in der Hand */
export const SUNBALL_COLORS = { sun: '#ffb45e', top: '#ffe2a8', line: '#e8964a' } as const;

/** Die Sonnenkugel in der linken Hand, rund aus drei Lagen, wie die Laterne an ihrem Platz */
export const SUNBALL_PARTS: Part[] = dress(
  [
    [0.08, -0.47, 0.1, 0.24, 0.24, 0.24, SUNBALL_COLORS.sun, SUNBALL_COLORS.top],
    [0.11, -0.5, 0.14, 0.18, 0.3, 0.16, SUNBALL_COLORS.sun, SUNBALL_COLORS.top],
    [0.1, -0.44, 0.07, 0.2, 0.18, 0.3, SUNBALL_COLORS.sun, SUNBALL_COLORS.top],
    [0.325, -0.47, 0.18, 0.012, 0.24, 0.05, SUNBALL_COLORS.line],
  ],
  { [SUNBALL_COLORS.sun]: { halo: true } },
);
