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
// Seit Schritt c (#255 X4c) die Wesen der Backstube und des Speisesaals:
// - Fünkchen dösen, wo die Hub-Seite sie hinsetzt: zwei im Aschenest (E) der Backstube, sechs auf den Bänken an der
//   langen Tafel im Saal, in ungleichen Abständen. Sie antworten wie die in der Gästestube und bleiben an ihrem Platz.
// - Die kleine Mühle der Mühlenkammer (D, Hub-Seite: „deren kleine Mühle sich dreht, wenn Jonas hineinläuft“): Sie
//   steht am Ende der Kammer an der Wand auf den zwei Feldern dort. Läuft Jonas in sie hinein, dreht sich die Kurbel
//   zweimal herum, ein wenig Mehl stäubt, dazu ein leises, hölzernes Klappern. Sie ist kein Wesen der Hub-Seite, nur ein
//   Ding, das antwortet, und nutzt dieselben Regeln (wie der Krug der Pyramide).
// Seit Schritt d (#255 X4d) die Küchenhalle:
// - Oma Glimm, die Salamanderfrau (Hub-Seite: „Oma Glimm döst auf der Ofenbank neben dem Kessel. Steht Jonas auf dem
//   Kochplatz, gähnt sie, rührt einmal und kichert. Sie kommt nie auf ihn zu.“): Sie sitzt auf ihrer Ofenbank `S` an der
//   Rückwand neben dem Kessel, auf beiden Feldern, mit dem Blick in die Halle. Sie antwortet, wenn Jonas auf den Kochplatz
//   tritt (die Geschichte ruft `beingSays`) oder in sie hineinläuft.
// - Der Blasebalg der Blasebalgkammer (G): ein großer Blasebalg aus Holz und Leder auf den zwei Feldern am Ende der
//   Kammer. Läuft Jonas hinein, pustet er einmal sacht; am Ende der Geschichte zieht er dreimal (die Geschichte ruft
//   `beingSays`). Ein Ding, das antwortet, wie die Mühle.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Glutküche: Tür und Zone 1 (#255 X4b)“, „Glutküche: Zonen 2
// und 3 (#255 X4c)“ und „Glutküche: Zone 4 und die Geschichte (#255 X4d)“)

import type { BeingKind, BeingPlan, Beings } from '../../mitwachsen-inside-wesen';
import { beingsOnPlan, planCells, type BeingOnPlan } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { GLUTKUECHE_PLACE, TOPF } from './mitwachsen-glutkueche';
import { GLUTKUECHE_BUILT } from './mitwachsen-glutkueche-bau';

/** Die sieben Töpfe der Topf-Orgel, je eine eigene Art (so hat jeder seinen Ton), in der Reihe des Plans (von Norden) */
export const TOPF_ARTEN = ['topf-1', 'topf-2', 'topf-3', 'topf-4', 'topf-5', 'topf-6', 'topf-7'] as const;
export type TopfArt = (typeof TOPF_ARTEN)[number];

/**
 * Die Arten der Wesen in der Glutküche (seit Schritt b die Fünkchen und die klingenden Töpfe, seit c die Mühle, seit d
 * Oma Glimm und der Blasebalg)
 */
export type GlutkuecheArt = 'fuenkchen' | 'muehle' | 'glimm' | 'blasebalg' | TopfArt;

/** Ein Topf klingt 1,6 s lang (er schwingt sacht an seinem Haken); man geht unter ihm hindurch */
const TOPF_ART: BeingKind = { answer: 16, steppedOn: true };

/**
 * Was jede Art tut (Takte zu 100 ms): Ein Fünkchen antwortet 2 s lang (es blinzelt und leuchtet kurz heller, dann döst
 * es weiter); es rollt nicht (keine Bahn, es bleibt an seinem Platz). Die Töpfe klingen, wenn Jonas darunter tritt.
 * Die Mühle dreht sich 2,4 s lang und steht dann wieder still
 */
export const GLUTKUECHE_ARTEN: Readonly<Record<GlutkuecheArt, BeingKind>> = {
  fuenkchen: { answer: 20 },
  muehle: { answer: 24 },
  // Oma Glimm gähnt, rührt einmal im Kessel und kichert: 3 s; der Blasebalg pustet dreimal: 3 s
  glimm: { answer: 30 },
  blasebalg: { answer: 30 },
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

/**
 * Seit Schritt c die Wesen der Zonen 2 und 3. In der Backstube die Mühle am Ende der Mühlenkammer auf dem Fund `D`
 * (Spalte 13, Zeile 27) und dem Feld daneben (Zeile 28), mit dem Gesicht in die Kammer, woher Jonas kommt; zwei
 * Fünkchen im Aschenest auf den zwei Feldern am Ende (Spalten 27 und 28, Zeile 26, eins davon der Fund `E`), mit dem
 * Blick hinaus. Im Speisesaal sechs Fünkchen auf den Bänken `n`: vier auf der Ostbank am Weg entlang der Tafel (Spalte
 * 14, Zeilen 8, 10, 13, 16: Abstände 2, 3, 3, nie im Takt), zwei auf der Westbank (Spalte 11, Zeilen 12 und 15), jedes
 * mit dem Blick von der Tafel weg in den Saal
 */
const ZONEN_2_UND_3: readonly GlutkuecheWesenPlan[] = [
  { id: 'muehle', kind: 'muehle', floor: 'backstube', at: [13, 27], look: [1, 0], more: [[13, 28]] },
  { id: 'fuenkchen-nest-1', kind: 'fuenkchen', floor: 'backstube', at: [27, 26], look: [0, -1] },
  { id: 'fuenkchen-nest-2', kind: 'fuenkchen', floor: 'backstube', at: [28, 26], look: [0, -1] },
  { id: 'fuenkchen-bank-1', kind: 'fuenkchen', floor: 'speisesaal', at: [14, 8], look: [1, 0] },
  { id: 'fuenkchen-bank-2', kind: 'fuenkchen', floor: 'speisesaal', at: [14, 10], look: [1, 0] },
  { id: 'fuenkchen-bank-3', kind: 'fuenkchen', floor: 'speisesaal', at: [14, 13], look: [1, 0] },
  { id: 'fuenkchen-bank-4', kind: 'fuenkchen', floor: 'speisesaal', at: [14, 16], look: [1, 0] },
  { id: 'fuenkchen-bank-5', kind: 'fuenkchen', floor: 'speisesaal', at: [11, 12], look: [-1, 0] },
  { id: 'fuenkchen-bank-6', kind: 'fuenkchen', floor: 'speisesaal', at: [11, 15], look: [-1, 0] },
];

/**
 * Seit Schritt d die Küchenhalle: Oma Glimm auf ihrer Ofenbank `S` (Spalten 25 und 26, Zeile 1, an der Rückwand gleich
 * rechts neben dem Kessel), Blick in die Halle nach Süden; der Blasebalg am Ende der Blasebalgkammer auf dem Fund `G`
 * (Spalte 1, Zeile 18) und dem Feld darunter, das Gesicht nach Osten in die Halle
 */
const ZONE_4: readonly GlutkuecheWesenPlan[] = [
  { id: 'glimm', kind: 'glimm', floor: 'kuechenhalle', at: [25, 1], look: [0, 1], more: [[26, 1]] },
  { id: 'blasebalg', kind: 'blasebalg', floor: 'kuechenhalle', at: [1, 18], look: [1, 0], more: [[1, 19]] },
];

/**
 * Alle Wesen der Glutküche im Plan: die Fünkchen und Töpfe des warmen Gangs, seit Schritt c die der Zonen 2 und 3, seit
 * Schritt d Oma Glimm und der Blasebalg
 */
export const GLUTKUECHE_ALLE_WESEN: readonly GlutkuecheWesenPlan[] = [
  ...GLUTKUECHE_WESEN_PLAN,
  ...GLUTKUECHE_TOEPFE,
  ...ZONEN_2_UND_3,
  ...ZONE_4,
];

/**
 * Größe eines Fünkchens nach seiner Kennung (Anteil der vollen Größe): nicht alle gleich groß; die im Aschenest sind die
 * Kleinsten
 */
export function fuenkchenSize(id: string): number {
  if (id.includes('nest')) return id.endsWith('-2') ? 0.66 : 0.74;
  return id.endsWith('-2') || id.endsWith('-5') ? 0.82 : id.endsWith('-3') || id.endsWith('-6') ? 0.9 : 1;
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
