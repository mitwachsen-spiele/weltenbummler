// Aussehen und Klang der Dattelbahn (#217 Aufgabe 8), gleich für 2D und 3D (Haken `View2D.bodies`, `rails` und
// `rideFx`, mitwachsen-ride-view.ts) – rein, ohne DOM und Three.js. Körper: Lok, erster Bankwagen (mit der Figur während
// ihrer Fahrt) und zweiter Bankwagen (Modelle in src/data/games/worlds/sand/mitwachsen-dattelbahn-model.ts), am Halt, an
// dem sie steht (`standOf`: dem ersten oder dem, an dem sie zuletzt hielt), solange die Figur in der Wüste ist, oder
// unterwegs auf der Runde (mit der Figur oder leer): Sie gleiten zwischen den Takten weiter auf dem Bogen der Runde
// (`ridePos`, gemeinsames Bogen-Modul), jeder Wagen schaut in seine Fahrtrichtung (3D stufenlos), die Höhe weich über
// Stufen (`heightUnder`). Bei reduzierter Bewegung steht sie in festen Bildern (alle `JUMP` Felder, am Halt genau dort).
// Glitzi sitzt oben auf dem Sonnendach der Lok (`spare`). Während der Fahrt des Kinds kommt das Sonnendach über der Figur
// als eigener Körper und durchscheinend (`sheer`, wie das Zeltdach; #217 Review, Vorschlag 9): Sonst verdeckten die
// Streifen in 3D von schräg oben das Kind. Lok und zweiter Bankwagen behalten ihr festes, gestreiftes Dach. Gleis: niedrige Bohlen aus Palmholz quer, dicht an dicht, und
// zwei dunklere Holzleisten darauf, als glatte Stücke genau auf dem Bogen (`railSheets`, wie das Gleis von Funkel), je
// Feld der Runde.
// Töne: ihr Signal G4 → C5 → E5 beim Losfahren und Anstoßen, sanfte Töne beim Ein- und Aussteigen; am Halt unterwegs
// still (`halt`, `onward`). Die Glocke G4 läutet nur, wenn sie leer an dem Halt ankommt, an dem das Kind wartet (nie bei
// jedem Halt, nie im Takt der Runden). Die singende Düne summt aus der Bahn höchstens einmal je Spieltag (das Ereignis
// kommt von den Orten, mitwachsen-sand-orte.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Dattelbahn)

import { arcOfBend, bendFor } from '../../../../lib/games/bend';
import { heightUnder, poseOnBend } from '../../../../lib/games/bend-pose';
import { ridePos } from '../../../../lib/games/glide-clock';
import { TEXEL, along, railSheets, type RailGauge } from '../../../../lib/games/rail-fine';
import {
  BAHN_SPARE,
  BAHN_TRACK,
  bahnParts,
  bahnRoof,
  type BahnLook,
} from '../../../../data/games/worlds/sand/mitwachsen-dattelbahn-model';
import type { Cell } from '../../mitwachsen-cell';
import type { RideEvent } from '../../mitwachsen-pack-types';
import { TAP_REACH, key, parked, runOf, standOf } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import type { RideRoute } from '../../mitwachsen-rider';
import { sheetBox } from '../../mitwachsen-sheet';
import type { State } from '../../mitwachsen-state';
import type { Box, DrawRails } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { BAHN_HITCH, BAHN_SPEC, DATTELBAHN, bahnRoute } from './mitwachsen-dattelbahn';

/** Kennung der Körper (`ride:` trifft das Antippen) */
export const BAHN_ID = `ride:${DATTELBAHN}`;
/** Bei reduzierter Bewegung springt sie alle so viele Felder weiter (am Halt steht sie genau dort) */
export const JUMP = 12;

const memo = new Map<string, ReturnType<typeof bahnParts>>();
/** Teile einer Variante, je Schlüssel einmal (die 3D-Ansicht baut jede Form nur einmal) */
const model = (k: string, look: BahnLook) => memo.get(k) ?? (memo.set(k, bahnParts(look)), memo.get(k)!);

/**
 * Lage bei Fortschritt `p` der Runde, `d` Felder längs des Bogens weiter (Lok voraus, hinterer Wagen zurück), genau auf
 * dem Bogen, auch über das Ende der Runde hinweg (sie schließt sich am Sitz der Oase); Kurs stufenlos für 3D (`glide`),
 * Blick in 2D mit Hysterese, Höhe weich über Stufen
 */
function spotAt(r: RideRoute, p: number, d: number, world: World, glide: boolean) {
  const b = bendFor(r)!;
  const n = r.path.length - 1;
  const len = b.curve.length;
  const s = (((arcOfBend(b, ((p % n) + n) % n) + d) % len) + len) % len;
  const q = poseOnBend(b, 0, false, s);
  const z = heightUnder((x, y) => groundOf(world.cell(x, y)), q.x, q.y);
  return { x: q.x, y: q.y, z, dir: q.dir, ...(glide && { yaw: q.yaw }) };
}

/**
 * Boden unter Bahn und Gleis: neben einer weichen Düne (`Cell.swell`, #217 Review B) ihr Fuß, sonst die Höhe des Felds.
 * Das Gleis liegt im Durchstich eben; ragt es über den Rand eines Felds am Hang, liegt es dort auf dem Fuß des Hangs
 * statt als Keil in der Höhe der Düne
 */
const groundOf = (c: Pick<Cell, 'h' | 'swell'>) => c.swell ?? c.h;

/**
 * Körper der Dattelbahn je Bild: Lok, erster und zweiter Bankwagen, an ihrem Halt (solange die Figur in der Wüste ist)
 * oder unterwegs, mit der Figur oder leer (herbeigeholt, nach dem Aussteigen per Antippen); fährt das Kind mit, dazu
 * über seinem Bankwagen das Sonnendach durchscheinend (`sheer`, ohne Fleck am Boden), der Wagen selbst dann ohne Dach.
 * Leer ohne Bahn
 */
export function bahnBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = bahnRoute(world);
  if (!r || !bendFor(r)) return [];
  const run = runOf(state, DATTELBAHN);
  const ride = run?.ride;
  if (!ride && !parked(BAHN_SPEC, r, state, world)) return [];
  const n = r.path.length - 1;
  let p = standOf(state, DATTELBAHN);
  if (ride) {
    p = ridePos(ride, at);
    if (at.reduced && !ride.stay && p < n) p = Math.floor(ride.pos / JUMP) * JUMP;
  }
  const rider = !!run?.rider;
  const pillion = rider && state.animals.some((a) => a.aboard); // Glitzi oben auf dem Sonnendach der Lok
  const lit = !!ride || !!at.lit;
  // goldener Tritt bis zur ersten Fahrt, nur solange das Kind einsteigen kann
  const gold = !ride && !state.ride && !ridden(state.packs, DATTELBAHN) && !state.dozing?.includes(DATTELBAHN);
  const kinds = [
    ['loco', BAHN_HITCH],
    ['seat', 0],
    ['rear', -BAHN_HITCH],
  ] as const;
  return kinds.flatMap(([kind, d]): RideBody[] => {
    const look: BahnLook = kind === 'loco' ? { kind, lit } : kind === 'seat' ? { kind, rider, gold } : { kind };
    if (rider && kind === 'seat') look.roofless = true;
    const k = `${BAHN_ID}:${kind}:${+!!look.lit}${+!!look.rider}${+!!look.gold}${look.roofless ? ':ohne-dach' : ''}`;
    const spot = spotAt(r, p, d, world, !at.reduced);
    const car: RideBody = {
      id: `${BAHN_ID}:${kind}`,
      key: k,
      ...spot,
      parts: model(k, look),
      ...(kind === 'seat' && rider && { seat: true as const }),
      ...(kind === 'loco' && pillion && { spare: BAHN_SPARE }),
    };
    if (!look.roofless) return [car];
    // das Sonnendach durchscheinend über dem Kind (wie das Zeltdach): eigener Körper, ohne Fleck am Boden
    const roof: RideBody = {
      id: `${BAHN_ID}:${kind}:dach`,
      key: `${BAHN_ID}:dach:${kind}`,
      ...spot,
      parts: bahnRoof(),
      sheer: true,
      foot: 0,
    };
    return [car, roof];
  });
}

// ---------- Gleis ----------

/**
 * Das Bohlengleis: zwei niedrige Holzleisten je gut ein Fünftel Feld neben der Mittellinie, darunter breite Bohlen quer,
 * drei je Feld dicht an dicht: Die Fuge ist auf dem Geraden ein Fünfzigstel Feld, im Bogen außen gut doppelt so breit,
 * innen stoßen die Bohlen aneinander (so liest man es auch in 3D von weitem als Bohlen, nicht als Schienen auf
 * Schwellen). Die Zahl der Bohlen kostet kaum Bilder (eine je Feld wie drei, docs/games/wuestenwelt.md „Bildrate“)
 */
export const BAHN_GAUGE: RailGauge = {
  gauge: 0.22,
  rail: 0.045,
  sleeper: { half: 0.42, depth: 0.31, every: 1 / 3, first: 1 / 6 },
};
/**
 * Höhe einer Bohle und einer Leiste auf den Bohlen: flach wie die Schwellen der Grubenbahn, unter `TINY` (3D: ohne eigenen
 * Schattenwurf); beide ohne Maserung. Schattenwurf und Maserung kosteten in 3D am Zeltbett je etwa ein halbes Bild je s
 */
const [PLANK_H, RAIL_H] = [0.04, 0.04];

const tracks = new WeakMap<RideRoute, Map<string, Box[]>>();
/**
 * Das Gleis der Runde je Feld der Runde (`Cell.ride` `'dattelbahn'`, als "x,y"): Bohlen und Leisten als glatte Stücke
 * genau längs des Bogens (`railSheets` aus den Punkten der Mittellinie je Feld, eine geschlossene Runde), über einen
 * Nachbarn anderer Höhe auf dessen Höhe, nie über etwas Festes; je Strecke einmal. Ohne Bahn leer
 */
export function trackOf(world: World): Map<string, Box[]> {
  const r = bahnRoute(world);
  const b = r && bendFor(r);
  if (!r || !b) return new Map();
  const known = tracks.get(r);
  if (known) return known;
  const path = r.path;
  const spots: [number, number][][] = path.map(() => []);
  for (const q of along(b.curve, path, TEXEL)) spots[q.k]!.push([q.x, q.y]);
  // das letzte Feld ist wieder der Sitz an der Oase: Seine Punkte trägt das Feld davor (jeder Punkt genau einmal)
  const cells = path.slice(0, -1);
  const own = [...spots.slice(0, -2), [...spots.at(-2)!, ...spots.at(-1)!]];
  const height = (x: number, y: number) => groundOf(world.cell(x, y));
  const clip = (x: number, y: number) => {
    const c = world.cell(x, y);
    return !c.solid && c.region === 'sand';
  };
  const sheets = railSheets(cells, own, height, BAHN_GAUGE, true, clip);
  const made = new Map<string, Box[]>();
  sheets.forEach((list, i) => {
    const [x, y] = cells[i]!;
    const h = world.cell(x, y).h;
    made.set(
      key(x, y),
      list.map(({ kind, pts, caps }): Box => {
        const [side, top] = kind ? BAHN_TRACK.rail : BAHN_TRACK.plank;
        return sheetBox(
          x,
          y,
          h + (kind ? PLANK_H : 0),
          { pts, caps },
          kind ? RAIL_H : PLANK_H,
          side,
          top,
          undefined,
          {},
        );
      }),
    );
  });
  tracks.set(r, made);
  return made;
}

/** Bohlengleis auf einem Feld der Runde (`DrawRails`, 2D und 3D), sonst null */
export const bahnRails: DrawRails = (c, x, y, _at, world) =>
  c.ride === DATTELBAHN && world ? (trackOf(world).get(key(x, y)) ?? null) : null;

// ---------- Töne ----------

const [G4, C5, E5] = BAHN_SPEC.signal as readonly [number, number, number];
/** Ihr Signal G4 → C5 → E5, weich im Dreieck, ab `at` s */
export const signal = (at = 0, gain = 0.045): Scored[] => [
  [G4, 0.12, 'triangle', gain, 1, at],
  [C5, 0.12, 'triangle', gain, 1, at + 0.14],
  [E5, 0.2, 'triangle', gain, 1, at + 0.28],
];
/** Die Glocke am Halt: ein einziges weiches G4, das ausklingt */
export const BELL: readonly Scored[] = [[G4, 0.9, 'sine', 0.05, 1, 0]];

/** Töne zu einem Ereignis der Dattelbahn; `state`: Wartet das Kind am Halt (für die Glocke)? */
export function bahnScores(e: RideEvent, state?: Pick<State, 'ride' | 'player'>): Scored[] {
  switch (e.what) {
    case 'nudge':
    case 'go':
      return signal();
    case 'stop': // vor einem Tier auf dem Gleis: freundlich, zweimal
      return [...signal(), ...signal(0.5)];
    case 'board':
      return [
        [C5, 0.1, 'sine', 0.04, 1, 0],
        [E5, 0.16, 'sine', 0.04, 1, 0.1],
      ];
    case 'arrive': // angekommen: abwärts
      return [
        [E5, 0.14, 'triangle', 0.05, 1, 0],
        [C5, 0.14, 'triangle', 0.05, 1, 0.16],
        [G4, 0.3, 'triangle', 0.05, 1, 0.32],
      ];
    case 'leave':
      return [[C5, 0.1, 'sine', 0.05, 0.8, 0]];
    case 'wave': // gedrosselt das Signal, sonst ein leiser Ton: Jeder Druck hört etwas
      return e.ring ? signal(0, 0.035) : [[E5, 0.08, 'sine', 0.03, 1, 0]];
    case 'alight':
      return [
        [E5, 0.12, 'triangle', 0.06, 1, 0],
        [1046.5, 0.24, 'triangle', 0.06, 1, 0.1],
      ];
    case 'halt': {
      // leer am Halt angekommen, an dem das Kind wartet (zu Fuß, höchstens `TAP_REACH` Felder vom Sitz): die Glocke;
      // am Halt unterwegs mit dem Kind und leer an einem anderen Halt still
      const near =
        !!state && !state.ride && Math.max(Math.abs(state.player.x - e.x), Math.abs(state.player.y - e.y)) <= TAP_REACH;
      return near ? [...BELL] : [];
    }
    case 'snore':
      return [[G4, 0.5, 'sine', 0.02, 0.9, 0]];
    default: // ein Tier hüpft beiseite, weiter am Halt: das zeigt das Bild
      return [];
  }
}

/** Was die Ansicht zu einem Ereignis der Dattelbahn zeigt (ein anderes Fahrzeug: undefined) */
export function bahnFx(e: RideEvent, state?: Pick<State, 'ride' | 'player'>): RideFx | undefined {
  if (e.id !== DATTELBAHN) return undefined;
  const score = bahnScores(e, state);
  switch (e.what) {
    case 'alight':
      return { score, who: 'player', heart: true };
    case 'wave':
      return { score, who: 'player' };
    case 'shoo':
      return { score, who: e.who };
    case 'snore':
      return { score, zzz: true };
    default:
      return { score };
  }
}
