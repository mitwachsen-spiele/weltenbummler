// Bild und Ton der Öffnung der Wasserwelt (#235 W11; Regeln: mitwachsen-otter.ts, mitwachsen-wasser-ritual.ts,
// mitwachsen-muschelboot-fahrt.ts), gleich für 2D und 3D (Haken `View2D.bodies`, `heraldFx`, `lacks` und `ajar`) – rein,
// ohne DOM und Three.js, nach dem Muster der Wüste (worlds/sand/mitwachsen-erdmaennchen-look.ts). Nachts liegt eine rosa
// Jakobsmuschel auf der Bettdecke (stumm, ihr Glanz schimmert sanft; sie senkt sich sanft, bei reduzierter Bewegung liegt
// sie gleich da). Am Morgen der Öffnung rollt das Muschelboot die letzten Felder seiner Strecke neben das Bett herauf
// (`rollSpot`): Der große Otter geht voraus und zieht, die beiden kleinen schieben hinten; dann wendet es auf der Stelle
// (mitwachsen-muschelboot-look.ts), die drei stehen daneben, die Kleinen klatschen mit den Pfoten, und sie hüpfen ins
// Boot (dort zeigt sie das Modell des Boots, `otterSeatOf`). Am Halt vor dem Muscheltor liegen die vier Wellensteine im
// Halbkreis gleich daneben (mitwachsen-wellen-platz.ts): Die Otter hüpfen ab und setzen sich vor die Steine, das Kind
// hüpft von Stein zu Stein (seine Figur trägt dann den Sitz, `KIND_ID`), jeder Stein leuchtet, und solange es treten
// kann, haben die dunklen einen goldenen Rand. Offen tauchen die kleinen Otter ins Becken, kommen hoch und klatschen,
// alle hüpfen zurück ins Boot. Nach der Ankunft wohnen die Otter am Strand neben dem Halt am Pfahlhaus (abends
// eingerollt). Töne (Pentatonik, leise, nie im Takt): nachts beim Aufwachen einmal das Rauschen der Muschel, morgens
// einmal ein Pfiff G5 → D6, je Wellenstein sein Ton C5, E5, G5, A5, offen die Melodie der Tor-Geschichte; sonst still
// (auch Klatschen und Tauchen). Was dem Muscheltor fehlt (`lacks`, „Noch nicht“ an der Torplatte): die erste noch nicht
// getroffene Art, sonst der Umriss eines Otters. Kein Rot, Gold nur am Rand der Wellensteine (und am Tritt des Boots).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Öffnung)

import { bendFor, pointAt } from '../../../../lib/games/bend';
import { arcAt } from '../../../../lib/games/curve';
import type { Dir, Part } from '../../../../lib/games/front';
import {
  LOOK,
  figureParts,
  keyInPlay,
  type GateId,
  type Point,
  type SpeciesId,
} from '../../../../data/games/mitwachsen';
import { WASSER_MELODY } from '../../../../data/games/mitwachsen-stories';
import type { OtterSeat } from '../../../../data/games/worlds/wasser/mitwachsen-muschelboot-model';
import {
  MUSCHEL_NACHT,
  OTTER_MODELS,
  SPRITZER,
  WELLENSTEIN,
  WELLENSTEIN_LIT,
  WELLE_GOLD,
  scaled,
  type OtterPose,
} from '../../../../data/games/worlds/wasser/mitwachsen-otter-model';
import { dirTo } from '../../mitwachsen-free';
import { OPENING, unmet } from '../../mitwachsen-guide';
import type { HeraldEvent, Heralded } from '../../mitwachsen-herald';
import { otterBett, otterOf } from '../../mitwachsen-otter-save';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import type { RideRoute } from '../../mitwachsen-rider';
import type { State } from '../../mitwachsen-state';
import { standHeight, type World } from '../../mitwachsen-world';
import { RAUSCHEN, type Scored } from '../../sfx';
import { MUSCHELBOOT } from './mitwachsen-muschelboot';
import { muschelboot, torOn } from './mitwachsen-muschelboot-fahrt';
import { muschelbootRoute } from './mitwachsen-muschelboot';
import { GATE, MORNING, OTTER, morningAt, rollAt } from './mitwachsen-otter';
import { STEP_FROM, isLit, phaseOf } from './mitwachsen-wasser-ritual';
import { wellenOf, type Wellen } from './mitwachsen-wellen-platz';

/** So viele Takte (1 s) nach dem Einschlafen senkt sich die Muschel, in `SHELL_TICKS` Takten (2 s) auf die Decke */
export const SHELL_WAIT = 10;
export const SHELL_TICKS = 20;
/** So hoch über der Decke beginnt sie */
const SHELL_FROM = 0.5;
/** So groß liegt die Muschel auf der Decke (das Modell `MUSCHEL_NACHT` ist 0,44 Felder breit) */
export const SHELL_SCALE = 1.6;
/** So viele Takte dauert ein Hüpfer der Otter oder des Kinds (aus dem Boot, auf einen Stein, zurück) */
export const HOP = 5;
/** Offen: so viele Takte nach dem Öffnen tauchen die Kleinen wieder auf, klatschen bis `CLAP_TO`, hüpfen bis `BACK` zurück */
const UP_AGAIN = 10;
const CLAP_TO = 20;
const BACK = 26;
/** Kennung der Figur, solange sie auf den Wellensteinen steht: ein Körper des Muschelboots mit ihrem Sitz */
export const KIND_ID = `ride:${MUSCHELBOOT}:kind`;
/** Die Figur auf den Steinen (dieselbe wie im Boot, hier mit Beinen) */
const KIND = figureParts(LOOK);
/**
 * Die rosa Muschel: gut zwei Drittel eines Bettplatzes breit (Review W11, vorher ein Drittel und nachts kaum zu sehen;
 * wie die große Sandrose der Wüste, `SANDROSE_NACHT`)
 */
const SHELL = scaled(MUSCHEL_NACHT, SHELL_SCALE);
/** Höhe der Oberseite eines Wellensteins (darauf steht das Kind) */
const STONE_TOP = 0.11;
/** Wo die drei am Strand neben dem Halt am Pfahlhaus wohnen ([quer, nach Süden] in Feldern vom Halt) */
export const AT_HOME: readonly Point[] = [
  [-1.6, 1.2],
  [-2.3, 1.7],
  [-1.2, 2.0],
];
/**
 * Wo die drei am Morgen neben dem Boot stehen, wenn es gewendet hat ([quer, nach Süden] in Feldern von seinem Platz):
 * der große vorn zur Kamera hin, die Kleinen links und rechts
 */
const BESIDE: readonly Point[] = [
  [0, 1.15],
  [-1.15, 0.45],
  [1.15, 0.45],
];
/**
 * Wo sie vor den Steinen sitzen (von der Mitte des Halbkreises aus, [quer, nach Süden]): der große in der Mitte der
 * offenen Seite, die Kleinen außen neben dem ersten und dem letzten Stein
 */
const BEFORE: readonly Point[] = [
  [0, 0.9],
  [-2.1, 0.5],
  [2.1, 0.5],
];

type H = (x: number, y: number) => number;
const heightIn =
  (world: World, state: Pick<State, 'openGates'>): H =>
  (x, y) => {
    const [rx, ry] = [Math.round(x), Math.round(y)];
    return standHeight(world, state.openGates, rx, ry) ?? world.cell(rx, ry).h;
  };
const ease = (q: number) => q * q * (3 - 2 * q);
const clamp01 = (q: number) => Math.max(0, Math.min(1, q));
const lerp = (a: Point, b: Point, q: number): Point => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
const add = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]];
const body = (
  id: string,
  key: string,
  [x, y]: Point,
  z: number,
  dir: Dir,
  parts: readonly Part[],
  more?: Partial<RideBody>,
): RideBody => ({ id, key, x, y, z, dir, parts, ...more });
/** Ein Otter (`i`: 0 der große, 1 und 2 die kleinen) in der Haltung `pose` */
const otter = (i: number, pose: OtterPose, spot: Point, z: number, dir: Dir, more?: Partial<RideBody>): RideBody =>
  body(`wasser:otter:${i}`, `wasser:otter:${pose}:${i}`, spot, z, dir, OTTER_MODELS[pose][i]!, { foot: 0, ...more });
/** Ein Hüpfer im Bogen von `a` (Boden `za`) nach `b` (Boden `zb`), `q` 0 … 1 */
const hop = (a: Point, za: number, b: Point, zb: number, q: number, up = 0.5): [Point, number] => [
  lerp(a, b, ease(q)),
  za + (zb - za) * q + up * 4 * q * (1 - q),
];

/**
 * Wo das Boot am Morgen der Öffnung gerade herauf rollt: auf seiner Strecke `rollAt` Felder vor dem Platz am Bett, mit
 * dem Kurs zum Bett hin (es kommt die Strecke herauf, die es danach fährt); undefined, wenn es auf seinem Platz steht
 * (ohne Morgen, fertig gerollt, bei reduzierter Bewegung)
 */
export function rollSpot(
  state: State,
  world: World,
  at: Pick<RideAt, 'frac' | 'reduced'>,
): { x: number; y: number; yaw: number } | undefined {
  if (at.reduced) return undefined;
  const d = rollAt(state, at.frac);
  const r = d > 0 ? muschelboot.route(world, state) : undefined;
  const b = r && bendFor(r);
  if (!r || !b) return undefined;
  const pt = pointAt(b.curve, arcAt(b.arcs, Math.min(r.path.length - 1, d)));
  return { x: pt.x, y: pt.y, yaw: pt.yaw + Math.PI };
}

/**
 * Wo die Otter im Modell des Muschelboots sitzen (`MuschelbootLook.otter`): wach, zur Seite gerückt, solange das Kind
 * darin sitzt, eingerollt; undefined, wenn sie gerade nicht im Boot sind (am Morgen bis zum Hüpfen hinein, im Ritual
 * vor den Steinen, bis sie offen zurückhüpfen) oder kein Ereignis gilt. Bei reduzierter Bewegung sitzen sie am Morgen
 * gleich im Boot
 */
export function otterSeatOf(state: State, reduced: boolean): OtterSeat | undefined {
  if (!torOn(state) || state.sleeping) return undefined;
  if (otterOf(state.packs)?.schlaeft) return 'schlaeft';
  const p = phaseOf(state);
  if (p) return p.open !== undefined && p.open >= (reduced ? 0 : BACK + HOP) ? 'seite' : undefined;
  if (state.ride?.id === MUSCHELBOOT) return 'seite';
  const at = morningAt(state);
  if (at !== undefined && !reduced && state.tick - at < MORNING.hop) return undefined;
  return 'wach';
}

/** Nachts die rosa Muschel auf der Decke des Betts, in dem das Kind schläft, seit die Otter fällig wurden */
function shellBodies(state: State, world: World, at: RideAt): RideBody[] {
  const bett = otterBett(state.packs);
  if (!state.sleeping || otterOf(state.packs)?.stage !== 'faellig' || !bett || state.openGates.includes(GATE))
    return [];
  const bed = world.homes[bett]?.bed;
  if (!bed || world.realm(state.player.x, state.player.y) !== bett) return [];
  const t = state.tick - state.sleptAt + at.frac - SHELL_WAIT;
  if (t < 0 && !at.reduced) return [];
  const q = at.reduced ? 1 : ease(Math.min(1, t / SHELL_TICKS));
  const [bx, by] = bed;
  const z = world.cell(bx, by).h + 0.45 + SHELL_FROM * (1 - q);
  return [body('wasser:muschel', 'wasser:muschel', [bx + 0.1, by + 0.15], z, 's', SHELL, { foot: 0 })];
}

/**
 * Am Morgen: Beim Heraufrollen zieht der große Otter vorn, die Kleinen schieben hinten; dann stehen sie neben dem Boot,
 * die Kleinen klatschen im Wechsel, und sie hüpfen hinein
 */
function morningBodies(state: State, world: World, at: RideAt, h: H): RideBody[] {
  const start = morningAt(state);
  const r = start === undefined || at.reduced ? undefined : muschelboot.route(world, state);
  if (start === undefined || !r) return [];
  const t = state.tick - start + at.frac;
  if (t >= MORNING.hop) return [];
  const seat = r.stops.home;
  const roll = rollSpot(state, world, at);
  if (roll && t < MORNING.roll) {
    // heraufrollen: der große vorn in Fahrtrichtung, die Kleinen hinten an der Schale
    const [fx, fy] = [Math.cos(roll.yaw), Math.sin(roll.yaw)];
    const step = 0.04 * Math.abs(Math.sin(t * 1.4)); // kleine Schritte
    const spots: Point[] = [
      [roll.x + fx * 1.05, roll.y + fy * 1.05],
      [roll.x - fx * 0.95 - fy * 0.3, roll.y - fy * 0.95 + fx * 0.3],
      [roll.x - fx * 0.95 + fy * 0.3, roll.y - fy * 0.95 - fx * 0.3],
    ];
    const dir = dirTo(fx, fy);
    return spots.map((p, i) => otter(i, 'up', p, h(...p) + step, dir, { yaw: roll.yaw }));
  }
  const out: RideBody[] = [];
  const up = MORNING.whistle + 6; // nach dem Pfiff hüpfen sie hinein
  for (let i = 0; i < 3; i++) {
    const spot = add(seat, BESIDE[i]!);
    const face = dirTo(seat[0] - spot[0], seat[1] - spot[1]);
    if (t >= up) {
      const q = clamp01((t - up - i * 2) / HOP);
      if (q >= 1) continue;
      const [p, z] = hop(spot, h(...spot), seat, h(...seat) + 0.3, q);
      out.push(otter(i, 'up', p, z, face));
      continue;
    }
    // die Kleinen klatschen im Wechsel (still), der große schaut zum Kind
    const clap = i > 0 && t >= MORNING.clap && Math.floor((t + i * 2) / 3) % 2 === 0;
    const dir = i === 0 ? dirTo(state.player.x - spot[0], state.player.y - spot[1]) : face;
    out.push(otter(i, clap ? 'clap' : 'up', spot, h(...spot), dir));
  }
  return out;
}

type Phase = NonNullable<ReturnType<typeof phaseOf>>;

/** Die Wellensteine zur Fahrt der Öffnung (undefined ohne) */
function wellen(state: State, world: World): { r: RideRoute; w: Wellen } | undefined {
  const r = muschelboot.route(world, state);
  const w = r && wellenOf(world, r);
  return r && w ? { r, w } : undefined;
}

/**
 * Wie weit das Kind im Ritual auf den Steinen ist (0: sitzt im Boot, 1: steht auf einem Stein): draußen, sobald es den
 * ersten Stein betreten hat; offen hüpft es in `HOP` Takten zurück, bei reduzierter Bewegung springt es. Ohne Ritual 0
 */
export function outOf(state: Pick<State, 'tick' | 'heave'>, frac: number, reduced: boolean): number {
  const p = phaseOf(state);
  if (!p || p.on === undefined) return 0;
  if (p.open !== undefined && p.open >= 0) return reduced ? 0 : Math.max(0, 1 - (p.open + frac) / HOP);
  return 1;
}

/** Steht das Kind gerade (ganz oder auf dem Weg) auf den Steinen? Dann zeigt das Modell des Boots es ohne Figur */
export const kindOut = (state: Pick<State, 'tick' | 'heave'>, frac: number, reduced: boolean) =>
  outOf(state, frac, reduced) > 0;

/** Das Kind auf dem Stein `on` (`KIND_ID` mit dem Sitz): bei jedem Tritt ein kleiner Hüpfer, offen zurück ins Boot */
function kindBodies(state: State, p: Phase, w: Wellen, at: RideAt, h: H): RideBody[] {
  const q = outOf(state, at.frac, at.reduced);
  if (q <= 0 || p.on === undefined) return [];
  const stone = w.stones[p.on]!;
  const cell = w.cells[p.on]!;
  const top = h(...cell) + STONE_TOP;
  const seatZ = h(...w.at) + 0.3; // im Boot
  let spot = stone;
  let z = top;
  if (q < 1) [spot, z] = hop(w.at, seatZ, stone, top, q);
  else if (p.t !== undefined && !at.reduced)
    z += 0.3 * Math.max(0, Math.sin((Math.PI * (p.t + at.frac)) / HOP)) * +(p.t < HOP);
  const toward = Math.atan2(w.center[1] + 1 - stone[1], w.center[0] - stone[0]); // zur Kamera hin, leicht zur Mitte
  return [
    body(KIND_ID, 'wasser:kind', spot, z, dirTo(Math.cos(toward), Math.sin(toward)), KIND, { seat: true, yaw: toward }),
  ];
}

/**
 * Otter `i` im Ritual: vom Boot vor die Steine (nacheinander), dort sitzend; offen der große zurück ins Boot, die Kleinen
 * tauchen ins Becken vor dem Tor (Spritzer), kommen hoch, klatschen und hüpfen zurück
 */
function otterAtStones(i: number, p: Phase, w: Wellen, gate: Point, at: RideAt, h: H): RideBody[] {
  const seat = w.at;
  const sz = h(...seat) + 0.3;
  const spot = add(w.center, BEFORE[i]!);
  const gz = h(...spot);
  const look = dirTo(w.center[0] - spot[0], w.center[1] - 0.4 - spot[1]);
  const open = p.open !== undefined && p.open >= 0 ? p.open + at.frac : undefined;
  if (open === undefined) {
    const t0 = p.n === 0 && p.on === undefined && p.t !== undefined ? p.t + at.frac : Infinity;
    const q = at.reduced ? 1 : clamp01((t0 - i * 3) / HOP);
    if (q <= 0) return [];
    const [pt, z] = hop(seat, sz, spot, gz, q);
    return [otter(i, q < 1 ? 'up' : 'sit', pt, z, look)];
  }
  if (at.reduced) return [];
  if (i === 0) {
    const q = clamp01(open / HOP);
    if (q >= 1) return [];
    const [pt, z] = hop(spot, gz, seat, sz, q);
    return [otter(i, 'up', pt, z, look)];
  }
  return diving(i, open, spot, gz, gate, seat, sz, h);
}

/**
 * Ein kleiner Otter `i` nach dem Öffnen (`open` Takte): von seinem Platz `spot` (Boden `gz`) ins Becken vor dem Tor, unter
 * Wasser (nur Spritzer, die auseinanderfliegen), hoch, klatschen und zurück ins Boot (`seat`, Boden `sz`); still
 */
function diving(i: number, open: number, spot: Point, gz: number, gate: Point, seat: Point, sz: number, h: H) {
  const pool: Point = [gate[0] + (i === 1 ? -0.55 : 0.55), gate[1] + 0.6];
  const pz = h(...pool);
  if (open < HOP) {
    const [pt, z] = hop(spot, gz, pool, pz - 0.2, open / HOP, 0.7);
    return [otter(i, 'up', pt, z, dirTo(pool[0] - spot[0], pool[1] - spot[1]))];
  }
  if (open < UP_AGAIN) {
    const q = (open - HOP) / (UP_AGAIN - HOP);
    return [0, 1, 2, 3].map((k) => {
      const a = (k / 4) * Math.PI * 2 + i;
      const d = 0.15 + 0.35 * q;
      const pt: Point = [pool[0] + Math.cos(a) * d, pool[1] + Math.sin(a) * d];
      const z = pz + 0.5 * 4 * q * (1 - q);
      return body(`wasser:spritzer:${i}:${k}`, 'wasser:spritzer', pt, z, 's', SPRITZER, { foot: 0 });
    });
  }
  if (open < CLAP_TO) {
    const clap = Math.floor(open / 2) % 2 === 0;
    return [otter(i, open < UP_AGAIN + 3 ? 'swim' : clap ? 'clap' : 'up', pool, pz, 's')];
  }
  if (open >= BACK + HOP) return [];
  const [pt, z] = hop(pool, pz, seat, sz, clamp01((open - BACK) / HOP));
  return [otter(i, 'up', pt, z, dirTo(seat[0] - pool[0], seat[1] - pool[1]))];
}

/** Im Ritual: die vier Steine (dunkel oder leuchtend, mit goldenem Rand, solange getreten wird), Otter, das Kind */
function ritualBodies(state: State, world: World, at: RideAt, h: H): RideBody[] {
  const p = phaseOf(state);
  const it = p && wellen(state, world);
  const g = world.gates.get(GATE);
  if (!p || !it || !g) return [];
  const { w } = it;
  const out: RideBody[] = [];
  const t0 = p.n === 0 && p.on === undefined && p.t !== undefined ? p.t + at.frac : Infinity;
  const gold = p.open === undefined && t0 >= STEP_FROM - HOP;
  for (let i = 0; i < w.stones.length; i++) {
    const lit = isLit(p, i);
    const z = h(...w.cells[i]!);
    // der goldene Rand: hier kann das Kind etwas tun (an den dunklen; leuchten alle, ist es vorbei). Ein Ring um den
    // Stein, vor ihm in der Liste: In 2D malt der Stein darüber, nichts deckt ihn zu
    if (gold && !lit)
      out.push(body(`wasser:stein:rand:${i}`, 'wasser:stein:gold', w.stones[i]!, z, 's', WELLE_GOLD, { foot: 0 }));
    out.push(
      body(`wasser:stein:${i}`, `wasser:stein:${+lit}`, w.stones[i]!, z, 's', lit ? WELLENSTEIN_LIT : WELLENSTEIN, {
        foot: 0,
      }),
    );
  }
  for (let i = 0; i < 3; i++) out.push(...otterAtStones(i, p, w, g.mid, at, h));
  out.push(...kindBodies(state, p, w, at, h));
  return out;
}

/** Nach der Ankunft: Die drei wohnen am Strand neben dem Halt am Pfahlhaus (abends und nachts eingerollt) */
function homeBodies(state: State, world: World, at: RideAt, h: H): RideBody[] {
  if (otterOf(state.packs)?.stage !== 'offen' || !state.openGates.includes(GATE)) return [];
  const r = muschelbootRoute(world);
  if (!r) return [];
  const halt = r.stops.home;
  const night = state.sleeping || (at.evening ?? 0) >= 0.5;
  return AT_HOME.map((d, i) => {
    const spot = add(halt, d);
    // tagsüber schauen sie gemächlich umher (alle paar Sekunden, je Otter versetzt), nie im Takt zusammen
    const dir: Dir = night ? 's' : (['s', 'e', 's', 'w'] as const)[Math.floor((state.tick + i * 37) / 53) % 4]!;
    return otter(i, night ? 'curl' : 'up', spot, h(...spot), dir);
  });
}

/** Körper je Bild: Muschel in der Nacht, Morgen am Bett, Ritual am Muscheltor, die Otter am Strand */
export function otterBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!keyInPlay(GATE, state.openGates) || !otterOf(state.packs)) return [];
  const h = heightIn(world, state);
  return [
    ...shellBodies(state, world, at),
    ...morningBodies(state, world, at, h),
    ...ritualBodies(state, world, at, h),
    ...homeBodies(state, world, at, h),
  ];
}

const C5 = 523.25;
const E5 = 659.25;
const G5 = 783.99;
const A5 = 880;
const D6 = 1174.66;
/** Morgens einmal ein sanfter Pfiff G5 → D6 wie ihr Ruf (nur wo das Kind sie sieht) */
export const WHISTLE: readonly Scored[] = [[G5, 0.32, 'sine', 0.03, D6 / G5, 0]];
/** Die vier Wellensteine von Westen nach Osten: C5, E5, G5, A5 */
export const STONE_NOTES: readonly number[] = [C5, E5, G5, A5];
const stoneScore = (hz: number): Scored[] => [[hz, 0.4, 'sine', 0.04, 1, 0]];
/** Die Muschel rauscht einmal leise wie das Meer: weiches Rauschen ohne Tonhöhe, an- und abschwellend */
export const RUSH: readonly Scored[] = [
  [500, 1.6, RAUSCHEN, 0.012, 1, 0],
  [900, 1.1, RAUSCHEN, 0.007, 1, 0.3],
];
/** Offen: die Melodie der Tor-Geschichte (`WASSER_MELODY`), Glitzi spielt sie leise */
export const OTTER_SONG: readonly Scored[] = (() => {
  let at = 0;
  return WASSER_MELODY.notes.map(([hz, len, gain]): Scored => {
    const s: Scored = [hz, len, WASSER_MELODY.wave, (gain ?? 0.3) * 0.15, 1, at];
    at += len + WASSER_MELODY.gap;
    return s;
  });
})();
/** Wasser fliegt, wenn das Tor aufgeht: Blau, Türkis, Weiß, Rosa der Muschel (nie Rot) */
const SPRAY = ['#7fc8ff', '#9ff0f6', '#eef8ff', '#f6c3d0'] as const;

/**
 * Ton und Bild zu einem Ereignis der Otter (ein anderer Bote: undefined): fällig in der Nacht (`appear`), Einrollen
 * (`nap`) und der Halt am Muscheltor (`arrive`) still, beim Aufwachen das Rauschen der Muschel (`rush`), morgens einmal
 * der Pfiff (`call`), je Wellenstein sein Ton (`stone`), offen die Melodie mit einem Herz und Wassertropfen (`song`)
 */
export function otterFx(e: HeraldEvent): RideFx | undefined {
  if (e.id !== OTTER) return undefined;
  switch (e.what) {
    case 'rush':
      return { score: RUSH };
    case 'call':
      return { score: WHISTLE };
    case 'stone':
      return { score: stoneScore(STONE_NOTES[e.n ?? 0] ?? C5), who: 'player' };
    case 'song':
      return { score: OTTER_SONG, who: 'player', heart: true, burst: SPRAY };
    default:
      return { score: [] };
  }
}

/**
 * Was dem Muscheltor als nächster Schritt fehlt, solange es zu ist und die Otter kommen können (nach der Wüste, nur mit
 * dem Schalter): die erste noch nicht getroffene Art, sonst ein Otter (schlafen gehen, morgens mit dem Muschelboot
 * fahren). Nicht, solange das Kind fährt oder das Ritual läuft. Vorher nichts von hier: Das Tor zeigt das Zeichen
 * seiner Welt
 */
export const lacks = (
  state: Pick<Heralded, 'openGates' | 'met' | 'packs' | 'heave' | 'ride'> & Partial<Pick<Heralded, 'garden'>>,
  gate: GateId,
): SpeciesId | undefined => {
  if (gate !== GATE || state.openGates.includes(GATE) || !keyInPlay(GATE, state.openGates)) return undefined;
  if (state.ride || state.heave) return undefined;
  return unmet(state, OPENING.wasser) ?? 'otter';
};
