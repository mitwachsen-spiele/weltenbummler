// Der Weg des Muschelboots der Wasserwelt (#235 W10b; Halte und Strecke: mitwachsen-muschelboot.ts) – rein, ohne DOM: was
// es von anderen Bodenfahrzeugen unterscheidet (sein Tor, seine Welt, die flache Zierde, über die es fährt, seine Breite
// und sein Suchrahmen). Die Regel selbst (wo es fahren darf, `drivable`; was ein Feld kostet; wann eine Linie nicht
// passt; die geraden Stücke an den Halten) liegt im gemeinsamen Modul für Pakete mitwachsen-ride-ground.ts (`groundOf`,
// #235 W10a, aus dem Sandsegler gezogen); Wegsuche, Glätten, Runden und Tempo in Kurven kommen von dort aus dem
// Bogen-Modul (src/lib/games/bend.ts). Es fährt nur an Land (Konzept: „Ins Wasser fährt das Muschelboot nie“): Wasser ist
// kein befahrbarer Boden, Stege, Brücke und Planschbecken auch nicht (Dinge darauf, `drivable`). Kein Anhänger.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Muschelboot)

import type { GateId } from '../../../../data/games/mitwachsen';
import type { Cell } from '../../mitwachsen-cell';
import { groundOf } from '../../mitwachsen-ride-ground';

export { padOf, type Road } from '../../mitwachsen-ride-ground';

/** So weit (Felder) reicht es quer zur Fahrt: Darunter muss überall befahrbarer Boden sein (die vier Schaufelräder) */
export const WIDTH = 0.3;
/** Das Tor, durch das es fährt: das Muscheltor */
export const GATE: GateId = 'wasser';
/** Flache Zierde der Lichtung, über die es fährt (wie der Weltpfad, Traktor und Segler) */
export const SOFT: ReadonlySet<Cell['deco']> = new Set<Cell['deco']>(['flower', 'fern', 'mushroom']);
/** So weit (Felder, Schachbrett) um den Weg herum sucht es höchstens (wie der Segler) */
export const BOX = 30;

/** Sein Weg: auf der Lichtung, im Gang und in der Wasserwelt, mit offenem Muscheltor (`groundOf`, je Welt gemerkt) */
export const GROUND = groundOf({ gate: GATE, region: 'wasser', soft: SOFT, width: WIDTH, box: BOX });
