// Der Weg des Sandseglers der Wüstenwelt (#217 Aufgabe 9; Halte und Fahrzeug: mitwachsen-segler.ts) – rein, ohne DOM:
// was ihn von anderen Bodenfahrzeugen unterscheidet (sein Tor, seine Welt, die flache Zierde, über die er fährt, seine
// Breite und sein Suchrahmen). Die Regel selbst (wo er fahren darf, `drivable`; was ein Feld kostet; wann eine Linie
// nicht passt; die geraden Stücke an den Halten) liegt seit #235 W10a im gemeinsamen Modul für Pakete
// mitwachsen-ride-ground.ts (`groundOf`), damit das Muschelboot der Wasserwelt sie ohne Kopie nutzt; Wegsuche, Glätten,
// Runden und Tempo in Kurven kommen von dort aus dem Bogen-Modul (src/lib/games/bend.ts). Er hat keinen Anhänger.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Sandsegler)

import type { GateId } from '../../../../data/games/mitwachsen';
import type { Cell } from '../../mitwachsen-cell';
import { groundOf } from '../../mitwachsen-ride-ground';

export { padOf, paced, sharpAt, type Road } from '../../mitwachsen-ride-ground';

/** So weit (Felder) reicht er quer zur Fahrt: Darunter muss überall befahrbarer Boden sein (die drei Ballonräder) */
export const WIDTH = 0.3;
/** Das Tor, durch das er fährt: der Sandsteinbogen */
export const GATE: GateId = 'sand';
/**
 * Flache Zierde der Lichtung, über die er fährt (wie der Weltpfad und der Traktor); die Buddelstellen der Wüste (Aufgabe
 * 11b) zählen ebenso, damit sie keine Strecke rücken (keine liegt an einer, Test in mitwachsen-sand-buddel.test.ts)
 */
export const SOFT: ReadonlySet<Cell['deco']> = new Set<Cell['deco']>(['flower', 'fern', 'mushroom', 'buddelstelle']);
/** So weit (Felder, Schachbrett) um den Weg herum sucht er höchstens */
export const BOX = 30;

/** Sein Weg: auf der Lichtung, im Gang und in der Wüste, mit offenem Sandtor (`groundOf`, je Welt gemerkt) */
export const GROUND = groundOf({ gate: GATE, region: 'sand', soft: SOFT, width: WIDTH, box: BOX });

export const { drivable, heightAt, roadOf, lichtungRoad, reedRoad, steps, wideOk, treeFrom, bendOf } = GROUND;
