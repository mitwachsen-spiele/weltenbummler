// Der Biberbau von innen – Licht je Zone (#255 X6e, Feinschliff): Hub-Seite „Warm und dämmrig: Holzbraun, Moosgrün,
// Bernsteinlicht, das nie ins Gold kippt. Die Teichfenster bringen kühles Blau“. Bis Schritt d stand über allen vier
// Zonen dasselbe fast schwarze Braun (`dark`): Über der Schulter sah man über den Wänden nur Dunkel, und der Gang mit
// den Teichfenstern hatte dieselbe Farbe wie die Werkstatt. Jetzt hat jede Zone ihr Licht (neutral `InsideLook3D.lift`,
// `openAt` über `zoneLift` und `zoneOpen`, wie Glutküche und Wolkenschloss): Hintergrund und Dunst gleiten mit der
// Helligkeit vom Dunkel zu einem warmen Bernstein-Braun, im Teichfenster-Gang zu einem kühlen Teichblau, im Wohnkessel
// am hellsten (der Schlussraum, das Zuhause der Biberfamilie). Dämmrig bleibt es überall: Die Helligkeit liegt zwischen
// einem Drittel und gut der Hälfte, nie Tageslicht. Von oben (2D) ändert sich nichts: Der Grund bleibt `dark`.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Biberbau: Feinschliff und Damm-Aufgabe (#255 X6e)“)
import { zoneLift, zoneOpen } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { BIBERBAU_PLACE } from './mitwachsen-biberbau';

/**
 * Wie hell jede Zone ist (0 … 1): der Dammtunnel am Eingang gedämpft, Vorrat und Werkstatt etwas heller (Moos und
 * Rinde, die Nagebank), der Teichfenster-Gang tief unter dem Wasser, der Wohnkessel am hellsten. Schlüssel: die
 * Kennungen der Zonen (Test)
 */
export const BIBERBAU_LIFT = { dammtunnel: 0.42, vorrat: 0.5, teichgang: 0.46, wohnkessel: 0.58 } as const;

/** Ganz hell: warmes Bernstein-Braun wie Laternenlicht in Holz (kein Gold, kein Rot) */
export const BIBERBAU_OPEN = '#c89868';

/** Je Zone eine eigene Farbe, wo sie nicht das Bernstein ist: im Teichfenster-Gang das kühle Blau des Teichs */
export const BIBERBAU_HIMMEL: Readonly<Record<string, string>> = { teichgang: '#5a9cc0' };

/** Licht von unten, wo es heller ist (`InsideLook3D.light.bounce`): vom Erdboden mit Laub warm zurückgeworfen */
export const BIBERBAU_BOUNCE = '#8a5e3c';

/** Wie hell es an einem Feld des Biberbaus ist (`InsideLook3D.lift`); außerhalb der Zonen 0 */
export const biberbauLift: (world: World, x: number, y: number) => number = zoneLift(
  'biberbau',
  BIBERBAU_PLACE,
  BIBERBAU_LIFT,
);

/** Die Farbe über den Wänden an einem Feld (`InsideLook3D.openAt`); außerhalb und ohne eigene Farbe undefined */
export const biberbauHimmel: (world: World, x: number, y: number) => string | undefined = zoneOpen(
  'biberbau',
  BIBERBAU_PLACE,
  BIBERBAU_HIMMEL,
);
