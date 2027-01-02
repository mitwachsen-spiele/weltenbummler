// Das Lichternetz von innen – Licht je Zone (#255 X7e, Feinschliff): Hub-Seite „Dämmrig, aber nie dunkel um Jonas. Die
// Fäden geben Licht, mehr mit jedem geweckten Knoten“ und die Wandfarben der Zonen („warmes Erdbraun“, „Rosa-Grau“,
// „Creme“; das Herz in dämmrigem Lila, Schritt d). Bis Schritt d stand über allen vier Zonen dasselbe fast schwarze
// Lila (`dark`), und die Fadengänge hatten kein eigenes Licht (0): Über der Schulter sah man über den Wänden in jeder
// Zone dasselbe Dunkel. Jetzt hat jede Zone ihr Licht (neutral `InsideLook3D.lift`, `open`, `openAt` über `zoneLift`
// und `zoneOpen`, wie Glutküche, Wolkenschloss und Biberbau): Hintergrund und Dunst gleiten mit der Helligkeit vom
// Dunkel zur Farbe der Zone, in den Fadengängen zu warmem Erdbraun, im Knollenkeller zu Rosa-Grau, im Lamellensaal zu
// Creme (unter dem Hut am hellsten, dort fällt Licht in Streifen), im Herz zu Lila, der Farbe der Fäden. Dämmrig bleibt
// es überall: höchstens gut ein Drittel hell, damit die leuchtenden Fäden, Knoten und Glimmer das Licht bleiben. Was mit
// jedem geweckten Knoten heller wird, kommt weiter von den Körpern (Schein, Lichtinseln), nicht vom Spielstand. Von oben
// (2D) wird es mit der Helligkeit etwas heller; der Grund bleibt `dark`.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Lichternetz: Feinschliff (#255 X7e)“)
import { zoneLift, zoneOpen } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { LICHTERNETZ_PLACE } from './mitwachsen-lichternetz';

/**
 * Wie hell jede Zone ist (0 … 1): die Fadengänge am dämmrigsten (seit Schritt e nicht mehr 0: nie dunkel um Jonas), der
 * Knollenkeller etwas heller, der Lamellensaal unter dem Hut am hellsten (Creme und die Streifen aus Licht), das Herz
 * dazwischen. Schlüssel: die Kennungen der Zonen (Test)
 */
export const LICHTERNETZ_LIFT = { fadengaenge: 0.2, knollenkeller: 0.28, lamellensaal: 0.38, herz: 0.3 } as const;

/** Je Zone die Farbe über den Wänden, ganz hell: Erdbraun, Rosa-Grau, Creme, Lila (kein Gold) */
export const LICHTERNETZ_HIMMEL = {
  fadengaenge: '#a07c5c',
  knollenkeller: '#b898a4',
  lamellensaal: '#eedfbc',
  herz: '#aa88dc',
} as const satisfies Record<keyof typeof LICHTERNETZ_LIFT, string>;

/** Außerhalb der Zonen (nie über der Schulter zu sehen): das Lila der Fäden */
export const LICHTERNETZ_OPEN = LICHTERNETZ_HIMMEL.herz;

/** Licht von unten, wo es heller ist (`InsideLook3D.light.bounce`): vom Erdboden warm zurückgeworfen */
export const LICHTERNETZ_BOUNCE = '#7a5c48';

/** Wie hell es an einem Feld des Lichternetzes ist (`InsideLook3D.lift`); außerhalb der Zonen 0 */
export const lichternetzLift: (world: World, x: number, y: number) => number = zoneLift(
  'lichternetz',
  LICHTERNETZ_PLACE,
  LICHTERNETZ_LIFT,
);

/** Die Farbe über den Wänden an einem Feld (`InsideLook3D.openAt`); außerhalb undefined */
export const lichternetzHimmel: (world: World, x: number, y: number) => string | undefined = zoneOpen(
  'lichternetz',
  LICHTERNETZ_PLACE,
  LICHTERNETZ_HIMMEL,
);
