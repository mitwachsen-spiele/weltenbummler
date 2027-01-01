// Aussehen und Klang der Schneckenbahn (#352 F5), gleich für 2D und 3D (Haken `View2D.bodies`, `rails` und `rideFx`,
// mitwachsen-ride-view.ts) – rein, ohne DOM und Three.js. Körper: Schnirkel mit dem Blattwägelchen, in dem das Kind
// sitzt (Modell des Pendels, src/data/games/worlds/pilze/mitwachsen-schnirkel-model.ts, keine Kopie), und dahinter ein
// zweites Blatt (`WAGEN`), am Halt, an dem sie steht (`standOf`: dem ersten oder dem, an dem sie zuletzt hielt),
// solange die Figur im Pilzwald ist, oder unterwegs auf der Runde (mit der Figur oder leer): Sie gleiten zwischen den
// Takten weiter auf dem Bogen der Runde (`ridePos`, gemeinsames Bogen-Modul), jeder Teil schaut in seine Fahrtrichtung
// (3D stufenlos), die Höhe weich über Stufen (gemeinsam mit der Dattelbahn: `loopSpot`). Ihr Fuß wellt mit dem Weg wie
// beim Pendel (`waveAt`), am Halt ruht er. Bei reduzierter Bewegung steht sie in festen Bildern (alle `JUMP` Felder,
// am Halt genau dort). Glitzi sitzt oben auf ihrem Haus (`spare`). An jedem Halt liegt neben der Moosbahn ein großes,
// flaches Blatt (wie an Schnirkels Halten): Dort steigt man aus, dort wartet man. Daneben steht ihr Schild (ein Pfosten
// mit lila Schneckenhaus auf einem Blatt), so unterscheidet man ihren Halt von dem des Pendels. Bis zur ersten Fahrt hat das Blatt,
// in dem das Kind sitzt, den goldenen Saum (nur dort kann es etwas tun: einsteigen); sonst kein Gold.
// Die Moosbahn: Blättchen quer, dicht an dicht, und zwei Moosstränge längs darauf, als glatte Stücke genau auf dem
// Bogen (gemeinsam mit dem Bohlengleis der Dattelbahn: `loopTrack`), je Feld der Runde.
// Töne (ruhig, nichts im Takt): ihr Signal A4 → C5 → D5 weich beim Losfahren, ein einzelnes C5 beim Ankommen, ein
// leises Blubb beim Anstoßen; am Halt unterwegs still. Die Glocke (ein weiches A4) nur, wenn sie leer an dem Halt
// ankommt, an dem das Kind wartet (`haltBell`). Ein- und Aussteigen: ein Herz, still.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Schneckenbahn)

import { bendFor } from '../../../../lib/games/bend';
import { ridePos } from '../../../../lib/games/glide-clock';
import type { RailGauge } from '../../../../lib/games/rail-fine';
import type { Point } from '../../../../data/games/mitwachsen';
import { PILZE_COLORS } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import {
  SCHNECKE_SCHILD,
  SCHNIRKEL_PAD,
  SCHNIRKEL_SPARE,
  SEAT_BACK,
  LEAF_LEN,
  WAGEN,
  schnirkelKey,
  schnirkelParts,
  type SchnirkelLook,
} from '../../../../data/games/worlds/pilze/mitwachsen-schnirkel-model';
import type { Ride, RideEvent } from '../../mitwachsen-pack-types';
import { key, parked, runOf, standOf } from '../../mitwachsen-ride-kit';
import { haltBell, loopFx } from '../../mitwachsen-ride-loop';
import { loopArc, loopSpot, loopTrack, type LoopTrackLook } from '../../mitwachsen-ride-loop-look';
import { ridden } from '../../mitwachsen-ride-save';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { RideRoute } from '../../mitwachsen-rider';
import type { State } from '../../mitwachsen-state';
import type { Box, DrawRails } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { SCHNECKENBAHN, SCHNECKE_SPEC, schneckeExit, schneckeRoute, schneckeStops } from './mitwachsen-schneckenbahn';
import { waveAt } from './mitwachsen-schnirkel-look';

/** Kennung der Körper (`ride:` trifft das Antippen) */
export const SCHNECKE_ID = `ride:${SCHNECKENBAHN}`;
/** Bei reduzierter Bewegung springt sie alle so viele Felder weiter (am Halt steht sie genau dort) */
export const JUMP = 12;
/**
 * So weit (Felder längs des Bogens) steht Schnirkels Modell vor dem Sitz: Das Blatt, in dem das Kind sitzt, liegt so
 * genau über dem Sitz (`SEAT_BACK` hinter dem Ursprung des Modells)
 */
export const SNAIL_AHEAD = SEAT_BACK;
/** So weit (Felder längs des Bogens) hängt die Mitte des zweiten Blatts hinter dem Sitz: ein Blatt und eine Handbreit */
export const WAGEN_BACK = LEAF_LEN + 0.16;

const memo = new Map<string, RideBody['parts']>();
const model = (look: SchnirkelLook) => {
  const k = schnirkelKey(look);
  let parts = memo.get(k);
  if (!parts) memo.set(k, (parts = schnirkelParts(look)));
  return { key: `${SCHNECKE_ID}:${k}`, parts };
};

/** Boden unter Bahn und Moosbahn: die Höhe des Felds */
const groundOf = (world: World) => (x: number, y: number) => world.cell(x, y).h;

/**
 * Wo das Schild neben der Mitte des Halteplatzes steht (Felder): quer im Bild neben der Figur (`beside`, zur Seite weg
 * von der Moosbahn, liegt sie über oder unter dem Blatt, nach Osten) und ein Stück weg von ihr (`away`, liegt sie links
 * oder rechts, ein Stück nach hinten: `back`). So verdeckt es die Figur nicht und steht nie über der Moosbahn
 */
export const SCHILD_OFF = { beside: 0.52, away: 0.3, back: 0.2 } as const;

/** Lage des Schilds am Halteplatz `at` mit dem Sitz `seat` (`SCHILD_OFF`) */
export function schildAt(at: Point, seat: Point): [number, number] {
  const [ux, uy] = [Math.sign(at[0] - seat[0]), Math.sign(at[1] - seat[1])];
  return [at[0] + (ux || 1) * SCHILD_OFF.beside, at[1] + (uy ? uy * SCHILD_OFF.away : -SCHILD_OFF.back)];
}

/**
 * Die Halteplätze: an jedem Halt ein großes, flaches Blatt auf dem Feld, auf das man dort aussteigt (wie an Schnirkels
 * Halten), flach, ohne Fleck am Boden; daneben das Schild der Schneckenbahn (`SCHNECKE_SCHILD`, #352 F5: So sieht man
 * schon von weitem, dass hier die Bahn hält und nicht Schnirkels Pendel), neben der Figur auf der Seite weg von der
 * Moosbahn (`schildAt`)
 */
function pads(world: World): RideBody[] {
  return schneckeStops(world).flatMap((s): RideBody[] => {
    const at: Point | undefined = schneckeExit(world, s.at)[0];
    if (!at) return [];
    const z = world.cell(...at).h;
    const [sx, sy] = schildAt(at, s.seat);
    return [
      {
        id: `${SCHNECKENBAHN}:platz:${s.halt}`,
        key: `${SCHNECKENBAHN}:platz`,
        x: at[0],
        y: at[1],
        z,
        dir: 's',
        parts: SCHNIRKEL_PAD,
        foot: 0,
        flat: true,
      },
      {
        id: `${SCHNECKENBAHN}:schild:${s.halt}`,
        key: `${SCHNECKENBAHN}:schild`,
        x: sx,
        y: sy,
        z,
        dir: 's',
        parts: SCHNECKE_SCHILD,
        foot: 0.12,
      },
    ];
  });
}

/** Wo sie unterwegs im Bild steht (Fortschritt `p`) und ob sie fährt; mit weniger Bewegung springt sie in Schritten */
function onRide(ride: Ride, at: RideAt, n: number): { p: number; moving: boolean } {
  const p = ridePos(ride, at);
  const moving = !ride.stay && p < n;
  return { p: at.reduced && moving ? Math.floor(ride.pos / JUMP) * JUMP : p, moving };
}

/**
 * Körper der Schneckenbahn je Bild: die Halteplätze, dazu Schnirkel mit dem Blattwägelchen und dem zweiten Blatt an
 * ihrem Halt (solange die Figur im Pilzwald ist) oder unterwegs, mit der Figur oder leer (herbeigeholt, nach dem
 * Aussteigen per Antippen). Leer ohne Bahn
 */
export function schneckeBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = schneckeRoute(world);
  if (!r || !bendFor(r)) return [];
  const run = runOf(state, SCHNECKENBAHN);
  const ride = run?.ride;
  if (!ride && !parked(SCHNECKE_SPEC, r, state, world)) return [];
  const { p, moving } = ride
    ? onRide(ride, at, r.path.length - 1)
    : { p: standOf(state, SCHNECKENBAHN), moving: false };
  const rider = !!run?.rider;
  const perch = rider && state.animals.some((a) => a.aboard); // Glitzi oben auf Schnirkels Haus
  // goldener Saum bis zur ersten Fahrt, nur solange das Kind einsteigen kann
  const gold = !ride && !state.ride && !ridden(state.packs, SCHNECKENBAHN) && !state.dozing?.includes(SCHNECKENBAHN);
  const ground = groundOf(world);
  const glide = !at.reduced;
  const look = model({
    wave: moving && !at.reduced ? waveAt(loopArc(r, p, 0)) : 0,
    lit: (at.evening ?? 0) >= 0.5 && !!at.lit,
    rider,
    gold,
  });
  const snail: RideBody = {
    id: SCHNECKE_ID,
    key: look.key,
    ...loopSpot(r, p, SNAIL_AHEAD, ground, glide),
    parts: look.parts,
    ...(rider && { seat: true as const }),
    ...(perch && { spare: SCHNIRKEL_SPARE }),
  };
  const wagen: RideBody = {
    id: `${SCHNECKE_ID}:wagen`,
    key: `${SCHNECKE_ID}:wagen`,
    ...loopSpot(r, p, -WAGEN_BACK, ground, glide),
    parts: WAGEN,
  };
  return [...pads(world), snail, wagen];
}

// ---------- Moosbahn ----------

/**
 * Die Moosbahn: zwei schmale Moosstränge je knapp ein Fünftel Feld neben der Mittellinie, darunter Blättchen quer, zwei
 * je Feld mit Moos dazwischen (leichter als die dichten Bohlen der Dattelbahn: eine Spur im Moos, kein Gleis)
 */
export const SCHNECKE_GAUGE: RailGauge = {
  gauge: 0.18,
  rail: 0.05,
  sleeper: { half: 0.3, depth: 0.22, every: 1 / 2, first: 1 / 4 },
};
/** Höhe eines Blättchens und eines Moosstrangs: flach, unter `TINY` (3D: ohne eigenen Schattenwurf), wie das Bohlengleis */
const [BLATT_H, MOOS_H] = [0.03, 0.04];
/** Wie die Moosbahn aussieht (Farben `PILZE_COLORS.bahn`) */
export const SCHNECKE_TRACK: LoopTrackLook = {
  gauge: SCHNECKE_GAUGE,
  plank: { color: PILZE_COLORS.bahn.blatt, h: BLATT_H },
  rail: { color: PILZE_COLORS.bahn.moos, h: MOOS_H },
};

/**
 * Die Moosbahn der Runde je Feld der Runde (`Cell.ride` `'schneckenbahn'`, als "x,y"): Blättchen und Moosstränge als
 * glatte Stücke genau längs des Bogens (`loopTrack`), nie über etwas Festes oder außerhalb des Pilzwalds; je Strecke
 * einmal. Ohne Bahn leer
 */
export function trackOf(world: World): Map<string, Box[]> {
  const r: RideRoute | undefined = schneckeRoute(world);
  if (!r) return new Map();
  return loopTrack(world, r, SCHNECKE_TRACK, groundOf(world), (x, y) => {
    const c = world.cell(x, y);
    return !c.solid && c.region === 'pilze';
  });
}

/** Moosbahn auf einem Feld der Runde (`DrawRails`, 2D und 3D), sonst null */
export const schneckeRails: DrawRails = (c, x, y, _at, world) =>
  c.ride === SCHNECKENBAHN && world ? (trackOf(world).get(key(x, y)) ?? null) : null;

// ---------- Töne ----------

const [A4, C5, D5] = SCHNECKE_SPEC.signal as readonly [number, number, number];
/** Ihr Signal A4 → C5 → D5, weich wie Schnirkels „blubb“, ab `at` s */
export const signal = (at = 0, gain = 0.03): Scored[] => [
  [A4, 0.14, 'sine', gain, 1.03, at],
  [C5, 0.14, 'sine', gain, 1.03, at + 0.14],
  [D5, 0.22, 'sine', gain, 1.02, at + 0.28],
];
/** Die Glocke am Halt: ein einziges weiches A4, das ausklingt */
export const BELL: readonly Scored[] = [[A4, 0.8, 'sine', 0.03, 1, 0]];
/** Ein leises Blubb (C5, weich, nach unten), wenn man sie anstößt oder sie vor einem Tier wartet */
const BLUBB: readonly Scored[] = [[C5, 0.12, 'sine', 0.02, 0.94, 0]];

/** Töne zu einem Ereignis der Schneckenbahn; `state`: Wartet das Kind am Halt (für die Glocke)? */
export function schneckeScores(e: RideEvent, state?: Pick<State, 'ride' | 'player'>): Scored[] {
  switch (e.what) {
    case 'go':
      return signal();
    case 'nudge':
    case 'stop': // vor einem Tier auf der Moosbahn: ein leises Blubb
    case 'leave':
      return [...BLUBB];
    case 'arrive': // angekommen: ein einzelnes C5
      return [[C5, 0.45, 'sine', 0.026, 1, 0]];
    case 'wave': // gedrosselt das Signal, sonst ein leiser Ton: Jeder Druck hört etwas
      return e.ring ? signal(0, 0.024) : [[D5, 0.08, 'sine', 0.02, 1, 0]];
    case 'halt': // die Glocke nur, wenn sie leer an dem Halt ankommt, an dem das Kind wartet
      return haltBell(e, state, BELL);
    default: // einsteigen, aussteigen (ein Herz), ein Tier hüpft beiseite, weiter am Halt: das zeigt das Bild
      return [];
  }
}

/** Was die Ansicht zu einem Ereignis der Schneckenbahn zeigt (ein anderes Fahrzeug: undefined) */
export const schneckeFx = loopFx(SCHNECKENBAHN, schneckeScores);
