// Die Glutküche von innen – die Wesen (#255 X4; Hub-Seite „Die Glutküche“, Wesen: „Zwei: Oma Glimm, die Salamanderfrau
// am Kessel, und die Fünkchen. Sie antworten, wenn Jonas kommt, und bleiben an ihrem Platz. Pünktchen bringt Jonas bis an
// die Ofenklappe und wartet draußen.“). Wo sie stehen und was sie tun; die Regeln dafür sind neutral
// (mitwachsen-inside-wesen.ts, wie die Wesen der Pyramide, des Gartens und der Eisgrotte), Bild und Ton liegen in
// mitwachsen-glutkueche-wesen-look.ts.
// Schritt b bringt das erste Wesen: die Fünkchen (Hub-Seite, Was Jonas tut: „kleine Flammenwesen, die auf den Bänken im
// Speisesaal und im Aschenest dösen. Läuft Jonas vorbei, blinzelt eins und leuchtet kurz heller.“). Im warmen Gang hat
// die Hub-Seite kein Wesen; am nächsten liegen die Fünkchen in der Gästestube bei Oma Glimms warmem Ofenbett: drei dösen
// dort auf ihren Aschekissen an der Wand, gegenüber dem Bett. Läuft Jonas in eins, blinzelt es und leuchtet kurz heller.
// Sie bleiben an ihrem Platz (keine Bahn), gesammelt werden sie nie; die Bänke im Saal und das Aschenest kommen mit
// ihren Zonen.
// Dazu die sieben Kupfertöpfe der Topf-Orgel im Gang (3), Hub-Seite: „Sieben Töpfe hängen an einer Stange im Gang. Geht
// Jonas daran entlang, klingen sie nacheinander tief und warm.“ Sie sind kein Wesen der Hub-Seite, nur ein Ding, das
// antwortet, und nutzen dieselben Regeln wie die Eiszapfen der Eisgrotte (`steppedOn`): Jeder hat seinen eigenen, tiefen
// Ton, einmal je Darunter-Gehen; die Abstände im Plan sind ungleich, so klingen sie nie im Takt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Glutküche: Tür und Zone 1 (#255 X4b)“)

import type { BeingKind, BeingPlan, Beings } from '../../mitwachsen-inside-wesen';
import { beingsOnPlan, planCells, type BeingOnPlan } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { GLUTKUECHE_PLACE, TOPF } from './mitwachsen-glutkueche';
import { GLUTKUECHE_BUILT } from './mitwachsen-glutkueche-bau';

/** Die sieben Töpfe der Topf-Orgel, je eine eigene Art (so hat jeder seinen Ton), in der Reihe des Plans (von Norden) */
export const TOPF_ARTEN = ['topf-1', 'topf-2', 'topf-3', 'topf-4', 'topf-5', 'topf-6', 'topf-7'] as const;
export type TopfArt = (typeof TOPF_ARTEN)[number];

/** Die Arten der Wesen in der Glutküche (seit Schritt b die Fünkchen und die klingenden Töpfe) */
export type GlutkuecheArt = 'fuenkchen' | TopfArt;

/** Ein Topf klingt 1,6 s lang (er schwingt sacht an seinem Haken); man geht unter ihm hindurch */
const TOPF_ART: BeingKind = { answer: 16, steppedOn: true };

/**
 * Was jede Art tut (Takte zu 100 ms): Ein Fünkchen antwortet 2 s lang (es blinzelt und leuchtet kurz heller, dann döst
 * es weiter); es rollt nicht (keine Bahn, es bleibt an seinem Platz). Die Töpfe klingen, wenn Jonas darunter tritt
 */
export const GLUTKUECHE_ARTEN: Readonly<Record<GlutkuecheArt, BeingKind>> = {
  fuenkchen: { answer: 20 },
  ...(Object.fromEntries(TOPF_ARTEN.map((a) => [a, TOPF_ART])) as Record<TopfArt, BeingKind>),
};

/** Ein Wesen der Glutküche im Plan (neutral `BeingOnPlan`) */
export type GlutkuecheWesenPlan = BeingOnPlan & { readonly kind: GlutkuecheArt };

/**
 * Die Fünkchen in der Gästestube des warmen Gangs (Plan: Spalten 19 bis 26, Zeilen 20 bis 28; das Ofenbett `B` unten
 * links bei Spalte 20, Zeile 26, offen zum Raum an der Klappe in den Zeilen 26 und 27): drei dösen oben an der Nordwand
 * und an der Ostwand, gegenüber dem Bett (Spalten 22 und 25 in Zeile 20, Spalte 26 in Zeile 23), mit dem Blick in die
 * Stube. Ring ums Bett, der Weg hinein und die Mitte der Stube bleiben frei
 */
export const GLUTKUECHE_WESEN_PLAN: readonly GlutkuecheWesenPlan[] = [
  { id: 'fuenkchen-1', kind: 'fuenkchen', floor: 'warmgang', at: [22, 20], look: [0, 1] },
  { id: 'fuenkchen-2', kind: 'fuenkchen', floor: 'warmgang', at: [25, 20], look: [0, 1] },
  { id: 'fuenkchen-3', kind: 'fuenkchen', floor: 'warmgang', at: [26, 23], look: [-1, 0] },
];

/** Die sieben Töpfe der Topf-Orgel auf ihren Feldern `o` (Boden unter dem Topf), von Norden nach Süden */
export const GLUTKUECHE_TOEPFE: readonly GlutkuecheWesenPlan[] = planCells(GLUTKUECHE_PLACE, 'warmgang', TOPF)
  .sort((a, b) => a[1] - b[1])
  .map(([c, r], i) => ({
    id: `topf-${i + 1}`,
    kind: TOPF_ARTEN[i] ?? 'topf-1',
    floor: 'warmgang',
    at: [c, r],
    look: [-1, 0],
  }));

/** Alle Wesen der Glutküche im Plan: seit Schritt b die Fünkchen und die Töpfe des warmen Gangs */
export const GLUTKUECHE_ALLE_WESEN: readonly GlutkuecheWesenPlan[] = [...GLUTKUECHE_WESEN_PLAN, ...GLUTKUECHE_TOEPFE];

/** Größe eines Fünkchens nach seiner Kennung (Anteil der vollen Größe): nicht alle gleich groß */
export function fuenkchenSize(id: string): number {
  return id.endsWith('-2') ? 0.82 : id.endsWith('-3') ? 0.9 : 1;
}

/** Die Wesen der gebauten Glutküche auf der Karte (ohne Innenraum keine; nur in gebauten Zonen; je Welt einmal) */
export const glutkuecheWesenOf = (world: World): readonly BeingPlan[] =>
  beingsOnPlan(world, 'glutkueche', GLUTKUECHE_PLACE, GLUTKUECHE_BUILT, GLUTKUECHE_ALLE_WESEN);

/** Die Wesen der Glutküche für die neutralen Regeln (`withBeings`) und das Bild */
export const GLUTKUECHE_WESEN: Beings = {
  pack: 'glutkueche',
  realm: 'glutkueche',
  kinds: GLUTKUECHE_ARTEN,
  of: glutkuecheWesenOf,
};
