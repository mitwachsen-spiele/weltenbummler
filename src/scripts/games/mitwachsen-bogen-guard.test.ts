// Guard „Alle Fahrzeuge so natürlich wie der Traktor“ (#175 Aufgabe D1, Entscheidung des Vaters vom 13.12.2026): Jedes
// Fahrzeug, Flugzeug und Reittier, mit dem die Figur reist (jede `RideId` aus data/games/mitwachsen-rides.ts und jede
// weitere Fahrt oder jeder Flug, `JOURNEYS`), fährt auf dem gemeinsamen Bogen-Modul (src/lib/games/bend.ts: Die Strecke
// ist dort mit ihrem Bogen aus `roundPath` eingetragen, `bendFor`) und fährt natürlich: Bild für Bild abgetastet, wie
// die Fahr-Engine fährt (`speedOf`, `stepAt`, sanft an und ab, langsam in Kurven), kein Knick (kein 90°-Haken), der
// Bogen nirgends enger als `MIN_RADIUS`, je Bild höchstens `MAX_TURN` Drehung und kein Sprung; hat es eine sichtbare
// Spur (Seil, Gleis, Rinne), liegt sie auf dem gefahrenen Bogen (`TRACKS`). Seit D7 ohne Ausnahmen: Jede Fahrt muss
// den Nachweis bringen, eine neue `RideId` (sie kommt aus `RIDES` von selbst dazu) oder Fahrt ohne ihn lässt den Guard
// scheitern (geprüft mit einer erfundenen `RideId`), ebenso jede Datei, die eine Strecke baut, ohne sie einzutragen.
// Runde Spuren (#188 F3, Wunsch des Vaters vom 14.12.2026): Jede sichtbare Spur (`TRACKED`) hält ihren Mindesthalbmesser
// (`ROUND`, begründet `ROUND_NARROW`; die Liste der noch nicht runden Spuren aus #197 gibt es seit #197 H3 nicht mehr,
// keine Spur liegt unter `ROUND_NARROW`), und ihre gezeichneten
// Feinteile (`PARTS`) liegen in Bögen nicht im Raster; jede Quelldatei unter src/scripts/games, src/data/games und
// src/lib/games, die Feinteile baut oder auf einem Bogen zeichnet, nennt ihre Spur (`TRACK_FILES`) und setzt nichts ins
// Raster. Geprüft mit erfundenen Spuren (eng, im Raster, ohne Feinteile) und erfundenen Quellen.
// Ganze Welten mit allen Paketen: Stichprobe und Regressions-Seeds, im tiefen Lauf Seeds 1–20; dazu der Traktor in den
// Welten aus `TRAKTOR_SEEDS` (seine Ausweichwege aus #199 I1).
// Im Bild (#210 J1, Beobachtung des Vaters vom 19.12.2026: der Zug fuhr Stück für Stück in Bahnhof Fledermaus, obwohl
// die Einfahrt hier grün war): Jede Fahrt fährt zusätzlich mit der echten Fahr-Engine, mit und ohne Tier auf der Strecke,
// und wird gelesen, wie die Spielseite sie zeichnet (glatte Uhr, `ridePos`, 60 Bilder je s, späte Takte): kein Halt vor
// einem Tier, das beiseite kann, kein Stillstand mitten in der Fahrt, kein Ruck im Tempo, die Einfahrt kurz (`PICTURE_SEEDS`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Fahren auf dem Bogen“)

import { appendFileSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  ROUND,
  ROUND_NARROW,
  SPAN,
  arcOfBend,
  bendFor,
  heightOfBend,
  liftBend,
  motionOf,
  rememberBend,
  tightest,
  turnAt,
  type Bend,
  type Motion,
} from '../../lib/games/bend';
import { arcAt, roundPath, type Curve } from '../../lib/games/curve';
import { REGION_IDS } from '../../data/games/mitwachsen';
import { RIDES, type RideId } from '../../data/games/mitwachsen-rides';
import { speedOf, stepAt } from './worlds/fahrt/mitwachsen-ride-pace';
import { holdRamp } from '../../lib/games/hold-ramp';
import { glide, glideFrac, ridePos, type Glide } from '../../lib/games/glide-clock';
import { brakeOf, cellOf, offEase } from './mitwachsen-ride-kit';
import { rideRules } from './worlds/fahrt/mitwachsen-ride';
import type { Ride, RideEvent } from './mitwachsen-pack-types';
import { vehiclesOf, type End, type RideRoute, type Vehicle } from './mitwachsen-rider';
import { initialState, type Animal, type State } from './mitwachsen-state';
import type { World } from './mitwachsen-world';
import { railed, type Box } from './mitwachsen-view';
import {
  BAHN_PACK,
  BUILT,
  DUG,
  GRUBE_PACK,
  LAVA_PACK,
  PACKS,
  SAND_PACK,
  TRAKTOR_SEEDS,
  WALD_PACK,
  WOLKEN_PACK,
  seedRange,
  seedsFor,
  worldOf,
} from './test-worlds';
import { holdOf, torRoute as traktorTor, BEDS as TRAKTOR_BEDS } from './worlds/wald/mitwachsen-traktor-tor';
import { traktorRoute } from './worlds/wald/mitwachsen-traktor';
import { seglerRoute } from './worlds/sand/mitwachsen-segler';
import { BEDS as SEGLER_BEDS, holdOf as seglerHold, seglerTor } from './worlds/sand/mitwachsen-segler-tor';
import { feastRoute as ballonFeast, torRoute as ballonTor } from './worlds/lava/mitwachsen-ballon';
import { BEDS as BALLON_BEDS } from './worlds/lava/mitwachsen-puenktchen';
import { buddyRoute, feastRoute as dracheFeast, flightRoute, footRoute } from './worlds/wolken/mitwachsen-flight';
import { ropeAt, ropeBoxes } from './worlds/wald/mitwachsen-gondel-seil-look';
import type { Sheet } from '../../lib/games/band-fine';
import { heightOn } from '../../lib/games/ribbon';
import { RUNNERS, spurOf } from './worlds/eis/mitwachsen-sled-look';
import { pisteOf } from './worlds/eis/mitwachsen-cat-look';
import { rinneOf } from './worlds/eis/mitwachsen-tube-look';
import type { Route } from './worlds/eis/mitwachsen-sled-route';
import { shaftOf } from './worlds/wald/mitwachsen-seilzug';
import { obsidianRinne } from './worlds/lava/mitwachsen-lava-spielorte-look';
import { slideRinne } from './worlds/wolken/mitwachsen-spielorte-look';
import { rutscheBoxes } from './worlds/wald/mitwachsen-rutsche-look';
import { duenenBoxes } from './worlds/sand/mitwachsen-sand-rutsche-look';
import { BAHN_GAUGE, trackOf as bahnTrack } from './worlds/sand/mitwachsen-dattelbahn-look';
import { BAHN_TRACK } from '../../data/games/worlds/sand/mitwachsen-dattelbahn-model';
import { tryLive } from '../../data/games/mitwachsen-live';
import { HALT_EASE, SEAT as FUNKEL_SEAT } from './worlds/grube/mitwachsen-funkel';
import { PLAN_LAY } from './worlds/hoehle/mitwachsen-lane';
import { GROTTE } from '../../data/games/worlds/hoehle/mitwachsen-grotte';
import { MAX_ARRIVE, MAX_JERK, MAX_JUMP, MAX_TURN } from './test-bogen';

/**
 * Alle Welt-Pakete, wie im Spiel; Gleis gebaut und Gang gegraben, damit jedes Fahrzeug eine Strecke hat. Dazu die
 * Wüstenwelt (#217, hinter `SAND_LIVE`): Ihr Schalter ist in diesem Test an, damit die Dünenrutsche (Aufgabe 6) eine
 * Strecke hat; die anderen Welten liegen damit wie ohne sie (mitwachsen-sand-live.test.ts)
 */
const ALL = [...PACKS, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK];
beforeAll(() => tryLive('sand'));
afterAll(() => tryLive('sand', false));
const SAVED = { ...DUG, ...BUILT };
const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand'];
const SEEDS = seedsFor(seedRange(1, 20), [1, 7, 42]);
const worldFor = (seed: number) => worldOf(seed, ALL, SAVED);

/** So eng (Halbmesser, Felder) darf ein Bogen höchstens werden: der engste Bogen des Traktors (`LAST_BEND` 0,35) mit Rand */
const MIN_RADIUS = 0.3;
/**
 * Weg in die Höhe (`Bend.lift`, der Seilzug): So weit (Blöcke) steigt oder sinkt es von einem Bild zum nächsten
 * höchstens, nicht schneller als Zug und Schlitten je Bild fahren (`FRAME_STEP` 0,4; gemessen 0,256), und so viel davon
 * im ersten und letzten Bild höchstens: sanft anziehen und absetzen (gemessen 0,15 und 0,12)
 */
const MAX_CLIMB = 0.4;
const EASED = 1 / 3;
/** Bilder je Takt (100 ms): 50 ms je Bild wie `TURN` im Bogen-Modul */
const FRAMES = 2;
/**
 * Ganze Einfahrt (`Motion.settle`, Kurven mitgezählt, vom Bremsen bis zum Stillstand; Bilder zu 50 ms): höchstens
 * `MAX_ARRIVE` wie die Einfahrt, außer wo enge Bögen direkt vor dem Halt verlangen, dass es länger langsam fährt (`TURN`);
 * dort je Fahrt das Gemessene über Seeds 1–20 und die Regressions-Seeds + 10 %: Schlitten heim über mehrere enge Bögen
 * zum Schneebett (122), Schneeraupe (90), Traktor, Fahrt der Öffnung durch den engen Gang im Stamm auf die
 * Baumscheibe (158, am Halt unterwegs; am Waldbett 34), Glutballon, Fahrt der Öffnung (60) und Festfahrt mit der
 * Spirale auf den Halt (144), Aussteigen aus der Schneeraupe hinter einer Kurve (seit #188 F1 96 in Seed 6, wo ihr
 * Bogen mit 1,31 Feldern noch am engsten ist; vorher 80 in Seed 14). Der Zug kommt mit der engen Kurve vor dem Bahnsteig
 * auf höchstens 20 (#187 E1). Der Sandsegler hält auf der Fahrt der Öffnung vor dem Sandtor (#217 Aufgabe 9) auf seiner
 * Spur neben der Torplatte: Wo Felsen oder Bäume vor dem Tor das gerade Stück davor kürzen, schwenkt er erst kurz davor
 * aus dem Weltpfad auf die Spur (gemessen höchstens 100 Bilder, Seed 19 vom Waldbett, ohne Kurve höchstens 42)
 */
const SETTLE: Readonly<Record<string, number>> = {
  schlitten: 135,
  raupe: 99,
  'traktor-tor': 174,
  'ballon-tor': 66,
  'ballon-fest': 159,
  'raupe-aussteigen': 106,
  'segler-tor': 110,
};
/**
 * Einfahrt an einem Halt unterwegs, an dem die Fahrt weitergeht (`Stop` ohne `off`: der Traktor auf der Baumscheibe):
 * gemessen höchstens 76 Bilder (Seed 16), + 10 %. Er kommt dort durch den engen Gang im Stamm, an dessen Bögen er
 * `SLOW` 0,4 fährt (`settleSlow` beginnt dort und wird nur langsamer), auch wo er sich je Bild weniger als `ARRIVE_TURN`
 * dreht; dann bremst er über sein `ease` auf die Baumscheibe. Vorher (Halt und enge Stelle malgenommen) bis 86
 */
const MAX_HOLD = 84;
/** So weit (Felder) darf die sichtbare Spur neben dem gefahrenen Bogen liegen (das Seil im Raster von einem Achtel) */
const TRACK_TOL = 0.13;

/** Fahrten mit sichtbarer Spur (Gleis, Rinne, Seil): Die Spur muss auf dem gefahrenen Bogen liegen (`TRACKS`) */
const TRACKED: ReadonlySet<string> = new Set([
  'schlitten',
  'raupe',
  'hoehle',
  'grube',
  'rodel',
  'rutsche',
  'obsidian',
  'baumrutsche',
  'duenenrutsche',
  'dattelbahn',
  'krone',
  'seilzug',
]);

/**
 * Die sichtbare Spur je Fahrt: Abstand (Felder) von der Spur zum gefahrenen Bogen bei Fortschritt `p` (größter Wert
 * zählt). Schlitten: die Kufen der Schneespur (`spurOf`) im Abstand `RUNNER` neben dem Bogen; Schneeraupe: die Piste
 * (`pisteOf`) unter dem Bogen, nur was gezeichnet wird (`railed`); Rodelreifen: die Rinne (`rinneOf`) unter dem Bogen. Höhlenbahn und Grubenbahn: die Punkte der Mittellinie des Gleises (`Rail.spots`, `Lane.spots`, daraus zeichnet es Schienen und Schwellen); Eichelgondel: das Seil über der Runde (`ropeAt`, Mitte eines Felds bei x + 0,5); Seilzug: das Seil hängt
 * senkrecht über dem Loch, der Bogen ist ein stiller Punkt dort
 */
const TRACKS: Readonly<Record<string, (w: World, b: Bend, p: number, r: RideRoute) => number>> = {
  // Höhlenbahn (D2): Schienen und Schwellen zeichnet das Paket aus den Punkten der Mittellinie je Feld (`Rail.spots`,
  // je ein Achtel Feld); der nächste davon auf dem Feld unter dem Zug und den Nachbarn
  hoehle: (w, b, p, r) => {
    const at = b.curve.at(arcAt(b.arcs, p));
    const i = Math.round(p);
    let best = Infinity;
    for (const q of r.path.slice(Math.max(0, i - 2), i + 3))
      for (const [x, y] of w.cell(...q).rail?.spots ?? []) best = Math.min(best, Math.hypot(x - at.x, y - at.y));
    return best;
  },
  // Grubenbahn (D3): Schienen und Schwellen zeichnet das Paket aus den Punkten der Mittellinie je Feld (`Lane.spots`, je
  // ein Achtel Feld); der nächste davon auf dem Feld unter dem Sitz und den Nachbarn, über das Ende der Runde hinweg
  grube: (w, b, p, r) => {
    const at = b.curve.at(arcAt(b.arcs, p));
    const n = r.path.length - 1;
    const i = Math.round(p);
    let best = Infinity;
    for (let k = i - 2; k <= i + 2; k++)
      for (const [x, y] of w.cell(...r.path[((k % n) + n) % n]!).lane?.spots ?? [])
        best = Math.min(best, Math.hypot(x - at.x, y - at.y));
    return best;
  },
  // Schlitten (D4): die Kufenspur (`spurOf`, je Feld der Strecke die glatten Bänder der beiden Kufen); wie weit die nächste Kufe
  // vom Abstand `RUNNER` neben dem Bogen abweicht, über die Felder unter dem Schlitten und die Nachbarn
  schlitten: (w, b, p, r) => {
    const at = b.curve.at(arcAt(b.arcs, p));
    const i = Math.round(p);
    const spur = spurOf(r as Route, w);
    let best = Infinity;
    for (let k = Math.max(0, i - 2); k <= Math.min(r.path.length - 1, i + 2); k++)
      for (const [x, y] of sheetMids(r.path[k]!, spur[k] ?? []))
        best = Math.min(best, Math.abs(Math.hypot(x - at.x, y - at.y) - RUNNER));
    return best;
  },
  // Schneeraupe (D4): die Piste (`pisteOf`, glatte Bänder je Feld der Runde, auch über den Rand); der nächste Punkt ihrer
  // Mittellinie zum Bogen unter der Raupe, nur was die Ansichten zeichnen (#188 F1: Felder mit `railed`)
  raupe: (w, b, p) => nearestBox(pisteOf(w), b, p, w),
  // Rodelreifen (D4): die Rinne (`rinneOf`, Quader je Feld der Bahn); der nächste Punkt eines Bands zum Bogen
  rodel: (w, b, p) => nearestBox(rinneOf(w), b, p, w),
  // Obsidianrutsche (D5): die Rinne (`obsidianRinne`, Quader je Feld der Bahn); der nächste Punkt eines Bands zum Bogen
  obsidian: (w, b, p) => nearestBox(obsidianRinne(w), b, p), // als Zierde der Bahn gezeichnet, nicht als Gleis
  // Regenbogenrutsche (D5): die Rinne (`slideRinne`, Quader je Feld der Bahn); der nächste Punkt eines Bands zum Bogen
  rutsche: (w, b, p) => nearestBox(slideRinne(w), b, p, w),
  // Baumrutsche (D5): Startbrett, Rinne und Laubkissen je Feld der Bahn (`rutscheBoxes`, die Rinne in der Höhe längs des
  // Bogens); der nächste Punkt eines Bands zum Bogen, waagrecht gemessen
  baumrutsche: (w, b, p, r) => {
    const boxes = new Map(r.path.map(([x, y]) => [`${x},${y}`, rutscheBoxes(w, w.cell(x, y), x, y) ?? []]));
    return nearestBox(boxes, b, p);
  },
  // Dünenrutsche (#217 Aufgabe 6): Startplatz, Sandrinne und Sandkissen je Feld der Bahn (`duenenBoxes`, die Rinne in
  // der Höhe längs des Bogens); der nächste Punkt eines Bands zum Bogen, waagrecht gemessen
  duenenrutsche: (w, b, p, r) => {
    const boxes = new Map(r.path.map(([x, y]) => [`${x},${y}`, duenenBoxes(w, w.cell(x, y), x, y) ?? []]));
    return nearestBox(boxes, b, p);
  },
  // Dattelbahn (#217 Aufgabe 8): das Bohlengleis (`trackOf`, Bohlen quer und Leisten längs als glatte Stücke je Feld der
  // Runde); wie weit die nächste Leiste vom Abstand `BAHN_GAUGE.gauge` neben dem Bogen abweicht, über die Felder unter
  // der Bahn und die Nachbarn (wie die Kufen des Schlittens)
  dattelbahn: (w, b, p) => {
    const at = b.curve.at(arcAt(b.arcs, p));
    const track = bahnTrack(w);
    let best = Infinity;
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const rails = (track.get(`${Math.round(at.x) + dx},${Math.round(at.y) + dy}`) ?? []).filter(
          (q) => q[6] === BAHN_TRACK.rail[0],
        );
        for (const [x, y] of boxCentres(rails))
          best = Math.min(best, Math.abs(Math.hypot(x - at.x, y - at.y) - BAHN_GAUGE.gauge));
      }
    return best;
  },
  krone: (w, b, p) => {
    const rope = ropeAt(w, p)!;
    const at = b.curve.at(arcAt(b.arcs, p));
    return Math.hypot(rope.x - 0.5 - at.x, rope.y - 0.5 - at.y);
  },
  seilzug: (w, b) => {
    const s = shaftOf(w)!;
    const at = b.curve.at(0);
    return Math.hypot(s.at[0] - at.x, s.at[1] - at.y) + (b.lift && b.lift > 0 ? 0 : 1);
  },
};

// ── Runde Spuren (#188 F3, Wunsch des Vaters vom 14.12.2026) ─────────────────────────────────────────────────────────

/**
 * Ein gezeichnetes Feinteil einer Spur: seine Ecken in Feldern des Bogens (Mitte eines Felds bei ganzen Zahlen). Ein
 * glattes Stück (`Sheet`, `Box` mit Band) bringt alle Ecken seiner Paare, ein Quader ohne Band seine vier Ecken
 */
type Piece = readonly (readonly [number, number])[];

/** Die Ecken eines glatten Stücks `pts` (Paare links, rechts je x, y, z) relativ zu (x0, y0) */
const sheetPiece = (x0: number, y0: number, pts: readonly number[]): Piece =>
  Array.from({ length: Math.floor(pts.length / 3) }, (_, i) => [x0 + pts[i * 3]!, y0 + pts[i * 3 + 1]!] as const);

/** Die Ecken eines Quaders, wie gezeichnet (Ecke eines Felds bei ganzen Zahlen): mit Band dessen Ecken, sonst vier */
function boxPiece([bx, by, , bw, bd, , , , , , band]: Box): Piece {
  if (band) return sheetPiece(bx - 0.5, by - 0.5, band.pts);
  const [x, y] = [bx - 0.5, by - 0.5];
  return [
    [x, y],
    [x + bw, y],
    [x, y + bd],
    [x + bw, y + bd],
  ];
}

/** Die glatten Stücke `sheets` je Feld der Strecke (`Sheet`: relativ zur linken oberen Ecke des Felds) */
const cellSheets = (path: readonly (readonly number[])[], sheetsAt: (k: number) => readonly Sheet[] | undefined) =>
  path.flatMap((q, k) => (sheetsAt(k) ?? []).map((s) => sheetPiece(q[0]! - 0.5, q[1]! - 0.5, s.pts)));

/** Alle Quader einer Karte je Feld als Feinteile */
const mapPieces = (boxes: ReadonlyMap<string, readonly Box[]>): Piece[] => [...boxes.values()].flat().map(boxPiece);

/**
 * Die gezeichneten Feinteile der sichtbaren Spur je Fahrt (`TRACKED`), wie 2D und 3D sie zeichnen: Schienen und Schwellen
 * (`Rail.fine`, `Lane.fine`), Kufenspur (`spurOf`), Piste (`pisteOf`), Rinnen (`rinneOf`, `obsidianRinne`, `slideRinne`,
 * `rutscheBoxes`), das Seil der Eichelgondel (`ropeBoxes`). Das Seil des Seilzugs hängt senkrecht über einem Punkt, ohne
 * Bogen in der Ebene: keine Feinteile auf einem Bogen
 */
const PARTS: Readonly<Record<string, (w: World, r: RideRoute) => Piece[]>> = {
  hoehle: (w, r) => cellSheets(r.path, (k) => w.cell(...(r.path[k] as [number, number])).rail?.fine),
  grube: (w, r) => cellSheets(r.path, (k) => w.cell(...(r.path[k] as [number, number])).lane?.fine),
  schlitten: (w, r) => {
    const spur = spurOf(r as Route, w);
    return cellSheets(r.path, (k) => spur[k]);
  },
  raupe: (w) => mapPieces(pisteOf(w)),
  rodel: (w) => mapPieces(rinneOf(w)),
  obsidian: (w) => mapPieces(obsidianRinne(w)),
  rutsche: (w) => mapPieces(slideRinne(w)),
  baumrutsche: (w, r) => r.path.flatMap(([x, y]) => (rutscheBoxes(w, w.cell(x, y), x, y) ?? []).map(boxPiece)),
  duenenrutsche: (w, r) => r.path.flatMap(([x, y]) => (duenenBoxes(w, w.cell(x, y), x, y) ?? []).map(boxPiece)),
  dattelbahn: (w) => mapPieces(bahnTrack(w)),
  krone: (w) => ropeBoxes(w).map(boxPiece),
  seilzug: () => [],
};

/**
 * Mindesthalbmesser (Felder, `tightest` über den gefahrenen Bogen, auf dem die Spur liegt: `TRACKS`) je sichtbarer Spur:
 * `ROUND`. In engen Gängen begründet `ROUND_NARROW` (`NARROW`), nie weniger: Bis #197 H3 standen Spuren, die noch nicht
 * rund waren, mit dem Gemessenen in einer eigenen Liste; seit alle vier aus #197 rund sind, gibt es sie nicht mehr. Eine
 * neue Spur kommt nie in diese Liste: Sie ist rund, oder der Guard scheitert
 */
const NARROW: Readonly<Record<string, string>> = {
  // Seed 1 und 34: 2,88 an der Hangkante, wo der Talboden höher liegt als der Auslauf (#188 F1)
  rodel: 'Hangkante am Auslauf des Rodelbergs',
  // #197 H1: Seed 1 2,75, über Seeds 1–300 ab 2,06 (Seed 253) und unter 3 in 18 von 300, alle auf der Lichtung gleich
  // hinter dem Eistor, wo der Weg zwischen Teich, Hügel und Felsring zum Halt am Portal abbiegt. In Kessel und Gang ab
  // `ROUND`: Das prüft je Abschnitt mitwachsen-sled-route.test.ts („die Schneespur ist rund“)
  schlitten: 'Weg zwischen Teich, Hügel und Felsring gleich hinter dem Eistor',
  // #197 H1: Seed 233 2,74 (Regressions-Seed), über Seeds 1–300 ab 2,18 (Seed 35) und unter 3 in 7 von 298 Tälern mit
  // Runde: neben dem Auslauf des Rodelbergs oder einem Hang, der nicht sinkt (35, 106, 225, 233), am Rand der Wiese am
  // Bett (152, 236), an einem Kristall (82). Dort liegt sie zwischen zwei Dingen, die bleiben; sonst ab `ROUND`, Median
  // 5,55 (mitwachsen-loop-round.test.ts)
  raupe: 'zwischen Rodelberg, Hang, Wiese am Bett oder Kristall und dem, was gegenüber bleibt',
  // #197 H2: Gelegt ist jede Ecke als Viertelkreis von 3 Feldern (mehr lassen die Geraden der Trasse zwischen Gang,
  // Wänden und Bahnsteig meist nicht zu); `tightest` misst ihn aus den Punkten der Mittellinie je Achtel Feld mit 2,79
  // bis 2,9, darum liegen fast alle Welten knapp unter `ROUND` (Median 2,86). Dazu in der Grotte Bögen von 2,5 Feldern,
  // wo zwei Ecken nur 5 Felder auseinander liegen: über Seeds 1–900 nur in 2 von 888 Welten mit Gleis (94: 2,42, 571:
  // 2,43). Damit es nicht unbemerkt Richtung 2 rutscht, verlangen die Seed-Tests mindestens 2,18 (2,42 − 10 %,
  // `MIN_RADIUS` in worlds/bahn/mitwachsen-line-seeds-1 bis -3, auch über `wideSeeds`)
  hoehle:
    'Viertelkreise von 3 Feldern (gemessen 2,79 bis 2,9), in der Grotte Bögen von 2,5, wo Ecken 5 auseinander liegen',
  // #197 H3: Die Stufen der gewellten Wand sind Schrägen, jede Ecke ein Bogen von meist 3 Feldern (`slantLine`, die Grotte
  // hält um den geplanten Bogen Platz und den Glitzergang dort breiter); `tightest` misst einen Viertelkreis von 3 Feldern
  // mit 2,79 bis 2,9, so liegen fast alle knapp unter `ROUND` (Median 2,85). Über Seeds 1–900 ab 2,37 (Seed 213), unter
  // 2,5 nur 4 von 900 (213, 313, 887, 892), wo die Kehre am schmalen Ende der Grotte schräg zur Wand liegt oder zwei Ecken
  // am Ende des Glitzergangs nah beieinander; vorher ab 0,78. Die Seed-Tests verlangen mindestens 2,13 (2,37 − 10 %,
  // mitwachsen-grube-round.test.ts)
  grube: 'Viertelkreise von 3 Feldern (gemessen 2,79 bis 2,9), Kehre am schmalen Ende der Grotte',
};
/**
 * Welche Quelldateien die Feinteile welcher Spur zeichnen (Pfad relativ zu src): Eine neue Datei unter `TRACK_DIRS`, die
 * Feinteile baut (`FINE_BUILDS`) oder auf einem Bogen Quader bzw. glatte Stücke zeichnet (`ON_BEND` und `DRAWS`, auch auf
 * die alte Art als einzelne Quader), muss hier ihre Spur nennen, und die Spur muss in `TRACKED` stehen (mit `TRACKS` und
 * `PARTS`): So prüft der Guard auch jede künftige Spur. Keine dieser Dateien setzt Feinteile ins Raster (`SNAPS`)
 */
const TRACK_FILES: Readonly<Record<string, readonly string[]>> = {
  'scripts/games/worlds/bahn/mitwachsen-line.ts': ['hoehle'],
  'scripts/games/worlds/bahn/mitwachsen-rail-bend.ts': ['hoehle'],
  'scripts/games/worlds/bahn/mitwachsen-rail-look.ts': ['hoehle'],
  'scripts/games/worlds/grube/mitwachsen-grube-bend.ts': ['grube'],
  'scripts/games/worlds/eis/mitwachsen-sled-look.ts': ['schlitten'],
  'scripts/games/worlds/eis/mitwachsen-cat-look.ts': ['raupe'],
  'scripts/games/worlds/eis/mitwachsen-tube-look.ts': ['rodel'],
  'scripts/games/worlds/lava/mitwachsen-lava-spielorte-look.ts': ['obsidian'],
  'scripts/games/worlds/wolken/mitwachsen-spielorte-look.ts': ['rutsche'],
  'scripts/games/worlds/wald/mitwachsen-rutsche-look.ts': ['baumrutsche'],
  'scripts/games/worlds/sand/mitwachsen-sand-rutsche-look.ts': ['duenenrutsche'],
  'scripts/games/worlds/sand/mitwachsen-dattelbahn-look.ts': ['dattelbahn'],
  'scripts/games/worlds/wald/mitwachsen-gondel-seil-look.ts': ['krone'],
};
/**
 * Dateien, die eine Strecke kennen und Quader zeichnen, aber keine Spur (begründet; Pfad relativ zu src): Fahrzeuge ohne
 * Spur und ihre Stationen. Sie bauen keine Feinteile (sonst gehören sie zu `TRACK_FILES`)
 */
const NO_TRACK: Readonly<Record<string, string>> = {
  'scripts/games/worlds/wald/mitwachsen-gondel-look.ts':
    'Gondel und Station; das Seil zeichnet mitwachsen-gondel-seil-look.ts',
  'scripts/games/worlds/wolken/mitwachsen-blase-look.ts': 'Glitzerblase fliegt ohne Spur, Ring und Zahlensteine',
  'scripts/games/worlds/lava/mitwachsen-topf-look.ts': 'Topfboot schwimmt ohne Spur, Steg, Zahlensteine und Insel',
};
/** Wo der Guard nach Quellen sucht, die Spuren zeichnen (relativ zu src) */
const TRACK_DIRS = ['scripts/games', 'data/games', 'lib/games'];
/** Die Bausteine der Feinteile selbst (relativ zu src): Sie zeichnen keine Spur, die Spuren rufen sie */
const BUILDERS = new Set([
  'scripts/games/mitwachsen-sheet.ts',
  'lib/games/band-fine.ts',
  'lib/games/rail-fine.ts',
  'lib/games/ribbon.ts',
]);
/** Baut die Quelle Feinteile einer Spur? */
const FINE_BUILDS = /\b(stripSheets|rectSheets|bandSheets|railSheets|sheetBox)\(/;
/** Kennt die Quelle einen Bogen oder eine Strecke? */
const ON_BEND = /\b(rememberBend|bendFor|RideRoute)\b/;
/** Gibt die Quelle Quader oder glatte Stücke zum Zeichnen zurück (Funktion oder Karte je Feld)? */
const DRAWS = /\)(: | => )(readonly )?(Box|Sheet)\[\]|Map<string, (readonly )?(Box|Sheet)\[\]>/;
/** Setzt die Quelle etwas ins Raster eines Achtels oder Sechzehntels (wie `railTexels`, `bandTexels` bis #188 F2)? */
const SNAPS = /Math\.(round|floor|ceil|trunc)\([^;]*?\*\s*(8|16)\s*\)\s*\/\s*(8|16)\b|\b(railTexels|bandTexels)\b/;
/** Die Quelle ohne Kommentare (ein Kommentar darf `railTexels` nennen) */
const codeOf = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

/**
 * Was an den Quellen `files` (Pfad relativ zu src → Text) für runde Spuren nicht stimmt (leer: alles gut): Jede, die
 * Feinteile baut oder auf einem Bogen zeichnet, steht in `tracks` (sonst begründet in `NO_TRACK`, dann ohne Feinteile),
 * keine Datei in `tracks` setzt ins Raster, und keine Eintragung ist veraltet
 */
function sourceProblems(files: ReadonlyMap<string, string>, tracks = TRACK_FILES): string[] {
  const out: string[] = [];
  for (const [f, src] of files) {
    if (BUILDERS.has(f)) continue;
    const code = codeOf(src);
    const fine = FINE_BUILDS.test(code);
    const drawn = fine || (ON_BEND.test(code) && DRAWS.test(code));
    if (drawn && !tracks[f] && !NO_TRACK[f]) out.push(`${f}: zeichnet auf einem Bogen, ohne Spur in TRACK_FILES`);
    if (tracks[f] && !drawn) out.push(`${f}: steht in TRACK_FILES, zeichnet aber keine Spur`);
    if (tracks[f] && SNAPS.test(code)) out.push(`${f}: setzt Feinteile ins Raster`);
    if (NO_TRACK[f] && fine) out.push(`${f}: baut Feinteile, steht aber in NO_TRACK`);
    if (NO_TRACK[f] && !drawn) out.push(`${f}: steht in NO_TRACK, zeichnet aber nichts auf einem Bogen`);
  }
  for (const f of [...Object.keys(tracks), ...Object.keys(NO_TRACK)]) if (!files.has(f)) out.push(`${f}: fehlt`);
  return out;
}

/**
 * Engster Halbmesser je Spur über die Seeds des Laufs (aus `problemsOf`): Wird eine Spur in `NARROW` in allen Seeds
 * rund, muss sie dort heraus
 */
const RADII = new Map<string, { least: number; seeds: Set<number> }>();

/** Der Mindesthalbmesser der Spur der Fahrt `id` */
const roundOf = (id: string): number => (NARROW[id] ? ROUND_NARROW : ROUND);

/**
 * So viel (Anteil) der Ecken von Feinteilen in Bögen einer Spur darf im Raster von einem Sechzehntel Feld liegen (beide
 * Koordinaten; Ecken auf der Kante eines Felds zählen nicht, dort schneidet `stripSheets` mit Absicht): Im Raster gesetzte
 * Feinteile (`railTexels`, `bandTexels` bis #188 F2) liegen dort ganz darin, glatte fast nie
 */
const MAX_GRID = 0.02;
/** Ein Bogen ist ein Bogen (für `MAX_GRID`), wo sein Halbmesser über `SPAN` Felder kleiner ist als so viele Felder */
const CURVED = 12;
/** So nah (Felder) liegt jede Ecke eines Feinteils am Bogen, damit sie zählt (die Piste reicht bis 2,5 daneben) */
const NEAR = 3;

/** Liegt `v` im Raster von einem Sechzehntel Feld? */
const onGrid = (v: number) => Math.abs(v * 16 - Math.round(v * 16)) < 1e-4;
/** Liegt `v` auf der Kante eines Felds (Mitte eines Felds bei ganzen Zahlen)? */
const onEdge = (v: number) => Math.abs(v + 0.5 - Math.round(v + 0.5)) < 1e-4;

/** Proben eines Bogens je Achtel Feld mit seinem Halbmesser dort (über `SPAN` Felder davor oder danach), je Feld "x,y" */
type Probes = ReadonlyMap<string, readonly { x: number; y: number; r: number }[]>;

function probesOf(b: Bend): Probes {
  const out = new Map<string, { x: number; y: number; r: number }[]>();
  for (let s = 0; s <= b.curve.length; s += 1 / 8) {
    const { x, y } = b.curve.at(s);
    const turn = Math.max(turnAt(b.curve, Math.max(SPAN, s)), turnAt(b.curve, Math.min(b.curve.length, s + SPAN)));
    const k = `${Math.round(x)},${Math.round(y)}`;
    if (!out.has(k)) out.set(k, []);
    out.get(k)!.push({ x, y, r: turn > 0 ? SPAN / turn : Infinity });
  }
  return out;
}

/** Halbmesser des Bogens an seiner nächsten Probe zum Punkt (x, y), bis `NEAR` Felder weit (sonst unendlich) */
function radiusNear(probes: Probes, x: number, y: number): number {
  let [best, r] = [NEAR, Infinity];
  for (let dy = -NEAR; dy <= NEAR; dy++)
    for (let dx = -NEAR; dx <= NEAR; dx++)
      for (const q of probes.get(`${Math.round(x) + dx},${Math.round(y) + dy}`) ?? []) {
        const d = Math.hypot(q.x - x, q.y - y);
        if (d < best) [best, r] = [d, q.r];
      }
  return r;
}

/**
 * Wie viele Ecken der Feinteile `pieces` in Bögen von `b` liegen (`curved`) und wie viele davon im Raster (`grid`): je Ecke
 * die nächste Probe des Bogens (je Achtel Feld) bis `NEAR` Felder weit, dort sein Halbmesser unter `CURVED`
 */
function gridOf(b: Bend, pieces: readonly Piece[]): { curved: number; grid: number } {
  const probes = probesOf(b);
  let [curved, grid] = [0, 0];
  for (const [x, y] of pieces.flat()) {
    // an der Kante eines Felds geschnitten (`stripSheets`): dort liegt eine Koordinate ohnehin im Raster
    if (onEdge(x) || onEdge(y) || radiusNear(probes, x, y) >= CURVED) continue;
    curved++;
    if (onGrid(x) && onGrid(y)) grid++;
  }
  return { curved, grid };
}

/**
 * Was an der sichtbaren Spur der Fahrt `id` auf der Strecke Nr. `i` (Bogen `b`) nicht stimmt: enger als ihr
 * Mindesthalbmesser (`least`), Feinteile im Raster (`pieces`: mehr als `MAX_GRID` ihrer Ecken in Bögen)
 */
function roundProblems(id: string, i: number, b: Bend, least: number, pieces: readonly Piece[]): string[] {
  const out: string[] = [];
  // eine Spur auf einem Bogen in der Ebene zeichnet Feinteile (nur das senkrechte Seil des Seilzugs nicht, `Bend.lift`)
  if (!pieces.length && !b.lift) out.push(`${id}#${i}: Spur ohne Feinteile`);
  const radius = tightest(b.curve);
  if (radius < least - 1e-9) out.push(`${id}#${i}: Spur mit Halbmesser ${radius.toFixed(2)} unter ${least}`);
  const { curved, grid } = gridOf(b, pieces);
  if (curved && grid > MAX_GRID * curved) out.push(`${id}#${i}: Feinteile im Raster (${grid} von ${curved} Ecken)`);
  return out;
}

/**
 * Abstand (Felder) vom Bogen bei Fortschritt `p` zum nächsten Punkt der Quader `boxes` (Mittellinie eines Bands) (je Feld "x,y")
 * ringsum, bis drei Felder weit (so weit zeichnet ein Feld über den Rand, `bandSheets`). Mit `w` nur Quader von Feldern,
 * auf denen die Ansichten nach Gleis fragen (`railed`, #188 F1): Was dort nicht liegt, sieht niemand
 */
function nearestBox(boxes: ReadonlyMap<string, readonly Box[]>, b: Bend, p: number, w?: World): number {
  const at = b.curve.at(arcAt(b.arcs, p));
  let best = Infinity;
  for (let dy = -3; dy <= 3; dy++)
    for (let dx = -3; dx <= 3; dx++) {
      const [x, y] = [Math.round(at.x) + dx, Math.round(at.y) + dy];
      if (w && !railed(w.cell(x, y))) continue;
      const list = boxes.get(`${x},${y}`) ?? [];
      // liegt der Punkt auf einem glatten Band (#188 F2), ist er auf der Spur
      if (list.some((q) => q[10] && heightOn(q[10].pts, at.x + 0.5 - q[0], at.y + 0.5 - q[1]) !== undefined)) return 0;
      for (const [cx, cy] of boxCentres(list)) best = Math.min(best, Math.hypot(cx - at.x, cy - at.y));
    }
  return best;
}

/** So weit (Felder) liegt jede Kufe der Schneespur neben dem Bogen (Mitte der Streifen `RUNNERS`) */
const RUNNER = (RUNNERS[1]!.from + RUNNERS[1]!.to) / 2;

/**
 * Punkte der Mittellinie eines glatten Bands (#188 F2, Paare links, rechts je x, y, z) relativ zu (x0, y0): je Stück
 * zwischen zwei Paaren die Mitte quer, längs höchstens alle Sechzehntel Feld
 */
function ribbonMids(x0: number, y0: number, pts: readonly number[]): [number, number][] {
  const out: [number, number][] = [];
  const mid = (i: number): [number, number] => [
    (pts[i * 6]! + pts[i * 6 + 3]!) / 2,
    (pts[i * 6 + 1]! + pts[i * 6 + 4]!) / 2,
  ];
  const n = Math.floor(pts.length / 6);
  for (let i = 0; i + 1 < n; i++) {
    const [a, b] = [mid(i), mid(i + 1)];
    const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 16));
    for (let k = 0; k <= steps; k++)
      out.push([x0 + a[0] + ((b[0] - a[0]) * k) / steps, y0 + a[1] + ((b[1] - a[1]) * k) / steps]);
  }
  return out;
}

/** Punkte der Stücke `sheets` eines Felds `cell` (Felder, Mitte eines Felds bei ganzen Zahlen) */
function sheetMids(cell: readonly [number, number], sheets: readonly Sheet[]): [number, number][] {
  return sheets.flatMap((s) => ribbonMids(cell[0] - 0.5, cell[1] - 0.5, s.pts));
}

/**
 * Punkte der Quader `boxes` (wie gezeichnet, Ecke eines Felds bei ganzen Zahlen) in Feldern des Bogens: eines glatten
 * Bands seine Mittellinie, eines Quaders (Startbrett, Kissen) die Mitten eines Rasters von einem Achtel über seiner Fläche
 */
function boxCentres(boxes: readonly Box[]): [number, number][] {
  const out: [number, number][] = [];
  for (const [bx, by, , bw, bd, , , , , , band] of boxes) {
    if (band) {
      out.push(...ribbonMids(bx - 0.5, by - 0.5, band.pts));
      continue;
    }
    for (let i = 0; i < Math.max(1, Math.round(bw * 8)); i++)
      for (let j = 0; j < Math.max(1, Math.round(bd * 8)); j++)
        out.push([bx - 0.5 + (i + 0.5) / 8, by - 0.5 + (j + 0.5) / 8]);
  }
  return out;
}

/**
 * Eine Fahrt: ihre Kennung, das Fahrzeug (Tempo) und ihre Strecken in einer Welt (leer: gibt es in dieser Welt nicht);
 * `ride`: eine gewöhnliche Fahrt einer `RideId` (dann zählen auch die Felder unter ihr, `cellProblems`)
 */
type Journey = {
  id: string;
  vehicle: Vehicle;
  routes(w: World): (RideRoute | undefined)[];
  ride?: true;
  /** Halte unterwegs auf der Strecke `r` (hin), an denen die Figur ankommt (`Stop`); leer oder fehlt: keiner */
  stops?: (r: RideRoute, v: Vehicle) => Stop[];
  /**
   * Eine sichtbare Spur, die nicht unter ihrer Kennung eingetragen ist (`TRACKED`, nur für die Tests des Guards): ihre
   * gezeichneten Feinteile (wie `PARTS`) und ihr Mindesthalbmesser (sonst `ROUND`)
   */
  spur?: { parts: (w: World, r: RideRoute) => Piece[]; least?: number };
};

/**
 * Ein Halt unterwegs, gefahren wie die Fahr-Engine (`go` in mitwachsen-ride.ts, `holdRamp`): Bis `at` (Fortschritt)
 * bremst es sanft über `d` Felder, dann fährt es von dort ebenso sanft weiter (der Traktor auf der Baumscheibe,
 * `Vehicle.hold`). Mit `off` steigt die Figur dort aus (Aussteigen per Antippen, #168 C5, `Ride.off`): gemessen wird
 * nur bis zum Halt, danach fährt das Fahrzeug leer weiter
 */
type Stop = { at: number; d: number | undefined; off?: true };

const VEHICLES = vehiclesOf(ALL);
const vehicle = (id: RideId) => VEHICLES.find((v) => v.spec.id === id)!;
/** Spielstand, mit dem jedes Fahrzeug seine gewöhnliche Strecke hat (alle Tore offen, Gleis gebaut, Gang gegraben) */
const STATE = { packs: SAVED, openGates: OPEN };

/**
 * Gewöhnliche Strecken, die `STATE` allein nicht gibt: Glitzi fliegt nur gesattelt an einem Bett (`saddled`), als
 * Begleiter von Bett zu Bett (Lichtung ↔ Wolkenbett, `buddyRoute`); seine anderen Flüge stehen bei den `JOURNEYS`
 */
const ORDINARY: Partial<Record<RideId, (w: World) => (RideRoute | undefined)[]>> = {
  wolken: (w) => [buddyRoute(w, 'lichtung'), buddyRoute(w, 'wolken')],
};

/** Die gewöhnlichen Fahrten der Fahrzeuge `vehicles`: je `RideId` ihre Strecke (`Vehicle.route`, sonst `ORDINARY`) */
const rideJourneys = (vehicles: readonly Vehicle[]): Journey[] =>
  vehicles.map((v) => ({
    id: v.spec.id,
    vehicle: v,
    routes: (w) => ORDINARY[v.spec.id]?.(w) ?? [v.route(w, STATE)],
    ride: true,
  }));

/** Jede `RideId` aus `RIDES` mit ihrer gewöhnlichen Strecke: Eine neue `RideId` ist hier ohne weiteres Zutun dabei */
const RIDE_JOURNEYS: Journey[] = rideJourneys(RIDES.map((spec) => vehicle(spec.id)));

/**
 * Weitere Fahrten und Flüge, bei denen die Figur mitreist, mit eigener Strecke neben der gewöhnlichen: die Fahrten der
 * Öffnung (Traktor und Glutballon vom Bett), die Festfahrten, Glitzis Flüge. Eine neue Art Fahrt kommt hier dazu
 */
const JOURNEYS: Journey[] = [
  ...RIDE_JOURNEYS,
  {
    id: 'traktor-tor',
    vehicle: vehicle('traktor'),
    routes: (w) => TRAKTOR_BEDS.map((bett) => traktorTor(w, bett, traktorRoute(w)?.stops.home)),
  },
  {
    id: 'ballon-tor',
    vehicle: vehicle('ballon'),
    routes: (w) => BALLON_BEDS.flatMap((bett) => [ballonTor(w, bett), ballonTor(w, bett, true)]),
  },
  { id: 'ballon-fest', vehicle: vehicle('ballon'), routes: (w) => [ballonFeast(w)] },
  // die Fahrt der Öffnung des Sandseglers von jedem Bett (#217 Aufgabe 9, Weg für Aufgabe 10), mit Halt vor dem Sandtor
  {
    id: 'segler-tor',
    vehicle: vehicle('segler'),
    routes: (w) => SEGLER_BEDS.map((bett) => seglerTor(w, bett, seglerRoute(w)?.stops.home)),
  },
  // Glitzi liegt an jedem Bett (`packs.wolken.bett`, jede Gegend): erster Flug von dort, als Begleiter von dort, auch
  // vom Wolkenbett, und gerade über die Felsen (`glides`, wie `drache.route`)
  { id: 'glitzi-erstflug', vehicle: vehicle('wolken'), routes: (w) => REGION_IDS.map((bett) => flightRoute(w, bett)) },
  {
    id: 'glitzi-begleiter',
    vehicle: vehicle('wolken'),
    routes: (w) => REGION_IDS.flatMap((bett) => [buddyRoute(w, bett), buddyRoute(w, bett, true)]),
  },
  { id: 'glitzi-treppe', vehicle: vehicle('wolken'), routes: (w) => [footRoute(w)] },
  { id: 'glitzi-fest', vehicle: vehicle('wolken'), routes: (w) => [dracheFeast(w)] },
];

/**
 * Halte unterwegs (#187 E1, Ankunft auch dort): Der Traktor hält auf der Fahrt der Öffnung auf der Baumscheibe
 * (`holdOf`, `Vehicle.hold`), über sein `ease`. Jede Rundfahrt (`RideSpec.loop`) hält zum Aussteigen per Antippen
 * (`Ride.off`, bremst über `offEase` der `brakeOf` Felder) an einem Feld unterwegs; gemessen an drei Stellen der Runde (ein Drittel, die
 * Hälfte, zwei Drittel), wo immer das Fahrzeug dort halten darf: Jedes Feld muss sanft und zügig erreichbar sein
 */
const STOPS: Readonly<Record<string, Journey['stops']>> = {
  'traktor-tor': (r) => {
    const at = holdOf(r);
    return at === undefined ? [] : [{ at, d: r.ease }];
  },
  // der Sandsegler hält auf der Fahrt der Öffnung vor dem Sandtor (#217 Aufgabe 9), über sein `ease`
  'segler-tor': (r) => {
    const at = seglerHold(r);
    return at === undefined ? [] : [{ at, d: r.ease }];
  },
  // Schleife mit Halten (#217 Aufgabe 8, die Dattelbahn): an jedem weiteren Halt hält sie sanft (`haltEase`, wie die
  // Fahr-Engine, `offEase` der `brakeOf` Felder) und fährt sanft weiter; geprüft je Halt die Einfahrt und das Stück davor
  // und danach
  dattelbahn: (r, v) => (r.halts ?? []).map((at) => ({ at, d: offEase(brakeOf(r, speedOf(v.spec, r, 0))) })),
};
const offStops: NonNullable<Journey['stops']> = (r, v) => {
  const len = r.path.length - 1;
  const d = brakeOf(r, speedOf(v.spec, r, 0));
  return [1 / 3, 1 / 2, 2 / 3]
    .map((f) => Math.round(len * f))
    .filter((at) => at >= d && at < len)
    .map((at) => ({ at, d: offEase(d), off: true }));
};
for (const j of JOURNEYS) j.stops = STOPS[j.id];
JOURNEYS.push(
  ...RIDE_JOURNEYS.filter((j) => j.vehicle.spec.loop).map((j) => ({
    id: `${j.id}-aussteigen`,
    vehicle: j.vehicle,
    routes: (w: World) => j.routes(w),
    stops: offStops,
  })),
);

/**
 * Die Fortschritte je Bild einer Fahrt nach `to`, wie die Fahr-Engine fährt (Tempo, sanft an und ab, Kurven), `FRAMES`
 * je Takt. Mit einem Halt unterwegs `stop` bremst es dorthin (`holdRamp` wie `go`) und fährt danach weiter, mit
 * `stop.off` endet die Fahrt der Figur dort. `halt`: Index des Bilds am Halt unterwegs
 */
function framesOf(v: Vehicle, r: RideRoute, to: End, stop?: Stop): { frames: number[]; halt?: number } {
  const len = r.path.length - 1;
  const ride = { pos: 0, speed: speedOf(v.spec, r, 0), to };
  const out = [0];
  let [cap, held, halt] = [stop?.at, undefined as number | undefined, undefined as number | undefined];
  for (let n = 0; ride.pos < len && n < 20_000; n++) {
    const goal = Math.min(len, cap ?? len);
    const step = stepAt(r, ride, len, holdRamp(ride.pos, cap, held, stop?.d));
    const next = goal - ride.pos - step < 1e-6 ? goal : ride.pos + step;
    for (let k = 1; k <= FRAMES; k++) out.push(ride.pos + ((next - ride.pos) * k) / FRAMES);
    ride.pos = next;
    if (cap !== undefined && next >= cap - 1e-6) {
      halt = out.length - 1;
      if (stop?.off) break;
      [held, cap] = [cap, undefined];
    }
  }
  return { frames: out, halt };
}

// ── Im Bild (#210 J1, Beobachtung des Vaters vom 19.12.2026) ─────────────────────────────────────────────────────────
// `framesOf` rechnet die Engine nach, ohne Tiere: So sah der Guard nie, dass der Zug vor einem Tier auf dem Gleis mit
// vollem Tempo hielt, 1 s stand und mit vollem Tempo wieder anfuhr (Stück für Stück in den Bahnhof). `pictureOf` fährt
// mit der echten Fahr-Engine (`rideRules`, samt Halten vor Tieren, sanftem Halt und Wiederanfahren) und liest das Bild
// aus der glatten Uhr (`glide`, `ridePos`) wie die Spielseite, 60 Bilder je Sekunde, jeder dritte Takt ein Bild zu spät
// (wie in Chromium gemessen, glide-clock.ts); dazu je Fahrt ein Tier auf der Strecke kurz vor dem Ziel und auf halbem Weg.

/**
 * Seeds für das Bild (`picturesOf`), im tiefen Lauf dieselben: Engine und glatte Uhr sind in jeder Welt dieselben, die
 * Strecken prüft der Guard über alle Seeds; dazu Seed 287, in dem der Zug vor #187 E1 am längsten in Bahnhof Fledermaus kroch
 */
const PICTURE_SEEDS = [1, 7, 42, 287];
/** Bilder je Sekunde im Bild (`pictureOf`): wie ein Tablet mit 60 Hz */
const FPS = 60;
/** Takt der Regeln (ms), wie die Spielseite (`TICK_MS` in larmic-mitwachsen.ts) */
const TICK_MS = 100;
/**
 * So viele Bilder (zu 1/60 s) am Stück darf das Bild mitten in der Fahrt stillstehen (`Picture.still`): Die glatte Uhr
 * läuft nie über den letzten Takt hinaus und wartet so einen späten Takt ab (seit #210 J1 gemessen 0, auch mit Tieren)
 */
const MAX_STILL = 2;

/** Das Bild einer Fahrt: je Bild (1/60 s) der Fortschritt im Bild, je 50 ms einer (`frames`, für `motionOf`), Halte */
type Picture = { fine: number[]; frames: number[]; stops: number; shoos: number };

/** Ein Tier, das auf dem Feld `p` der Strecke steht und von selbst nicht weggeht (`rest`) */
const sitter = (w: World, [x, y]: readonly [number, number], n: number): Animal => ({
  id: `test:tier${n}`,
  species: 'hase',
  x,
  y,
  dir: 's',
  mode: 'wander',
  home: { kind: 'region', region: 'lichtung' },
  realm: w.realm(x, y),
  spawn: [x, y],
  rest: 1e9,
});

/** Spielstand je Welt für `pictureOf` (Pakete wie `STATE`); Tiere, Figur und Fahrt setzt `pictureOf` */
const bases = new WeakMap<World, State>();
const baseOf = (w: World) => {
  let s = bases.get(w);
  if (!s) bases.set(w, (s = { ...initialState(w, STATE), sleeping: false, wokeAt: -100 }));
  return s;
};

/**
 * Fährt die Strecke `r` nach `to` mit der echten Fahr-Engine (`rideRules`, das Fahrzeug `v` auf genau dieser Strecke),
 * ab der Abfahrt, mit den Tieren auf den Feldern `at` der Strecke (Fortschritt), und liest je Bild den Fortschritt, den
 * die Spielseite zeichnet (`glide`, `ridePos`): Takte alle 100 ms, jeder dritte ein Bild zu spät
 */
function pictureOf(v: Vehicle, r: RideRoute, to: End, w: World, at: readonly number[]): Picture {
  const len = r.path.length - 1;
  const ride: Ride = {
    id: v.spec.id,
    phase: 'go',
    at: 0,
    pos: 0,
    speed: speedOf(v.spec, r, 0),
    to,
    feast: false,
    jingleAt: 0,
    greeted: [],
  };
  const [x, y] = cellOf(r, ride, 0);
  const animals = at.map((p, n) => sitter(w, cellOf(r, ride, p), n));
  const s: State = { ...baseOf(w), tick: 0, animals, player: { x, y, dir: 's' }, ride, packs: SAVED, openGates: OPEN };
  const engine = rideRules({ ...v, route: () => r });
  const events: RideEvent[] = [];
  const push = { push: (...e: unknown[]) => void events.push(...(e as RideEvent[])) };
  const fine: number[] = [];
  let [count, tickAt, k, g] = [0, 0, 1, undefined as Glide | undefined];
  for (let f = 1; f < FPS * 600; f++) {
    const t = (f * 1000) / FPS;
    for (
      let next = k * TICK_MS + (k % 3 === 0 ? 1000 / FPS : 0);
      next <= t;
      next = k * TICK_MS + (k % 3 === 0 ? 1000 / FPS : 0)
    ) {
      s.tick++;
      engine.tick(s, w, push);
      [count, tickAt, k] = [count + 1, next, k + 1];
    }
    g = glide(g, t, count, tickAt, TICK_MS);
    if (!s.ride) break;
    const p = ridePos(s.ride, { frac: Math.min(1, (t - tickAt) / TICK_MS), glide: glideFrac(g, count) });
    fine.push(p);
    if (s.ride.phase === 'arrive' && p >= len - 1e-9) break;
  }
  const n = (what: RideEvent['what']) => events.filter((e) => e.what === what).length;
  return { fine, frames: [0, ...fine.filter((_, i) => i % 3 === 2)], stops: n('stop'), shoos: n('shoo') };
}

/**
 * Stillstand und Ruck im Bild (`Picture.fine` auf dem Bogen `b`, Weg und Höhe): `still` die längste Folge von Bildern
 * ohne Weg zwischen dem ersten Bild mit Weg und dem Ziel, `jerk` die größte Änderung des Wegs je Bild von einem Bild zum
 * nächsten (Felder je Bild, je Bild). Der senkrechte Aufstieg eines Flugs (`hover`) zählt nicht: Er hat keine Stelle auf
 * dem Bogen, der Knick vom Steigen ins Fliegen ist kein Ruck im Tempo
 */
function steadiness(b: Bend, fine: readonly number[], back: boolean): { still: number; jerk: number } {
  const d = fine
    .slice(1)
    .map(
      (p, i) =>
        Math.abs(arcOfBend(b, p, back) - arcOfBend(b, fine[i]!, back)) +
        Math.abs(heightOfBend(b, p, back) - heightOfBend(b, fine[i]!, back)),
    );
  const from = d.findIndex((x) => x > 1e-9);
  const end = d.length - [...d].reverse().findIndex((x) => x > 1e-9);
  let [still, run, jerk] = [0, 0, 0];
  for (let i = Math.max(0, from); i < end; i++) {
    run = d[i]! < 1e-9 ? run + 1 : 0;
    still = Math.max(still, run);
    // ab dem zweiten Bild mit Weg: Ein Flug steigt am Anfang senkrecht auf (`hover` in `flyLine`, ohne Stelle auf dem
    // Bogen), sein erstes Bild auf dem Bogen ist nur zum Teil Weg darauf
    if (i > from + 1 && Math.abs(d[i]! - d[i - 1]!) > jerk) {
      jerk = Math.abs(d[i]! - d[i - 1]!);
    }
  }
  return { still, jerk };
}

/** Am größten gemessen über alle Fahrten des Laufs (für die Grenzen oben und den Bericht `D1_REPORT`) */
const PICTURE = { still: 0, jerk: 0 };

/**
 * Was an einer Fahrt `j` auf der Strecke `r` (Nr. `i`, Bogen `b`) nach `to` im Bild nicht stimmt (#210 J1): ohne Tier und
 * mit je einem Tier auf der Strecke (nicht bei Flügen, die halten nie vor Tieren): ein Halt vor dem Tier (es hüpft vorher
 * beiseite, dort ist Platz), Stillstand mitten in der Fahrt, Ruck, zu lange Einfahrt im Bild (`motionOf` auf dem Bild je
 * 50 ms)
 */
function pictureProblems(j: Journey, r: RideRoute, b: Bend, i: number, to: End, w: World): string[] {
  const out: string[] = [];
  const len = r.path.length - 1;
  const spots = r.air ? [[]] : [[], [len - 2], [Math.round(len / 2)]];
  for (const at of spots) {
    const where = `${j.id}#${i} ${to}${at.length ? ` Tier bei ${at[0]}` : ''}`;
    const pic = pictureOf(j.vehicle, r, to, w, at);
    if (pic.fine.at(-1) === undefined || pic.fine.at(-1)! < len - 1e-9) out.push(`${where}: kommt im Bild nicht an`);
    const { still, jerk } = steadiness(b, pic.fine, to === 'home');
    PICTURE.still = Math.max(PICTURE.still, still);
    PICTURE.jerk = Math.max(PICTURE.jerk, jerk);
    if (still > MAX_STILL) out.push(`${where}: steht im Bild ${still} Bilder mitten in der Fahrt`);
    if (pic.stops) out.push(`${where}: hält ${pic.stops}× vor einem Tier, statt dass es vorher beiseite hüpft`);
    if (jerk > MAX_JERK) out.push(`${where}: Ruck im Bild ${jerk.toFixed(4)} Felder je Bild²`);
    if (at.length && !pic.shoos) out.push(`${where}: das Tier hüpft nicht beiseite`);
    out.push(...arrivalProblems(`${where} im Bild`, motionOf(b, pic.frames, to === 'home'), MAX_ARRIVE, SETTLE[j.id]));
  }
  return out;
}

/**
 * Die Richtungen, in die eine Strecke gefahren wird: hin, und zurück, wenn sie kein Rundkurs, keine Einbahn und kein
 * Fahrzeug nur bergab ist (`RideSpec.slide`: zurück an den Start kommt es nur im Bild, am Seil, #175 D4)
 */
const ends = (r: RideRoute, v: Vehicle): End[] => (r.loop || r.oneway || v.spec.slide ? ['out'] : ['out', 'home']);

/**
 * Baut die Quelle eine Strecke? Jede Strecke hat ihre Halte (`stops: {`, auch unter einem eigenen Namen für den Typ wie
 * beim Schlitten), dazu `const r: RideRoute = {` oder eine Funktion, die eine Strecke zurückgibt
 */
const BUILDS = /\bstops: \{|: RideRoute = \{|\): RideRoute( \| (null|undefined))* \{/;

/** Alle Quelldateien des Spiels unter `dir` (ohne Tests), Pfad relativ zu src/scripts/games */
function sources(dir: string, base = dir): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return sources(p, base);
    return e.name.endsWith('.ts') && !e.name.endsWith('.test.ts') ? [p.slice(base.length + 1)] : [];
  });
}

/**
 * Was an den Feldern einer Strecke `r` der Fahrt `id` nicht stimmt (leer: alles gut): Jedes Feld, über das sie fährt
 * (`path`, auf dem Bogen die Felder unter ihm), ist Strecke (`on`): Dort wandert kein Tier hin, dorthin hüpft keins
 * beiseite, dort steigt niemand aus. Kein Warteplatz (`seats`) liegt darauf. Gilt für jede gewöhnliche Fahrt, ob schon
 * auf dem Bogen oder nicht (#175 D4: die Schneeraupe fuhr über Felder unter ihrem Bogen, die nicht Strecke waren)
 */
function cellProblems(id: string, i: number, r: RideRoute): string[] {
  const out: string[] = [];
  const k = (p: readonly number[]) => `${p[0]},${p[1]}`;
  const off = r.path.filter((p) => !r.on.has(k(p)));
  if (off.length) out.push(`${id}#${i}: ${off.length} Felder der Fahrt nicht in \`on\` (${k(off[0]!)})`);
  const path = new Set(r.path.map(k));
  const sat = [...r.seats.home, ...r.seats.out].filter((p) => path.has(k(p)));
  if (sat.length) out.push(`${id}#${i}: ${sat.length} Warteplätze auf der Fahrt (${k(sat[0]!)})`);
  return out;
}

/** Die Messung einer Strecke in einer Richtung, für die Meldung bei einem Fehler */
type Measured = ReturnType<typeof motionOf> & { id: string; to: End; i: number };

/**
 * Was an einer Fahrt `j` auf der Strecke `r` (Nr. `i`, Bogen `b`) nach `to` nicht stimmt, mit einem Halt unterwegs
 * `stop`: Haken, zu viel Drehung oder Weg je Bild, zurück, zu lange Einfahrt (am Ziel und am Halt unterwegs), ruckiger
 * Weg in die Höhe. Die Messung kommt nach `mine`
 */
function runProblems(j: Journey, r: RideRoute, b: Bend, i: number, to: End, stop: Stop | undefined, mine: Measured[]) {
  const out: string[] = [];
  const { frames, halt } = framesOf(j.vehicle, r, to, stop);
  const m = { id: j.id, to, i, ...motionOf(b, frames, to === 'home') };
  const at = `${j.id}#${i} ${to}${stop ? ` Halt ${stop.at}` : ''}`;
  // am Halt unterwegs: die Einfahrt dorthin, gewöhnliches Tempo der ganzen Fahrt (mit `off` endet sie dort ohnehin)
  const there = stop && halt !== undefined && !stop.off ? motionOf(b, frames, false, halt) : undefined;
  if (stop && halt === undefined) out.push(`${at}: hält nicht`);
  mine.push({ ...m, ...(stop && { stop: stop.at }), ...(there && { hold: [there.arrive, there.settle] }) });
  if (m.radius < MIN_RADIUS) out.push(`${at}: Haken, Halbmesser ${m.radius.toFixed(3)}`);
  if (m.turn > MAX_TURN) out.push(`${at}: Drehung je Bild ${m.turn.toFixed(3)}`);
  if (m.jump > MAX_JUMP) out.push(`${at}: Sprung je Bild ${m.jump.toFixed(3)}`);
  if (m.back > 1e-9) out.push(`${at}: zurück ${m.back.toFixed(3)}`);
  out.push(...arrivalProblems(at, m, MAX_ARRIVE, SETTLE[j.id]));
  if (there) out.push(...arrivalProblems(at, there, MAX_HOLD, SETTLE[j.id], ' am Halt'));
  if (b.lift) {
    if (!(m.climb > 0)) out.push(`${at}: steigt nicht`);
    if (m.climb > MAX_CLIMB) out.push(`${at}: Höhe je Bild ${m.climb.toFixed(3)}`);
    if (Math.max(m.start, m.end) > EASED * m.climb)
      out.push(`${at}: ohne sanftes Anziehen und Absetzen (${m.start.toFixed(3)}, ${m.end.toFixed(3)})`);
  }
  return out;
}

/**
 * Zu lange Einfahrt (`arrive` über `most`) oder ganze Einfahrt (`settle` über `most`, wo enge Bögen direkt vor dem Halt
 * es verlangen über `settle`, `SETTLE`); `where`: am Ziel (leer) oder am Halt unterwegs
 */
function arrivalProblems(at: string, m: Motion, most: number, settle = 0, where = ''): string[] {
  const out: string[] = [];
  if (m.arrive > most) out.push(`${at}: Einfahrt${where} ${m.arrive} Bilder langsamer als halbes Tempo`);
  if (m.settle > Math.max(most, settle))
    out.push(`${at}: ganze Einfahrt${where} ${m.settle} Bilder langsamer als halbes Tempo`);
  return out;
}

/**
 * Was an den Fahrten `journeys` in der Welt `w` nicht stimmt (leer: alles gut): keine Strecke, nicht im Bogen-Modul
 * eingetragen, ein Haken, zu viel Drehung oder Weg je Bild, zurück, Spur neben dem Bogen, bei einer gewöhnlichen Fahrt
 * Felder unter ihr, die nicht Strecke sind. Ausnahmen gibt es keine (seit #175 D7). Mit `seed` und `D1_REPORT` schreibt
 * es die Messung in diese Datei
 */
function problemsOf(journeys: readonly Journey[], w: World, seed?: number): string[] {
  const out: string[] = [];
  const report: Record<string, unknown> = {};
  for (const j of journeys) {
    const routes = j.routes(w).filter((r): r is RideRoute => !!r);
    if (j.ride) routes.forEach((r, i) => out.push(...cellProblems(j.id, i, r)));
    if (!routes.length) out.push(`${j.id}: keine Strecke`);
    const mine: Measured[] = [];
    routes.forEach((r, i) => {
      const b = bendFor(r);
      if (!b) return void out.push(`${j.id}#${i}: nicht im Bogen-Modul eingetragen`);
      // je Richtung ohne Halt unterwegs und, hin, mit jedem Halt unterwegs (`stops`)
      const stops = j.stops?.(r, j.vehicle) ?? [];
      if (j.stops && !stops.length) out.push(`${j.id}#${i}: kein Halt unterwegs`);
      const runs = ends(r, j.vehicle).flatMap((to) => [
        ...(j.stops && to === 'out' ? [] : [{ to, stop: undefined as Stop | undefined }]),
        ...(to === 'out' ? stops.map((stop) => ({ to, stop })) : []),
      ]);
      for (const { to, stop } of runs) out.push(...runProblems(j, r, b, i, to, stop, mine));
      const track = TRACKS[j.id];
      if (track) {
        let off = 0;
        for (let p = 0; p <= r.path.length - 1; p += 0.25) off = Math.max(off, track(w, b, p, r));
        if (off > TRACK_TOL) out.push(`${j.id}#${i}: Spur ${off.toFixed(2)} Felder neben dem Bogen`);
      }
      // runde Spur (#188 F3): Mindesthalbmesser und Feinteile nicht im Raster
      const parts = j.spur?.parts ?? PARTS[j.id];
      if (parts) {
        const pieces = parts(w, r);
        out.push(...roundProblems(j.id, i, b, j.spur?.least ?? roundOf(j.id), pieces));
        if (seed !== undefined) {
          const seen = RADII.get(j.id) ?? { least: Infinity, seeds: new Set<number>() };
          RADII.set(j.id, { least: Math.min(seen.least, tightest(b.curve)), seeds: seen.seeds.add(seed) });
        }
      }
    });
    report[j.id] = mine;
  }
  if (seed !== undefined && process.env.D1_REPORT)
    appendFileSync(process.env.D1_REPORT, `${seed} ${JSON.stringify(report)}\n`);
  return out;
}

/**
 * Was an den Fahrten `journeys` in der Welt `w` im Bild nicht stimmt (#210 J1, `pictureProblems`): jede Strecke in jede
 * Richtung, ohne Halt unterwegs. Mit `D1_REPORT` schreibt es die größten Werte dazu
 */
function picturesOf(journeys: readonly Journey[], w: World, seed: number): string[] {
  const out: string[] = [];
  for (const j of journeys)
    j.routes(w).forEach((r, i) => {
      const b = r && bendFor(r);
      if (r && b) for (const to of ends(r, j.vehicle)) out.push(...pictureProblems(j, r, b, i, to, w));
    });
  if (process.env.D1_REPORT) appendFileSync(process.env.D1_REPORT, `${seed} Bild ${JSON.stringify(PICTURE)}\n`);
  return out;
}

describe('Guard: alle Fahrten auf dem gemeinsamen Bogen-Modul', () => {
  it('jede RideId hat ein Fahrzeug in den Paketen, und jedes Fahrzeug eine RideId', () => {
    expect(VEHICLES.map((v) => v.spec.id).sort()).toEqual(RIDES.map((r) => r.id).sort());
  });

  it('jede RideId ist eine Fahrt des Guards, jede Fahrt mit sichtbarer Spur bringt den Nachweis für ihre Spur', () => {
    const known = new Set(JOURNEYS.map((j) => j.id));
    expect(RIDES.map((r) => r.id).filter((id) => !known.has(id))).toEqual([]);
    expect(new Set(JOURNEYS.map((j) => j.id)).size).toBe(JOURNEYS.length);
    expect([...TRACKED].filter((id) => !known.has(id) || !TRACKS[id])).toEqual([]);
    expect(Object.keys(TRACKS).filter((id) => !TRACKED.has(id))).toEqual([]);
  });

  it('jede Datei, die eine Strecke baut, trägt sie im Bogen-Modul ein (ohne Ausnahme)', () => {
    const root = join(process.cwd(), 'src/scripts/games');
    const builds = sources(join(root, 'worlds')).map((f) => `worlds/${f}`);
    const found = builds.filter((f) => BUILDS.test(readFileSync(join(root, f), 'utf8')));
    // die Suche findet die Strecken überhaupt (Zug, Grubenbahn, Schlitten, Traktor, Glutballon, …)
    expect(found.length).toBeGreaterThan(10);
    expect(found.filter((f) => !readFileSync(join(root, f), 'utf8').includes('rememberBend'))).toEqual([]);
  });

  it('jede sichtbare Spur ist rund eingetragen, auch jede künftige: Feinteile, Mindesthalbmesser, Quelldateien', () => {
    expect(Object.keys(PARTS).sort()).toEqual([...TRACKED].sort());
    // Ausnahmen nur für eingetragene Spuren, jede mit Begründung; keine darf enger als `ROUND_NARROW` (#197 H3)
    expect(Object.keys(NARROW).filter((id) => !TRACKED.has(id))).toEqual([]);
    expect(Object.entries(NARROW).filter(([, why]) => !why.trim())).toEqual([]);
    expect([...TRACKED].map(roundOf).filter((r) => r < ROUND_NARROW)).toEqual([]);
    // jede Quelle, die Feinteile baut oder auf einem Bogen zeichnet, nennt ihre Spur, setzt nichts ins Raster, und jede
    // genannte Spur ist eingetragen
    const src = join(process.cwd(), 'src');
    const files = new Map(
      TRACK_DIRS.flatMap((d) => sources(join(src, d)).map((f) => `${d}/${f}`)).map((f) => [
        f,
        readFileSync(join(src, f), 'utf8'),
      ]),
    );
    expect(files.size).toBeGreaterThan(Object.keys(TRACK_FILES).length);
    expect(sourceProblems(files)).toEqual([]);
    expect(
      Object.values(TRACK_FILES)
        .flat()
        .filter((id) => !TRACKED.has(id)),
    ).toEqual([]);
  });

  it.each(SEEDS)('Seed %i: jede Fahrt fährt auf dem Bogen und natürlich', (seed) => {
    expect(problemsOf(JOURNEYS, worldFor(seed), seed)).toEqual([]);
  });

  // Im Bild (#210 J1): die echte Fahr-Engine samt Tieren auf der Strecke, gelesen aus der glatten Uhr wie die Spielseite
  it.each(PICTURE_SEEDS)(
    'Seed %i: jede Fahrt im Bild ohne Stillstand und Ruck, auch mit Tieren auf der Strecke (#210 J1)',
    (seed) => {
      expect(picturesOf(JOURNEYS, worldFor(seed), seed)).toEqual([]);
    },
  );

  // Die Ausweichwege des Traktors aus #199 I1 (anderer Halt auf der Lichtung, zur Not über Schilf, anderes gerades
  // Stück am Höhlenbett, Hofplatz vor dem Tor) gibt es in den Seeds oben kaum: je Ursache eine Welt, in der sie fahren
  it.each(TRAKTOR_SEEDS)('Seed %i: der Traktor fährt auch auf den Ausweichwegen natürlich (#199 I1)', (seed) => {
    const traktor = JOURNEYS.filter((j) => j.vehicle.spec.id === 'traktor');
    expect(traktor.map((j) => j.id)).toEqual(expect.arrayContaining(['traktor', 'traktor-tor']));
    expect(problemsOf(traktor, worldFor(seed))).toEqual([]);
  });

  // Der Sandsegler (#217 Aufgabe 9) in den geerbten Seeds: 37 und 48 (Kurven des Traktors enger als 1 Feld, in 48
  // dicht vor dem Tor), 233 (langer Weg aus der Grotte) und 3714646503 (keine Fahrt der Öffnung des Traktors vom
  // Höhlenbett): Pendel und Fahrt der Öffnung von jedem Bett fahren natürlich
  it.each([37, 48, 233, 3714646503])(
    'Seed %i: der Sandsegler fährt natürlich, Pendel und Öffnung (#217 Aufgabe 9)',
    (seed) => {
      const segler = JOURNEYS.filter((j) => j.vehicle.spec.id === 'segler');
      expect(segler.map((j) => j.id)).toEqual(['segler', 'segler-tor']);
      expect(problemsOf(segler, worldFor(seed), seed)).toEqual([]);
    },
  );

  it('eine erfundene neue RideId ohne Bogen lässt den Guard scheitern', () => {
    const w = worldFor(SEEDS[0]!);
    const base = vehicle('traktor');
    const real = base.route(w, STATE)!;
    // ein neues Fahrzeug, das Feld für Feld fährt: seine Strecke (eine Kopie, wie sie eine eigene Wegsuche bauen würde)
    // ist nicht im Bogen-Modul eingetragen
    const spec = { ...base.spec, id: 'dummy' as RideId };
    const dummy: Vehicle = { ...base, spec, route: () => ({ ...real }) };
    expect(problemsOf(rideJourneys([dummy]), w)).toEqual(['dummy#0: nicht im Bogen-Modul eingetragen']);
    // ohne Strecke in keiner Welt
    expect(problemsOf(rideJourneys([{ ...dummy, route: () => undefined }]), w)).toEqual(['dummy: keine Strecke']);
    // mit seinen Feldern daneben (nicht Strecke): auch die Felder melden
    const loose = rideJourneys([{ ...dummy, route: () => ({ ...real, on: new Set<string>() }) }]);
    expect(problemsOf(loose, w).some((m) => m.includes('nicht in `on`'))).toBe(true);
    // einen Bogen, der nicht aus roundPath kommt (eine Treppe mit Ecken), nimmt das Bogen-Modul gar nicht an
    const stair: Curve = {
      length: 2,
      at: (s) => ({ x: Math.min(s, 1), y: Math.max(0, s - 1), yaw: s < 1 ? 0 : Math.PI / 2 }),
    };
    expect(() => rememberBend({ ...real }, { curve: stair, arcs: [0, 1, 2] })).toThrow();
    // dieselbe RideId mit ihrer eingetragenen Strecke ist in Ordnung
    expect(problemsOf(rideJourneys([{ ...dummy, route: () => real }]), w)).toEqual([]);
  });

  it('der Guard schlägt an: ohne Eintrag, mit Haken, ruckiger Weg in die Höhe, Kriechen in den Halt, auch unterwegs', () => {
    const w = worldFor(SEEDS[0]!);
    const real = vehicle('traktor').route(w, STATE)!;
    // dieselbe Strecke als neues Objekt: nicht im Bogen-Modul eingetragen (eine neue Fahrt ohne Nachweis)
    const bare: Journey = { id: 'neu', vehicle: vehicle('traktor'), routes: () => [{ ...real }] };
    expect(problemsOf([bare], w)).toEqual(['neu#0: nicht im Bogen-Modul eingetragen']);
    expect(problemsOf([{ ...bare, routes: () => [] }], w)).toEqual(['neu: keine Strecke']);
    // Felder der Fahrt, die nicht Strecke sind, und ein Warteplatz auf der Fahrt (#175 D4)
    const [p0, p1] = [real.path[0]!, real.path[1]!];
    expect(cellProblems('neu', 0, { ...real, on: new Set(), seats: { home: [p1], out: [] } })).toEqual([
      `neu#0: ${real.path.length} Felder der Fahrt nicht in \`on\` (${p0[0]},${p0[1]})`,
      `neu#0: 1 Warteplätze auf der Fahrt (${p1[0]},${p1[1]})`,
    ]);
    expect(cellProblems('neu', 0, real)).toEqual([]);
    // ein rechter Winkel als Bogen eingetragen (aus roundPath mit Halbmesser 0): Haken und Drehung je Bild
    const hook = rememberBend<RideRoute>(
      { ...real, path: real.path.slice(0, 21), seen: undefined, slow: undefined },
      {
        curve: roundPath(
          [
            [0, 0],
            [10, 0],
            [10, 10],
          ],
          0,
        ),
        arcs: Array.from({ length: 21 }, (_, i) => i),
      },
    );
    const bad = problemsOf([{ ...bare, routes: () => [hook] }], w);
    expect(bad.some((m) => m.includes('Haken'))).toBe(true);
    expect(bad.some((m) => m.includes('Drehung'))).toBe(true);
    // ein Weg in die Höhe ohne sanftes Anziehen und zu schnell: zwei Felder, 40 Blöcke hoch, ohne `ease`
    const lift = rememberBend<RideRoute>(
      { ...real, path: [real.path[0]!, real.path[0]!, real.path[0]!], seen: undefined, slow: undefined, ease: 0 },
      liftBend(real.path[0]!, 2, 40),
    );
    // kriecht am Ende lange ohne Kurve in den Halt (#187 E1): eine langsame Stelle am Ziel, ohne sanftes Ankommen
    const n = real.path.length - 1;
    const crawl = rememberBend<RideRoute>(
      { ...real, ease: 0, both: undefined, slow: { at: [n], width: 30, low: [0.02] } },
      bendFor(real)!,
    );
    const crawled = problemsOf([{ ...bare, routes: () => [crawl] }], w);
    expect(crawled.some((m) => m.includes('out: Einfahrt'))).toBe(true);
    expect(crawled.some((m) => m.includes('out: ganze Einfahrt'))).toBe(true);
    expect(problemsOf([{ ...bare, routes: () => [real] }], w).some((m) => m.includes('Einfahrt'))).toBe(false);
    // Aussteigen per Antippen (`off`) kurz vor dem Ende, mit langem Kriechen dorthin (`holdRamp` über 24 statt `ease` 8
    // Felder): Die Fahrt der Figur endet dort, das zählt wie die Einfahrt am Ziel. Auf derselben Strecke ohne Langsamer
    // in den Kurven (`seen`, `slow`): So fährt es davor gleichmäßig, gewöhnlich ist das volle Tempo (Median)
    const at = n - 10;
    const even = rememberBend<RideRoute>({ ...real, seen: undefined, slow: undefined }, bendFor(real)!);
    const off: Journey = { ...bare, routes: () => [even], stops: () => [{ at, d: 24, off: true }] };
    expect(problemsOf([off], w).some((m) => m.includes(`Halt ${at}: Einfahrt `))).toBe(true);
    // sanft wie die Engine (über sein `ease`) an einen Halt unterwegs, danach weiter: in Ordnung, mit `off` ebenso
    const fine: Journey = { ...bare, routes: () => [even], stops: () => [{ at, d: real.ease }] };
    expect(problemsOf([fine], w).filter((m) => m.includes('Einfahrt') || m.includes('hält'))).toEqual([]);
    const fineOff: Journey = { ...fine, stops: () => [{ at, d: real.ease, off: true }] };
    expect(problemsOf([fineOff], w).filter((m) => m.includes('Einfahrt') || m.includes('hält'))).toEqual([]);
    // ein Halt hinter dem Ende wird nie erreicht; eine Fahrt mit Halten unterwegs ohne einen meldet das
    expect(problemsOf([{ ...fine, stops: () => [{ at: n + 5, d: real.ease }] }], w)).toContain(
      `neu#0 out Halt ${n + 5}: hält nicht`,
    );
    expect(problemsOf([{ ...fine, stops: () => [] }], w)).toContain('neu#0: kein Halt unterwegs');
    const jerky = problemsOf([{ ...bare, routes: () => [lift] }], w);
    expect(jerky.some((m) => m.includes('Höhe je Bild'))).toBe(true);
    expect(jerky.some((m) => m.includes('sanftes Anziehen'))).toBe(true);
  });

  it('eine erfundene Spur, eng oder mit Feinteilen im Raster, lässt den Guard scheitern (#188 F3)', () => {
    const w = worldFor(SEEDS[0]!);
    // die Regenbogenrutsche: rund (3,57) und glatt
    const real = vehicle('rutsche').route(w, STATE)!;
    const b = bendFor(real)!;
    const smooth = PARTS.rutsche!(w, real);
    expect(roundProblems('neu', 0, b, ROUND, smooth)).toEqual([]);
    expect(gridOf(b, smooth).curved).toBeGreaterThan(100);
    // dieselben Feinteile ins Raster von einem Achtel gesetzt
    const snap = (v: number) => Math.round(v * 8) / 8;
    const snapped = smooth.map((piece) => piece.map(([x, y]) => [snap(x), snap(y)] as const));
    expect(roundProblems('neu', 0, b, ROUND, snapped)).toEqual([
      expect.stringMatching(/^neu#0: Feinteile im Raster \(\d+ von \d+ Ecken\)$/),
    ]);
    // wie bis #188 F2: je Achtel Feld längs des Bogens ein Quader im Raster (`railTexels`), ohne Band
    const texels: Box[] = [];
    for (let s = 0; s <= b.curve.length; s += 1 / 8) {
      const { x, y } = b.curve.at(s);
      texels.push([snap(x + 0.5 - 1 / 16), snap(y + 0.5 - 1 / 16), 0, 1 / 8, 1 / 8, 0.05, '#000', '#000']);
    }
    expect(roundProblems('neu', 0, b, ROUND, texels.map(boxPiece))).toEqual([
      expect.stringMatching(/^neu#0: Feinteile im Raster/),
    ]);
    // ohne Feinteile
    expect(roundProblems('neu', 0, b, ROUND, [])).toEqual(['neu#0: Spur ohne Feinteile']);
    // eine neue Fahrt mit sichtbarer Spur und rechtem Winkel (aus roundPath mit Halbmesser 0): zu eng, auch im Lauf
    const base = vehicle('traktor').route(w, STATE)!;
    const corner = roundPath(
      [
        [0, 0],
        [10, 0],
        [10, 10],
      ],
      0,
    );
    const hook = rememberBend<RideRoute>(
      { ...base, path: base.path.slice(0, 21), seen: undefined, slow: undefined },
      { curve: corner, arcs: Array.from({ length: 21 }, (_, i) => i) },
    );
    const spur = { parts: () => smooth };
    const bent: Journey = { id: 'neu', vehicle: vehicle('traktor'), routes: () => [hook], spur };
    expect(problemsOf([bent], w).filter((m) => m.includes('Spur mit Halbmesser'))).toEqual([
      expect.stringMatching(/^neu#0: Spur mit Halbmesser 0\.\d\d unter 3$/),
    ]);
    // dieselbe Spur auf dem runden Bogen der Rutsche ist in Ordnung; enger als ihr Mindesthalbmesser nicht
    const round: Journey = { ...bent, vehicle: vehicle('rutsche'), routes: () => [real] };
    expect(problemsOf([round], w).filter((m) => m.includes('Spur'))).toEqual([]);
    expect(problemsOf([{ ...round, spur: { ...spur, least: 4 } }], w)).toContain(
      `neu#0: Spur mit Halbmesser ${tightest(b.curve).toFixed(2)} unter 4`,
    );
  });

  it('eine Quelle, die eine Spur zeichnet, ohne sie einzutragen, oder sie ins Raster setzt, lässt den Guard scheitern', () => {
    // auf die alte Art: einzelne Quader je Achtel Feld längs des Bogens, ohne die Bausteine der Feinteile, unter src/data
    const zaun = 'data/games/worlds/neu/mitwachsen-zaun.ts';
    const old = [
      "import { bendFor } from '../../../../lib/games/bend';",
      '// railTexels gibt es nicht mehr (ein Kommentar zählt nicht)',
      'export function zaunBoxes(r: Route): Box[] {',
      '  const b = bendFor(r)!;',
      '  return steps(b).map(({ x, y }) => [Math.round(x * 8) / 8, Math.round(y * 8) / 8, 0, 1 / 8, 1 / 8, 0.1, C, C]);',
      '}',
    ].join('\n');
    const real = (f: string) => readFileSync(join(process.cwd(), 'src', f), 'utf8');
    const known = new Map([...Object.keys(TRACK_FILES), ...Object.keys(NO_TRACK)].map((f) => [f, real(f)]));
    expect(sourceProblems(known)).toEqual([]);
    expect(sourceProblems(new Map([...known, [zaun, old]]))).toEqual([
      `${zaun}: zeichnet auf einem Bogen, ohne Spur in TRACK_FILES`,
    ]);
    // eingetragen, aber im Raster
    expect(sourceProblems(new Map([...known, [zaun, old]]), { ...TRACK_FILES, [zaun]: ['neu'] })).toEqual([
      `${zaun}: setzt Feinteile ins Raster`,
    ]);
    // mit den Bausteinen der Feinteile, aber nicht eingetragen (unter src/lib)
    const band = "export const zaunSheets = (pts: number[]) => stripSheets(pts, 0.1, 'holz');";
    expect(sourceProblems(new Map([...known, ['lib/games/zaun.ts', band]]))).toEqual([
      'lib/games/zaun.ts: zeichnet auf einem Bogen, ohne Spur in TRACK_FILES',
    ]);
    // eine eingetragene Datei, die wieder `railTexels` ruft
    const rail = 'scripts/games/worlds/bahn/mitwachsen-rail-bend.ts';
    expect(sourceProblems(new Map([...known, [rail, `${real(rail)}\nconst t = railTexels(line);`]]))).toEqual([
      `${rail}: setzt Feinteile ins Raster`,
    ]);
  });

  it('eine Spur, die rund geworden ist, steht nicht mehr bei den Ausnahmen (nach den Seeds des Laufs)', () => {
    // nur, wenn der Lauf alle Seeds gemessen hat (nicht bei `-t` auf einen einzelnen Test)
    const all = (id: string) => SEEDS.every((seed) => RADII.get(id)?.seeds.has(seed));
    const round = (id: string, least: number) => all(id) && RADII.get(id)!.least >= least;
    expect(Object.keys(NARROW).filter((id) => round(id, ROUND))).toEqual([]);
  });

  it('die Grotte plant das Gleis der Grubenbahn, wie das Paket es legt (#197 H3): ab demselben Sitz, fest auf denselben Feldern des Halts', () => {
    const { seat, fixed } = PLAN_LAY;
    const halt = GROTTE.grube.stop.long;
    expect(seat).toBe(FUNKEL_SEAT);
    expect(fixed).toEqual([Math.min(FUNKEL_SEAT - 1, HALT_EASE), Math.max(FUNKEL_SEAT + 1, halt - 1 - HALT_EASE)]);
  });
});
