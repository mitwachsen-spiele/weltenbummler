// Schnecke Schnirkel mit dem Blattwägelchen, das Pendel des Pilzwalds (#298 PZ10, Konzept „Das Fahrzeug: Schnecke
// Schnirkel mit dem Blattwägelchen“) – rein, ohne DOM: ihre Halte und ihre Strecke. Eine große Kristallschnecke mit rosa
// Haus zieht ein grünes Blatt mit Moospolster, in dem das Kind sitzt; sie pendelt zwischen ihrem Halt neben dem Pilzbett
// (`home`, `haltSpots`: im Platz `halt` des Grundrisses rechts vom Hauptweg, Skizze 5 Nr. 2: „Schnirkels Halt neben dem
// Bett. Hier wartet sie, hier steigt man ein“) und dem Halt am Portalstein des Pilzwalds auf der Lichtung (`out`). Sie
// gleitet nur an Land (nie `air`): vom Vorplatz durch den Gang und gerade durch das Pilztor neben der Torplatte vorbei,
// den Weltpfad entlang; in weiten Bögen wie Traktor, Segler und Muschelboot, sanft an- und abfahrend, gleichmäßig in
// den Halt bremsend, so schnell wie Schlitten und Zug (`pace` 0,8 in `RIDES`), in engen Kurven langsamer, hin wie
// zurück, ohne feste Dauer. Halt auf der Lichtung (meidet die Plätze von Traktor, Segler und Muschelboot,
// `LICHTUNG_ORDER`), Spuren durchs Tor, Warteplätze und die Wahl der Strecke kommen aus dem gemeinsamen Pendel für Pakete
// mitwachsen-ride-pendel.ts (`pendelOf`, #235 W10b); hier steht, was Schnirkel unterscheidet. Vom ersten Besuch an steht
// sie an beiden Halten (`RideSpec.always`), sobald das Pilztor offen ist; Glitzi sitzt oben auf ihrem Haus
// (`RideSpec.perch`). Gelenkt wird nie.
// Das Fahrzeug für die Fahr-Engine steht in mitwachsen-schnirkel-fahrt.ts; die Fahrt der Öffnung von jedem Bett kommt mit
// PZ11 (Nachtschnecke, Schnirkel am Bett, Ritual am Pilztor).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Schnirkel)

import { SLOW_WIDTH, SNUG_WIDE } from '../../../../lib/games/bend';
import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES, type RideId } from '../../../../data/games/mitwachsen-rides';
import { PILZE } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import type { Cell } from '../../mitwachsen-cell';
import { homesIn, pendelOf } from '../../mitwachsen-ride-pendel';
import type { RideRoute } from '../../mitwachsen-rider';
import type { World } from '../../mitwachsen-world';
import { pilzField } from './mitwachsen-pilze-feld';
import { GROUND } from './mitwachsen-schnirkel-weg';

/** Ihre Kennung */
export const SCHNIRKEL: RideId = 'schnirkel';
/** Ihr Eintrag in `RIDES` */
export const SCHNIRKEL_SPEC = RIDES.find((r) => r.id === SCHNIRKEL)!;
/** Über so viele Felder gleitet sie sanft an und hält sanft (`RideRoute.ease`; gleichmäßig gebremst, `RideRoute.even`) */
export const EASE = 8;
/**
 * Über so viele Felder vor und nach einer engen Stelle wird sie weich langsamer: wie Zug und Schlitten (`SLOW_WIDTH`;
 * bis #352 F1 wie Segler und Muschelboot 8, dann kroch sie in Gang und Kurven zu lange)
 */
export const SOFT_WIDTH = SLOW_WIDTH;
/**
 * Erst Bögen enger als so viele Felder (Halbmesser) fahren mit dem weichen Langsamer, weitere hält das Tempo je Feld
 * unter der Drehung je Bild: dieselbe Grenze wie der Schlitten (`SNUG_WIDE` im gemeinsamen Bogen-Modul; #352 F1, bis
 * dahin `WIDE` 4 wie Segler und Muschelboot, so fuhr sie durch jeden weiten Bogen im Gang und auf dem Vorplatz mit 40 %
 * des Tempos)
 */
export const SHARP = SNUG_WIDE;
/** So weit (Halbmesser, Felder) sollen ihre Kurven mindestens sein (wie Segler und Muschelboot, „in weiten Bögen“) */
export const WIDE_BEND = 3;
/** Ihr Platz im Grundriss: der Kreis `halt` rechts vom Hauptweg auf dem Vorplatz (PZ1, Skizze 5 Nr. 2) */
export const HALT = PILZE.places.halt;
/**
 * So weit (Schachbrett, Felder des Grundrisses) bleibt ihr Halt vom Hauptweg (`PILZE.way`, von der Mündung zum
 * Weltenpilz; sonst stiege das Kind beim Vorbeigehen ein) und vom Platz des Klangsteins des Pilztors (`PILZE.gateStone`,
 * PZ11) und vom Feld gleich hinter der Mündung (`MOUTH`)
 */
export const WAY_GAP = 3;
/**
 * Das Feld gleich hinter der Mündung rechts vom Hauptweg (Grundriss; bis PZ10 der frei gehaltene Platz des Klangsteins):
 * Dort tritt das Kind aus dem Gang, ihr Halt bleibt `WAY_GAP` davon wie in PZ10. So bleiben Halt und Pendel, seit der
 * Klangstein links am Hauptweg steht, wie in PZ10 (sonst wanderte der Halt in Seed 89 zwei Felder zur Mündung und ihr
 * engster Bogen vor dem Pilztor sänke von 0,63 auf 0,56 Felder, unter die gemessene Grenze in `NARROW`)
 */
export const MOUTH: readonly [number, number] = [4, -35];
/** So weit (Felder, Luftlinie) vom Pilzbett liegen die Plätze für ihren Halt höchstens (Suchrahmen des Pendels) */
export const RING = Math.ceil(Math.hypot(HALT.at[0] - PILZE.bed[0], HALT.at[1] - PILZE.bed[1]) + HALT.r);

const cheb = (a: readonly [number, number], b: readonly [number, number]) =>
  Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

/**
 * Liegt auf dem Feld etwas eines anderen Fahrzeugs oder Spielgeräts des Pilzwalds (Rinne und Moospolster der
 * Hutrutsche)? Daneben hält sie nicht, dort warten keine Tiere
 */
const busy = (c: Cell) => !!c.ride || c.deco === 'hutrutsche' || c.deco === 'moospolster';

/**
 * Ist [u, v] (Grundriss) ein Platz für ihren Halt am Vorplatz, ohne die Felder der Karte: im Kreis `HALT`, mehr als
 * `WAY_GAP` vom Hauptweg, vom Platz des Klangsteins und vom Feld hinter der Mündung
 */
export const haltOk = (u: number, v: number): boolean => {
  const { x0, x1 } = PILZE.way;
  const fromWay = u < x0 ? x0 - u : u > x1 ? u - x1 : 0;
  return (
    Math.hypot(u - HALT.at[0], v - HALT.at[1]) <= HALT.r &&
    fromWay > WAY_GAP &&
    cheb([u, v], PILZE.gateStone) > WAY_GAP &&
    cheb([u, v], MOUTH) > WAY_GAP
  );
};

const spots = new WeakMap<World, Point[]>();
/**
 * Plätze für ihren Halt am Vorplatz (je Welt einmal), die nächsten an der Mitte des Platzes `halt` zuerst (`haltOk`):
 * ein Platz 3 × 3 im Pilzwald auf Moos oder Erdpfad ohne Zierde, eben und befahrbar, kein Wasser daneben (`padFree`), nicht neben
 * Rinne und Moospolster der Hutrutsche; bei Gleichstand nach quer, dann nach Norden im Grundriss (so in jeder Lage des
 * Tors gleich). Die Suche rechnet `homesIn` im gemeinsamen Pendel
 */
export function haltSpots(world: World): Point[] {
  let out = spots.get(world);
  if (!out)
    spots.set(
      world,
      (out = homesIn(world, {
        ground: GROUND,
        field: pilzField(world),
        center: HALT.at,
        r: Math.ceil(HALT.r),
        ok: haltOk,
        floor: (c) => ['moss', 'path'].includes(c.ground) && !c.deco, // auch keine kleinen Pilze
        busy,
      })),
    );
  return out;
}

/** Ihr Pendel (`pendelOf`, je Welt gemerkt): Halte, Spuren durchs Tor, Warteplätze und Strecke */
const PENDEL = pendelOf({
  ground: GROUND,
  spec: SCHNIRKEL_SPEC,
  ease: EASE,
  soft: SOFT_WIDTH,
  wide: WIDE_BEND,
  ring: RING,
  homes: haltSpots,
  busy,
  sharp: SHARP,
  // ohne `widen` (Mess- und Nachbesserungsrunde, docs/games/pilzwelt.md „PZ10“): Über Seeds 1–100 fand das Versuchen
  // weiterer Plätze am Portalstein in keinem Seed weitere Kurven (die engen Stellen liegen gleich hinter dem Pilztor),
  // kostete aber bis 9,8 s Bau statt 2,0 s
  open: true,
});

/**
 * Die Strecke von Schnirkel in dieser Welt (je Welt einmal): vom Halt neben dem Pilzbett (`home`) durch Gang und Pilztor
 * neben der Torplatte vorbei und den Weltpfad entlang zum Halt am Portalstein auf der Lichtung (`out`). Undefined ohne
 * gebauten Pilzwald, Tor, Halt oder Weg
 */
export const schnirkelRoute = (world: World): RideRoute | undefined => PENDEL.route(world);
/** Ihr Halt auf der Lichtung (der ihrer Strecke, sonst der erste Versuch); undefined ohne Tor, Portal oder Platz */
export const schnirkelStop = (world: World): Point | undefined => PENDEL.stop(world);
/**
 * Die Plätze, die das Fahrzeug des Tors `gate` vor ihr auf der Lichtung für seinen Halt versucht (`LICHTUNG_ORDER`: der
 * Traktor `wald`, der Segler `sand`, das Muschelboot `wasser`; welcher es wird, weiß nur dessen Paket): Schnirkel meidet
 * sie alle
 */
export const triesOf = PENDEL.triesOf;
/** Gehört p einem anderen Fahrzeug auf der Lichtung? Dort stehen Halt und Warteplätze von Schnirkel nicht */
export const otherStands = PENDEL.otherStands;
/** Ihre Spuren durch das Pilztor (`lanesOf` im Pendel) */
export const lanesOf = PENDEL.lanesOf;
