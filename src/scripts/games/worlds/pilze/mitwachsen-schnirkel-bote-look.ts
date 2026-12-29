// Bild und Ton der Öffnung des Pilzwalds (#298 PZ11; Regeln: mitwachsen-schnirkel-bote.ts, mitwachsen-pilz-ritual.ts,
// mitwachsen-schnirkel-fahrt.ts), gleich für 2D und 3D (Haken `View2D.bodies`, `heraldFx`, `lacks` und `ajar`) – rein,
// ohne DOM und Three.js, nach dem Muster der Wasserwelt (worlds/wasser/mitwachsen-otter-look.ts). Nachts sitzt eine kleine
// Kristallschnecke mit rosa glimmendem Haus auf der Bettdecke (stumm; sie gleitet sanft auf die Decke, bei reduzierter
// Bewegung sitzt sie gleich da). Am Morgen der Öffnung wartet Schnirkel mit dem Blattwägelchen neben dem Bett und wackelt
// mit den Fühlern (Bild in mitwachsen-schnirkel-look.ts, `feelAt`); zur „ins Bett“-Zeit hat sie sich ins Haus
// zurückgezogen. Am Halt vor dem Pilztor bekommt der blaue Pilzhut (die Torplatte) einen goldenen Rand, sobald das Kind
// darauf treten kann; es hüpft aus dem Wägelchen auf den Hut (seine Figur trägt dann den Sitz, `KIND_ID`), der Rand
// leuchtet hell, der Hut federt, Sporen steigen langsam auf wie Seifenblasen. Licht läuft aus Schnirkels Fühlern zu den
// Ranken; berührt es sie, rollen sie sich auf (die gebaute Öffnung des Pilztors, `pilzAjar`), und das Kind hüpft zurück.
// Töne (Pentatonik, leise, nie im Takt): beim Aufwachen einmal das „blubb“ der kleinen Schnecke, morgens einmal
// Schnirkels „blubb“ E5 → D5 hinab (ihr Ton `PILZE_BEINGS.schnirkel.tone`, anders als jedes Signal einer Fahrt), je Tritt auf den Hut das „pomf“ der Torplatte des Pilzwalds (`plateTones`), offen die
// Melodie der Tor-Geschichte; sonst still (auch das Berühren der Ranken). Was dem Pilztor fehlt (`lacks`, „Noch nicht“ an
// der Torplatte): die erste noch nicht getroffene Art, sonst der helle Umriss einer Schnecke. Kein Rot, Gold nur am Rand
// des Pilzhuts (und am Saum des Blatts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Öffnung)

import { bendFor, pointAt } from '../../../../lib/games/bend';
import { arcAt } from '../../../../lib/games/curve';
import type { Part } from '../../../../lib/games/front';
import {
  LOOK,
  figureParts,
  keyInPlay,
  type GateId,
  type Point,
  type SpeciesId,
} from '../../../../data/games/mitwachsen';
import { PILZE_MELODY } from '../../../../data/games/mitwachsen-stories';
import { PILZE_BEINGS } from '../../../../data/games/mitwachsen-pilze';
import {
  FUEHLER_LICHT,
  NACHTSCHNECKE,
  RITUAL_COLORS,
  hutRing,
  sporeParts,
} from '../../../../data/games/worlds/pilze/mitwachsen-schnirkel-model';
import { dirTo } from '../../mitwachsen-free';
import { OPENING, unmet } from '../../mitwachsen-guide';
import type { HeraldEvent, Heralded } from '../../mitwachsen-herald';
import { plateMid } from '../../mitwachsen-plate';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import { boteBett, boteOf } from '../../mitwachsen-schnirkel-save';
import type { State } from '../../mitwachsen-state';
import { standHeight, type World } from '../../mitwachsen-world';
import { plateTones, type Scored } from '../../sfx';
import { BOTE, GATE } from './mitwachsen-schnirkel-bote';
import { schnirkel } from './mitwachsen-schnirkel-fahrt';
import { holdOf } from './mitwachsen-schnirkel-tor';
import { FEEL, OPEN, STEP_FROM, phaseOf } from './mitwachsen-pilz-ritual';

/** So viele Takte (1 s) nach dem Einschlafen gleitet die kleine Schnecke herbei, in `SNAIL_TICKS` Takten auf die Decke */
export const SNAIL_WAIT = 10;
export const SNAIL_TICKS = 20;
/** So viele Takte dauert ein Hüpfer des Kinds (aus dem Wägelchen auf den Hut, zurück) */
export const HOP = 5;
/** Kennung der Figur, solange sie auf dem Pilzhut steht: ein Körper von Schnirkel mit ihrem Sitz */
export const KIND_ID = 'ride:schnirkel:kind';
/** Die Figur auf dem Hut (dieselbe wie im Wägelchen, hier mit Beinen) */
const KIND = figureParts(LOOK);
/** So hoch über dem Boden steht das Kind auf dem Hut (die Torplatte ist flach) */
const HAT_TOP = 0.08;
/** So weit hinter Schnirkels Mitte sitzt das Kind im Blattwägelchen, so weit vor ihr sind ihre Fühler */
const SEAT_BACK = 0.47;
const HEAD_FRONT = 0.85;
/** So hoch über dem Boden sind die Knöpfchen ihrer Fühler, so hoch berührt das Licht die Ranken */
const FEELER_Z = 0.75;
const VINE_Z = 1.1;
/** So viele Lichtpunkte laufen aus den Fühlern zu den Ranken */
const LIGHTS = 7;
/** So viele Sporen steigen je Tritt, so lange (Takte) steigt jede, so schnell (Felder je Takt) */
const SPORES = 6;
const SPORE_LIFE = 40;
const SPORE_RISE = 0.035;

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
const body = (
  id: string,
  key: string,
  [x, y]: Point,
  z: number,
  parts: readonly Part[],
  more?: Partial<RideBody>,
): RideBody => ({ id, key, x, y, z, dir: 's', parts, foot: 0, ...more });

/** Nachts die kleine Schnecke auf der Decke des Betts, in dem das Kind schläft, seit Schnirkel fällig wurde */
function nightBodies(state: State, world: World, at: RideAt): RideBody[] {
  const bett = boteBett(state.packs);
  if (!state.sleeping || boteOf(state.packs)?.stage !== 'faellig' || !bett || state.openGates.includes(GATE)) return [];
  const bed = world.homes[bett]?.bed;
  if (!bed || world.realm(state.player.x, state.player.y) !== bett) return [];
  const t = state.tick - state.sleptAt + at.frac - SNAIL_WAIT;
  if (t < 0 && !at.reduced) return [];
  const q = at.reduced ? 1 : ease(Math.min(1, t / SNAIL_TICKS));
  const [bx, by] = bed;
  // sie gleitet vom Fußende her auf die Decke und schaut zur Kamera
  const spot: Point = [bx + 0.15, by + 0.2 + 0.35 * (1 - q)];
  return [
    body('pilze:nachtschnecke', 'pilze:nachtschnecke', spot, world.cell(bx, by).h + 0.45, NACHTSCHNECKE, {
      yaw: Math.PI / 2,
    }),
  ];
}

/** Wo Schnirkel vor dem Pilztor hält (Punkt und Kurs der Strecke am Halt); undefined ohne Fahrt der Öffnung */
export function holdSpot(state: State, world: World): { x: number; y: number; yaw: number } | undefined {
  const r = schnirkel.route(world, state);
  const hold = r && holdOf(r);
  const b = r && bendFor(r);
  if (!r || !b || hold === undefined) return undefined;
  const pt = pointAt(b.curve, arcAt(b.arcs, hold));
  return { x: pt.x, y: pt.y, yaw: pt.yaw };
}

/**
 * Wie weit das Kind im Ritual auf dem Hut ist (0: sitzt im Wägelchen, 1: steht auf dem Hut): draußen ab dem ersten
 * Tritt; offen hüpft es in `HOP` Takten zurück, bei reduzierter Bewegung springt es. Ohne Ritual 0
 */
export function outOf(state: Pick<State, 'tick' | 'heave'>, frac: number, reduced: boolean): number {
  const p = phaseOf(state);
  if (!p || p.open === undefined) return 0;
  if (p.open >= 0) return reduced ? 0 : Math.max(0, 1 - (p.open + frac) / HOP);
  if (reduced) return 1;
  const since = p.n === 1 ? p.hop + frac : Infinity; // der erste Hüpfer aus dem Wägelchen
  return clamp01(since / HOP) || 1e-3;
}

/** Steht das Kind gerade (ganz oder auf dem Weg) auf dem Hut? Dann zeigt das Modell von Schnirkel es nicht im Wägelchen */
export const kindOut = (state: Pick<State, 'tick' | 'heave'>, frac: number, reduced: boolean) =>
  outOf(state, frac, reduced) > 0;

type Phase = NonNullable<ReturnType<typeof phaseOf>>;
type Scene = { hat: Point; along: number; seat: Point; head: Point; gate: Point; h: H };

/** Das Kind auf dem Hut (`KIND_ID` mit dem Sitz): hüpft aus dem Wägelchen, federt bei jedem Tritt, offen zurück */
function kindBodies(state: State, p: Phase, sc: Scene, at: RideAt): RideBody[] {
  const q = outOf(state, at.frac, at.reduced);
  if (q <= 0 || p.open === undefined) return [];
  const top = sc.h(...sc.hat) + HAT_TOP;
  const seatZ = sc.h(...sc.seat) + 0.25; // im Wägelchen
  let spot = sc.hat;
  let z = top;
  if (q < 1) {
    spot = lerp(sc.seat, sc.hat, ease(q));
    z = seatZ + (top - seatZ) * q + 0.5 * 4 * q * (1 - q);
  } else if (!at.reduced && p.hop < HOP) z += 0.3 * Math.sin((Math.PI * (p.hop + at.frac)) / HOP); // federt
  const face = Math.atan2(1, 0); // zur Kamera
  return [body(KIND_ID, 'pilze:kind', spot, z, KIND, { seat: true, yaw: face, dir: dirTo(0, 1) })];
}

/**
 * Der Rand des Pilzhuts: golden, solange das Kind treten kann (vor dem ersten Tritt, kurz bevor es darf), hell
 * leuchtend, solange es darauf steht (bis das Tor offen ist), sonst keiner
 */
function ringBodies(p: Phase, sc: Scene, at: RideAt): RideBody[] {
  const t = p.t !== undefined ? p.t + at.frac : undefined;
  const gold = t !== undefined && t >= STEP_FROM - HOP;
  const lit = p.open !== undefined && p.open < 0;
  if (!gold && !lit) return [];
  const z = sc.h(...sc.hat) + 0.01;
  return [
    body('pilze:hutrand', `pilze:hutrand:${+lit}`, sc.hat, z, hutRing(lit), {
      yaw: sc.along,
      dir: dirTo(Math.cos(sc.along), Math.sin(sc.along)),
      flat: true,
    }),
  ];
}

/** Sporen steigen nach jedem Tritt langsam aus dem Hut auf, wie Seifenblasen (nicht bei reduzierter Bewegung) */
function sporeBodies(p: Phase, sc: Scene, at: RideAt): RideBody[] {
  if (at.reduced || p.open === undefined) return [];
  const out: RideBody[] = [];
  const base = sc.h(...sc.hat) + 0.15;
  for (let i = 0; i < SPORES; i++) {
    const age = p.hop + at.frac - i * 3;
    if (age < 0 || age >= SPORE_LIFE) continue;
    const a = (i / SPORES) * Math.PI * 2 + 0.4;
    const drift = 0.06 * Math.sin(age / 6 + i); // sie schweben sanft hin und her
    const [ax, ay] = [Math.cos(sc.along), Math.sin(sc.along)]; // längs des Huts
    const [u, v] = [Math.cos(a) * 1.1 + drift, Math.sin(a) * 0.35]; // über dem Hut verteilt, längs und quer
    const spot: Point = [sc.hat[0] + ax * u - ay * v, sc.hat[1] + ay * u + ax * v];
    const size = 1 - age / SPORE_LIFE;
    out.push(
      body(`pilze:spore:${i}`, `pilze:spore:${size.toFixed(1)}`, spot, base + age * SPORE_RISE, sporeParts(size)),
    );
  }
  return out;
}

/**
 * Licht aus Schnirkels Fühlern: Nach dem ersten Tritt läuft es Punkt für Punkt zu den Ranken (`FEEL` Takte); berührt es
 * sie, rollen sie sich auf, und das Licht verblasst in die Ranken hinein (bis zur Hälfte von `OPEN`)
 */
function lightBodies(p: Phase, sc: Scene, at: RideAt): RideBody[] {
  if (p.open === undefined) return [];
  const since = p.open + at.frac + FEEL + OPEN; // Takte seit dem ersten Tritt
  if (since < 0 || since >= FEEL + OPEN / 2) return [];
  const reach = at.reduced ? 1 : clamp01(since / FEEL);
  const fade = since < FEEL ? 1 : 1 - (since - FEEL) / (OPEN / 2);
  const z0 = sc.h(...sc.head) + FEELER_Z;
  const z1 = sc.h(...sc.gate) + VINE_Z;
  const out: RideBody[] = [];
  for (let k = 0; k < LIGHTS; k++) {
    const q = (k + 1) / LIGHTS;
    if (q > reach + 1e-9 || (fade < 1 && q < 1 - fade)) continue; // verblasst von den Fühlern her
    const spot = lerp(sc.head, sc.gate, q);
    const z = z0 + (z1 - z0) * q + 0.35 * Math.sin(Math.PI * q); // ein sanfter Bogen
    out.push(body(`pilze:fuehlerlicht:${k}`, 'pilze:fuehlerlicht', spot, z, FUEHLER_LICHT));
  }
  return out;
}

/** Im Ritual: Rand des Pilzhuts, Sporen, Licht aus den Fühlern, das Kind auf dem Hut */
function ritualBodies(state: State, world: World, at: RideAt, h: H): RideBody[] {
  const p = phaseOf(state);
  const g = p && world.gates.get(GATE);
  const hold = p && holdSpot(state, world);
  if (!p || !g || !hold) return [];
  const [fx, fy] = [Math.cos(hold.yaw), Math.sin(hold.yaw)];
  const sc: Scene = {
    hat: plateMid(g),
    along: Math.atan2(g.out[0], -g.out[1]), // längs der Torfront
    seat: [hold.x - fx * SEAT_BACK, hold.y - fy * SEAT_BACK],
    head: [hold.x + fx * HEAD_FRONT, hold.y + fy * HEAD_FRONT],
    gate: g.mid,
    h,
  };
  return [
    ...ringBodies(p, sc, at),
    ...sporeBodies(p, sc, at),
    ...lightBodies(p, sc, at),
    ...kindBodies(state, p, sc, at),
  ];
}

/** Körper je Bild: die kleine Schnecke in der Nacht und das Ritual am Pilztor (Schnirkel selbst: mitwachsen-schnirkel-look.ts) */
export function boteBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!keyInPlay(GATE, state.openGates) || !boteOf(state.packs)) return [];
  const h = heightIn(world, state);
  return [...nightBodies(state, world, at), ...ritualBodies(state, world, at, h)];
}

const C5 = 523.25;
const E5 = 659.25;
/** Die kleine Schnecke beim Aufwachen: ein ganz leises, kurzes „blubb“ C5 → E5 */
export const SMALL_BLUBB: readonly Scored[] = [
  [C5, 0.1, 'sine', 0.018, 1, 0],
  [E5, 0.12, 'sine', 0.016, 1, 0.09],
];
/**
 * Schnirkel morgens: einmal ihr „blubb“ E5 → D5 hinab, weich (ihr Ton aus `PILZE_BEINGS`). Nicht ihr Signal C5 → D5 → E5
 * und kein anderes Signal einer Fahrt (C5 → E5 ist eins): Es sagt „Schnirkel wartet“, nicht „es geht los“
 */
export const MORNING_BLUBB: readonly Scored[] = (() => {
  const { notes, len, gap } = PILZE_BEINGS.schnirkel.tone;
  return notes.map((hz, i): Scored => [hz, len + 0.06, 'sine', i ? 0.026 : 0.028, 1, i * (len + gap)]);
})();
/** Offen: die Melodie der Tor-Geschichte (`PILZE_MELODY`), Glitzi spielt sie leise */
export const PILZ_SONG: readonly Scored[] = (() => {
  let at = 0;
  return PILZE_MELODY.notes.map(([hz, len, gain]): Scored => {
    const s: Scored = [hz, len, PILZE_MELODY.wave, (gain ?? 0.3) * 0.15, 1, at];
    at += len + PILZE_MELODY.gap;
    return s;
  });
})();
/** Sporen fliegen, wenn die Ranken sich aufrollen: Weiß, Lila der Sporen, Rosa der Windung (nie Rot, nie Gold) */
const SPORE_BURST = [RITUAL_COLORS.spore[1], RITUAL_COLORS.sporeRim[1], RITUAL_COLORS.light[1]] as const;

/**
 * Ton und Bild zu einem Ereignis von Schnirkel als Bote (ein anderer Bote: undefined): fällig in der Nacht (`appear`),
 * ins Haus (`nap`), der Halt am Pilztor (`arrive`) und das Berühren der Ranken (`feel`) still, beim Aufwachen das „blubb“
 * der kleinen Schnecke (`blubb`), morgens einmal Schnirkels „blubb“ (`call`), je Tritt auf den Hut das „pomf“ der
 * Torplatte (`pomf`), offen die Melodie mit einem Herz und Sporen (`song`)
 */
export function boteFx(e: HeraldEvent): RideFx | undefined {
  if (e.id !== BOTE) return undefined;
  switch (e.what) {
    case 'blubb':
      return { score: SMALL_BLUBB };
    case 'call':
      return { score: MORNING_BLUBB };
    case 'pomf':
      return { score: plateTones(GATE, e.n ?? 0), who: 'player' };
    case 'song':
      return { score: PILZ_SONG, who: 'player', heart: true, burst: SPORE_BURST };
    default:
      return { score: [] };
  }
}

/**
 * Was dem Pilztor als nächster Schritt fehlt, solange es zu ist und Schnirkel kommen kann (nach der Wasserwelt, nur mit
 * dem Schalter): die erste noch nicht getroffene Art, sonst Schnirkel (schlafen gehen, morgens mit ihr fahren). Nicht,
 * solange das Kind fährt oder das Ritual läuft. Vorher nichts von hier: Das Tor zeigt das Zeichen seiner Welt
 */
export const lacks = (
  state: Pick<Heralded, 'openGates' | 'met' | 'packs' | 'heave' | 'ride'> & Partial<Pick<Heralded, 'garden'>>,
  gate: GateId,
): SpeciesId | undefined => {
  if (gate !== GATE || state.openGates.includes(GATE) || !keyInPlay(GATE, state.openGates)) return undefined;
  if (state.ride || state.heave) return undefined;
  return unmet(state, OPENING.pilze) ?? 'schnirkel';
};
