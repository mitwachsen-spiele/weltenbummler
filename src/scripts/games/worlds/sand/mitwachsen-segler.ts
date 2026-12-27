// Der Sandsegler, das Pendel der Wüstenwelt (#217 Aufgabe 9, Entwurf „Das Fahrzeug: der Sandsegler“) – rein, ohne DOM:
// seine Halte und seine Strecke. Ein flacher Holzwagen auf drei Ballonrädern mit gestreiftem Segel pendelt zwischen seinem Halt
// in der Oase (`home`, `haltSpots`: im Kreis der Portale ums Zeltbett, außerhalb der Wiese, nicht auf der Sandspur,
// nicht neben Gleis und Halt der Dattelbahn; unter den ersten Plätzen der mit den weitesten Kurven, `bestOf`) und dem
// Halt am Portalstein der Wüste auf der Lichtung (`out`, `seglerStop`: wie Glutballon und Traktor zuerst auf der Linie
// vom Portalstein zum Tor, „Stein, Fahrzeug und Pfad in einer Linie“, außerhalb des Kreises der Portalsteine, weg vom
// Basaltkreis des Glutballons, von Strecke, Halt und Warteplätzen des Schlittens und vom Halt des Traktors, `fleetOf`).
// Er fährt auf dem Boden (nicht `air`): vom Halt in der Oase über die Sandspur und durch den Gang, gerade durch den
// Sandsteinbogen neben der Torplatte vorbei (`lanesOf`; über die Platte nie) und den Weltpfad entlang; wie er den Weg über
// die Felder findet, glättet und wo er langsamer fährt, steht in mitwachsen-segler-weg.ts (die Regel im gemeinsamen
// Weg mitwachsen-ride-ground.ts, #235 W10a). So fährt er in weiten Bögen
// wie der Traktor, sanft an- und abfahrend (`RideRoute.ease`), gleichmäßig in den Halt bremsend (`RideRoute.even`), so
// schnell wie Schlitten und Zug (`pace` 0,8 in `RIDES`), in engen Kurven langsamer, hin wie zurück (`RideRoute.both`),
// ohne feste Dauer. Halt auf der Lichtung, Spuren durchs Tor, Warteplätze und die Wahl der Strecke liegen seit #235 W10b
// im gemeinsamen Pendel für Pakete mitwachsen-ride-pendel.ts (`pendelOf`), damit das Muschelboot der Wasserwelt sie ohne
// Kopie nutzt; hier steht, was den Segler unterscheidet (seine Plätze in der Oase, `haltSpots`). Vom ersten Besuch an steht er an beiden Halten (`RideSpec.always`), sobald das Sandtor offen ist;
// Glitzi sitzt vorn am Mast im Ausguck-Korb (`RideSpec.perch`). Nach der ersten Fahrt merkt der Spielstand `gefahren`
// (`withRiddenAlways`): Der goldene Rand am Tritt lockt nicht mehr. Gelenkt wird er nie.
// Das Fahrzeug für die Fahr-Engine (`segler`, Pendel und Fahrt der Öffnung) steht seit Aufgabe 10 in
// mitwachsen-segler-fahrt.ts: Es braucht auch `seglerTor` (mitwachsen-segler-tor.ts), und das braucht diese Datei.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Sandsegler)

import type { GateId, Point } from '../../../../data/games/mitwachsen';
import { RIDES, type RideId } from '../../../../data/games/mitwachsen-rides';
import type { Cell } from '../../mitwachsen-cell';
import { padOf } from '../../mitwachsen-ride-ground';
import { pendelOf } from '../../mitwachsen-ride-pendel';
import type { RideRoute } from '../../mitwachsen-rider';
import type { World } from '../../mitwachsen-world';
import { GROUND } from './mitwachsen-segler-weg';

export { STUB, gateAt } from '../../mitwachsen-ride-ground';
export { LANE_IN, LANE_OUT, SEATS } from '../../mitwachsen-ride-pendel';

/**
 * Über so viele Felder vor und nach einer engen Stelle wird er weich langsamer und wieder schneller (`RideRoute.slow`,
 * `dip`): weiter als die gewöhnlichen `SLOW_WIDTH`, so ändert sich sein Tempo vor einer engen Kurve im Gang je Bild
 * kaum (gemessen in Seed 2026 mit `SLOW_WIDTH` 0,093 Felder je Bild mehr oder weniger, über der Grenze 0,08)
 */
export const SOFT_WIDTH = 8;

/** Seine Kennung */
export const SEGLER: RideId = 'segler';
/** Sein Eintrag in `RIDES` */
export const SEGLER_SPEC = RIDES.find((r) => r.id === SEGLER)!;
/** Über so viele Felder fährt er sanft an und hält sanft (`RideRoute.ease`; gleichmäßig gebremst, `RideRoute.even`) */
export const EASE = 8;
/** Halt in der Oase: so weit (Luftlinie) vom Zeltbett, im Kreis der Portale und außerhalb der Wiese */
export const HALT_RING = { from: 8.5, to: 11.5 } as const;
/**
 * So weit (Halbmesser, Felder) sollen seine Kurven mindestens sein (Entwurf: „in weiten Bögen“; wie die runden Spuren,
 * `ROUND` im Bogen-Modul). Wo es so nicht geht (enger Gang, Felsen vor dem Tor), nimmt er die weiteste Strecke
 */
export const WIDE_BEND = 3;

/** So viele Plätze versucht der Traktor für seinen Halt auf der Lichtung höchstens (`STOP_TRIES` in mitwachsen-traktor.ts) */
export const TRAKTOR_TRIES = 6;
/**
 * Der Traktor der Wald-Welt hält am Portalstein des Waldes nach derselben Regel wie der Segler (Stein, Fahrzeug und Pfad
 * in einer Linie, `findStops` mit dem Tor `wald`). Die Pakete kennen einander nicht, darum rechnet der Segler seinen
 * Halt nach (`LICHTUNG_ORDER` im gemeinsamen Pendel): Der Traktor weiß nichts vom Segler, so rückt er nie, der Segler
 * weicht ihm aus
 */
export const TRAKTOR_GATE: GateId = 'wald';

/** Liegt auf dem Feld Gleis, Rinne oder Halt eines anderen Fahrzeugs der Wüste (Dattelbahn, Dünenrutsche)? */
const busy = (c: Cell) => !!c.ride || c.deco === 'dattelhalt';

/**
 * Plätze für den Halt in der Oase (je Welt einmal), die nächsten am Zeltbett zuerst: im Kreis der Portale ums Bett
 * (`HALT_RING`), ein Platz 3 × 3 in der Wüste, der Sitz nicht auf der Sandspur (dort läuft das Kind vom Gang zum Bett
 * und stiege sonst beim Vorbeigehen ein), kein Feld neben Gleis oder Halt der Dattelbahn; bei Gleichstand nach x, dann y
 */
export function haltSpots(world: World): Point[] {
  const home = world.homes.sand;
  if (!home || world.realm(...home.bed) !== 'sand') return [];
  const [bx, by] = home.bed;
  const out: { p: Point; d: number }[] = [];
  const r = Math.ceil(HALT_RING.to);
  const beside = ([x, y]: Point) => padOf([x, y]).some((q) => busy(world.cell(...q)));
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++) {
      const d = Math.hypot(dx, dy);
      const p: Point = [bx + dx, by + dy];
      if (d < HALT_RING.from || d > HALT_RING.to) continue;
      if (world.cell(...p).ground === 'path' || !padOf(p).every((q) => world.realm(...q) === 'sand')) continue;
      if (PENDEL.padFree(world, p) && !padOf(p).some(beside)) out.push({ p, d });
    }
  out.sort((a, b) => a.d - b.d || a.p[0] - b.p[0] || a.p[1] - b.p[1]);
  return out.map((o) => o.p);
}

/** Sein Pendel (`pendelOf`, je Welt gemerkt): Halte, Spuren durchs Tor, Warteplätze und Strecke */
const PENDEL = pendelOf({
  ground: GROUND,
  spec: SEGLER_SPEC,
  ease: EASE,
  soft: SOFT_WIDTH,
  wide: WIDE_BEND,
  ring: HALT_RING.to,
  homes: haltSpots,
  busy,
});

/**
 * Die Plätze, die der Traktor für seinen Halt auf der Lichtung versucht (je Welt einmal), in seiner Reihenfolge: dieselbe
 * Regel wie `traktorStop` in mitwachsen-traktor.ts (`stopTries`, eben bis auf eine Stufe), mit seinem Weg auf der
 * Lichtung (`lichtungRoad` mit offenem Tor im Spechtbaum) und dem, was er meidet. Sein Halt ist der erste, von dem seine
 * Strecke geht (#199), meist der erste. Welcher es ist, weiß nur sein Paket; darum meidet der Segler sie alle. Geprüft
 * gegen `traktorStop` über Seeds 1–100 und die großen Seeds des Traktors
 */
export const traktorTries = (world: World): Point[] => PENDEL.triesOf(world, TRAKTOR_GATE);

/**
 * Halt auf der Lichtung (je Welt einmal) am Portalstein der Wüste, wie Glutballon und Traktor (Stein, Fahrzeug und Pfad
 * in einer Linie), nach der Regel des gemeinsamen Pendels; meidet alles, was einem anderen Fahrzeug gehört, auch dem
 * Traktor. Findet er von dort keine Strecke, der Halt seiner Strecke. Undefined ohne Tor, Portal oder Platz
 */
export const seglerStop = (world: World): Point | undefined => PENDEL.stop(world);

/** Seine Spuren durch den Sandsteinbogen, vom Gang zur Lichtung, je Seite der Torplatte eine (`lanesOf` im Pendel) */
export const lanesOf = PENDEL.lanesOf;

/**
 * Gerades Stück am Halt `at`, vom Halt weg (der Halt zuerst): in der der Richtung zu `toward` nächsten der acht
 * Richtungen, in der `STUB` Felder befahrbar sind; sonst nur der Halt (`stubOf` im gemeinsamen Weg, mitwachsen-ride-ground.ts)
 */
export const stubOf = GROUND.stubOf;

/**
 * Die Strecke des Sandseglers in dieser Welt (je Welt einmal): vom Halt in der Oase (`home`) über die Sandspur, durch
 * Gang und Sandsteinbogen neben der Torplatte vorbei und den Weltpfad entlang zum Halt am Portalstein auf der Lichtung
 * (`out`). Undefined ohne gebaute Wüste, Tor, Halt oder Weg
 */
export const seglerRoute = (world: World): RideRoute | undefined => PENDEL.route(world);
