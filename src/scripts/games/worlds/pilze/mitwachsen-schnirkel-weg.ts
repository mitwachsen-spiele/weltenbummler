// Der Weg von Schnecke Schnirkel mit dem Blattwägelchen, dem Pendel des Pilzwalds (#298 PZ10; Halte und Strecke:
// mitwachsen-schnirkel.ts) – rein, ohne DOM: was sie von anderen Bodenfahrzeugen unterscheidet (ihr Tor, ihre Welt, die
// flache Zierde, über die sie gleitet, ihre Breite und ihr Suchrahmen). Die Regel selbst (wo sie fahren darf,
// `drivable`; was ein Feld kostet; wann eine Linie nicht passt; die geraden Stücke an den Halten) liegt im gemeinsamen
// Modul für Pakete mitwachsen-ride-ground.ts (`groundOf`, #235 W10a, aus dem Sandsegler gezogen; das Muschelboot der
// Wasserwelt nutzt es ebenso); Wegsuche, Glätten, Runden und Tempo in Kurven kommen von dort aus dem Bogen-Modul
// (src/lib/games/bend.ts). Sie gleitet nur an Land: Der Tauteich ist kein befahrbarer Boden, Riesenpilze, Erdbeerbüsche,
// Orte und die Hutrutsche stehen darauf (`drivable`). Über die kleinen Pilze auf dem Moos (`pilzchen`, flach, begehbar)
// gleitet sie wie über die Blumen der Lichtung. Das Blattwägelchen gehört zu ihr (ein Körper, keine Deichsel).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Schnirkel)

import type { GateId } from '../../../../data/games/mitwachsen';
import type { Cell } from '../../mitwachsen-cell';
import { groundOf } from '../../mitwachsen-ride-ground';

export { padOf, type Road } from '../../mitwachsen-ride-ground';

/** So weit (Felder) reicht sie samt Blattwägelchen quer zur Fahrt: Darunter muss überall befahrbarer Boden sein */
export const WIDTH = 0.35;
/** Das Tor, durch das sie gleitet: das Pilztor */
export const GATE: GateId = 'pilze';
/** Flache Zierde, über die sie gleitet: die der Lichtung (wie Traktor, Segler und Muschelboot) und die kleinen Pilze */
export const SOFT: ReadonlySet<Cell['deco']> = new Set<Cell['deco']>(['flower', 'fern', 'mushroom', 'pilzchen']);
/** So weit (Felder, Schachbrett) um den Weg herum sucht sie höchstens (wie Segler und Muschelboot) */
export const BOX = 30;

/** Ihr Weg: auf der Lichtung, im Gang und im Pilzwald, mit offenem Pilztor (`groundOf`, je Welt gemerkt) */
export const GROUND = groundOf({ gate: GATE, region: 'pilze', soft: SOFT, width: WIDTH, box: BOX });
