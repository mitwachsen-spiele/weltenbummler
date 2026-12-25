// Pyramide von innen – Geheimgänge (#234 P11; Konzeptseite, Abschnitt „Geheimgänge“: „Eine Wand mit Käferbild gleitet
// zur Seite, wenn Jonas hineinläuft. Geheimgänge sind immer Abkürzungen in einen Raum, den Jonas schon kennt, meist
// Richtung Halle. Keiner führt tiefer hinein. Nötig ist keiner. Sie sind die Freude ‚Da geht's ja durch!‘“; Skizze 5,
// Punkt 7: „Geheimgang mit Käferbild: Abkürzung zurück Richtung Halle“).
// - Ein Geheimgang hat zwei Seiten: die Käferwand auf der tiefen Seite (zwei Wandfelder neben dem Raum, aus dem er
//   führt) und das Käferbild auf der anderen Seite, im Raum näher an der Treppe Richtung Halle, den Jonas schon kennt.
// - Läuft Jonas von der tiefen Seite in die Käferwand, gleitet sie zur Seite (einmal, sie bleibt offen; gespeichert in
//   `packs.pyramide.geheim`). Läuft er danach hinein, schlüpft er mit kurzem Abblenden wie auf einer Treppe hindurch
//   (`insideSlip`) und steht auf der anderen Seite, den Blick Richtung Halle. Das Mauerwerk dazwischen bleibt Mauerwerk:
//   Kein Feld der Welt ändert sich, keine Wegsuche (Glitzi, Wesen) läuft je hindurch.
// - Von der anderen Seite ist das Käferbild nur ein Bild an der Wand: Keiner führt tiefer hinein.
// - Bis die Wand ganz offen ist (`SLIDE`), schlüpft niemand hindurch: Ein gehaltener Pfeil öffnet, und erst danach geht
//   es durch, so ist das Gleiten zu sehen.
// Seit #255 K1 ist die Geheimwand neutral (mitwachsen-inside-geheim.ts, für jeden Geheimort gleich); hier steht nur, wo
// die Käferwand der Pyramide steht und wie sie heißt.
// Bild und Ton: mitwachsen-pyramide-sonne-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Geheimgänge und die Geschichte des Pharaos (#234 P11)“)

import type { World } from '../../mitwachsen-world';
import { geheimWalls, type Geheim, type GeheimPlan } from '../../mitwachsen-inside-geheim';
import { PYRAMIDE_PLACE } from './mitwachsen-pyramide';

export { OPENED, SLIDE, type Geheim, type GeheimPlan, type PlanCell } from '../../mitwachsen-inside-geheim';
export { dirOf } from '../../mitwachsen-inside-look';

/**
 * Die Geheimgänge der Pyramide: einer im Irrgarten (Skizze 5, Punkt 7), vom blauen Flügel durch das Mauerwerk in den
 * Mittelgang, den Jonas von der Treppe aus der Halle schon kennt, dort mit Blick hinab zur Treppe Richtung Halle. Er
 * spart gut zehn Schritte; nötig ist er nicht (beide Seiten sind auch zu Fuß verbunden)
 */
export const GEHEIMGAENGE: readonly GeheimPlan[] = [
  {
    id: 'kaefer',
    floor: 'irrgarten',
    wall: [
      [10, 13],
      [10, 14],
    ],
    from: [
      [9, 13],
      [9, 14],
    ],
    to: [
      [16, 13],
      [16, 14],
    ],
    back: [
      [15, 13],
      [15, 14],
    ],
    look: [0, 1],
  },
];

/** Die Käferwand: die neutrale Geheimwand mit den Plänen der Pyramide, gespeichert in `packs.pyramide.geheim` */
const KAEFER = geheimWalls({
  region: 'pyramide',
  pack: 'pyramide',
  place: PYRAMIDE_PLACE,
  plans: GEHEIMGAENGE,
  who: 'kaeferwand',
});

/** Die Geheimgänge der gebauten Pyramide auf der Karte (ohne Innenraum keine; je Welt einmal gerechnet) */
export const geheimOf: (world: World) => readonly Geheim[] = KAEFER.of;
/** Offene Geheimgänge aus dem Spielstand: Kennung und Takt des Öffnens (fehlt oder kaputt: keine) */
export const geheimOpen = KAEFER.open;
/** Ist die Wand von `id` ganz offen (zum Takt `tick`)? */
export const slidOpen = KAEFER.slid;
/** Je Takt: Was ganz offen ist oder aus einem früheren Laden stammt, auf `OPENED` setzen */
export const geheimSettle = KAEFER.settle;
/**
 * Vor dem Schritt der Figur: in die Käferwand (gleitet auf, Ereignis `kaeferwand`) oder durch die offene hindurch. true:
 * Der Zug ist erledigt
 */
export const geheimMeet = KAEFER.meet;
