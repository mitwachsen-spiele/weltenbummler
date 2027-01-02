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
// Seit Schritt c (#255 X7c) die Wesen von Knollenkeller und Lamellensaal:
// - Je Zone ein Glimmer mehr: im Knollenkeller wartet er am Raum zwischen den Kammern (4) und hüpft zur Kammer mit dem
//   zweiten Knoten (5), im Lamellensaal am breiten Saal (6) und hüpft durch die Mitte der Lamellen zum dritten Knoten (7).
//   Jeder hüpft nur in seiner Zone; kommt Jonas durch ein Loch, wartet dort schon der nächste.
// - Die Knollos (Hub-Seite: „runde, braune Knollen-Wesen. Sie dösen in ihren Kammern, rollen sich um, wenn Jonas
//   vorbeigeht, und kichern“): sechs, je einer in einer Mulde in der Nordwand der zwei runden Kammern. Die Mulde ist ihr
//   Feld (fest, auf der Höhe des Bodens davor), der Blick geht in die Kammer. Kommt Jonas zu Fuß auf `KNOLLO_NAH`
//   Schritte an den Boden vor einer Mulde, rollt sich ihr Knollo einmal je Besuch im Schlaf um (stumm, nur Bild; er
//   liegt dann bis zum Ende des Besuchs auf der anderen Seite). Läuft Jonas in die Mulde, kichert er („hihi“, leise),
//   wackelt und blinzelt; er bleibt an seinem Platz, gesammelt wird er nie.
// Seit Schritt d (#255 X7d) die Wesen des Herzens:
// - Glimmer wartet am Gang (8) und hüpft zum Schlussraum vor den großen Fadenknoten (9).
// - Die Schleierdame (Hub-Seite: „ein großer, alter Pilz mit einem Schleier aus feinen Fäden. Sie nickt, gähnt und
//   bleibt immer an ihrem Platz“): auf ihren vier Feldern `Q` gleich hinter dem Fadenknoten, der Blick nach Süden zur 9.
//   Kommt Jonas zu Fuß auf `DAME_NAH` Schritte heran, gähnt sie einmal je Besuch (stumm, nur Bild). Läuft Jonas in sie
//   hinein, nickt sie langsam und summt leise („hmm“). Am Ende der Geschichte öffnet sie ihren Schleier wie einen
//   Vorhang (mitwachsen-lichternetz-geschichte.ts) und antwortet einmal. Sie bleibt immer an ihrem Platz.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Lichternetz: Tür und Zone 1 (#255 X7b)“, „Lichternetz:
// Zonen 2 und 3 (#255 X7c)“ und „Lichternetz: Zone 4 und die Geschichte (#255 X7d)“)

import type { BeingKind, BeingPlan, Beings } from '../../mitwachsen-inside-wesen';
import { beingsOnPlan, planCells, type BeingOnPlan } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { GLIMMER_HALTE, LICHTERNETZ_PLACE, MULDE, SCHLEIERDAME, WALK } from './mitwachsen-lichternetz';
import { KNOLLENKELLER } from './mitwachsen-lichternetz-zonen';
import { LICHTERNETZ_BUILT } from './mitwachsen-lichternetz-bau';

/** Die Arten der Wesen im Lichternetz (seit Schritt b Glimmer, seit Schritt c die Knollos, seit Schritt d die Schleierdame) */
export type LichternetzArt = 'glimmer' | 'knollo' | 'schleierdame';

/** So nah (Schritte zu Fuß) muss Jonas an Glimmers Halt kommen, damit er zum nächsten hüpft */
export const GLIMMER_NAH = 3;
/** So nah (Schritte zu Fuß) muss Jonas an den Boden vor einer Mulde kommen, damit sich ihr Knollo umrollt */
export const KNOLLO_NAH = 4;
/** So nah (Schritte zu Fuß) muss Jonas an die Schleierdame kommen, damit sie einmal je Besuch gähnt */
export const DAME_NAH = 5;

/**
 * Was jede Art tut (Takte zu 100 ms): Glimmer antwortet 1,6 s lang (blinzeln, auf der Stelle hüpfen), geht voraus
 * (`lead`) und schwebt (`steppedOn`: hält kein Feld, antwortet, wenn Jonas zu ihm läuft). Ein Knollo kichert 2 s lang,
 * wenn Jonas in seine Mulde läuft, und rollt sich einmal je Besuch um, wenn Jonas vorbeigeht (`near`, stumm); er rollt
 * nicht auf einer Bahn
 */
export const LICHTERNETZ_ARTEN: Readonly<Record<LichternetzArt, BeingKind>> = {
  glimmer: { answer: 16, steppedOn: true, lead: { near: GLIMMER_NAH } },
  knollo: { answer: 20, near: KNOLLO_NAH },
  // seit Schritt d: nickt 2,6 s lang, gähnt einmal je Besuch, wenn Jonas nah kommt (stumm); sie bleibt an ihrem Platz
  schleierdame: { answer: 26, near: DAME_NAH },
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

/**
 * Die Knollos in den Mulden des Knollenkellers (aus dem Plan, Zeile für Zeile, von West nach Ost): je einer in einer
 * Mulde `o`, den Blick zum einzigen Boden daneben (in die Kammer)
 */
function knollos(): LichternetzWesenPlan[] {
  const plan = KNOLLENKELLER.rows;
  const open = (c: number, r: number) => WALK.has(plan[r]?.[c] ?? '#');
  return planCells(LICHTERNETZ_PLACE, 'knollenkeller', MULDE).map(([c, r], i): LichternetzWesenPlan => {
    const look = (
      [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ] as const
    ).find(([dc, dr]) => open(c + dc, r + dr)) ?? [0, 1];
    return { id: `knollo-${i + 1}`, kind: 'knollo', floor: 'knollenkeller', at: [c, r], look };
  });
}

/**
 * Die Schleierdame im Herz (seit Schritt d): auf ihren vier Feldern `Q` (die obere linke zuerst), der Blick nach Süden
 * zum großen Fadenknoten und zur 9
 */
function schleierdame(): LichternetzWesenPlan {
  const [first, ...more] = planCells(LICHTERNETZ_PLACE, 'herz', SCHLEIERDAME) as [[number, number]];
  return { id: 'schleierdame', kind: 'schleierdame', floor: 'herz', at: first, look: [0, 1], more };
}

/**
 * Die Wesen im Plan: seit Schritt b Glimmer in den Fadengängen, seit Schritt c je ein Glimmer in Knollenkeller und
 * Lamellensaal und die sechs Knollos, seit Schritt d Glimmer im Herz und die Schleierdame
 */
export const LICHTERNETZ_WESEN_PLAN: readonly LichternetzWesenPlan[] = [
  glimmerOf('fadengaenge'),
  glimmerOf('knollenkeller'),
  ...knollos(),
  glimmerOf('lamellensaal'),
  glimmerOf('herz'),
  schleierdame(),
];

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
