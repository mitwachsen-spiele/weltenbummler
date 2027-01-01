// Maschinerie des Guards „Alle Fahrzeuge so natürlich wie der Traktor“ (#175 Aufgabe D1; Beschreibung und Regeln in
// mitwachsen-bogen-guard.test.ts): Fahrten (`JOURNEYS`), Abtasten Bild für Bild (`problemsOf`, `picturesOf`), runde
// Spuren und Quellen. Geteilt von den Dateien des Guards, seit der Sandsegler (#217 Aufgabe 9) die Datei am Stück über
// die 8 min eines Teils des tiefen Laufs trieb: mitwachsen-bogen-guard.test.ts (alle Fahrten außer dem Sandsegler) und
// mitwachsen-bogen-guard-segler.test.ts (Pendel und Fahrt der Öffnung des Sandseglers, eigener Teil); ebenso seit #235
// W10b mitwachsen-bogen-guard-muschelboot.test.ts (Pendel und Fahrt der Öffnung des Muschelboots). Nur für Tests
import { appendFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  ROUND,
  ROUND_NARROW,
  SPAN,
  arcOfBend,
  bendFor,
  heightOfBend,
  motionOf,
  tightest,
  turnAt,
  type Bend,
  type Motion,
} from '../../lib/games/bend';
import { arcAt } from '../../lib/games/curve';
import { REGIONS, REGION_IDS } from '../../data/games/mitwachsen';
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
  WALD_PACK,
  PILZE_PACK,
  WASSER_PACK,
  WOLKEN_PACK,
  seedRange,
  seedsFor,
  worldOf,
} from './test-worlds';
import { holdOf, torRoute as traktorTor, BEDS as TRAKTOR_BEDS } from './worlds/wald/mitwachsen-traktor-tor';
import { traktorRoute } from './worlds/wald/mitwachsen-traktor';
import { seglerRoute } from './worlds/sand/mitwachsen-segler';
import { BEDS as SEGLER_BEDS, holdOf as seglerHold, seglerTor } from './worlds/sand/mitwachsen-segler-tor';
import { muschelbootRoute } from './worlds/wasser/mitwachsen-muschelboot';
import { schnirkelRoute } from './worlds/pilze/mitwachsen-schnirkel';
import {
  BEDS as SCHNIRKEL_TOR_BEDS,
  holdOf as schnirkelHold,
  schnirkelTor,
} from './worlds/pilze/mitwachsen-schnirkel-tor';
import { BEDS as MUSCHEL_BEDS, holdOf as muschelHold, muschelTor } from './worlds/wasser/mitwachsen-muschelboot-tor';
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
import { muschelBoxes } from './worlds/wasser/mitwachsen-wasser-rutsche-look';
import { hutrutscheBoxes, startBoxes } from './worlds/pilze/mitwachsen-hutrutsche-look';
import { BAHN_GAUGE, trackOf as bahnTrack } from './worlds/sand/mitwachsen-dattelbahn-look';
import { BAHN_TRACK } from '../../data/games/worlds/sand/mitwachsen-dattelbahn-model';
import { SCHNECKE_GAUGE, trackOf as schneckeTrack } from './worlds/pilze/mitwachsen-schneckenbahn-look';
import { PILZE_COLORS } from '../../data/games/worlds/pilze/mitwachsen-pilze';
import { MAX_ARRIVE, MAX_JERK, MAX_JUMP, MAX_TURN } from './test-bogen';

/** Betten außerhalb einer Gegend in einer Gegend (`Region.within`, #234 P3): die, an denen Glitzi liegen kann */
const OUT_BEDS = REGION_IDS.filter((id) => !REGIONS.find((r) => r.id === id)?.within);

/**
 * Alle Welt-Pakete, wie im Spiel; Gleis gebaut und Gang gegraben, damit jedes Fahrzeug eine Strecke hat. Dazu die
 * Wüstenwelt (#217, hinter `SAND_LIVE`): Ihr Schalter ist in diesem Test an, damit die Dünenrutsche (Aufgabe 6) eine
 * Strecke hat; die anderen Welten liegen damit wie ohne sie (mitwachsen-sand-live.test.ts). Ebenso die Wasserwelt (#235,
 * hinter `WASSER_LIVE`): In mitwachsen-bogen-guard.test.ts ist ihr Schalter an, damit die Muschelrutsche (W7) eine
 * Strecke hat (ohne Schalter baut ihr Paket nichts, so im Teil des Sandseglers). Ebenso der Pilzwald (#298, hinter
 * `PILZ_LIVE`): In mitwachsen-bogen-guard.test.ts ist sein Schalter an, damit die Hutrutsche (PZ8) eine Strecke hat
 */
const ALL = [...PACKS, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, WASSER_PACK, PILZE_PACK];
const SAVED = { ...DUG, ...BUILT };
const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand'];
export const SEEDS = seedsFor(seedRange(1, 20), [1, 7, 42]);
export const worldFor = (seed: number) => worldOf(seed, ALL, SAVED);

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
 * auf höchstens 20 (#187 E1)
 */
const SETTLE: Readonly<Record<string, number>> = {
  schlitten: 135,
  raupe: 99,
  'traktor-tor': 174,
  'ballon-tor': 66,
  'ballon-fest': 159,
  'raupe-aussteigen': 106,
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
export const TRACKED: ReadonlySet<string> = new Set([
  'schlitten',
  'raupe',
  'hoehle',
  'grube',
  'rodel',
  'rutsche',
  'obsidian',
  'baumrutsche',
  'duenenrutsche',
  'muschelrutsche',
  'hutrutsche',
  'dattelbahn',
  'schneckenbahn',
  'krone',
  'seilzug',
]);

/** Die gezeichnete Hutrutsche an einem Feld ihrer Bahn: Startplatz (Moospolster auf dem Hut), Rinne, Moospolster */
const hutBoxes = (w: World, x: number, y: number): readonly Box[] => [
  ...startBoxes(w, w.cell(x, y), x, y),
  ...(hutrutscheBoxes(w, w.cell(x, y), x, y) ?? []),
];

/**
 * Die sichtbare Spur je Fahrt: Abstand (Felder) von der Spur zum gefahrenen Bogen bei Fortschritt `p` (größter Wert
 * zählt). Schlitten: die Kufen der Schneespur (`spurOf`) im Abstand `RUNNER` neben dem Bogen; Schneeraupe: die Piste
 * (`pisteOf`) unter dem Bogen, nur was gezeichnet wird (`railed`); Rodelreifen: die Rinne (`rinneOf`) unter dem Bogen. Höhlenbahn und Grubenbahn: die Punkte der Mittellinie des Gleises (`Rail.spots`, `Lane.spots`, daraus zeichnet es Schienen und Schwellen); Eichelgondel: das Seil über der Runde (`ropeAt`, Mitte eines Felds bei x + 0,5); Seilzug: das Seil hängt
 * senkrecht über dem Loch, der Bogen ist ein stiller Punkt dort
 */
export const TRACKS: Readonly<Record<string, (w: World, b: Bend, p: number, r: RideRoute) => number>> = {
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
  // Muschelrutsche (#235 W7): Startplatz und Rinne aus Muschelplatten je Feld der Bahn (`muschelBoxes`, die Rinne in der
  // Höhe längs des Bogens), dazu das Planschbecken am Ende; der nächste Punkt eines Bands zum Bogen, waagrecht gemessen
  muschelrutsche: (w, b, p, r) => {
    const boxes = new Map(r.path.map(([x, y]) => [`${x},${y}`, muschelBoxes(w, w.cell(x, y), x, y) ?? []]));
    return nearestBox(boxes, b, p);
  },
  // Hutrutsche (#298 PZ8): das Moospolster des Startplatzes auf dem Hut, die Rinne aus orangen Platten je Feld der Bahn
  // (`hutrutscheBoxes`, in der Höhe längs des Bogens) und das Moospolster am Ende; der nächste Punkt zum Bogen, waagrecht
  hutrutsche: (w, b, p, r) => {
    const boxes = new Map(r.path.map(([x, y]) => [`${x},${y}`, hutBoxes(w, x, y)]));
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
  // Schneckenbahn (#352 F5): die Moosbahn (`trackOf`, Blättchen quer und Moosstränge längs als glatte Stücke je Feld der
  // Runde), gemessen wie das Bohlengleis der Dattelbahn: wie weit der nächste Moosstrang vom Abstand
  // `SCHNECKE_GAUGE.gauge` neben dem Bogen abweicht
  schneckenbahn: (w, b, p) => {
    const at = b.curve.at(arcAt(b.arcs, p));
    const track = schneckeTrack(w);
    let best = Infinity;
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const rails = (track.get(`${Math.round(at.x) + dx},${Math.round(at.y) + dy}`) ?? []).filter(
          (q) => q[6] === PILZE_COLORS.bahn.moos[0],
        );
        for (const [x, y] of boxCentres(rails))
          best = Math.min(best, Math.abs(Math.hypot(x - at.x, y - at.y) - SCHNECKE_GAUGE.gauge));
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
export function boxPiece([bx, by, , bw, bd, , , , , , band]: Box): Piece {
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
export const PARTS: Readonly<Record<string, (w: World, r: RideRoute) => Piece[]>> = {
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
  muschelrutsche: (w, r) => r.path.flatMap(([x, y]) => (muschelBoxes(w, w.cell(x, y), x, y) ?? []).map(boxPiece)),
  hutrutsche: (w, r) => r.path.flatMap(([x, y]) => hutBoxes(w, x, y).map(boxPiece)),
  dattelbahn: (w) => mapPieces(bahnTrack(w)),
  schneckenbahn: (w) => mapPieces(schneckeTrack(w)),
  krone: (w) => ropeBoxes(w).map(boxPiece),
  seilzug: () => [],
};

/**
 * Mindesthalbmesser (Felder, `tightest` über den gefahrenen Bogen, auf dem die Spur liegt: `TRACKS`) je sichtbarer Spur:
 * `ROUND`. In engen Gängen begründet `ROUND_NARROW` (`NARROW`), nie weniger: Bis #197 H3 standen Spuren, die noch nicht
 * rund waren, mit dem Gemessenen in einer eigenen Liste; seit alle vier aus #197 rund sind, gibt es sie nicht mehr. Eine
 * neue Spur kommt nie in diese Liste: Sie ist rund, oder der Guard scheitert
 */
export const NARROW: Readonly<Record<string, string>> = {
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
export const TRACK_FILES: Readonly<Record<string, readonly string[]>> = {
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
  'scripts/games/worlds/pilze/mitwachsen-schneckenbahn-look.ts': ['schneckenbahn'],
  // das gemeinsame Gleis der Rundbahnen mit Halten (#352 F5): Bohlengleis der Dattelbahn, Moosbahn der Schneckenbahn
  'scripts/games/mitwachsen-ride-loop-look.ts': ['dattelbahn', 'schneckenbahn'],
  'scripts/games/worlds/wald/mitwachsen-gondel-seil-look.ts': ['krone'],
  // das gemeinsame Bild der Rutschen (#298 PZ8): Rinne der Muschel- und der Hutrutsche (`slideTrough`)
  'scripts/games/mitwachsen-ride-slide-look.ts': ['muschelrutsche', 'hutrutsche'],
};
/**
 * Dateien, die eine Strecke kennen und Quader zeichnen, aber keine Spur (begründet; Pfad relativ zu src): Fahrzeuge ohne
 * Spur und ihre Stationen. Sie bauen keine Feinteile (sonst gehören sie zu `TRACK_FILES`)
 */
export const NO_TRACK: Readonly<Record<string, string>> = {
  'scripts/games/worlds/wald/mitwachsen-gondel-look.ts':
    'Gondel und Station; das Seil zeichnet mitwachsen-gondel-seil-look.ts',
  'scripts/games/worlds/wolken/mitwachsen-blase-look.ts': 'Glitzerblase fliegt ohne Spur, Ring und Zahlensteine',
  'scripts/games/worlds/lava/mitwachsen-topf-look.ts': 'Topfboot schwimmt ohne Spur, Steg, Zahlensteine und Insel',
  'scripts/games/worlds/wasser/mitwachsen-wasser-boot-look.ts':
    'Glasbodenboot schwimmt ohne Spur; Möwenfelsen und Fenster unter Wasser liegen im Raster der Karte',
  'scripts/games/worlds/pilze/mitwachsen-schirmchen-look.ts':
    'Schirmchen fliegt ohne Spur (#352 F6); der große Pustepilz am Halt liegt im Raster der Karte',
};
/** Wo der Guard nach Quellen sucht, die Spuren zeichnen (relativ zu src) */
export const TRACK_DIRS = ['scripts/games', 'data/games', 'lib/games'];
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
export function sourceProblems(files: ReadonlyMap<string, string>, tracks = TRACK_FILES): string[] {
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
export const RADII = new Map<string, { least: number; seeds: Set<number> }>();

/** Der Mindesthalbmesser der Spur der Fahrt `id` */
export const roundOf = (id: string): number => (NARROW[id] ? ROUND_NARROW : ROUND);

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
export function gridOf(b: Bend, pieces: readonly Piece[]): { curved: number; grid: number } {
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
export function roundProblems(id: string, i: number, b: Bend, least: number, pieces: readonly Piece[]): string[] {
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
export type Journey = {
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

export const VEHICLES = vehiclesOf(ALL);
export const vehicle = (id: RideId) => VEHICLES.find((v) => v.spec.id === id)!;
/** Spielstand, mit dem jedes Fahrzeug seine gewöhnliche Strecke hat (alle Tore offen, Gleis gebaut, Gang gegraben) */
export const STATE = { packs: SAVED, openGates: OPEN };

/**
 * Gewöhnliche Strecken, die `STATE` allein nicht gibt: Glitzi fliegt nur gesattelt an einem Bett (`saddled`), als
 * Begleiter von Bett zu Bett (Lichtung ↔ Wolkenbett, `buddyRoute`); seine anderen Flüge stehen bei den `JOURNEYS`
 */
const ORDINARY: Partial<Record<RideId, (w: World) => (RideRoute | undefined)[]>> = {
  wolken: (w) => [buddyRoute(w, 'lichtung'), buddyRoute(w, 'wolken')],
  // das Muschelboot (#235 W10b) pendelt erst bei offenem Muscheltor (`STATE` hält es zu, wie im Spiel bis W11)
  muschelboot: (w) => [muschelbootRoute(w)],
  // Schnirkel (#298 PZ10) pendelt erst bei offenem Pilztor (`STATE` hält es zu, wie im Spiel bis PZ11)
  schnirkel: (w) => [schnirkelRoute(w)],
};

/** Die gewöhnlichen Fahrten der Fahrzeuge `vehicles`: je `RideId` ihre Strecke (`Vehicle.route`, sonst `ORDINARY`) */
export const rideJourneys = (vehicles: readonly Vehicle[]): Journey[] =>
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
export const JOURNEYS: Journey[] = [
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
  // die Fahrt der Öffnung des Muschelboots von allen sieben Betten (#235 W10b, Weg für W11), mit Halt vor dem Muscheltor
  {
    id: 'muschelboot-tor',
    vehicle: vehicle('muschelboot'),
    routes: (w) => MUSCHEL_BEDS.map((bett) => muschelTor(w, bett, muschelbootRoute(w)?.stops.home)),
  },
  // die Fahrt der Öffnung mit Schnirkel von allen acht Betten (#298 PZ11), mit Halt vor dem blauen Pilzhut am Pilztor
  {
    id: 'schnirkel-tor',
    vehicle: vehicle('schnirkel'),
    routes: (w) => SCHNIRKEL_TOR_BEDS.map((bett) => schnirkelTor(w, bett, schnirkelRoute(w)?.stops.home)),
  },
  // Glitzi liegt an jedem Bett (`packs.wolken.bett`, jede Gegend): erster Flug von dort, als Begleiter von dort, auch
  // vom Wolkenbett, und gerade über die Felsen (`glides`, wie `drache.route`). Ohne die Gegend in einer Gegend (#234
  // P3, die Pyramide von innen): Ohne ihren Schalter hat sie kein eigenes Bett, und Tiere kommen nicht hinein (P5)
  { id: 'glitzi-erstflug', vehicle: vehicle('wolken'), routes: (w) => OUT_BEDS.map((bett) => flightRoute(w, bett)) },
  {
    id: 'glitzi-begleiter',
    vehicle: vehicle('wolken'),
    routes: (w) => OUT_BEDS.flatMap((bett) => [buddyRoute(w, bett), buddyRoute(w, bett, true)]),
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
/**
 * Schleife mit Halten (#217 Aufgabe 8, die Dattelbahn; #235 W8, das Glasbodenboot): an jedem weiteren Halt hält sie sanft
 * (`haltEase`, wie die Fahr-Engine, `offEase` der `brakeOf` Felder) und fährt sanft weiter; geprüft je Halt die Einfahrt
 * und das Stück davor und danach
 */
const haltStops: NonNullable<Journey['stops']> = (r, v) =>
  (r.halts ?? []).map((at) => ({ at, d: offEase(brakeOf(r, speedOf(v.spec, r, 0))) }));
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
  // das Muschelboot hält auf der Fahrt der Öffnung vor dem Muscheltor (#235 W10b), über sein `ease`
  'muschelboot-tor': (r) => {
    const at = muschelHold(r);
    return at === undefined ? [] : [{ at, d: r.ease }];
  },
  // Schnirkel hält auf der Fahrt der Öffnung vor dem blauen Pilzhut am Pilztor (#298 PZ11), über ihr `ease`
  'schnirkel-tor': (r) => {
    const at = schnirkelHold(r);
    return at === undefined ? [] : [{ at, d: r.ease }];
  },
  dattelbahn: haltStops,
  glasboot: haltStops,
  schneckenbahn: haltStops,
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
export const PICTURE_SEEDS = [1, 7, 42, 287];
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
 * Fortschritt je Bild (1/60 s) einer Fahrt auf der Strecke `r` nach `to`, wie die Spielseite ihn zeichnet (`pictureOf`
 * ohne Tiere): für Tests, die das Bild einer Fahrt Bild für Bild lesen (die Rutschen, #352 F4)
 */
export const pictureFrames = (v: Vehicle, r: RideRoute, to: End, w: World): number[] => pictureOf(v, r, to, w, []).fine;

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
export const BUILDS = /\bstops: \{|: RideRoute = \{|\): RideRoute( \| (null|undefined))* \{/;

/** Alle Quelldateien des Spiels unter `dir` (ohne Tests und diese Maschinerie), Pfad relativ zu src/scripts/games */
export function sources(dir: string, base = dir): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return sources(p, base);
    const game = e.name.endsWith('.ts') && !e.name.endsWith('.test.ts') && e.name !== 'test-bogen-guard.ts';
    return game ? [p.slice(base.length + 1)] : [];
  });
}

/**
 * Was an den Feldern einer Strecke `r` der Fahrt `id` nicht stimmt (leer: alles gut): Jedes Feld, über das sie fährt
 * (`path`, auf dem Bogen die Felder unter ihm), ist Strecke (`on`): Dort wandert kein Tier hin, dorthin hüpft keins
 * beiseite, dort steigt niemand aus. Kein Warteplatz (`seats`) liegt darauf. Gilt für jede gewöhnliche Fahrt, ob schon
 * auf dem Bogen oder nicht (#175 D4: die Schneeraupe fuhr über Felder unter ihrem Bogen, die nicht Strecke waren)
 */
export function cellProblems(id: string, i: number, r: RideRoute): string[] {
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
export function problemsOf(journeys: readonly Journey[], w: World, seed?: number): string[] {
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
export function picturesOf(journeys: readonly Journey[], w: World, seed: number): string[] {
  const out: string[] = [];
  for (const j of journeys)
    j.routes(w).forEach((r, i) => {
      const b = r && bendFor(r);
      if (r && b) for (const to of ends(r, j.vehicle)) out.push(...pictureProblems(j, r, b, i, to, w));
    });
  if (process.env.D1_REPORT) appendFileSync(process.env.D1_REPORT, `${seed} Bild ${JSON.stringify(PICTURE)}\n`);
  return out;
}
