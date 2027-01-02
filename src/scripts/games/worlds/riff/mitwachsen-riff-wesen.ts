// Das Riff von innen – die Wesen (#255 X2; Hub-Seite „Das Riff“, Wesen: „Vier, die es nur hier gibt: … die Lichterfische:
// ein Schwarm, der schon auf dem Platz ist; bleibt Jonas stehen, leuchten sie heller, sie kommen nicht zu ihm …“). Wo
// sie sind und was sie tun; die Regeln dafür sind neutral (mitwachsen-inside-wesen.ts, wie die Wesen des Lichternetzes),
// Bild und Ton liegen in mitwachsen-riff-wesen-look.ts.
// Schritt b bringt das erste Wesen: die Lichterfische auf dem Lichterfisch-Platz (3). Ein kleiner Schwarm kreist langsam
// hoch über der Mitte des Platzes, über Jonas' Kopf (er hält kein Feld: `steppedOn`, Jonas schwebt unter ihm durch).
// Steht Jonas in der Nähe still (`LICHTER_NAH` Schritte, `LICHTER_STEH` Takte, neutral `BeingKind.still`), leuchten die
// Fische 3 s lang heller und ein leiser, heller Ton klingt; erst nach dem nächsten Schritt und neuem Stehen wieder.
// Schwebt er genau unter den Schwarm, antworten sie ebenso. Sie kommen nie zu ihm und folgen ihm nicht. Gesammelt wird
// keins. Guckpuschel, Blubberkrake und Sternenrochen kommen mit ihren Zonen (Schritte c und d).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Riff: Tür und Zone 1 (#255 X2b)“)

import type { BeingKind, BeingPlan, Beings } from '../../mitwachsen-inside-wesen';
import { beingsOnPlan, planCells, type BeingOnPlan } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { RIFF_PLACE, WESEN } from './mitwachsen-riff';
import { RIFF_BUILT } from './mitwachsen-riff-bau';

/** Die Arten der Wesen im Riff (seit Schritt b die Lichterfische) */
export type RiffArt = 'lichterfische';

/** So nah (Schritte zu Fuß) muss Jonas dem Schwarm sein, damit er beim Stillstehen heller leuchtet */
export const LICHTER_NAH = 5;
/** So viele Takte (100 ms) muss Jonas stillstehen, bis die Lichterfische heller leuchten (1 s) */
export const LICHTER_STEH = 10;

/**
 * Was jede Art tut (Takte zu 100 ms): Die Lichterfische leuchten 3 s lang heller (`answer`), schwimmen über Jonas' Kopf
 * (`steppedOn`: halten kein Feld) und antworten, wenn er bei ihnen stillsteht (`still`)
 */
export const RIFF_ARTEN: Readonly<Record<RiffArt, BeingKind>> = {
  lichterfische: { answer: 30, steppedOn: true, still: { near: LICHTER_NAH, ticks: LICHTER_STEH } },
};

/** Ein Wesen des Riffs im Plan (neutral `BeingOnPlan`) */
export type RiffWesenPlan = BeingOnPlan & { readonly kind: RiffArt };

/** Der Schwarm der Lichterfische: über dem Merkfeld des Lichterfisch-Platzes, den Blick zur Allee (woher Jonas kommt) */
function lichterfische(): RiffWesenPlan {
  const [at] = WESEN.lichterfische.at.flatMap((ch) => planCells(RIFF_PLACE, 'flachriff', ch).slice(0, 1));
  return { id: 'lichterfische', kind: 'lichterfische', floor: 'flachriff', at: at!, look: [0, 1] };
}

/** Die Wesen im Plan: seit Schritt b die Lichterfische im Flachriff */
export const RIFF_WESEN_PLAN: readonly RiffWesenPlan[] = [lichterfische()];

/** Die Wesen des gebauten Riffs auf der Karte (ohne Innenraum keine; nur in gebauten Zonen; je Welt einmal) */
export const riffWesenOf = (world: World): readonly BeingPlan[] =>
  beingsOnPlan(world, 'riff', RIFF_PLACE, RIFF_BUILT, RIFF_WESEN_PLAN);

/** Die Wesen des Riffs für die neutralen Regeln (`withBeings`) und das Bild */
export const RIFF_WESEN: Beings = {
  pack: 'riff',
  realm: 'riff',
  kinds: RIFF_ARTEN,
  of: riffWesenOf,
};
