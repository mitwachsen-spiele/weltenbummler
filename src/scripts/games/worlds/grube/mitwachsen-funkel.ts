// Das Grubenbähnchen Funkel – rein, ohne DOM: was das Paket der Grubenbahn in die Grotte legt (`layGrube`,
// `WorldPack.lay`) und was die Fahr-Engine (Paket der Fahrzeuge, worlds/fahrt/) über das Bähnchen wissen muss (`funkel`,
// `WorldRules.vehicle`). Die Grotte hält seine Schleife frei und markiert sie (`Cell.lane`, worlds/hoehle/mitwachsen-lane.ts);
// dieses Paket rechnet nur aus diesen Feldern und importiert das Paket der Höhle nicht. Vor dem Graben (kein Eintrag
// `packs.fahrt.grube`) legt es nichts: Gang und Nachbarn bleiben Fels. Ist der Gang gegraben (Stufe `bereit`), liegt das
// schmale Gleis auf der ganzen Runde, seit #175 Aufgabe D3 auf einem Bogen (gemeinsames Bogen-Modul,
// mitwachsen-grube-bend.ts: `Cell.ride` auf den Feldern unter dem Bogen, Platz in der Runde, Punkte der Mittellinie und
// feines Gleis in `Lane.bent`, `spots`, `fine`), Gang und Nachbarn sind Grottenboden; fest für Füße bleibt die Schranke
// an den beiden Enden des Gangs: wo das Gleis sie quert, die Klingeltore (`Cell.chimeGate`: Läuft die Figur dagegen,
// klingt das Tor, `ringGate`), sonst die Pfosten daneben, dazu die Zaunkristalle zur Höhle hin. Funkel fährt auf
// demselben Bogen wie der Traktor (`rememberBend`, langsamer in engen Bögen). So kommt man zu Fuß
// nie in den Gang, nur mit dem Bähnchen; gesperrt ist dabei nichts, was zählt (keine Tiere, nichts zum Sammeln).
// Funkel erscheint nie von selbst: Der Maulwurf gräbt den Gang (mitwachsen-dig.ts), mit ihm kommt der Klangstein `grube`
// am Ende des Bahnsteigs (`grubeStone`); fahren tut es zuerst niemand, die Lampe ist sein Gesicht. Lok und zwei Wagen belegen am Halt drei Felder des Gleises, die Figur sitzt im ersten Wagen hinter der Lok.
// Eine Runde fährt immer vorwärts und kommt am selben Halt wieder an (`RideRoute.loop`); ausgestiegen wird auf den
// Bahnsteig an der Tür. Nach der ersten Fahrt hat die Tür keinen goldenen Rahmen mehr (`gefahren`, gespeichert).
// Spezifikation: docs/specs/mitwachsen.md („Die Grubenbahn Funkel“)

import type { Point } from '../../../../data/games/mitwachsen';
import { radiusOf } from '../../../../lib/games/curve';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import type { StoryId } from '../../../../data/games/mitwachsen-stories';
import { FENCE_CRYSTAL } from '../../../../data/games/worlds/grube/mitwachsen-funkel-model';
import { ROUND_NARROW, SLOW_WIDTH, paced, rememberBend, sharpAt } from '../../../../lib/games/bend';
import type { Fine as RailBox } from '../../../../lib/games/rail-fine';
import type { Cell } from '../../mitwachsen-cell';
import type { Laid, WorldRules } from '../../mitwachsen-pack-types';
import { rank, stageOf, withRide, withRidden } from '../../mitwachsen-ride-save';
import { MAX_LAPS, lapsIn, type RideRoute, type Rider, type Vehicle } from '../../mitwachsen-rider';
import type { World } from '../../mitwachsen-world';
import { bendLoop, spotsCurve, stairLoop, type LoopGround, type LoopLay } from './mitwachsen-grube-bend';

/**
 * So weit (Felder längs des Bogens) fahren Lok und hinterer Wagen vor und hinter dem Sitz (je ein Feld, wie am Halt):
 * Dreht die Lok in einen Bogen, fährt Funkel schon langsam (`paced`, `sharpAt` im Bogen-Modul, #175 Aufgabe D3)
 */
export const FUNKEL_HITCH = 1;
/**
 * Bögen mindestens so weit (Halbmesser, Felder) fährt Funkel ohne Langsamer an engen Stellen (`sharpAt`): Bis dorthin
 * hält schon das Tempo je Feld (`paced`) die Drehung je Bild unter `TURN`; erst engere Bögen im Gang brauchen das weiche
 * Langsamer (wie der Zug, `TRAIN_WIDE`)
 */
export const FUNKEL_WIDE = 2;
/** Über so viele Felder fährt es am Halt sanft an und hält sanft (`RideRoute.ease`), auch zwischen zwei Runden */
export const FUNKEL_EASE = 5;
/** Funkel in `RIDES` */
export const FUNKEL = RIDES.find((r) => r.id === 'grube')!;
/** Feld des Sitzes auf dem Gleis des Halts, vom ersten Feld in Fahrtrichtung an (der hintere Wagen steht eins davor) */
export const SEAT = 5;
/** So viele Warteplätze auf dem Bahnsteig für folgende Tiere */
const WAIT = 8;
/** So weit ums Höhlenbett wird nach dem Halt gesucht (er liegt etwa 16 Felder weg) */
const SEARCH = 30;
/** Richtungen des Gleises: Buchstabe und Schritt */
const STEPS: readonly (readonly [string, number, number])[] = [
  ['n', 0, -1],
  ['e', 1, 0],
  ['s', 0, 1],
  ['w', -1, 0],
];

const key = (x: number, y: number) => `${x},${y}`;
const near8 = (x: number, y: number) =>
  [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx): Point => [x + dx, y + dy])).filter(([a, b]) => a !== x || b !== y);

/** Ist der Gang gegraben (Funkel ist da, ab Stufe `bereit`)? */
export const dug = (packs: Readonly<Record<string, unknown>>) => rank(stageOf(packs, FUNKEL.id)) >= rank('bereit');

/**
 * Das zuletzt gelegte Gleis der Runde (`layGrube`): Seed und wie es liegt (`LoopLay.how`; seit #197 H3 in jeder Welt
 * `slant`, sonst fiel `bendLoop` auf den alten Weg mit engen Ecken zurück). Nur für die Tests
 */
export const lastLoop: { seed: number; how: LoopLay['how'] | undefined } = { seed: Number.NaN, how: undefined };

/**
 * Das Gleis der Grubenbahn legen (`WorldPack.lay`): erst, wenn der Gang gegraben ist (`dug`); vorher bleibt alles, wie
 * die Grotte es gebaut hat. Erst gräbt es den Gang (Gang und Nachbarn Boden, die Enden Klingeltore, neben offenem Gleis
 * Pfosten, die Zaunkristalle), dann legt es das Gleis auf den Bogen (#175 Aufgabe D3, `bendLoop`): auf die Felder unter
 * dem Bogen, mit den Punkten der Mittellinie und dem feinen Gleis. Liefert den Klangstein am Grubenhalt (`grube`, kommt
 * mit dem Graben; `grubeStone`)
 */
export function layGrube(laid: Laid): [StoryId, Point][] {
  if (!dug(laid.packs)) return [];
  const lane: [Point, Cell][] = [];
  for (const [k, c] of laid.map)
    if (c.lane?.ride === FUNKEL.id) lane.push([k.split(',').map(Number) as unknown as Point, c]);
  const track = lane.filter(([, c]) => c.lane!.at !== undefined).sort(([, a], [, b]) => a.lane!.at! - b.lane!.at!);
  if (track.length <= SEAT + 2) return [];
  const gang = track.filter(([, c]) => c.lane!.part === 'gang');
  // die beiden Enden des Gangs sind die Klingeltore: am Eingang (`in`, zuerst gefahren) und am Ausgang (`out`)
  const ends = new Map<string, 'in' | 'out'>();
  if (gang[0]) ends.set(key(...gang[0][0]), 'in');
  if (gang.at(-1)) ends.set(key(...gang.at(-1)![0]), 'out');
  const bar = digGang(laid, lane, track, ends);
  const bent = layBent(
    laid.map,
    track.map(([p]) => p),
    bar,
  );
  Object.assign(lastLoop, { seed: laid.seed, how: bent.how });
  // die Schranke nach dem Bogen (#175 D3): Wo das Gleis sie quert, ist sie Klingeltor (fest für Füße, Funkel fährt
  // hindurch; meist das Ende des Gangs, sonst ein Pfosten daneben, je Ende ein Feld, `LoopGround.gate`, selten zwei
  // hintereinander, jedes mit eigenem Tor im Bild), sonst bleibt sie Fels wie vor dem Graben
  const onBent = new Set(bent.path.map((p) => key(...p)));
  for (const [k, b] of bar) laid.map.set(k, onBent.has(k) ? { ...floor(b.was, true), chimeGate: b.end } : b.was);
  const cells = bent.path.slice(0, -1);
  cells.forEach((p, i) => {
    const c = laid.map.get(key(...p))!;
    const own = c.lane ?? { ride: FUNKEL.id, part: 'open' as const };
    const fine = bent.fine[i] ?? [];
    laid.map.set(key(...p), {
      ...c,
      ride: FUNKEL.id,
      lane: { ...own, bent: i, spots: bent.spots[i] ?? [], ...(fine.length && { fine }) },
    });
  });
  const stone = grubeStone(laid.map, cells[0]);
  if (!stone) return [];
  laid.map.set(key(...stone), {
    ...laid.map.get(key(...stone))!,
    deco: 'klangstein',
    solid: true,
    story: 'grube',
    tufts: undefined,
  });
  lapStones(laid.map, cells[0]!, stone).forEach((p, i) =>
    laid.map.set(key(...p), {
      ...laid.map.get(key(...p))!,
      deco: 'lapstone',
      solid: true,
      note: i + 1,
      tufts: undefined,
    }),
  );
  return [['grube', stone]];
}

/** Gegraben wird der Fels Boden: ohne den Rand der Wand (Tiefstein, worlds/hoehle/mitwachsen-cave-rim.ts) */
const floor = (c: Cell, solid: boolean): Cell => ({ ...c, h: 1, deco: null, region: 'hoehle', solid, rim: undefined });

/** Ein Feld der Schranke an einem Ende des Gangs: zu welchem Ende es gehört, was vor dem Graben dort war */
type Bar = { end: 'in' | 'out'; was: Cell };

/**
 * Den Gang graben (vor dem Gleis): Gang und Nachbarn werden Boden, die Zaunkristalle kommen. Liefert die Schranke
 * zwischen offener Grotte und Gang: die beiden Enden des Gangs (`ends`) und die Pfosten daneben (Nachbarn des Gangs
 * neben offenem Gleis), jedes Feld zum Ende, dem es am nächsten liegt. Zu Fuß kommt man nur durch sie in den Gang; bis
 * das Gleis liegt, ist sie Boden (der Bogen darf hindurch)
 */
function digGang(
  laid: Laid,
  lane: readonly [Point, Cell][],
  track: readonly [Point, Cell][],
  ends: ReadonlyMap<string, 'in' | 'out'>,
): Map<string, Bar> {
  const onTrack = new Map(track.map(([p, c]) => [key(...p), c.lane!.part]));
  const bar = new Map<string, Bar>();
  const gates = [...ends].map(([k, end]) => ({ at: k.split(',').map(Number) as unknown as Point, end }));
  const far = (a: Point, [x, y]: Point) => Math.max(Math.abs(a[0] - x), Math.abs(a[1] - y));
  const endOf = (p: Point) => gates.reduce((a, g) => (far(g.at, p) < far(a.at, p) ? g : a)).end;
  for (const [p, c] of track) {
    if (c.lane!.part !== 'gang') continue;
    const end = ends.get(key(...p));
    if (end) bar.set(key(...p), { end, was: c });
    laid.map.set(key(...p), floor(c, false));
  }
  for (const [p, c] of lane) {
    if (c.lane!.part === 'fence')
      laid.map.set(key(...p), { ...c, deco: 'crystalbush', solid: true, color: FENCE_CRYSTAL });
    else if (c.lane!.part === 'side') {
      // Nachbarn des Gangs werden Boden, neben offenem Gleis sind sie die Pfosten der Tore
      if (near8(...p).some((q) => onTrack.get(key(...q)) === 'open') && gates.length)
        bar.set(key(...p), { end: endOf(p), was: c });
      laid.map.set(key(...p), floor(c, false));
    }
  }
  return bar;
}

/**
 * So viele Felder am Anfang und am Ende des geraden Stücks am Halt darf der Bogen schon verlassen (so biegt er weich
 * ein und aus); dazwischen liegt er genau auf den Feldern (Lok, Sitz und hinterer Wagen stehen dort). Seit #197 H3 drei
 * (vorher zwei): So beginnt die Ecke am Ende des Halts als Bogen von 3 Feldern. Die Grotte plant das Gleis mit denselben
 * Zahlen (`PLAN_LAY` in worlds/hoehle/mitwachsen-lane.ts, geprüft in mitwachsen-bogen-guard.test.ts)
 */
export const HALT_EASE = 3;

/**
 * Das Gleis der Runde auf dem Bogen (`bendLoop`) in der gegrabenen Grotte `map`, aus der geplanten Runde `track` (ab
 * dem ersten Feld des Halts, `Lane.at`) und der Schranke an den Enden des Gangs `bar` (Tore und Pfosten: Der Bogen darf
 * hindurch, Schienen und Schwellen ragen nicht darüber, je Ende quert er möglichst nur eins, `GATE_TIGHT`): vom Sitz einmal herum zurück zum Sitz. Fest liegt das gerade Stück am Halt (Felder der Runde mit Bahnsteig
 * daneben, ohne `HALT_EASE` an seinen Enden, mindestens Lok, Sitz und hinterer Wagen). Geht der Bogen nirgends, bleibt
 * das Gleis auf der Treppe mit engen Bögen
 */
function layBent(map: ReadonlyMap<string, Cell>, track: readonly Point[], bar: ReadonlyMap<string, Bar>): LoopLay {
  const n = track.length;
  const g = [...track.slice(SEAT), ...track.slice(0, SEAT), track[SEAT]!];
  const at = (x: number, y: number) => map.get(key(x, y));
  // das gerade Stück am Halt: Felder der Runde ab dem ersten mit Bahnsteig daneben
  let halt = 0;
  while (halt < n && STEPS.some(([, dx, dy]) => at(track[halt]![0] + dx, track[halt]![1] + dy)?.stop === FUNKEL.id))
    halt++;
  const lo = Math.min(SEAT - 1, HALT_EASE);
  const hi = Math.max(SEAT + 1, halt - 1 - HALT_EASE);
  const fixed = (i: number) => {
    const t = i === g.length - 1 ? SEAT : (i + SEAT) % n;
    return t >= lo && t <= hi;
  };
  // durch die Mitten der Klingeltore (die Enden des Gangs) und des offenen Felds davor bzw. danach (#197 H3): Dort läuft
  // das Gleis gerade durch die Schranke, Schienen und Schwellen bleiben von den Pfosten weg
  const ends = track.flatMap((p, t) => (bar.get(key(...p))?.was.lane?.part === 'gang' ? [t] : []));
  const pins = new Set(
    ends.length === 2 ? [ends[0]! - 1, ends[0]!, ends[0]! + 1, ends[1]! - 1, ends[1]!, ends[1]! + 1] : [],
  );
  const pinned = (i: number) => fixed(i) || pins.has(i === g.length - 1 ? SEAT : (i + SEAT) % n);
  // frei für den Bogen: Felder der Schleife, die nach dem Graben Boden sind (Gleis, Platz daneben, Gang und Nachbarn,
  // die Schranke an den Enden des Gangs), nie die Zaunkristalle
  const free = (x: number, y: number) => {
    const c = at(x, y);
    return !!c && c.lane?.ride === FUNKEL.id && c.lane.part !== 'fence' && !c.solid;
  };
  const foot = (x: number, y: number) => {
    const c = at(x, y);
    if (!c) return false;
    if (bar.has(key(x, y))) return false; // bleibt Fels, wo das Gleis die Schranke nicht quert
    if (c.lane?.ride === FUNKEL.id) return c.lane.part !== 'fence' && !c.solid;
    return c.region === 'hoehle' && !c.solid && !c.deco && !c.portal && !c.gate && !c.rail && c.ground !== 'water';
  };
  const gate = (x: number, y: number) => bar.get(key(x, y))?.end;
  const ground: LoopGround = { fixed, pinned, free, foot, h: (x, y) => at(x, y)?.h ?? 0 };
  // je Ende quert der Bogen nur ein Feld der Schranke (`LoopGround.gate`). Selten geht das nur mit engen Bögen: Dann
  // bleibt der weite Bogen, und am Ende stehen zwei Tore hintereinander (jedes mit eigenem Körper, `gangOf`)
  const one = bendLoop(g, { ...ground, gate });
  const wide = !one || radiusOf(one.curve) < GATE_TIGHT ? bendLoop(g, ground) : undefined;
  const laid = wide && (!one || radiusOf(wide.curve) > radiusOf(one.curve)) ? wide : one;
  return laid ?? stairLoop(g, ground);
}

/**
 * Enger als so (Halbmesser, Felder) soll der Bogen nicht werden, nur damit das Gleis je Ende ein einziges Feld der
 * Schranke quert: nie unter `ROUND_NARROW` (#197 H3; vorher 0,75). Seit H3 steht jedes Klingeltor auf einer Geraden und
 * das Gleis läuft genau durch seine Mitte (`pinned`): Über Seeds 1–900 quert es je Ende genau ein Feld der Schranke (bis
 * H3 in 6 von 300 Seeds zwei), die Regel greift in keiner Welt
 */
const GATE_TIGHT = ROUND_NARROW;

/**
 * Plätze der drei Zahlensteine am Grubenhalt (Issue 48, bis #76 vier), in der Reihenfolge 1 bis 3: in der äußeren Reihe des
 * Bahnsteigs (kein Gleis unter den acht Nachbarn), am Ende gegenüber vom Klangstein `stone`, weiter als `STONES_FROM_SEAT`
 * vom Sitz (kein Warteplatz, das Aussteigen bleibt frei). Im Bild von links nach rechts (bei einem Bahnsteig von Nord
 * nach Süd von oben nach unten). Die innere Reihe davor bleibt frei: Von dort und von außen läuft man hinein. Leer, wenn
 * keine drei Platz haben (`MAX_LAPS`)
 */
export function lapStones(map: ReadonlyMap<string, Cell>, seat: Point, stone: Point): Point[] {
  const far = ([x, y]: Point, [ox, oy]: Point) => Math.hypot(x - ox, y - oy);
  const outer: Point[] = [];
  for (const [k, c] of map) {
    if (c.stop !== FUNKEL.id || !standable(c) || c.deco || c.ride) continue;
    const p = k.split(',').map(Number) as unknown as Point;
    if (far(p, seat) > STONES_FROM_SEAT && !near8(...p).some((q) => map.get(key(...q))?.ride)) outer.push(p);
  }
  const picked = outer.sort((a, b) => far(b, stone) - far(a, stone) || a[0] - b[0] || a[1] - b[1]).slice(0, MAX_LAPS);
  return picked.length < MAX_LAPS ? [] : picked.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
/** So weit (Felder) stehen die Zahlensteine mindestens vom Sitz: hinter den Warteplätzen (der fernste liegt 2,24 weg) */
export const STONES_FROM_SEAT = 2.5;

const stones = new WeakMap<World, readonly Point[]>();
/** Die Zahlensteine einer Welt in der Reihenfolge 1 bis 3 (leer vor dem Graben oder ohne Grotte), je Welt einmal */
export function lapStonesOf(world: World, s: Pick<Rider, 'packs'>): readonly Point[] {
  const seat = funkelRoute(world, s)?.stops.home;
  if (!seat) return [];
  let found = stones.get(world);
  if (found) return found;
  const all: [number, Point][] = [];
  for (let dy = -8; dy <= 8; dy++)
    for (let dx = -8; dx <= 8; dx++) {
      const c = world.cell(seat[0] + dx, seat[1] + dy);
      if (c.deco === 'lapstone') all.push([c.note ?? 0, [seat[0] + dx, seat[1] + dy]]);
    }
  stones.set(world, (found = all.sort((a, b) => a[0] - b[0]).map(([, p]) => p)));
  return found;
}

/** So viele Runden sind für Funkel gewählt (ohne Wahl und nach dem Neuladen eine; höchstens `MAX_LAPS`) */
export const lapsOf = (s: Pick<Rider, 'laps'>) => lapsIn(s.laps?.[FUNKEL.id]);

/** So weit (Felder) steht der Klangstein am Grubenhalt mindestens vom Sitz: hinter den Warteplätzen, am Ende des Bahnsteigs */
export const STONE_FROM_SEAT = 4;
/** Kann man auf dem Feld stehen (frei, kein Wasser, kein Tor)? */
const standable = (c: Cell | undefined): c is Cell => !!c && !c.solid && c.ground !== 'water' && !c.gate;

/**
 * Platz des Klangsteins am Grubenhalt: auf dem Bahnsteig (`Cell.stop` `'grube'`; dort wohnt kein Tier, so nimmt er
 * keinem einen Wohnplatz) in seiner äußeren Reihe (kein Gleis unter den acht Nachbarn), mindestens `STONE_FROM_SEAT`
 * Felder vom Sitz (die Warteplätze und das Aussteigen bleiben frei), ringsum alle acht Nachbarn frei und auf derselben
 * Höhe (man kommt immer um ihn herum, er schneidet keinen Weg ab), nichts Gemiedenes (Plattform, Wiese, Torplatte,
 * Klangstein) näher als zwei Felder; davon das am Ende des Bahnsteigs, am weitesten vom Sitz. Undefined, wenn keins passt
 */
export function grubeStone(map: ReadonlyMap<string, Cell>, seat: Point | undefined): Point | undefined {
  if (!seat) return undefined;
  const kept = (c: Cell | undefined) => !!c && (!!c.portal || !!c.garden || !!c.plate || c.deco === 'klangstein');
  const fits = ([x, y]: Point) => {
    const c = map.get(key(x, y));
    if (!standable(c) || c.deco || c.ride || c.region !== 'hoehle') return false;
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const n = map.get(key(x + dx, y + dy));
        if (kept(n)) return false;
        if (Math.max(Math.abs(dx), Math.abs(dy)) > 1 || (!dx && !dy)) continue;
        if (!standable(n) || n.ride || n.h !== c.h) return false;
      }
    return true;
  };
  const far = ([x, y]: Point) => Math.hypot(x - seat[0], y - seat[1]);
  const platform: Point[] = [];
  for (const [k, c] of map) if (c.stop === FUNKEL.id) platform.push(k.split(',').map(Number) as unknown as Point);
  return platform
    .filter((p) => far(p) >= STONE_FROM_SEAT && fits(p))
    .sort((a, b) => far(b) - far(a) || a[0] - b[0] || a[1] - b[1])[0];
}

/**
 * Das Gleis der Runde in Reihe, aus den Feldern der Welt; leer ohne Gleis. `laid`: das gebaute Gleis auf dem Bogen, ab
 * dem Sitz (`Lane.bent` 0); sonst die künftige Runde, wie die Grotte sie markiert, ab dem ersten Feld des Halts
 * (`Lane.at` 0), auch vor dem Graben (für die Erdwelle, mitwachsen-dig.ts)
 */
function trackOf(world: World, laid = true): Point[] {
  const [bx, by] = world.homes.hoehle.bed;
  const placeAt = (x: number, y: number, i: number) => {
    const c = world.cell(x, y);
    if (c.lane?.ride !== FUNKEL.id) return false;
    return laid ? c.ride === FUNKEL.id && c.lane.bent === i : c.lane.at === i;
  };
  let start: Point | undefined;
  for (let y = by - SEARCH; y <= by + SEARCH && !start; y++)
    for (let x = bx - SEARCH; x <= bx + SEARCH && !start; x++) if (placeAt(x, y, 0)) start = [x, y];
  const track: Point[] = [];
  for (let p = start; p && track.length < 1000;) {
    track.push(p);
    const [x, y] = p;
    const i = track.length;
    p = STEPS.map(([, dx, dy]): Point => [x + dx, y + dy]).find(([a, b]) => placeAt(a, b, i));
  }
  return track;
}

/** Warteplätze auf dem Bahnsteig (`Cell.stop` `'grube'`), die nächsten zum Sitz zuerst */
export function platformNear(world: World, [sx, sy]: Point): Point[] {
  const out: { p: Point; d: number }[] = [];
  for (let dy = -4; dy <= 4; dy++)
    for (let dx = -4; dx <= 4; dx++) {
      const p: Point = [sx + dx, sy + dy];
      const c = world.cell(...p);
      if (c.stop === FUNKEL.id && !c.solid && !c.ride) out.push({ p, d: Math.hypot(dx, dy) });
    }
  return out.sort((a, b) => a.d - b.d).map((o) => o.p);
}

const lanes = new WeakMap<World, readonly Point[]>();
/**
 * Die künftige Runde in Reihe (vom ersten Feld des Halts an), auch vor dem Graben, wie die Grotte sie markiert
 * (`Cell.lane` mit `at`); leer ohne Grotte. Je Welt einmal
 */
export function laneOf(world: World): readonly Point[] {
  if (!world.spotsOf('hoehle').length) return [];
  let found = lanes.get(world);
  if (!found) lanes.set(world, (found = trackOf(world, false)));
  return found;
}

/** Ein Feld des Gleises, wie es nach dem Graben liegen wird (`plannedBent`): Platz, feines Gleis darauf */
export type PlannedRail = { at: Point; fine: readonly RailBox[] };
/** So viele Felder um die künftige Runde nimmt `plannedBent` mit: Schranke, Zaun, Bahnsteig und alles unter den Schienen */
const PLAN_MARGIN = 6;
const plans = new WeakMap<World, readonly PlannedRail[]>();

/**
 * Das Gleis auf dem Bogen, wie es nach dem Graben liegen wird, schon in der Welt vor dem Graben (für das Gleis, das der
 * Maulwurf hinter sich liegen lässt, mitwachsen-dig-look.ts): `layGrube` auf einer Kopie der Felder um die künftige
 * Runde, als wäre der Gang gegraben (Stufe `bereit`). Das ist deterministisch je Welt und liegt genau wie danach. In
 * Reihe vom Sitz an (`Lane.bent`); leer ohne Grotte oder vor dem Graben ohne Runde. Je Welt einmal
 */
export function plannedBent(world: World): readonly PlannedRail[] {
  const known = plans.get(world);
  if (known) return known;
  const lane = laneOf(world);
  const out: PlannedRail[] = [];
  if (lane.length) {
    const xs = lane.map(([x]) => x);
    const ys = lane.map(([, y]) => y);
    const map = new Map<string, Cell>();
    for (let y = Math.min(...ys) - PLAN_MARGIN; y <= Math.max(...ys) + PLAN_MARGIN; y++)
      for (let x = Math.min(...xs) - PLAN_MARGIN; x <= Math.max(...xs) + PLAN_MARGIN; x++)
        map.set(key(x, y), world.cell(x, y));
    layGrube({ seed: world.seed, map, gates: new Map(), beds: new Map(), packs: withRide({}, FUNKEL.id, 'bereit') });
    for (const [k, c] of map) {
      const i = c.ride === FUNKEL.id ? c.lane?.bent : undefined;
      if (i !== undefined) out[i] = { at: k.split(',').map(Number) as unknown as Point, fine: c.lane?.fine ?? [] };
    }
  }
  const found = out.filter(Boolean);
  plans.set(world, found);
  return found;
}

const routes = new WeakMap<World, RideRoute | null>();

/** Die Runde schließt sich: Das letzte Feld liegt neben dem ersten */
const closed = (t: readonly Point[]) => {
  const [a, b] = [t[0], t.at(-1)];
  return !!a && !!b && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;
};

/**
 * Strecke von Funkel in einer Welt (`Vehicle.route`, eine Schleife, `RideRoute.loop`): `path` vom Sitz (`SEAT` Felder
 * ins Gleis des Halts) einmal ganz herum zurück zum Sitz; am Halt Lok (davor), erster Wagen (Sitz) und zweiter Wagen
 * (dahinter) als `cars`, Warteplätze auf dem Bahnsteig. Undefined, solange der Gang nicht gegraben ist oder die Grotte
 * fehlt. Je Welt einmal
 */
export function funkelRoute(world: World, s: Pick<Rider, 'packs'>): RideRoute | undefined {
  if (!dug(s.packs) || !world.spotsOf('hoehle').length) return undefined;
  if (!routes.has(world)) routes.set(world, build(world));
  return routes.get(world) ?? undefined;
}

function build(world: World): RideRoute | null {
  const track = trackOf(world);
  if (track.length <= SEAT + 2 || !closed(track)) return null;
  const bend = spotsCurve(track.map((p) => world.cell(...p).lane?.spots ?? [p]));
  if (!bend) return null;
  const path = [...track, track[0]!];
  const seat = path[0]!;
  const cars = [path[1]!, seat, path.at(-2)!];
  const seats = platformNear(world, seat).slice(0, WAIT);
  // Tempo je Feld aus dem Bogen (#175 D3, wie Zug und Traktor): im Bild gleichmäßig, in engen Bögen langsamer, so dreht
  // es sich je Bild höchstens um `TURN`; Lok und hinterer Wagen hängen eine Wagenlänge vor und hinter dem Sitz
  const slow = dense(sharpAt(bend.curve, bend.arcs, FUNKEL_HITCH, FUNKEL_WIDE));
  const seen = paced(bend.curve, bend.arcs, slow, FUNKEL_HITCH, undefined, FUNKEL_EASE);
  const r: RideRoute = {
    path,
    stops: { home: seat, out: seat },
    shed: [],
    seats: { home: seats, out: seats },
    on: new Set(track.map((p) => key(...p))),
    cars: { home: cars, out: cars },
    ahead: 2,
    loop: true,
    ease: FUNKEL_EASE,
    seen,
    ...(slow.length && { slow: { at: slow, width: SLOW_WIDTH } }),
  };
  return rememberBend(r, bend);
}

/**
 * Die engen Stellen (`sharpAt`, je zwei Felder eine) dichter: zwischen zwei Nachbarn im Abstand von zwei Feldern eine
 * mehr, so bleibt Funkel durch einen engen Bogen im Gang ganz langsam (`dip` sinkt dort nicht nur an jeder zweiten Stelle)
 */
function dense(at: readonly number[]): number[] {
  const out: number[] = [];
  at.forEach((a, i) => {
    out.push(a);
    const b = at[i + 1];
    if (b !== undefined && b - a === 2) out.push(a + 1);
  });
  return out;
}

/** Aussteigen auf den Bahnsteig an der Tür: Felder des Bahnsteigs neben dem Sitz, die nächsten zuerst */
export function funkelExit(world: World, s: Pick<Rider, 'packs'>): Point[] {
  const r = funkelRoute(world, s);
  return r
    ? platformNear(world, r.stops.home).filter(([x, y]) => Math.hypot(x - r.stops.home[0], y - r.stops.home[1]) < 2.5)
    : [];
}

/** Funkel für die Fahr-Engine (`pack.rules.vehicle`): Eintrag, Strecke, Aussteigen am Bahnsteig, nach der ersten Fahrt `gefahren` */
export const funkel: Vehicle = {
  spec: FUNKEL,
  route: funkelRoute,
  exit: (s, world) => funkelExit(world, s),
  landed(s) {
    s.packs = withRidden(s.packs, FUNKEL.id); // kein goldener Rahmen mehr an der Tür
  },
  laps: lapsOf, // so viele Runden, wie am Zahlenstein gewählt
};

/**
 * Zu Fuß in einen Zahlenstein gelaufen (`WorldRules.bump`): Er ist gewählt (Ereignis `lapstone`, so viele Töne wie
 * seine Zahl, er leuchtet). Zu Fuß gegen ein Klingeltor gelaufen: Es klingt (Ereignis `chimegate`, drei Töne, die Scheibe
 * wackelt, Funkel am Halt tutet und blinkt; mitwachsen-gang-look.ts), die Figur bleibt stehen, ohne anzustoßen. Kein
 * „noch nicht“, kein Gold: Das Tor ist für Füße nur zu eng
 */
export const ringGate: WorldRules['bump'] = (s, c, x, y, events) => {
  if (c.deco === 'lapstone' && c.note) {
    // Zahlenstein: Hineinlaufen wählt so viele Runden (bleibt, bis ein anderer gewählt wird; nicht gespeichert)
    s.laps = { ...s.laps, [FUNKEL.id]: c.note };
    events.push({ type: 'lapstone', x, y, n: c.note });
    return true;
  }
  if (!c.chimeGate) return false;
  // schläft Funkel (es fehlt ein Paket), klingt nur das Tor: er antwortet nicht und lädt nicht ein
  events.push({ type: 'chimegate', x, y, answer: !s.dozing?.includes(FUNKEL.id) });
  return true;
};
