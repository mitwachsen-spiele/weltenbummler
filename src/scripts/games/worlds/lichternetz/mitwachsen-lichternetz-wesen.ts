// Das Lichternetz von innen – die Wesen (#255 X7; Hub-Seite „Pilzwelt öffnen“, Teil H, Wesen: „Drei, die es nur hier
// gibt: Glimmer: eine kleine, warme Lichtperle mit Augen, hüpft auf den Fäden voraus und wartet. Jonas folgt ihm, nie
// umgekehrt. Knollos … Schleierdame …“). Wo sie sind und was sie tun; die Regeln dafür sind neutral
// (mitwachsen-inside-wesen.ts, wie die Wesen des Biberbaus), Bild und Ton liegen in mitwachsen-lichternetz-wesen-look.ts.
// Schritt b bringt das erste Wesen: Glimmer in den Fadengängen. Er wartet am Raum an der Hutklappe (1), gut zu sehen vom
// Moosnest; kommt Jonas zu Fuß auf `GLIMMER_NAH` Schritte heran, hüpft Glimmer auf dem Faden zum nächsten Raum des
// Hauptwegs (2, dann 3 mit dem ersten schlafenden Knoten) und wartet dort (neutral `BeingKind.lead`: nie zurück, nie auf
// Jonas zu, nie hinter ihn). Am letzten Halt wartet er; läuft Jonas zu ihm, blinzelt er, hüpft auf der Stelle und macht
// ein leises „pling“ (er schwebt, hält kein Feld: `steppedOn`). Verlässt Jonas das Netz, wartet Glimmer beim nächsten
// Besuch wieder am Raum an der Klappe. Gesammelt wird er nie. Je Zone ein Glimmer mit ihren Halten (`GLIMMER_HALTE`);
// die Halte der übrigen Zonen, die Knollos und die Schleierdame kommen mit ihren Schritten.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Lichternetz: Tür und Zone 1 (#255 X7b)“)

import type { BeingKind, BeingPlan, Beings } from '../../mitwachsen-inside-wesen';
import { beingsOnPlan, planCells, type BeingOnPlan } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { GLIMMER_HALTE, LICHTERNETZ_PLACE } from './mitwachsen-lichternetz';
import { LICHTERNETZ_BUILT } from './mitwachsen-lichternetz-bau';

/** Die Arten der Wesen im Lichternetz (seit Schritt b Glimmer) */
export type LichternetzArt = 'glimmer';

/** So nah (Schritte zu Fuß) muss Jonas an Glimmers Halt kommen, damit er zum nächsten hüpft */
export const GLIMMER_NAH = 3;

/**
 * Was jede Art tut (Takte zu 100 ms): Glimmer antwortet 1,6 s lang (blinzeln, auf der Stelle hüpfen), geht voraus
 * (`lead`) und schwebt (`steppedOn`: hält kein Feld, antwortet, wenn Jonas zu ihm läuft)
 */
export const LICHTERNETZ_ARTEN: Readonly<Record<LichternetzArt, BeingKind>> = {
  glimmer: { answer: 16, steppedOn: true, lead: { near: GLIMMER_NAH } },
};

/** Ein Wesen des Lichternetzes im Plan (neutral `BeingOnPlan`) */
export type LichternetzWesenPlan = BeingOnPlan & { readonly kind: LichternetzArt };

/** Die Halte eines Glimmers in seiner Zone: die Merkfelder der Räume am Hauptweg, der Reihe nach (aus dem Plan) */
export function glimmerHalte(zone: keyof typeof GLIMMER_HALTE): [number, number][] {
  return GLIMMER_HALTE[zone].flatMap((ch) => planCells(LICHTERNETZ_PLACE, zone, ch).slice(0, 1));
}

/** Glimmer einer Zone: am ersten Halt, der Blick zum nächsten, die Bahn über alle Halte */
function glimmerOf(zone: keyof typeof GLIMMER_HALTE): LichternetzWesenPlan {
  const lane = glimmerHalte(zone);
  const [a, b] = lane as [[number, number], [number, number]];
  const look: [number, number] = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])];
  return {
    id: `glimmer-${zone}`,
    kind: 'glimmer',
    floor: zone,
    at: a,
    look: look[0] && look[1] ? [0, look[1]] : look,
    lane,
  };
}

/** Die Wesen im Plan: seit Schritt b Glimmer in den Fadengängen */
export const LICHTERNETZ_WESEN_PLAN: readonly LichternetzWesenPlan[] = [glimmerOf('fadengaenge')];

/** Die Wesen des gebauten Lichternetzes auf der Karte (ohne Innenraum keine; nur in gebauten Zonen; je Welt einmal) */
export const lichternetzWesenOf = (world: World): readonly BeingPlan[] =>
  beingsOnPlan(world, 'lichternetz', LICHTERNETZ_PLACE, LICHTERNETZ_BUILT, LICHTERNETZ_WESEN_PLAN);

/** Die Wesen des Lichternetzes für die neutralen Regeln (`withBeings`) und das Bild */
export const LICHTERNETZ_WESEN: Beings = {
  pack: 'lichternetz',
  realm: 'lichternetz',
  kinds: LICHTERNETZ_ARTEN,
  of: lichternetzWesenOf,
};
