// Aussehen und Klang des Grubenbähnchens Funkel, gleich für 2D und 3D (Haken `View2D.bodies`, `rails` und `rideFx`,
// mitwachsen-ride-view.ts) – rein, ohne DOM und Three.js. Körper: Lok und zwei Bankwagen (Modelle in
// src/data/games/worlds/grube/mitwachsen-funkel-model.ts) am Halt der Grotte, solange die Figur in der Grotte ist, oder
// unterwegs auf der Runde: Sie gleiten zwischen den Takten weiter (bei reduzierter Bewegung springen sie zwischen
// festen Bildern: Halt, Klingeltor ein, Mitte des Gangs, Klingeltor aus, Halt), jeder Wagen schaut in seine Fahrtrichtung. Die Tür des ersten Wagens geht zum Bahnsteig auf, wenn
// das Kind anstößt oder aussteigt, und hat bis zur ersten Fahrt einen goldenen Rahmen, solange das Kind einsteigen kann
// (nicht während einer Fahrt); die runde Lampe leuchtet während der Fahrt und am Abend (dann auch am Halt, mit einem
// kleinen Loch der Dunkelmaske, `RideBody.glow`) und blinkt am Halt, wenn das Kind zu Fuß ein Klingeltor anstößt (es
// antwortet; mitwachsen-gang-look.ts). Bei reduzierter Bewegung steht es in festen Bildern (`frameOf`, mitwachsen-gang.ts). Gleis: ein eigenes, schmales Gleisbild (Schiefer und dunkle Schienen, seit #175 D3 fein im
// Bogen, `fineLocals`), nicht das der Höhlenbahn. Töne: sein Signal D5 → A5 (`RIDES`), Ankunft A5 → D5.
// Spezifikation: docs/specs/mitwachsen.md („Die Grubenbahn Funkel“)

import type { Dir, Fine } from '../../../../lib/games/front';
import { arcAt, type Curve } from '../../../../lib/games/curve';
import { PER, faceAt, faces } from '../../../../lib/games/facing';
import { bendFor } from '../../../../lib/games/bend';
import type { Fine as RailBox } from '../../../../lib/games/rail-fine';
import { bounds, type Ribbon } from '../../../../lib/games/ribbon';
import type { Point } from '../../../../data/games/mitwachsen';
import {
  GRUBE_RAIL,
  HALT_SIGN,
  PLANK,
  funkelParts,
  lapStoneParts,
  type FunkelLook,
} from '../../../../data/games/worlds/grube/mitwachsen-funkel-model';
import type { Cell } from '../../mitwachsen-cell';
import type { RideEvent } from '../../mitwachsen-pack-types';
import { runOf } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import { ridePos } from '../../../../lib/games/glide-clock';
import type { RideRoute } from '../../mitwachsen-rider';
import type { State } from '../../mitwachsen-state';
import type { Box, DrawRails } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { DIG } from '../../../../data/games/worlds/grube/mitwachsen-dig-model';
import { digAt } from './mitwachsen-dig';
import { FUNKEL, FUNKEL_HITCH, funkelRoute, lapStonesOf, lapsOf, platformNear } from './mitwachsen-funkel';
import { frameOf, gangOf } from './mitwachsen-gang';

/** Kennung der Körper (`ride:` trifft das Antippen) */
export const FUNKEL_ID = `ride:${FUNKEL.id}`;
/** So lange (ms) blinkt die Lampe am Halt, wenn das Kind zu Fuß ein Klingeltor anstößt, je `BLINK_STEP` an oder aus */
export const BLINK_MS = 1200;
const BLINK_STEP = 200;
/** So viele Takte nach dem Anstoßen oder Aussteigen steht die Tür offen (1 s) */
export const OPEN_TICKS = 10;
/** Rechte Hand, wenn ein Wagen in Richtung d schaut (wie in front.ts) */
const RIGHT: Record<Dir, Point> = { e: [0, 1], w: [0, -1], s: [-1, 0], n: [1, 0] };

type Spot = { x: number; y: number; z: number; dir: Dir; yaw?: number };

const memo = new Map<string, ReturnType<typeof funkelParts>>();
/** Teile einer Variante, je Schlüssel einmal (die 3D-Ansicht baut jede Form nur einmal) */
const model = (key: string, look: FunkelLook) => memo.get(key) ?? (memo.set(key, funkelParts(look)), memo.get(key)!);

/**
 * Lage bei Fortschritt `p` der Runde, `d` Felder längs des Bogens weiter (Lok voraus, hinterer Wagen zurück), genau auf
 * dem Bogen des Gleises (#175 Aufgabe D3: dem gemeinsamen Bogen-Modul, `bendFor`), auch über das Ende der Runde hinweg
 * (sie schließt sich am Sitz); Blick in 2D mit Hysterese (`faces`), stufenloser Kurs für 3D (`yaw`; nicht, wo es steht:
 * `still`, bei reduzierter Bewegung und am Halt), Höhe aus dem Boden unter dem Punkt. Ohne Bogen (gibt es nicht) am Sitz
 */
function along(r: RideRoute, p: number, d: number, world: World, still: boolean): Spot {
  const b = bendFor(r);
  const n = r.path.length - 1;
  if (!b) {
    const [x, y] = r.path[0]!;
    return { x, y, z: world.cell(x, y).h, dir: 's' };
  }
  const len = b.curve.length;
  const s = (((arcAt(b.arcs, ((p % n) + n) % n) + d) % len) + len) % len;
  const q = b.curve.at(s);
  const dir = faceAt(facesOf(b.curve), s);
  return { x: q.x, y: q.y, z: world.cell(Math.round(q.x), Math.round(q.y)).h, dir, ...(!still && { yaw: q.yaw }) };
}

const looks = new WeakMap<object, Dir[]>();
/** Blickrichtungen in 2D längs des Bogens (`PER` Proben je Feld, mit Hysterese), je Bogen einmal */
function facesOf(c: Curve): Dir[] {
  let f = looks.get(c);
  if (!f) {
    const n = Math.ceil(c.length * PER);
    looks.set(c, (f = faces(Array.from({ length: n + 1 }, (_, i) => c.at(i / PER).yaw))));
  }
  return f;
}

/**
 * Wo der erste Wagen (der Sitz) gerade ist, als Index der Runde: am Halt 0, unterwegs zwischen den Takten weiter, bei
 * reduzierter Bewegung das feste Bild (`frameOf`: Halt, Klingeltor ein, Mitte des Gangs, Klingeltor aus, Halt). Hat der
 * Maulwurf den Gang eben gegraben (`State.dig`, ab `DIG.pop`), wartet Funkel am Klingeltor des Ausgangs und rollt dann aus
 * dem Gang an den Halt (`DIG.roll`); bei reduzierter Bewegung steht es gleich am Halt
 */
export function funkelAt(r: RideRoute, state: State, at: Pick<RideAt, 'frac' | 'reduced'>, world: World): number {
  const ride = runOf(state, FUNKEL.id)?.ride; // mit der Figur oder leer nach dem Aussteigen per Antippen (#168 C5)
  if (!ride) return rollAt(r, state, at, world);
  const p = ridePos(ride, at);
  return at.reduced ? frameOf(gangOf(world, r), p, r.path.length - 1) : p;
}

/** Rollt Funkel nach dem Graben gerade aus dem Gang an den Halt? Wo der Sitz ist (Index der Runde), sonst 0 (am Halt) */
function rollAt(r: RideRoute, state: State, at: Pick<RideAt, 'frac' | 'reduced'>, world: World): number {
  const w = state.dig?.laid ? digAt(state, at.frac) : undefined;
  if (w === undefined || at.reduced) return 0;
  const n = r.path.length - 1;
  const out = gangOf(world, r)?.gates.out ?? Math.max(0, n - 8);
  const [from, to] = DIG.roll;
  const f = Math.min(1, Math.max(0, (w - from) / (to - from)));
  return f >= 1 ? 0 : out + (n - out) * f;
}

/** Rollt Funkel nach dem Graben noch an seinen Halt (Lampe an, keine Tür, kein Gold)? */
const rolling = (state: State) => !!state.dig?.laid;

/** Seite der Tür zum Bahnsteig für einen Wagen mit Blick `dir` an der Stelle `x, y` (+1 rechts, −1 links) */
function sideOf(world: World, spot: Spot): 1 | -1 {
  const [rx, ry] = RIGHT[spot.dir];
  const [x, y] = [Math.round(spot.x), Math.round(spot.y)];
  return world.cell(x + rx, y + ry).stop === FUNKEL.id ? 1 : -1;
}

/** Lichter auf dem Dach des zweiten Wagens: unterwegs so viele Runden, wie noch kommen, am Halt so viele, wie gewählt sind */
const lightsOf = (state: State, riding: boolean) => (riding ? (state.ride?.laps ?? 1) : lapsOf(state));

/**
 * Körper von Funkel je Bild: Lok, erster Wagen (mit der Figur während seiner Fahrt), zweiter Wagen; am Halt, solange die
 * Figur in der Grotte ist, oder unterwegs. Leer, solange der Gang nicht gegraben ist oder die Figur woanders ist. Nur
 * seine eigene Fahrt bewegt ihn und setzt die Figur hinein; nach dem Aussteigen per Antippen fährt er leer weiter, mit
 * Licht (#168 Aufgabe C5). `rang`: wann (ms, wie `at.now`) das Kind zu Fuß zuletzt
 * ein Klingeltor angestoßen hat; danach blinkt die Lampe am Halt `BLINK_MS` lang (bei reduzierter Bewegung leuchtet sie)
 */
export function funkelBodies(state: State, world: World, at: RideAt, rang = -Infinity): readonly RideBody[] {
  const r = funkelRoute(world, state);
  if (!r) return [];
  const riding = state.ride?.id === FUNKEL.id;
  const empty = state.empty?.id === FUNKEL.id; // fährt leer seine Runde zu Ende (Aussteigen per Antippen, #168 C5)
  if (!riding && world.realm(state.player.x, state.player.y) !== world.realm(...r.stops.home)) return [];
  const p = funkelAt(r, state, at, world);
  const dozing = !!state.dozing?.includes(FUNKEL.id);
  const ago = (t: { id: string; at: number } | undefined) => (t?.id === FUNKEL.id ? state.tick - t.at : Infinity);
  const open = !riding && Math.min(ago(state.nudged), ago(state.alighted)) < OPEN_TICKS;
  // goldener Rahmen bis zur ersten Fahrt, nur wenn das Kind einsteigen kann (wie beim Zug): nicht, wenn es schläft,
  // und nicht während einer Fahrt, auch nicht der eigenen
  const gold = !ridden(state.packs, FUNKEL.id) && !dozing && !state.ride && !state.dig;
  const since = at.now - rang;
  const blink = !riding && since >= 0 && since < BLINK_MS && (at.reduced || Math.floor(since / BLINK_STEP) % 2 === 0);
  const lit = riding || empty || at.lit || blink || rolling(state);
  const lights = lightsOf(state, riding);
  const kinds = [
    ['loco', FUNKEL_HITCH],
    ['seat', 0],
    ['rear', -FUNKEL_HITCH],
  ] as const;
  return kinds.map(([kind, d]): RideBody => {
    const spot = along(r, p, d, world, at.reduced || (!riding && !empty && p === 0));
    const side = sideOf(world, spot);
    const look: FunkelLook =
      kind === 'loco'
        ? { kind, lit }
        : kind === 'seat'
          ? { kind, rider: riding, door: open ? side : 0, frame: gold ? side : 0 }
          : { kind, lights };
    const k = `${FUNKEL_ID}:${kind}:${+!!look.lit}${+!!look.rider}${look.door ?? 0}${look.frame ?? 0}${look.lights ?? ''}`;
    const seat = kind === 'seat' && riding ? { seat: true as const } : {};
    // die Lampe leuchtet am Halt (am Abend): die Dunkelmaske öffnet dort ein kleines Loch (mitwachsen-mask.ts)
    const glow = kind === 'loco' && lit && !riding ? { glow: true as const } : {};
    return { id: `${FUNKEL_ID}:${kind}`, key: k, ...spot, parts: model(k, look), ...seat, ...glow };
  });
}

// ---------- Gleis ----------

/**
 * Quader in einem Feld, ohne Lage: x, y ab der Ecke des Felds, z über dem Boden, Breite, Tiefe, Höhe, Seite, oben,
 * Feinheit, dazu das glatte Band, das er umschließt (#188 F2, Ecken relativ zu x, y, z)
 */
export type Local = readonly [number, number, number, number, number, number, string, string, Fine, Ribbon];
/** Höhe einer Schwelle und einer Schiene auf den Schwellen */
const [Z, RAIL_H] = [0.04, 0.05];
/** Fein: Schwellen mit Maserung (Holz, in ihrer Farbe aus Schiefer), Schienen gebürstet (Metall) */
const [WOOD, METAL]: readonly [Fine, Fine] = [{ skin: 'holz' }, { skin: 'metall' }];

/**
 * Die glatten Stücke des feinen Gleises eines Felds (`Lane.fine`, #175 Aufgabe D3, seit #188 Aufgabe F2 ohne Raster) im
 * Feld: Schwellen (Schicht 0) auf dem Boden, Schienen (Schicht 1) als Bänder auf den Schwellen, genau auf dem Bogen, auch
 * schräg und über den Rand des Felds; über einem Nachbarn anderer Höhe um so viel höher. Für das gebaute Gleis
 * (`grubeRails`) und für das Gleis, das der Maulwurf beim Graben hinter sich liegen lässt (mitwachsen-dig-look.ts): Es
 * liegt schon genau so wie danach
 */
export function fineLocals(fine: readonly RailBox[]): Local[] {
  return fine.map(({ kind, pts, caps }): Local => {
    const { lo, size, rel } = bounds(pts);
    const h = kind ? RAIL_H : Z;
    const z = lo[2] + (kind ? Z : 0);
    const [side, top] = kind ? GRUBE_RAIL.rail : GRUBE_RAIL.sleeper;
    return [
      lo[0],
      lo[1],
      z,
      size[0],
      size[1],
      size[2] + h,
      side,
      top,
      kind ? METAL : WOOD,
      { pts: rel, h, ...(caps && { caps }) },
    ];
  });
}

/**
 * Gleis der Grubenbahn auf einem Feld (`DrawRails`): nur auf ihrem gebauten Gleis (`Cell.ride` und `Lane.fine`, #175
 * Aufgabe D3: Schienen und Schwellen des schmalen Gleises als feines Modell auf dem Bogen, `fineLocals`), sonst null
 */
export const grubeRails: DrawRails = (c: Cell, x: number, y: number) => {
  const fine = c.ride === FUNKEL.id ? c.lane?.fine : undefined;
  if (!fine) return null;
  return fineLocals(fine).map(([bx, by, bz, w, d, h, side, top, skin, band]): Box => [
    x + bx,
    y + by,
    c.h + bz,
    w,
    d,
    h,
    side,
    top,
    undefined,
    skin,
    band,
  ]);
};

// ---------- Töne ----------

const [D5, A5] = FUNKEL.signal as readonly [number, number];
/** Sein Signal D5 → A5, weich im Dreieck, ab `at` s */
export const signal = (at = 0, gain = 0.05): Scored[] => [
  [D5, 0.14, 'triangle', gain, 1, at],
  [A5, 0.22, 'triangle', gain, 1, at + 0.16],
];

/** Töne zu einem Ereignis von Funkel */
export function funkelScores(e: RideEvent): Scored[] {
  switch (e.what) {
    case 'nudge': // die Tür geht einladend auf
    case 'go':
      return signal();
    case 'stop': // vor einem Tier: freundlich, zweimal
      return [...signal(), ...signal(0.45)];
    case 'board':
      return [
        [659.25, 0.1, 'sine', 0.04, 1, 0],
        [A5, 0.16, 'sine', 0.04, 1, 0.1],
      ];
    case 'arrive': // angekommen: das Signal abwärts
      return [
        [A5, 0.14, 'triangle', 0.05, 1, 0],
        [D5, 0.3, 'triangle', 0.05, 1, 0.16],
      ];
    case 'leave':
      return [[659.25, 0.1, 'sine', 0.05, 0.8, 0]];
    case 'wave': // gedrosselt das Signal, sonst ein leiser Ton: Jeder Druck hört etwas
      return e.ring ? signal(0, 0.04) : [[A5, 0.08, 'sine', 0.03, 1, 0]];
    case 'alight':
      return [
        [A5, 0.12, 'triangle', 0.06, 1, 0],
        [1174.66, 0.24, 'triangle', 0.06, 1, 0.1],
      ];
    case 'lap': // eine Runde ist um, weiter in die nächste: ein heller Ton, ein Licht auf dem Dach geht aus
      return [[A5, 0.12, 'triangle', 0.04, 1, 0]];
    case 'snore': // es schläft, bis sein Paket da ist: ganz leise, gleitet hinab
      return [[D5, 0.5, 'sine', 0.02, 0.9, 0]];
    default: // ein Tier hüpft beiseite: das zeigt das Bild
      return [];
  }
}

/**
 * Was die Ansicht zu einem Ereignis von Funkel zeigt (ein Ereignis eines anderen Fahrzeugs: undefined): Töne, die Figur
 * hüpft beim Winken und Aussteigen (mit Herz), das Tier, das beiseite hüpft; schläft es, steigt ein Zzz auf
 */
export function funkelFx(e: RideEvent): RideFx | undefined {
  if (e.id !== FUNKEL.id) return undefined;
  const score = funkelScores(e);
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

/**
 * Bahnsteig an Funkels Halt (Issue 39), sobald der Gang gegraben ist und die Figur in der Grotte ist: je Feld des
 * Bahnsteigs eine Planke flach auf dem Boden und ein Schild auf dem Feld, das am weitesten vom Sitz liegt (zur Kamera
 * gewandt). Nur Bild: Die Felder bleiben begehbar wie zuvor, die Warteplätze der Tiere bleiben. Dazu die drei
 * Zahlensteine (Issue 48, bis #76 vier; feste Felder: `lapStones`), der gewählte in Petrol mit heller Ziffer, die anderen mit goldener
 */
export function haltBodies(state: State, world: World): readonly RideBody[] {
  const r = funkelRoute(world, state);
  const seat = r?.stops.home;
  if (!seat || world.realm(state.player.x, state.player.y) !== world.realm(...seat)) return [];
  const cells = platformNear(world, seat);
  const far = cells.at(-1);
  const at = ([x, y]: Point) => ({ x, y, z: world.cell(x, y).h, dir: 's' as const });
  return [
    ...cells.map((p, i): RideBody => ({ id: `grube:steg:${i}`, key: 'grube:steg', ...at(p), parts: PLANK, foot: 0 })),
    ...(far ? [{ id: 'grube:schild', key: 'grube:schild', ...at(far), parts: HALT_SIGN }] : []),
    ...lapStonesOf(world, state).map((p, i): RideBody => {
      // Zahlensteine: Im Dunkel der Grotte hat jeder ein kleines Loch der Dunkelmaske (`glow`), der gewählte ist Petrol
      const chosen = lapsOf(state) === i + 1;
      const k = `grube:stein:${i + 1}:${+chosen}`;
      return {
        id: `grube:stein:${i + 1}`,
        key: k,
        ...at(p),
        parts: stone(k, i + 1, chosen),
        glow: true,
      };
    }),
  ];
}

const stoneMemo = new Map<string, ReturnType<typeof lapStoneParts>>();
/** Teile eines Zahlensteins, je Schlüssel einmal */
const stone = (k: string, n: number, chosen: boolean) =>
  stoneMemo.get(k) ?? (stoneMemo.set(k, lapStoneParts(n, chosen)), stoneMemo.get(k)!);

/** Töne eines Zahlensteins: so viele wie seine Zahl, aufwärts in der Pentatonik (D5, E5, G5, A5) */
export const lapScore = (n: number): Scored[] =>
  [D5, 659.25, 783.99, A5].slice(0, n).map((f, i): Scored => [f, 0.16, 'triangle', 0.05, 1, i * 0.17]);
