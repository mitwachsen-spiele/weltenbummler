// Fahrzeuge – nur Typen: was die Regeln eines Fahrzeugs vom Zustand sehen (`Rider`), welche Haken `step` ihnen gibt
// (`RideRules`), was ein Paket über sein Fahrzeug sagt (`Vehicle`: Strecke, wann es erscheint) und die Fahr-Engine, die
// daraus die Regeln aller Fahrzeuge macht (`RideEngine`, aus dem Paket der Fahrzeuge worlds/fahrt/). Eigene Datei, weil
// mitwachsen-pack-types.ts von der Welt importiert wird und darum `World` nicht kennen darf.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Der Schlitten“ und „Tok und die Bahn“, Fahren)

import type { Dir } from '../../lib/games/front';
import type { GateId, Point, RegionId, SpeciesId } from '../../data/games/mitwachsen';
import type { RideId, RideSpec } from '../../data/games/mitwachsen-rides';
import type { BorderEvent } from './mitwachsen-border';
import type { Guided } from './mitwachsen-guide';
import type { Ride, RideEvent, SandortEvent } from './mitwachsen-pack-types';
import type { World } from './mitwachsen-world';

/**
 * Ein Pfeil (Befehl `move`): `fresh` neu gedrückt oder gemerkter Tipp (nicht gehalten, `InputPace.lastFresh`), `tap`
 * angetippt (mitwachsen-tap.ts): ein Fahrzeug, `ride` welches (aus dem Körper, den der Finger traf), oder ein Bote
 * (Tok), `who` seine Kennung unter den Wesen. Gelaufen wird per Antippen nie. `turn` (#234 P5, drinnen: Viertel links,
 * rechts, umdrehen, übersetzt vor den Regeln, `insideMove` in mitwachsen-inside.ts): Die Figur dreht sich nur zu `dir`;
 * das ist kein Schritt, nicht für Tiere, Tempo oder Müdigkeit
 */
export type MoveCmd = { type: 'move'; dir: Dir; fresh?: true; tap?: true; ride?: RideId; who?: string; turn?: true };

/**
 * Ende einer Strecke: der Halt in der Welt (`home`) oder der auf der Lichtung (`out`); eine Schleife
 * (`RideRoute.loop`) hat nur einen Halt, beide Enden sind er, gefahren wird immer nach `home`
 */
export type End = 'home' | 'out';

/**
 * Was die Regeln eines Fahrzeugs vom Zustand sehen und ändern dürfen: wie beim Pinguin (`Guided`), dazu den
 * gespeicherten Zustand der Pakete (`packs.fahrt`), die laufende Fahrt (`ride`, nicht gespeichert) und den Takt, ab dem
 * das Fahrzeug erscheint (`rideDue`, danach der Takt, an dem es herbeitrabt bzw. zuletzt angestoßen wurde; -1: nicht
 * fällig; nicht gespeichert). Fahrzeuge, die nicht von selbst erscheinen (der Zug: Tok baut ihn), merken sich das
 * Anstoßen in `nudged`; liegen beide Halte in derselben Gegend (der Zug bei Ausbau 1: Bahnhof Bär und Prellbock in der
 * Bucht), sagt `docked`, an welchem es zuletzt ankam (beides nicht gespeichert). `dozing`: Fahrzeuge, denen ein Paket
 * zum Fahren fehlt (Fahr-Engine, Ziel-Gegend; `dozingOf` in mitwachsen-preload.ts, `step` setzt es je Befehl): Sie
 * schlafen freundlich am Halt; `snored`: welches zuletzt auf einen Druck schnarchte und wann (Drossel, getrennt von
 * `nudged`, sonst stünde die Tür beim Aufwachen offen; beides nicht gespeichert); `alighted`: aus welchem die Figur
 * zuletzt ausstieg und wann (im Bild steht dann kurz die Tür offen; nicht gespeichert)
 */
export type Rider = Guided & {
  packs: Record<string, unknown>;
  ride?: Ride;
  empty?: Ride; // fährt leer ihre Runde zu Ende, nachdem die Figur per Antippen ausstieg (#168 Aufgabe C5; nicht gespeichert)
  rideDue: number;
  nudged?: { id: RideId; at: number };
  docked?: Partial<Record<RideId, End>>;
  dozing?: readonly RideId[];
  snored?: { id: RideId; at: number };
  alighted?: { id: RideId; at: number };
  fetching?: { id: RideId; until: number }; // fährt leer herbei bis zu diesem Takt, so lange steigt niemand ein (Seilzug; nicht gespeichert)
  laps?: Partial<Record<RideId, number>>; // gewählte Runden je Rundfahrt (Zahlensteine; nicht gespeichert, ohne Wahl eine)
  stand?: Partial<Record<RideId, number>>; // an welchem Halt eine Schleife mit Halten steht (Fortschritt, `RideRoute.halts`; nicht gespeichert)
  work?: { from: number; to: number; laid?: true }; // ein Bote baut (`Work` in mitwachsen-herald.ts; Bau 2 wartet auf den Zug)
  late?: boolean; // Bettzeit (`State.late`, nur lesen): Die Eichelgondel fährt dann nur noch ihre Runde zu Ende (#147 Aufgabe 8)
  deck?: OnDeck; // oben auf der Ebene eines Fahrzeugs (`RideRoute.deck`, der Seilzug auf die Krone, #161 Aufgabe B3; nicht gespeichert)
  // Handgriffe oben auf der Ebene (die Äpfel auf der Krone, #161 Aufgabe B4, `Vehicle.tread`; leere Nester in `packs`): wie `State` (mitwachsen-chores.ts)
  basket?: boolean;
  shrooms?: boolean;
  apples?: boolean;
};

/**
 * Eine begehbare Ebene über den Feldern (#161 Aufgabe B3: die flache Krone des Riesenbaums, `RideRoute.deck`): ihre Höhe
 * (Blöcke, wie `Cell.h`) und die Felder, auf denen man oben gehen darf ("x,y"). Die Welt kennt je Feld nur eine Höhe,
 * darunter bleibt der Boden begehbar; oben ist eine eigene Ebene, die nur die Fahr-Engine kennt
 */
export type Deck = { z: number; cells: ReadonlySet<string> };

/**
 * Die Figur steht oben auf der Ebene eines Fahrzeugs (`Rider.deck`, `State.deck`): welches und in welcher Höhe (das Bild
 * zeichnet sie dort). Gesetzt beim Aussteigen oben, gelöscht, wenn sie oben wieder einsteigt und es losgeht; nie
 * gespeichert (nach dem Laden wacht sie ohnehin im Bett auf)
 */
export type OnDeck = { ride: RideId; z: number };

/**
 * Ereignisse, die ein Fahrzeug ausgibt: seine eigenen, dazu Warten der folgenden Tiere, Wechsel der Gegend, `bump`
 * (gegen den Laternenpfahl gelaufen, wie gegen jede Wand; oben auf einer Ebene an ihrem Rand), `step` (ein Schritt oben
 * auf einer Ebene, `RideRoute.deck`), `pick` (Äpfel oben auf der Krone gesammelt, `Vehicle.tread`), `home` (ein Tier zieht nach der Fahrt ein: der Maulwurf nach Bau 2), `sandort` (ein Ort der Wüste antwortet im Vorbeifahren: die singende Düne unter der Dattelbahn, `Vehicle.pass`) und, was ein Bote dabei tut (`herald`, `sink`: Tok beginnt Bau 2 am Prellbock; `HeraldEvent` in
 * mitwachsen-herald.ts, das diese Datei nicht importiert)
 */
export type RideEvents = {
  push(
    ...e: (
      | RideEvent
      | BorderEvent
      | { type: 'herald'; what: 'sink'; id: string; x: number; y: number }
      | { type: 'bump' }
      | { type: 'home'; id: string; species: SpeciesId }
      | { type: 'step'; climb: number }
      | { type: 'pick'; x: number; y: number; apple: true }
      | SandortEvent
      // ein Tier, das ein Paket selbst zeichnet, ist vom Fahrzeug aus getroffen (#235 W5: ein Schwimmer der Wasserwelt
      // vom Glasbodenboot, `Vehicle.pass`; wie `PackEvent` 'wesen')
      | { type: 'wesen'; x: number; y: number; who: string }
    )[]
  ): unknown;
};

/**
 * Haken der Fahrzeuge in `step` (aus der Fahr-Engine, `RideEngine`). `tick`: nach dem Takt der Tiere (fällig,
 * erscheinen, fahren). `move`: vor allem anderen; true, wenn der Zug damit erledigt ist (einsteigen, anstoßen, während
 * der Fahrt immer; ein Antippen eines Fahrzeugs immer, sobald es eine Strecke hat: gelaufen wird per Antippen nie;
 * ein angetippter Bote, `MoveCmd.who`, gehört nicht den Fahrzeugen).
 * `blocks`: Darf das Tier `a` nicht auf (x, y) gehen (Halte, Fahrzeug, Laternenpfahl, Strecke)?
 */
export type RideRules = {
  tick(s: Rider, world: World, events: RideEvents): void;
  move(s: Rider, world: World, cmd: MoveCmd, events: RideEvents): boolean;
  blocks(s: Rider, world: World, a: Rider['animals'][number], x: number, y: number): boolean;
};

/**
 * Strecke eines Fahrzeugs in einer Welt: `path` die Felder des Sitzes vom Halt in der Welt (`home`) bis zum Halt auf der
 * Lichtung (`out`), `stops` beide Sitze, `shed` feste Felder am Halt `home` (der Laternenpfahl des Schlittens), `seats` feste Warteplätze je Halt für
 * folgende Tiere, `on` alle Felder der Strecke. Ein Fahrzeug mit Wagen (der Zug) belegt am Halt mehrere Felder (`cars`,
 * jedes davon ist zum Einsteigen da, es gibt kein Zugtier), vor ihm müssen `ahead` Felder frei sein (sonst 2: dort geht
 * das Zugtier); `dark`: Felder im Tunnel (Tunnelportal, Einschnitt, Gang), davor kündigt es ihn an. `loop`: eine
 * Schleife (die Grubenbahn, `RideSpec.loop`): `path` beginnt und endet am Sitz desselben Halts, beide Enden sind dieser
 * eine Halt (`stops.home` gleich `stops.out`, `seats.home` gleich `seats.out`), gefahren wird immer vorwärts
 */
export type RideRoute = {
  path: readonly Point[];
  stops: { home: Point; out: Point };
  shed: readonly Point[];
  /** Feste Felder am Halt `out` wie `shed` (der Strohballen des Traktors am Portalstein des Waldes, #147 Aufgabe 7) */
  shedOut?: readonly Point[];
  seats: { home: readonly Point[]; out: readonly Point[] };
  on: ReadonlySet<string>;
  cars?: Record<End, readonly Point[]>;
  solo?: true; // ohne Zugtier: Am Halt belegt es nur seinen Sitz (der Rodelreifen)
  ahead?: number;
  dark?: ReadonlySet<string>;
  loop?: true;
  /**
   * Schleife mit Halten (#217 Aufgabe 7, die Dattelbahn der Wüste): weitere Halte auf der Runde außer dem ersten
   * (`stops.home`, Fortschritt 0), als Fortschritt auf `path` (ganz, aufsteigend, je mindestens `HALT_APART` Felder
   * auseinander, `loopOk`). Sie steht an dem Halt, an dem sie zuletzt hielt (`Rider.stand`), kommt leer zu dem, vor dem
   * die Figur steht, man steigt an jedem ein, sie hält an jedem anderen kurz (`HALT_HOLD`) und kommt am Halt des
   * Einsteigens wieder an; aussteigen an jedem Halt und per Antippen unterwegs. Nur mit `loop`; ohne (oder leer) eine
   * Schleife mit einem Halt wie bisher
   */
  halts?: readonly number[];
  /**
   * Fliegt (Glitzi): Höhe nur im Bild, die Figur steht in den Regeln auf dem Feld unter ihm; er hält nie vor Tieren auf
   * den Feldern darunter und sperrt seine Strecke nicht für umherlaufende Tiere
   */
  air?: true;
  /** Nur hin (Glitzis erster Flug vom Bett zur Bucht des Wolkentors): Es steht nur am Halt `home`, gefahren wird nach `out` */
  oneway?: true;
  /**
   * Sanft anfahren und ankommen (der Glutballon, #96 Aufgabe 19): über die ersten und letzten so vielen Felder kommt es
   * weich auf sein Tempo und sinkt wieder davon (`ramp` in src/lib/games/ramp.ts); die Fahrt dauert dadurch etwas
   * länger als `rideTicks`
   */
  ease?: number;
  /**
   * So viele Takte nach dem Einsteigen geht es los; fehlt es, `DEPART` (2 s). So lange steigt ein Pfeil weg auch wieder
   * aus. Die Dünenrutsche nach dem Review der Wüste (#217) schon nach 1 s: Eine Rutsche soll sich nach Rutschen anfühlen
   */
  depart?: number;
  /**
   * Bremst am Ziel und vor einem Halt unterwegs gleichmäßig wie mit fester Bremse (`arriveRamp` in ramp.ts, #210 J1),
   * statt wie `smoothstep` über den Weg (nah am Ziel kroch er über eine Sekunde): der Zug
   */
  even?: true;
  /**
   * Je Feld der Strecke die Stelle, die man sieht (der Glutballon, Aufgabe 19: die Länge längs seines Bogens, am Start
   * 0, nie abnehmend; der Bogen ist kürzer als die Treppe der Felder darunter): Die Dauer der Fahrt kommt dann aus der
   * sichtbaren Länge (`rideTicks`), und je Feld fährt es so viel schneller oder langsamer, dass es im Bild gleichmäßig
   * fliegt (`gait` in src/lib/games/ramp.ts). Fehlt: jedes Feld ein Feld
   */
  seen?: readonly number[];
  /**
   * Langsamere Stellen unterwegs (das Topfboot an seinen Höhepunkten, #125 Aufgabe 3): an jeder Stelle `at` (Fortschritt,
   * je Runde gleich) wird es über `width` Felder davor und danach weich langsamer und wieder schneller, ohne anzuhalten
   * (`dip` in src/lib/games/ramp.ts); die Fahrt dauert dadurch etwas länger als `rideTicks`. `low`: je Stelle so
   * langsam (Anteil des Tempos, sonst `SLOW`; ein sehr enger Bogen des Schlittens, #175 Aufgabe D4)
   */
  slow?: { at: readonly number[]; width: number; low?: readonly number[] };
  /**
   * `seen` und `slow` gelten in beiden Richtungen am selben Ort (der Traktor, #147 Aufgabe 7: langsam in jeder engen
   * Kurve, hin wie zurück): Heim zählt die Engine sie vom Halt `home` aus. Ohne liest die Heimfahrt sie wie die Hinfahrt
   * ab ihrem Start (so fahren Glutballon und Topfboot seit je)
   */
  both?: true;
  /**
   * Ein Spielgerät (`RideSpec.ferry`), dessen Halte weit auseinander liegen (der Schirmchenflug im Pilzwald, #352 F6):
   * Ruft die Figur es an den leeren Halt, schwebt es im Bild leer herbei wie eine Fahrt, und bis es dort ist, steigt
   * niemand ein (`Rider.fetching`, wie der Korb des Seilzugs mit `deck`). Ohne steht es im Bild gleich am neuen Halt
   */
  fetch?: true;
  /**
   * Der Halt `out` liegt oben auf einer begehbaren Ebene (`Deck`; der Seilzug auf die flache Krone des Riesenbaums, #161
   * Aufgabe B3): Beide Halte dürfen übereinander auf demselben Feld liegen (`path` darf ein Feld wiederholen, die Höhe
   * kennt nur das Bild). Am Halt `out` steigt die Figur auf die Ebene aus (`Rider.deck`, auf ein Feld aus `Vehicle.exit`,
   * das auf der Ebene liegt); oben geht sie nur über deren Felder (am Rand bleibt sie freundlich stehen, nichts fällt),
   * Tiere und Dinge darunter stören nicht; oben steigt sie wieder ein, und mit der Abfahrt ist sie nicht mehr oben. Ein
   * Spielgerät (`RideSpec.ferry`) kommt zur Ebene, auf der die Figur ist, sobald sie höchstens `TAP_REACH` Felder von
   * seinem Halt dort steht; ein Halt auf der anderen Ebene antwortet ihr nicht
   */
  deck?: Deck;
  /**
   * Der Halt `home` liegt oben auf der Ebene eines anderen Fahrzeugs (`ride`, dessen `RideRoute.deck` hier `deck` ist;
   * die Baumrutsche oben am Rand der Krone, die der Seilzug trägt, #168 Aufgabe C4). Nur für ein Fahrzeug nur bergab
   * (`RideSpec.slide`): Es steht oben, ein Pfeil von der Ebene auf seinen Sitz oder ein Antippen steigt ein (sonst gehört
   * jeder Schritt oben dem Fahrzeug der Ebene); in den ersten 2 s steigt ein Pfeil zurück auf die Ebene wieder aus, mit
   * der Abfahrt ist die Figur nicht mehr oben. Unten steigt niemand ein: Antippen und Hineinlaufen stupsen nur an
   * (`nudge`), und sein Halt lockt nur von oben (`haltSight`)
   */
  atop?: { ride: RideId; deck: Deck };
  /**
   * Dreht am Ort (Fahrart „drehen am Ort“, #298 PZ9: das Pilzkarussell im Tanzkreis, mitwachsen-ride-spin.ts): Nur mit
   * `loop`. `path` läuft auf einem kleinen Kreis mit Halbmesser `r` um das Feld `at` (die Mitte, der Stiel) und zurück
   * zum Halt; für die Fahr-Engine eine Rundfahrt wie jede andere (Tempo, Aussteigen per Antippen, Tiere), das Bild dreht
   * das ganze Fahrzeug um `at`, so weit, wie der Sitz auf dem Kreis gekommen ist
   */
  spin?: { at: Point; r: number };
};

/** Die Fahrzeuge der Pakete `packs`: je Paket seines (`rules.vehicle`) und seine weiteren (`rules.more`) */
export const vehiclesOf = (packs: readonly { rules?: { vehicle?: Vehicle; more?: readonly Vehicle[] } }[]): Vehicle[] =>
  packs.flatMap((p) => [...(p.rules?.vehicle ? [p.rules.vehicle] : []), ...(p.rules?.more ?? [])]);

/**
 * Ist die Welt hinter dem Tor `gate` mit ihrem Fahrzeug verbunden (`Vehicle.links` eines Fahrzeugs der geladenen Pakete
 * `packs`)? Fehlt sein Paket, nicht: Dann bleiben ihre Portale (#187 E2)
 */
export const linkedBy =
  (
    packs: readonly { rules?: { vehicle?: Vehicle; more?: readonly Vehicle[] } }[],
    s: Pick<Rider, 'packs' | 'openGates'>,
  ) =>
  (gate: GateId): boolean =>
    vehiclesOf(packs).some((v) => v.spec.gate === gate && !!v.links?.(s));

/** So viele Runden fährt eine Rundfahrt höchstens am Stück (Zahlensteine 1 bis 3; bis #76 waren es 4) */
export const MAX_LAPS = 3;

/**
 * Gewählte Runden in 1 bis `MAX_LAPS` (ganz; ohne Wahl, kaputt oder unter 1: eine). Eine Wahl von 4 aus der Zeit vor
 * #76 wird 3 (die Wahl wird nicht gespeichert, so kommt sie nur aus einem laufenden Spiel)
 */
export const lapsIn = (n: number | undefined): number => Math.min(MAX_LAPS, Math.max(1, Math.floor(n ?? 1) || 1));

/** Wer auf der Festfahrt außer den Tieren noch winkt (Eis-Welt: Schneemänner) */
export type Fan = { who: string; x: number; y: number };

/**
 * Was ein Paket über sein Fahrzeug sagt (`WorldRules.vehicle`): seinen Eintrag in `RIDES`, seine Strecke in einer Welt
 * (`route`; undefined: dort keins; sie darf vom Spielstand abhängen, der Zug fährt bei Ausbau 1 nur bis zum Prellbock),
 * ob es jetzt erscheinen soll (`ready`; ohne: es erscheint nie von selbst, der Zug kommt mit Bau 1), wer auf der
 * Festfahrt winkt (`fans`) und was nach dem Aussteigen geschieht (`landed`: Tok hüpft aus dem Zug an seinen Platz, die erste Fahrt ist gemacht).
 * `needs`: Gegenden, deren Welt (aus ihrem Paket) es zum Fahren braucht, außer der eigenen (Zug: die Grotte, seine
 * Ziel-Gegend); sie werden vor seinem Halt vorgeladen (`RIDE_PRELOAD`, mitwachsen-preload.ts). `reaches`: Fährt es beim
 * jetzigen Stand schon dorthin (Zug: erst ab Ausbau 2; ohne: immer)? Nur dann schläft es, solange eine fehlt.
 * `depart`: beim Abfahren (nach den 2 s, in denen ein Pfeil wieder aussteigt); true: Diese Fahrt hält unterwegs einmal
 * (`Ride.stopover`, der Zug: Bau 2 beginnt, Ausbau 2 sofort gespeichert); ändert es den Spielstand, rechnet die Engine
 * die Strecke neu und speichert gleich. `hold`: solange der Halt unterwegs aussteht, bis wohin es höchstens fahren darf
 * (Fortschritt der Fahrt; undefined: weiter, der Halt ist gemacht). `feast`: Ist diese Fahrt auf die Lichtung (`to`
 * `'out'`) seine Festfahrt (danach Stufe `fest`, Wimpel)? Ohne: die erste Heimfahrt bei `bereit`, wenn es erst danach
 * auf der Lichtung hält (`spec.out` `'fest'`, der Schlitten); der Zug: die erste Heimfahrt nach voller Höhlen-Leiste
 * (die Laternenfahrt, Zierde, nie Bedingung). `exit`: Felder, auf die die Figur am Ziel `end` am liebsten aussteigt, die
 * besten zuerst (Zug: der Bahnsteig an der Tür, nie unter dem Dach); die Engine nimmt das erste freie, das sie auch sonst
 * nähme (nie Strecke, Halt, Plattform, Torplatte, höchstens eine Stufe), sonst wie ohne Haken das nächste freie.
 * `onward`: beim Einsteigen am Halt `at`; liefert es etwas, fährt diese Fahrt nicht zum Halt gegenüber, sondern weiter
 * nach `to`, ab dem Fortschritt `pos` dieser Strecke (der Zug: nach dem Hau-ruck aus der Bucht direkt in die Höhle, ab
 * dem Prellbock); die Engine merkt den echten Start (`Ride.from`) und rechnet das Tempo aus der Restlänge
 */
export type Vehicle = {
  spec: RideSpec;
  needs?: readonly RegionId[];
  reaches?(s: Pick<Rider, 'packs'>): boolean;
  route(world: World, s: Pick<Rider, 'packs' | 'openGates'> & { animals?: Rider['animals'] }): RideRoute | undefined;
  ready?(s: Rider, world: World): boolean;
  fans?(s: Rider, world: World): Fan[];
  landed?(s: Rider, world: World, end: End, events: RideEvents): void;
  depart?(s: Rider, world: World, to: End, events: RideEvents): boolean;
  hold?(s: Rider, world: World, events: RideEvents): number | undefined;
  feast?(s: Rider, world: World): boolean;
  exit?(s: Rider, world: World, end: End): readonly Point[];
  /**
   * Schleife mit Halten (#217 Aufgabe 8): Felder, auf die die Figur am weiteren Halt `at` (Fortschritt, aus
   * `RideRoute.halts`) am liebsten aussteigt, die besten zuerst (die Dattelbahn: auf die Bohle mit dem Schild); die
   * Engine nimmt das erste freie wie bei `exit`. Ohne: das nächste freie Feld
   */
  exitAt?(s: Rider, world: World, at: number): readonly Point[];
  onward?(s: Rider, world: World, at: End): { to: End; pos: number } | undefined;
  /**
   * Bei jedem Takt unterwegs, nachdem es weitergefahren ist (das Topfboot, #125 Aufgabe 3: fährt es an der Insel vorbei,
   * gilt der Lavawal dort als getroffen); `from` der Fortschritt vor dem Takt (in derselben Runde: `from` ≤ `ride.pos`)
   */
  pass?(s: Rider, world: World, from: number, events: RideEvents): void;
  /** Rundfahrt (`RideRoute.loop`): so viele Runden fährt sie beim nächsten Einsteigen (1 bis `MAX_LAPS`; ohne: eine) */
  laps?(s: Rider, world: World): number;
  /**
   * Verbindet es seine Welt fest mit der Lichtung (#187 Aufgabe E2): Es pendelt jetzt zwischen dem Halt an ihrem Bett und
   * dem auf der Lichtung, in beide Richtungen, ohne dass etwas fehlt (Schlitten nach der ersten Heimfahrt, Zug ab Ausbau
   * 2, Glitzi als Begleiter, Glutballon und Traktor bei offenem Tor nach der Fahrt der Öffnung). Dann braucht es die
   * Portale seiner Welt nicht mehr: Sie werden abgebaut, wenn die Figur nah kommt (mitwachsen-abbau.ts). Ohne: nie
   */
  links?(s: Pick<Rider, 'packs' | 'openGates'>): boolean;
  /**
   * Schläft es gerade am Halt (der Glutballon des Ereignisses, wenn Pünktchen seit dem Abend schläft, #96 Aufgabe 14)?
   * Dann wie ein Fahrzeug, dem ein Paket fehlt (`Rider.dozing`): Es schnarcht beim Anstoßen, niemand steigt ein
   */
  asleep?(s: Pick<Rider, 'packs' | 'openGates'>): boolean;
  /**
   * Oben auf seiner Ebene (`RideRoute.deck`) ist die Figur gerade auf das Feld (x, y) gegangen (die Äpfel auf der Krone
   * des Riesenbaums, #161 Aufgabe B4: liegen dort welche, kommen sie in den Korb). true: Es geschah ein Handgriff, sein
   * Ereignis klingt statt des Schritts
   */
  tread?(s: Rider, world: World, x: number, y: number, events: RideEvents): boolean;
  /**
   * Zu Fuß am Boden (nicht oben auf einer Ebene, nicht angetippt): Die Figur geht von ihrem Feld auf (x, y) zu (die
   * Baumrutsche, #168 Aufgabe C4: gegen ihre Rinne stupst sie an, auf ihrem Laubkissen fliegen Blätter). true: Das
   * Fahrzeug hat geantwortet, die Figur bleibt stehen; false: weiter wie immer (ein Ereignis darf es trotzdem ausgeben)
   */
  foot?(s: Rider, world: World, x: number, y: number, events: RideEvents): boolean;
  /**
   * Aussteigen per Antippen (#168 Aufgabe C5, nur Rundfahrten): Darf es am Feld `i` seiner Runde halten, damit die Figur
   * aussteigt? Die Engine prüft das Allgemeine (ein freies, begehbares Feld daneben, von dem man zu Fuß zum Halt
   * zurückkommt); das Fahrzeug sagt, wo es nicht landen kann (die Eichelgondel nicht zwischen Bäumen und nicht unter der
   * Krone des Riesenbaums). Ohne: überall
   */
  offAt?(s: Rider, world: World, i: number): boolean;
  /**
   * Aussteigen per Antippen, nur im Flug (`RideRoute.air`): So weit (Felder, Schachbrett) neben ihrer Runde darf die
   * Figur aussteigen; das Fahrzeug schwebt im Bild dorthin und danach zurück auf die Runde (die Glitzerblase fliegt
   * über dem Himmel, 3 bis 9 Felder von den Wolken: 5). Ohne: 1, das Feld darunter oder ein Nachbarfeld
   */
  offReach?: number;
};

/** Die Fahr-Engine (Paket der Fahrzeuge, `WorldRules.ride`): macht aus den Fahrzeugen der geladenen Pakete ihre Regeln */
export type RideEngine = (vehicles: readonly Vehicle[]) => RideRules;
