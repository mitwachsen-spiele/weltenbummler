// Guard „Alle Fahrzeuge so natürlich wie der Traktor“ (#175 Aufgabe D1, Entscheidung des Vaters vom 13.12.2026): Jedes
// Fahrzeug, Flugzeug und Reittier, mit dem die Figur reist (jede `RideId` aus data/games/mitwachsen-rides.ts und jede
// weitere Fahrt oder jeder Flug, `JOURNEYS`), fährt auf dem gemeinsamen Bogen-Modul (src/lib/games/bend.ts: Die Strecke
// ist dort mit ihrem Bogen aus `roundPath` eingetragen, `bendFor`) und fährt natürlich: Bild für Bild abgetastet, wie
// die Fahr-Engine fährt (`speedOf`, `stepAt`, sanft an und ab, langsam in Kurven), kein Knick (kein 90°-Haken), der
// Bogen nirgends enger als `MIN_RADIUS`, je Bild höchstens `MAX_TURN` Drehung und kein Sprung; hat es eine sichtbare
// Spur (Seil, Gleis, Rinne), liegt sie auf dem gefahrenen Bogen (`TRACKS`). Noch nicht umgestellte Fahrten stehen in
// `EXCEPTIONS` (mit jeder Aufgabe D2 bis D6 kürzer, D7 leer); eine neue `RideId` oder Fahrt, die weder dort steht noch
// den Nachweis bringt, lässt den Guard scheitern, ebenso ein Eintrag in `EXCEPTIONS`, der schon umgestellt ist.
// Ganze Welten mit allen Paketen: Stichprobe und Regressions-Seeds, im tiefen Lauf Seeds 1–20.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Fahren auf dem Bogen“)

import { appendFileSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { bendFor, liftBend, motionOf, rememberBend, type Bend } from '../../lib/games/bend';
import { arcAt, roundPath } from '../../lib/games/curve';
import { REGION_IDS } from '../../data/games/mitwachsen';
import { RIDES, type RideId } from '../../data/games/mitwachsen-rides';
import { speedOf, stepAt } from './worlds/fahrt/mitwachsen-ride-pace';
import { vehiclesOf, type End, type RideRoute, type Vehicle } from './mitwachsen-rider';
import type { State } from './mitwachsen-state';
import type { World } from './mitwachsen-world';
import type { Box } from './mitwachsen-view';
import {
  BAHN_PACK,
  BUILT,
  DUG,
  GRUBE_PACK,
  LAVA_PACK,
  PACKS,
  WALD_PACK,
  WOLKEN_PACK,
  seedRange,
  seedsFor,
  worldOf,
} from './test-worlds';
import { torRoute as traktorTor, BEDS as TRAKTOR_BEDS } from './worlds/wald/mitwachsen-traktor-tor';
import { traktorRoute } from './worlds/wald/mitwachsen-traktor';
import { feastRoute as ballonFeast, torRoute as ballonTor } from './worlds/lava/mitwachsen-ballon';
import { BEDS as BALLON_BEDS } from './worlds/lava/mitwachsen-puenktchen';
import { buddyRoute, feastRoute as dracheFeast, flightRoute, footRoute } from './worlds/wolken/mitwachsen-flight';
import { ropeAt } from './worlds/wald/mitwachsen-gondel-seil-look';
import { BAND_TEXEL, type BandBox } from '../../lib/games/band-fine';
import { RUNNERS, spurOf } from './worlds/eis/mitwachsen-sled-look';
import { pisteOf } from './worlds/eis/mitwachsen-cat-look';
import { rinneOf } from './worlds/eis/mitwachsen-tube-look';
import type { Route } from './worlds/eis/mitwachsen-sled-route';
import { shaftOf } from './worlds/wald/mitwachsen-seilzug';
import { obsidianRinne } from './worlds/lava/mitwachsen-lava-spielorte-look';
import { slideRinne } from './worlds/wolken/mitwachsen-spielorte-look';
import { rutscheBoxes } from './worlds/wald/mitwachsen-rutsche-look';

/** Alle Welt-Pakete, wie im Spiel; Gleis gebaut und Gang gegraben, damit jedes Fahrzeug eine Strecke hat */
const ALL = [...PACKS, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK];
const SAVED = { ...DUG, ...BUILT };
const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken', 'lava', 'wald'];
const SEEDS = seedsFor(seedRange(1, 20), [1, 7, 42]);
const worldFor = (seed: number) => worldOf(seed, ALL, SAVED);

/** So eng (Halbmesser, Felder) darf ein Bogen höchstens werden: der engste Bogen des Traktors (`LAST_BEND` 0,35) mit Rand */
const MIN_RADIUS = 0.3;
/**
 * So weit (Bogenmaß) dreht sich ein Fahrzeug von einem Bild (50 ms) zum nächsten höchstens: wie der Traktor (`TURN`
 * 0,085 im Bogen-Modul, gemessen beim Pendel 0,094) mit Rand
 */
const MAX_TURN = 0.12;
/**
 * Fahrten, die auf dem Bogen fahren, aber heute je Bild noch stärker drehen (gemessen über Seeds 1–20 und die
 * Regressions-Seeds, Grenze gemessen + 10 %), bis ihre Aufgabe sie nachbessert: Die Fahrt der Öffnung des Traktors
 * kriecht in engen Gängen (aus der Grotte, Seed 233: 0,259) mit nur halbem Tempo um Bögen von 0,35 bis 1 Feld (`paced`
 * bremst höchstens um `GAIT`); der Glutballon fährt bei der Öffnung und bei der Festfahrt ohne Langsamer in Kurven
 * (0,169 und 0,155, ohne `paced`, D6). Nie neue Einträge; eine Fahrt hier darf ihre Grenze nicht überschreiten
 */
const KNOWN_TURN: Readonly<Record<string, number>> = {
  'traktor-tor': 0.285,
  'ballon-tor': 0.186,
  'ballon-fest': 0.17,
};
/** So weit (Felder) springt es von einem Bild zum nächsten höchstens (8 Felder je Sekunde wären 0,4) */
const MAX_JUMP = 0.6;
/**
 * Weg in die Höhe (`Bend.lift`, der Seilzug): So weit (Blöcke) steigt oder sinkt es von einem Bild zum nächsten
 * höchstens, nicht schneller als Zug und Schlitten je Bild fahren (`FRAME_STEP` 0,4; gemessen 0,256), und so viel davon
 * im ersten und letzten Bild höchstens: sanft anziehen und absetzen (gemessen 0,15 und 0,12)
 */
const MAX_CLIMB = 0.4;
const EASED = 1 / 3;
/** Bilder je Takt (100 ms): 50 ms je Bild wie `TURN` im Bogen-Modul */
const FRAMES = 2;
/** So weit (Felder) darf die sichtbare Spur neben dem gefahrenen Bogen liegen (das Seil im Raster von einem Achtel) */
const TRACK_TOL = 0.13;

/**
 * Fahrten, die noch nicht auf dem gemeinsamen Bogen-Modul fahren (#175): Feld für Feld (track.ts) oder im Flug-Mittel
 * (flight.ts). Jede Aufgabe von #175 streicht ihre Einträge; D7 leert die Liste
 */
const EXCEPTIONS: Readonly<Record<string, string>> = {
  blase: 'D6 Glitzerblase',
  wolken: 'D6 Glitzis Flüge',
  'trage-berg': 'D6 Trage-Wölkchen',
  'trage-bluete': 'D6 Trage-Wölkchen',
  'glitzi-erstflug': 'D6 Glitzis erster Flug',
  'glitzi-begleiter': 'D6 Glitzi von Bett zu Bett',
  'glitzi-treppe': 'D6 Glitzi vom Wolkenbett zum Fuß der Treppe',
  'glitzi-fest': 'D6 Glitzis Festflug',
};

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
  'krone',
  'seilzug',
]);

/**
 * Die sichtbare Spur je Fahrt: Abstand (Felder) von der Spur zum gefahrenen Bogen bei Fortschritt `p` (größter Wert
 * zählt). Schlitten: die Kufen der Schneespur (`spurOf`) im Abstand `RUNNER` neben dem Bogen; Schneeraupe: die Piste
 * (`pisteOf`) unter dem Bogen; Rodelreifen: die Rinne (`rinneOf`) unter dem Bogen. Höhlenbahn und Grubenbahn: die Punkte der Mittellinie des Gleises (`Rail.spots`, `Lane.spots`, daraus zeichnet es Schienen und Schwellen); Eichelgondel: das Seil über der Runde (`ropeAt`, Mitte eines Felds bei x + 0,5); Seilzug: das Seil hängt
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
  // Schlitten (D4): die Kufenspur (`spurOf`, je Feld der Strecke die Texel der beiden Kufen); wie weit die nächste Kufe
  // vom Abstand `RUNNER` neben dem Bogen abweicht, über die Felder unter dem Schlitten und die Nachbarn
  schlitten: (w, b, p, r) => {
    const at = b.curve.at(arcAt(b.arcs, p));
    const i = Math.round(p);
    const spur = spurOf(r as Route, w);
    let best = Infinity;
    for (let k = Math.max(0, i - 2); k <= Math.min(r.path.length - 1, i + 2); k++)
      for (const [x, y] of texelCentres(r.path[k]!, spur[k] ?? []))
        best = Math.min(best, Math.abs(Math.hypot(x - at.x, y - at.y) - RUNNER));
    return best;
  },
  // Schneeraupe (D4): die Piste (`pisteOf`, Quader je Feld der Runde, auch über den Rand); die nächste Mitte eines
  // Texels der Piste zum Bogen unter der Raupe, über die Felder der Runde ringsum
  raupe: (w, b, p) => {
    const at = b.curve.at(arcAt(b.arcs, p));
    const piste = pisteOf(w);
    let best = Infinity;
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const cell: [number, number] = [Math.round(at.x) + dx, Math.round(at.y) + dy];
        for (const [x, y] of boxCentres(piste.get(cell.join(',')) ?? []))
          best = Math.min(best, Math.hypot(x - at.x, y - at.y));
      }
    return best;
  },
  // Rodelreifen (D4): die Rinne (`rinneOf`, Quader je Feld der Bahn); die nächste Mitte eines Texels zum Bogen
  rodel: (w, b, p) => {
    const at = b.curve.at(arcAt(b.arcs, p));
    const rinne = rinneOf(w);
    let best = Infinity;
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++)
        for (const [x, y] of boxCentres(rinne.get(`${Math.round(at.x) + dx},${Math.round(at.y) + dy}`) ?? []))
          best = Math.min(best, Math.hypot(x - at.x, y - at.y));
    return best;
  },
  // Obsidianrutsche (D5): die Rinne (`obsidianRinne`, Quader je Feld der Bahn); die nächste Mitte eines Texels zum Bogen
  obsidian: (w, b, p) => nearestBox(obsidianRinne(w), b, p),
  // Regenbogenrutsche (D5): die Rinne (`slideRinne`, Quader je Feld der Bahn); die nächste Mitte eines Texels zum Bogen
  rutsche: (w, b, p) => nearestBox(slideRinne(w), b, p),
  // Baumrutsche (D5): Startbrett, Rinne und Laubkissen je Feld der Bahn (`rutscheBoxes`, die Rinne in der Höhe längs des
  // Bogens); die nächste Mitte eines Texels zum Bogen, waagrecht gemessen
  baumrutsche: (w, b, p, r) => {
    const boxes = new Map(r.path.map(([x, y]) => [`${x},${y}`, rutscheBoxes(w, w.cell(x, y), x, y) ?? []]));
    return nearestBox(boxes, b, p);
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

/** Abstand (Felder) vom Bogen bei Fortschritt `p` zur nächsten Mitte eines Texels der Quader `boxes` (je Feld "x,y") ringsum */
function nearestBox(boxes: ReadonlyMap<string, readonly Box[]>, b: Bend, p: number): number {
  const at = b.curve.at(arcAt(b.arcs, p));
  let best = Infinity;
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++)
      for (const [x, y] of boxCentres(boxes.get(`${Math.round(at.x) + dx},${Math.round(at.y) + dy}`) ?? []))
        best = Math.min(best, Math.hypot(x - at.x, y - at.y));
  return best;
}

/** So weit (Felder) liegt jede Kufe der Schneespur neben dem Bogen (Mitte der Streifen `RUNNERS`) */
const RUNNER = (RUNNERS[1]!.from + RUNNERS[1]!.to) / 2;

/** Mitten der Texel der Quader `boxes` eines Felds `cell` (Felder, Mitte eines Felds bei ganzen Zahlen) */
function texelCentres(cell: readonly [number, number], boxes: readonly BandBox[]): [number, number][] {
  const out: [number, number][] = [];
  for (const [col, row, w, d] of boxes)
    for (let i = 0; i < w; i++)
      for (let j = 0; j < d; j++)
        out.push([cell[0] - 0.5 + (col + i + 0.5) * BAND_TEXEL, cell[1] - 0.5 + (row + j + 0.5) * BAND_TEXEL]);
  return out;
}

/** Mitten der Texel der Quader `boxes` (wie gezeichnet, Ecke eines Felds bei ganzen Zahlen) in Feldern des Bogens */
function boxCentres(boxes: readonly Box[]): [number, number][] {
  const out: [number, number][] = [];
  for (const [bx, by, , bw, bd] of boxes)
    for (let i = 0; i < Math.round(bw / BAND_TEXEL); i++)
      for (let j = 0; j < Math.round(bd / BAND_TEXEL); j++)
        out.push([bx - 0.5 + (i + 0.5) * BAND_TEXEL, by - 0.5 + (j + 0.5) * BAND_TEXEL]);
  return out;
}

/** Eine Fahrt: ihre Kennung, das Fahrzeug (Tempo) und ihre Strecken in einer Welt (leer: gibt es in dieser Welt nicht) */
type Journey = { id: string; vehicle: Vehicle; routes(w: World): (RideRoute | undefined)[] };

const VEHICLES = vehiclesOf(ALL);
const vehicle = (id: RideId) => VEHICLES.find((v) => v.spec.id === id)!;
/** Spielstand, mit dem jedes Fahrzeug seine gewöhnliche Strecke hat (alle Tore offen, Gleis gebaut, Gang gegraben) */
const STATE = { packs: SAVED, openGates: OPEN };

/** Jede `RideId` mit ihrer gewöhnlichen Strecke (`Vehicle.route`) */
const RIDE_JOURNEYS: Journey[] = RIDES.map((spec) => ({
  id: spec.id,
  vehicle: vehicle(spec.id),
  routes: (w) => [vehicle(spec.id).route(w, STATE)],
}));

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

/** Die Fortschritte je Bild einer Fahrt nach `to`, wie die Fahr-Engine fährt (Tempo, sanft an und ab, Kurven), `FRAMES` je Takt */
function framesOf(v: Vehicle, r: RideRoute, to: End): number[] {
  const len = r.path.length - 1;
  const ride = { pos: 0, speed: speedOf(v.spec, r, 0), to };
  const out = [0];
  for (let n = 0; ride.pos < len && n < 20_000; n++) {
    const step = stepAt(r, ride, len);
    const next = len - ride.pos - step < 1e-6 ? len : ride.pos + step;
    for (let k = 1; k <= FRAMES; k++) out.push(ride.pos + ((next - ride.pos) * k) / FRAMES);
    ride.pos = next;
  }
  return out;
}

/**
 * Die Richtungen, in die eine Strecke gefahren wird: hin, und zurück, wenn sie kein Rundkurs, keine Einbahn und kein
 * Fahrzeug nur bergab ist (`RideSpec.slide`: zurück an den Start kommt es nur im Bild, am Seil, #175 D4)
 */
const ends = (r: RideRoute, v: Vehicle): End[] => (r.loop || r.oneway || v.spec.slide ? ['out'] : ['out', 'home']);

/**
 * Dateien, die heute Strecken bauen, ohne sie im Bogen-Modul einzutragen (zu den `EXCEPTIONS`); eine neue Datei, die
 * eine Strecke (`RideRoute`) baut, trägt sie mit `rememberBend` ein
 */
const EXCEPTION_FILES: ReadonlySet<string> = new Set([
  'worlds/wolken/mitwachsen-blase.ts',
  'worlds/wolken/mitwachsen-ferry.ts',
  'worlds/wolken/mitwachsen-flight.ts',
]);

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

/** Die Kennungen der gewöhnlichen Fahrten (`RIDES`) */
const RIDE_IDS: ReadonlySet<string> = new Set(RIDES.map((r) => r.id));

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
 * Was an den Fahrten `journeys` in der Welt `w` nicht stimmt (leer: alles gut): keine Strecke, nicht im Bogen-Modul
 * eingetragen, ein Haken, zu viel Drehung oder Weg je Bild, zurück, Spur neben dem Bogen; eine Ausnahme aus
 * `exceptions`, die schon auf dem Bogen fährt. Mit `seed` und `D1_REPORT` schreibt es die Messung in diese Datei
 */
function problemsOf(
  journeys: readonly Journey[],
  w: World,
  exceptions: Readonly<Record<string, string>>,
  seed?: number,
): string[] {
  const out: string[] = [];
  const report: Record<string, unknown> = {};
  for (const j of journeys) {
    const routes = j.routes(w).filter((r): r is RideRoute => !!r);
    if (RIDE_IDS.has(j.id)) routes.forEach((r, i) => out.push(...cellProblems(j.id, i, r)));
    if (exceptions[j.id]) {
      if (routes.length && routes.every((r) => bendFor(r)))
        out.push(`${j.id}: fährt schon auf dem Bogen, aus EXCEPTIONS streichen`);
      continue;
    }
    if (!routes.length) out.push(`${j.id}: keine Strecke`);
    const mine: Measured[] = [];
    routes.forEach((r, i) => {
      const b = bendFor(r);
      if (!b) return void out.push(`${j.id}#${i}: nicht im Bogen-Modul eingetragen`);
      for (const to of ends(r, j.vehicle)) {
        const m = { id: j.id, to, i, ...motionOf(b, framesOf(j.vehicle, r, to), to === 'home') };
        mine.push(m);
        const at = `${j.id}#${i} ${to}`;
        if (m.radius < MIN_RADIUS) out.push(`${at}: Haken, Halbmesser ${m.radius.toFixed(3)}`);
        if (m.turn > (KNOWN_TURN[j.id] ?? MAX_TURN)) out.push(`${at}: Drehung je Bild ${m.turn.toFixed(3)}`);
        if (m.jump > MAX_JUMP) out.push(`${at}: Sprung je Bild ${m.jump.toFixed(3)}`);
        if (m.back > 1e-9) out.push(`${at}: zurück ${m.back.toFixed(3)}`);
        if (b.lift) {
          if (!(m.climb > 0)) out.push(`${at}: steigt nicht`);
          if (m.climb > MAX_CLIMB) out.push(`${at}: Höhe je Bild ${m.climb.toFixed(3)}`);
          if (Math.max(m.start, m.end) > EASED * m.climb)
            out.push(`${at}: ohne sanftes Anziehen und Absetzen (${m.start.toFixed(3)}, ${m.end.toFixed(3)})`);
        }
      }
      const track = TRACKS[j.id];
      if (track) {
        let off = 0;
        for (let p = 0; p <= r.path.length - 1; p += 0.25) off = Math.max(off, track(w, b, p, r));
        if (off > TRACK_TOL) out.push(`${j.id}#${i}: Spur ${off.toFixed(2)} Felder neben dem Bogen`);
      }
    });
    report[j.id] = mine;
  }
  if (seed !== undefined && process.env.D1_REPORT)
    appendFileSync(process.env.D1_REPORT, `${seed} ${JSON.stringify(report)}\n`);
  return out;
}

describe('Guard: alle Fahrten auf dem gemeinsamen Bogen-Modul', () => {
  it('jede RideId hat ein Fahrzeug in den Paketen, und jedes Fahrzeug eine RideId', () => {
    expect(VEHICLES.map((v) => v.spec.id).sort()).toEqual(RIDES.map((r) => r.id).sort());
  });

  it('jede RideId ist eine Fahrt des Guards; die Ausnahmen nennen nur bekannte Fahrten', () => {
    const known = new Set(JOURNEYS.map((j) => j.id));
    expect(RIDES.map((r) => r.id).filter((id) => !known.has(id))).toEqual([]);
    expect(Object.keys(EXCEPTIONS).filter((id) => !known.has(id))).toEqual([]);
    expect(Object.keys(KNOWN_TURN).filter((id) => !known.has(id) || EXCEPTIONS[id])).toEqual([]);
    // eine Fahrt mit sichtbarer Spur, die auf dem Bogen fährt, bringt den Nachweis für ihre Spur mit
    expect([...TRACKED].filter((id) => !EXCEPTIONS[id] && !TRACKS[id])).toEqual([]);
  });

  it('jede Datei, die eine Strecke baut, trägt sie im Bogen-Modul ein oder steht bei den Ausnahmen', () => {
    const root = join(process.cwd(), 'src/scripts/games');
    const builds = sources(join(root, 'worlds')).map((f) => `worlds/${f}`);
    const found = builds.filter((f) => BUILDS.test(readFileSync(join(root, f), 'utf8')));
    expect(found.length).toBeGreaterThan(EXCEPTION_FILES.size);
    const bad = found.filter(
      (f) => !EXCEPTION_FILES.has(f) && !readFileSync(join(root, f), 'utf8').includes('rememberBend'),
    );
    expect(bad).toEqual([]);
    // eine Ausnahme, die schon einträgt oder keine Strecke mehr baut: streichen
    const stale = [...EXCEPTION_FILES].filter(
      (f) => !found.includes(f) || readFileSync(join(root, f), 'utf8').includes('rememberBend'),
    );
    expect(stale).toEqual([]);
  });

  it.each(SEEDS)('Seed %i: jede Fahrt ohne Ausnahme fährt auf dem Bogen und natürlich', (seed) => {
    expect(problemsOf(JOURNEYS, worldFor(seed), EXCEPTIONS, seed)).toEqual([]);
  });

  it('der Guard schlägt an: ohne Eintrag, mit Haken, ruckiger Weg in die Höhe, eine Ausnahme schon auf dem Bogen', () => {
    const w = worldFor(SEEDS[0]!);
    const real = vehicle('traktor').route(w, STATE)!;
    // dieselbe Strecke als neues Objekt: nicht im Bogen-Modul eingetragen (eine neue RideId ohne Nachweis)
    const bare: Journey = { id: 'neu', vehicle: vehicle('traktor'), routes: () => [{ ...real }] };
    expect(problemsOf([bare], w, {})).toEqual(['neu#0: nicht im Bogen-Modul eingetragen']);
    expect(problemsOf([{ ...bare, routes: () => [] }], w, {})).toEqual(['neu: keine Strecke']);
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
    const bad = problemsOf([{ ...bare, routes: () => [hook] }], w, {});
    expect(bad.some((m) => m.includes('Haken'))).toBe(true);
    expect(bad.some((m) => m.includes('Drehung'))).toBe(true);
    // ein Weg in die Höhe ohne sanftes Anziehen und zu schnell: zwei Felder, 40 Blöcke hoch, ohne `ease`
    const lift = rememberBend<RideRoute>(
      { ...real, path: [real.path[0]!, real.path[0]!, real.path[0]!], seen: undefined, slow: undefined, ease: 0 },
      liftBend(real.path[0]!, 2, 40),
    );
    const jerky = problemsOf([{ ...bare, routes: () => [lift] }], w, {});
    expect(jerky.some((m) => m.includes('Höhe je Bild'))).toBe(true);
    expect(jerky.some((m) => m.includes('sanftes Anziehen'))).toBe(true);
    // eine Ausnahme, die schon auf dem Bogen fährt
    const done: Journey = { id: 'fertig', vehicle: vehicle('traktor'), routes: () => [real] };
    expect(problemsOf([done], w, { fertig: 'D9' })).toEqual([
      'fertig: fährt schon auf dem Bogen, aus EXCEPTIONS streichen',
    ]);
  });
});
