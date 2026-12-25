// Bild und Ton der Öffnung der Wüste (#217 Aufgabe 10, nachgezogen im Review nach Aufgabe 10; Regeln:
// mitwachsen-erdmaennchen.ts, mitwachsen-sand-ritual.ts, mitwachsen-segler-fahrt.ts), gleich für 2D und 3D (Haken
// `View2D.bodies`, `heraldFx`, `lacks` und `ajar`) – rein, ohne DOM und Three.js. Nachts liegt eine große rosa Sandrose
// auf der Bettdecke (stumm, die Knospe leuchtet sanft; sie senkt sich sanft, bei reduzierter Bewegung liegt sie gleich
// da). Am Morgen der Öffnung neben dem Bett ein großer Sandhügel, aus dem erst nur die Mastspitze des Seglers ragt;
// drei große Erdmännchen (groß, mittel, klein) ploppen nacheinander heraus, machen Männchen, schauen nach links und
// rechts und pfeifen einmal, dann buddeln sie aufrecht mit Sandfontänen, der Hügel sinkt, der Segler kommt hervor, und
// sie hüpfen auf die Bordwand (dort zeigt sie das Modell des Seglers, `erdSeatOf`). Am Halt vor dem Sandtor liegen
// Mulde und Kamel gleich daneben im Bild (mitwachsen-erdmaennchen-platz.ts); die drei springen ab und ploppen aus drei
// Sandlöchern, das letzte zeigt auf die Mulde; das Kind hüpft mit der großen gelben Gießkanne aus dem Segler auf seinen
// Platz (seine Figur trägt dann den Sitz, `KIND_ID`), jeder Guss ein Bogen aus Tropfen in die Mulde, die golden umrandet
// ist, solange gegossen werden kann, und sich Guss für Guss füllt; offen trinkt das Kamel mit gesenktem Kopf, die
// Erdmännchen und das Kind hüpfen zurück in den Segler, und auf der Fahrt hinein trottet das Kamel hinterher, in der
// Oase zum Wasserloch, wo es sich hinlegt (bis zum nächsten Spieltag). Töne (Entwurf „Alle Töne der Wüste“, Pentatonik,
// leise, nie im Takt): morgens einmal ein Pfiff G4 → C5, am Tor je Erdmännchen ein Ploppen C4, E4, G4, je Guss ein
// leises Plätschern, offen die Melodie der Tor-Geschichte, das Kamel brummt einmal G3; sonst still (auch die
// Sandfontänen). Was dem Sandtor fehlt (`lacks`, „Noch nicht“ an der Torplatte): die erste noch nicht getroffene Art
// (alle erreichten Welten samt Wald), sonst der Umriss eines Erdmännchens. Kein Rot, Gold nur an Kanne und Mulde.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Öffnung)

import { bendFor, pointAt } from '../../../../lib/games/bend';
import { arcAt } from '../../../../lib/games/curve';
import type { Dir, Part } from '../../../../lib/games/front';
import { ridePos } from '../../../../lib/games/glide-clock';
import { keyInPlay, type GateId, type Point, type SpeciesId } from '../../../../data/games/mitwachsen';
import { SAND_MELODY } from '../../../../data/games/mitwachsen-stories';
import {
  ERD_MODELS,
  HOLE,
  KORN,
  MULDE_GOLD,
  SANDROSE_NACHT,
  moundParts,
  muldeParts,
  puffParts,
  scaled,
} from '../../../../data/games/worlds/sand/mitwachsen-erdmaennchen-model';
import { SAND } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import { KAMEL_LIES, KAMEL_TRINKT, SAND_FINE_MODELS } from '../../../../data/games/worlds/sand/mitwachsen-sand-models';
import type { ErdSeat } from '../../../../data/games/worlds/sand/mitwachsen-segler-model';
import { erdBett, erdOf } from '../../mitwachsen-erdmaennchen-save';
import { dirTo } from '../../mitwachsen-free';
import { OPENING, unmet } from '../../mitwachsen-guide';
import type { HeraldEvent, Heralded } from '../../mitwachsen-herald';
import type { Ride } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import type { RideRoute } from '../../mitwachsen-rider';
import type { State } from '../../mitwachsen-state';
import { standHeight, type World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { ERD, GATE, KAMEL_TROT, MORNING, morningAt } from './mitwachsen-erdmaennchen';
import { sandField } from './mitwachsen-sand-rutsche';
import { POPS, POUR_FROM, phaseOf } from './mitwachsen-sand-ritual';
import { STEP, kindBodies, levelOf } from './mitwachsen-sand-giessen-look';
import { SEGLER } from './mitwachsen-segler';
import { segler, torOn } from './mitwachsen-segler-fahrt';
import { camelSpot, ritualCells } from './mitwachsen-erdmaennchen-platz';

/** So viele Takte (1 s) nach dem Einschlafen senkt sich die Sandrose, in `ROSE_TICKS` Takten (2 s) auf die Decke */
export const ROSE_WAIT = 10;
export const ROSE_TICKS = 20;
/** So hoch über der Decke beginnt sie */
const ROSE_FROM = 0.5;
/**
 * So tief steckt der Segler am Morgen der Öffnung im Sand, solange sie noch nicht gebuddelt haben: Seit dem Review nach
 * Aufgabe 10 („erst nur die Mastspitze“, vorher 0,9: das Segel ragte ganz heraus) schaut nur der Ausguck-Korb mit dem
 * Wimpel oben aus dem Hügel (Boden des Korbs 2,36 über dem Wagen, der Hügel `MOUND_SCALE` × 0,34 hoch)
 */
export const BURY = 1.7;
/** So groß ist der Hügel um den Segler (das Modell ist für ein Feld gebaut): groß genug für einen ganzen Segler */
export const MOUND_SCALE = 1.8;
/**
 * Wo die drei am Hügel herausploppen ([quer, nach Süden] in Feldern), außerhalb des Hügels: links und rechts (beim
 * Buddeln von der Seite zu sehen, so liest man sie aufrecht) und eins vorn zur Kamera hin
 */
const OUT: readonly Point[] = [
  [-1.45, 0.35],
  [0, 1.3],
  [1.45, 0.35],
];
/** So viele Takte ploppt eines heraus (vom Sand bis ganz oben) */
const POP_RISE = 4;
/**
 * Sandfontäne beim Buddeln (Review nach Aufgabe 10): je Erdmännchen `GRAINS` Körner, die im Bogen nach hinten (weg vom
 * Hügel) und hoch fliegen, `FOUNTAIN` Takte je Korn, reihum versetzt, je Erdmännchen anders (nie alle zugleich)
 */
const GRAINS = 4;
const FOUNTAIN = 7;
/** So weit (Felder) und so hoch fliegt ein Korn */
const THROW = 0.75;
const THROW_UP = 0.7;
/** So viele Takte fliegt ein Erdmännchen vom Segler zu seinem Loch, und offen zurück */
const JUMP = 5;
/** So viele Felder hinter dem Segler trottet das Kamel auf der Fahrt hinein */
const TRAIL = 3.2;
/** Hier liegt das Kamel am Wasserloch der Oase ([quer, nach Norden] im Raster der Wüste) */
const LIE: Point = [SAND.water.at[0] + 2.6, SAND.water.at[1] + 2.2];

/** Größe der Dinge der Öffnung im Bild: das Kamel wie seine Art (`SPECIES.kamel.scale`), Löcher, Mulde, Rose */
const CAMEL_K = 1.6;
const CAMEL_UP = scaled(SAND_FINE_MODELS.kamel, CAMEL_K);
const CAMEL_DOWN = scaled(KAMEL_LIES, CAMEL_K);
const CAMEL_DRINK = scaled(KAMEL_TRINKT, CAMEL_K);
const PIT = scaled(HOLE, 1.3);
/** Der goldene Rand liegt außen um die Mulde (0,72 Felder breit) */
const RING = scaled(MULDE_GOLD, 1.42);
const MULDE: readonly (readonly Part[])[] = ([0, 1, 2, 3] as const).map((l) => muldeParts(l));
/** Die große rosa Sandrose: gut einen halben Bettplatz breit (vorher 0,38 Felder, im Bild ein Punkt) */
const ROSE = scaled(SANDROSE_NACHT, 1.5);

type H = (x: number, y: number) => number;
const heightIn =
  (world: World, state: Pick<State, 'openGates'>): H =>
  (x, y) => {
    const [rx, ry] = [Math.round(x), Math.round(y)];
    return standHeight(world, state.openGates, rx, ry) ?? world.cell(rx, ry).h;
  };
const ease = (q: number) => q * q * (3 - 2 * q);
const lerp = (a: Point, b: Point, q: number): Point => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
const body = (
  id: string,
  key: string,
  [x, y]: Point,
  z: number,
  dir: Dir,
  parts: readonly Part[],
  more?: Partial<RideBody>,
): RideBody => ({
  id,
  key,
  x,
  y,
  z,
  dir,
  parts,
  ...more,
});

/**
 * Wo die Erdmännchen im Modell des Seglers sitzen (`SeglerLook.erd`): auf der Bordwand (`wach`), zur Seite gerückt,
 * solange das Kind darin sitzt (`seite`), eingerollt (`schlaeft`); undefined, wenn sie gerade nicht im Segler sind
 * (am Morgen bis zum Hüpfen auf die Bordwand, im Ritual an ihren Sandlöchern) oder kein Ereignis gilt. Bei reduzierter
 * Bewegung sitzen sie am Morgen gleich auf der Bordwand
 */
export function erdSeatOf(state: State, reduced: boolean): ErdSeat | undefined {
  if (!torOn(state) || state.sleeping) return undefined;
  if (erdOf(state.packs)?.schlaeft) return 'schlaeft';
  const p = phaseOf(state);
  if (p) return p.open !== undefined && p.open >= JUMP ? 'seite' : undefined;
  if (state.ride?.id === SEGLER) return 'seite';
  const at = morningAt(state);
  if (at !== undefined && !reduced && state.tick - at < MORNING.hop) return undefined;
  return 'wach';
}

/** Nachts die Sandrose auf der Decke des Betts, in dem das Kind schläft, seit die Erdmännchen fällig wurden */
function roseBodies(state: State, world: World, at: RideAt): RideBody[] {
  const p = erdOf(state.packs);
  const bett = erdBett(state.packs);
  if (!state.sleeping || p?.stage !== 'faellig' || !bett || state.openGates.includes(GATE)) return [];
  const bed = world.homes[bett]?.bed;
  if (!bed || world.realm(state.player.x, state.player.y) !== bett) return [];
  const t = state.tick - state.sleptAt + at.frac - ROSE_WAIT;
  if (t < 0 && !at.reduced) return [];
  const q = at.reduced ? 1 : ease(Math.min(1, t / ROSE_TICKS));
  const [bx, by] = bed;
  return [
    body(
      'sand:rose',
      'sand:rose',
      [bx + 0.1, by + 0.15],
      world.cell(bx, by).h + 0.45 + ROSE_FROM * (1 - q),
      's',
      ROSE,
      { foot: 0 },
    ),
  ];
}

/** Der Platz des Seglers am Bett (Fahrt der Öffnung), mit ihrer Strecke; undefined ohne */
function seatOf(state: State, world: World): { r: RideRoute; seat: Point } | undefined {
  const r = segler.route(world, state);
  return r ? { r, seat: r.stops.home } : undefined;
}

/**
 * Sandfontäne eines buddelnden Erdmännchens `i` an `spot` (Boden `ground`), das zum Hügel schaut (`ox`, `oy`: seine Lage
 * vom Hügel aus): `GRAINS` Körner fliegen im Bogen nach hinten und hoch, jedes `FOUNTAIN` Takte, reihum versetzt
 */
function fountain(i: number, t: number, spot: Point, ground: number, [ox, oy]: Point): RideBody[] {
  const len = Math.hypot(ox, oy) || 1;
  const [bx, by] = [ox / len, oy / len]; // nach hinten: weg vom Hügel
  const out: RideBody[] = [];
  for (let k = 0; k < GRAINS; k++) {
    const q = ((((t + i * 2.3 + (k * FOUNTAIN) / GRAINS) % FOUNTAIN) + FOUNTAIN) % FOUNTAIN) / FOUNTAIN;
    const fan = (k - (GRAINS - 1) / 2) * 0.22; // fächerförmig: etwas zur Seite
    const d = THROW * q;
    const p: Point = [spot[0] + bx * d - by * fan * q, spot[1] + by * d + bx * fan * q];
    const z = ground + 0.12 + THROW_UP * 4 * q * (1 - q);
    out.push(body(`sand:korn:${i}:${k}`, 'sand:korn', p, z, 's', KORN, { foot: 0 }));
  }
  return out;
}

/**
 * Am Morgen: ein großer Hügel, aus dem nur die Mastspitze ragt; drei große Erdmännchen ploppen, machen Männchen,
 * schauen, buddeln aufrecht mit Sandfontänen, der Segler kommt hervor, sie hüpfen auf die Bordwand
 */
function morningBodies(state: State, world: World, at: RideAt, h: H): RideBody[] {
  const start = morningAt(state);
  const it = start === undefined || at.reduced ? undefined : seatOf(state, world);
  if (start === undefined || !it) return [];
  const t = state.tick - start + at.frac;
  if (t >= MORNING.hop) return [];
  const [sx, sy] = it.seat;
  const ground = h(sx, sy);
  const out: RideBody[] = [];
  // der Hügel: ganz bis zum Buddeln, dann sinkt er mit dem Segler, der hervorkommt
  const dug = t <= MORNING.dig ? 0 : Math.min(1, (t - MORNING.dig) / (MORNING.up - MORNING.dig));
  if (dug < 1)
    out.push(
      body(
        'sand:huegel',
        `sand:huegel:${Math.round((1 - dug) * 8)}`,
        [sx, sy],
        ground,
        's',
        scaled(moundParts(1 - ease(dug)), MOUND_SCALE),
        { foot: 0 },
      ),
    );
  for (let i = 0; i < 3; i++) {
    const popped = t - MORNING.pop[i]!;
    if (popped < 0) continue;
    const [ox, oy] = OUT[i]!;
    let spot: Point = [sx + ox, sy + oy];
    let z = ground - 0.5 * Math.max(0, 1 - popped / POP_RISE);
    let dir: Dir = 's';
    let pose: 'up' | 'dig' = 'up';
    if (t >= MORNING.dig && t < MORNING.up) {
      pose = 'dig';
      dir = dirTo(-ox, -oy); // zum Hügel
      z += 0.03 * Math.abs(Math.sin((t + i * 2) * 1.6)); // buddeln: kleine Stöße
    } else if (t >= MORNING.up) {
      // auf die Bordwand: im Bogen zum Segler
      const q = Math.min(1, (t - MORNING.up) / (MORNING.hop - MORNING.up));
      spot = lerp(spot, [sx + (i - 1) * 0.25, sy], q);
      z += 0.44 * q + 0.6 * 4 * q * (1 - q);
      dir = dirTo(-ox, -oy);
    } else if (popped > POP_RISE + 2 && t < MORNING.whistle) {
      // Männchen: nach links und rechts schauen, nacheinander
      dir = Math.floor((t + i * 3) / 4) % 2 ? 'e' : 'w';
    }
    out.push(body(`sand:erd:${i}`, `sand:erd:${pose}:${i}`, spot, z, dir, ERD_MODELS[pose][i]!, { foot: 0 }));
    if (pose !== 'dig') continue;
    // aufrecht buddeln: Sandfontänen nach hinten, dazu ein Wölkchen am Hügel, reihum größer und kleiner
    out.push(...fountain(i, t, spot, ground, [ox, oy]));
    const k = 0.6 + 0.4 * Math.abs(Math.sin((t + i * 5) * 0.9));
    out.push(
      body(
        `sand:puff:${i}`,
        `sand:puff:${Math.round(k * 4)}`,
        [spot[0] - ox * 0.3, spot[1] - oy * 0.3],
        ground + 0.15 + 0.2 * k,
        's',
        puffParts(k),
        { foot: 0, sheer: true },
      ),
    );
  }
  return out;
}

/**
 * Lagen am Sandtor in Feldern der Welt: Mulde, Kamel (sein Feld `camel`, gezeichnet an `camelAt` gleich an der Mulde,
 * `camelSpot`), die drei Löcher; undefined ohne Tor oder Halt
 */
function ritualSpots(state: State, world: World) {
  const r = segler.route(world, state);
  const c = r && ritualCells(world, r);
  if (!c) return undefined;
  const face: Dir = dirTo(c.mulde[0] - c.camel[0], c.mulde[1] - c.camel[1]); // zur Mulde hin
  const { at: camelAt, yaw } = camelSpot(c.mulde, c.camel);
  return { ...c, face, camelAt, camelYaw: yaw };
}

type Spots = NonNullable<ReturnType<typeof ritualSpots>>;
type Phase = NonNullable<ReturnType<typeof phaseOf>>;

/**
 * Erdmännchen `i` im Ritual (`t0`: Takte seit dem Halt, vor dem ersten Guss; sonst Infinity): im Bogen vom Segler zu
 * seinem Loch, ploppt heraus, schaut zum Kind (das letzte zeigt auf die Mulde); offen zurück in den Segler
 */
function erdAtHole(i: number, p: Phase, t0: number, s: Spots, at: RideAt, h: H): RideBody | undefined {
  const hole = s.holes[i]!;
  const gz = h(...hole);
  let spot = hole;
  let z = gz;
  if (p.open !== undefined && p.open >= 0) {
    // offen: zurück in den Segler (das Modell zeigt sie dann zur Seite gerückt)
    const q = Math.min(1, (p.open + at.frac) / JUMP);
    if (q >= 1) return undefined;
    spot = lerp(hole, s.at, q);
    z = gz + 0.44 * q + 0.6 * 4 * q * (1 - q);
  } else if (t0 < POPS[i]!) {
    // im Bogen vom Segler zum Loch, nacheinander, dann hinein
    const q = (t0 - i * 2) / (JUMP + i * 2);
    if (at.reduced || q < 0 || q >= 1) return undefined;
    spot = lerp(s.at, hole, q);
    z = h(...s.at) + 0.44 * (1 - q) + 0.6 * 4 * q * (1 - q);
  } else if (!at.reduced) z = gz - 0.35 * Math.max(0, 1 - (t0 - POPS[i]!) / POP_RISE);
  const aim = i === 2 ? s.mulde : s.at;
  const dir = dirTo(aim[0] - spot[0], aim[1] - spot[1]);
  return body(`sand:erd:${i}`, `sand:erd:up:${i}`, spot, z, dir, ERD_MODELS.up[i]!, { foot: 0 });
}

/**
 * Im Ritual: Kamel (offen trinkt es mit gesenktem Kopf), Mulde (füllt sich je Guss), Löcher, Erdmännchen (abspringen,
 * ploppen, zeigen, zurück), das Kind mit der Kanne neben dem Segler, Tropfen, der goldene Rand, solange es gießen kann
 */
function ritualBodies(state: State, world: World, at: RideAt, h: H): RideBody[] {
  const p = phaseOf(state);
  const s = p && ritualSpots(state, world);
  if (!p || !s) return [];
  const t0 = p.n === 0 && p.t !== undefined ? p.t + at.frac : Infinity; // Takte seit dem Halt (nur vor dem ersten Guss)
  const open = p.open !== undefined && p.open >= 0;
  const sip = open && !at.reduced ? 0.03 * Math.abs(Math.sin((p.open + at.frac) * 0.5)) : 0;
  const level = levelOf(p, at);
  const out = [
    open
      ? body('sand:kamel', 'sand:kamel:trinkt', s.camelAt, h(...s.camel) - sip, s.face, CAMEL_DRINK, {
          yaw: s.camelYaw,
        })
      : body('sand:kamel', 'sand:kamel:steht', s.camelAt, h(...s.camel), s.face, CAMEL_UP, { yaw: s.camelYaw }),
    body('sand:mulde', `sand:mulde:${level}`, s.mulde, h(...s.mulde), 's', MULDE[level]!, { foot: 0 }),
  ];
  for (let i = 0; i < 3; i++) {
    out.push(body(`sand:loch:${i}`, 'sand:loch', s.holes[i]!, h(...s.holes[i]!), 's', PIT, { foot: 0 }));
    const erd = erdAtHole(i, p, t0, s, at, h);
    if (erd) out.push(erd);
  }
  out.push(...kindBodies(state, p, s, at, h));
  // der goldene Rand um die Mulde: hier kann das Kind etwas tun (solange gegossen wird, ab dem Aussteigen)
  if (p.open === undefined && !(p.n === 0 && t0 < POUR_FROM - STEP))
    out.push(body('sand:mulde:rand', 'sand:mulde:gold', s.mulde, h(...s.mulde) + 0.05, 's', RING, { foot: 0 }));
  return out;
}

/** Ein Punkt auf der Fahrt `r` beim Fortschritt `p` (Feld der Strecke, gebrochen), mit Kurs; undefined ohne Bogen */
function pointOn(r: RideRoute, p: number): { x: number; y: number; yaw: number } | undefined {
  const b = bendFor(r);
  if (!b) return undefined;
  return pointAt(b.curve, arcAt(b.arcs, Math.max(0, Math.min(r.path.length - 1, p))));
}

/** Das Kamel geht an `spot` mit Kurs `yaw` */
const walking = (spot: Point, z: number, yaw: number): RideBody =>
  body('sand:kamel', 'sand:kamel:geht', spot, z, dirTo(Math.cos(yaw), Math.sin(yaw)), CAMEL_UP, { yaw });

/** Auf der Fahrt hinein trottet das Kamel `TRAIL` Felder hinter dem Segler (vom Bogen auf die Strecke) */
function trailing(state: State, world: World, ride: Ride, at: RideAt, h: H): RideBody[] {
  const s = ritualSpots(state, world);
  const pos = ridePos(ride, at);
  const pt = s && pointOn(s.r, Math.max(s.hold, pos - TRAIL));
  if (!s || !pt) return [];
  const q = ease(Math.max(0, Math.min(1, (pos - s.hold) / 5)));
  const spot = lerp(s.camelAt, [pt.x, pt.y], q);
  const yaw = q < 1 ? Math.atan2(pt.y - s.camelAt[1], pt.x - s.camelAt[0]) : pt.yaw;
  return [walking(spot, h(...spot) + 0.03 * Math.abs(Math.sin(pos * 2.2)), yaw)];
}

/** Wo das Kamel am Ende der Fahrt hinein hinter dem Segler ist (`TRAIL` Felder vor dem Halt in der Oase) */
function homeEnd(state: State, world: World) {
  const r = segler.route(world, state);
  return r && pointOn(r, r.path.length - 1 - TRAIL);
}

/**
 * Das Kamel nach dem Öffnen: auf der Fahrt hinein hinter dem Segler (`trailing`); nach dem Aussteigen in der Oase
 * trottet es zum Wasserloch (`KAMEL_TROT` Takte) und liegt dort bis zum nächsten Spieltag. Bei reduzierter Bewegung
 * liegt es gleich dort
 */
function camelBodies(state: State, world: World, at: RideAt, h: H): RideBody[] {
  const erd = erdOf(state.packs);
  if (phaseOf(state)) return [];
  const ride = state.ride?.id === SEGLER ? state.ride : undefined;
  if (ride && erd?.stage === 'faellig' && state.openGates.includes(GATE))
    return at.reduced ? [] : trailing(state, world, ride, at, h);
  const field = erd?.stage === 'offen' && erd.kamel ? sandField(world) : undefined;
  if (!erd || !field) return [];
  const lie = field(...LIE);
  const water = field(...SAND.water.at);
  const a = state.alighted?.id === SEGLER ? state.tick - state.alighted.at + at.frac : Infinity;
  const from = erd.kamel === 'kommt' && a < KAMEL_TROT && !at.reduced ? homeEnd(state, world) : undefined;
  if (from) {
    const spot = lerp([from.x, from.y], lie, ease(Math.max(0, a) / KAMEL_TROT));
    return [walking(spot, h(...spot), Math.atan2(lie[1] - from.y, lie[0] - from.x))];
  }
  const look = Math.atan2(water[1] - lie[1], water[0] - lie[0]);
  return [
    body('sand:kamel', 'sand:kamel:liegt', lie, h(...lie), dirTo(Math.cos(look), Math.sin(look)), CAMEL_DOWN, {
      yaw: look,
    }),
  ];
}

/** Körper je Bild: Sandrose, Morgen am Bett, Ritual am Sandtor, das Kamel auf der Fahrt hinein und am Wasserloch */
export function erdBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!keyInPlay(GATE, state.openGates) || !erdOf(state.packs)) return [];
  const h = heightIn(world, state);
  return [
    ...roseBodies(state, world, at),
    ...morningBodies(state, world, at, h),
    ...ritualBodies(state, world, at, h),
    ...camelBodies(state, world, at, h),
  ];
}

const G3 = 196;
const C4 = 261.63;
const E4 = 329.63;
const G4 = 392;
const A4 = 440;
const C5 = 523.25;
const D5 = 587.33;
/** Morgens einmal ein sanfter Pfiff G4 → C5 (nur wo das Kind sie sieht) */
export const WHISTLE: readonly Scored[] = [[G4, 0.34, 'sine', 0.035, C5 / G4, 0]];
/** Am Tor ploppt je Erdmännchen eins aus seinem Loch: C4, E4, G4 */
export const POP_NOTES: readonly number[] = [C4, E4, G4];
const popScore = (hz: number): Scored[] => [[hz, 0.14, 'triangle', 0.05, 1, 0]];
/** Ein Guss: ein leises Plätschern D5 → A4, dann ein kleiner Tropfen C5 */
export const SPLASH: readonly Scored[] = [
  [D5, 0.22, 'sine', 0.025, A4 / D5, 0],
  [C5, 0.1, 'sine', 0.015, 1, 0.2],
];
/** Offen: die Melodie der Tor-Geschichte „schaukelnd wie ein Kamel“ (gebaut, `SAND_MELODY`), leise */
export const CAMEL_SONG: readonly Scored[] = (() => {
  let at = 0;
  return SAND_MELODY.notes.map(([hz, len, gain]): Scored => {
    const s: Scored = [hz, len, SAND_MELODY.wave, (gain ?? 0.3) * 0.15, 1, at];
    at += len + SAND_MELODY.gap;
    return s;
  });
})();
/** Das Kamel legt sich am Wasserloch und brummt einmal tief: G3 */
export const HUM: readonly Scored[] = [[G3, 0.5, 'triangle', 0.08, 1, 0]];
/** Wasser und Sand fliegen, wenn das Tor aufgeht: Blau, Vanille, Sand (nie Rot) */
const SPRAY = ['#7fc8ff', '#b8e2ff', '#f2e2b8', '#e8d3a0'] as const;

/**
 * Ton und Bild zu einem Ereignis der Erdmännchen (ein anderer Bote: undefined): fällig in der Nacht (`appear`),
 * Einrollen (`nap`) und der Halt am Sandtor (`arrive`) still, morgens einmal der Pfiff (`call`), am Tor je Loch ein
 * Ploppen (`pop`), je Guss ein Plätschern (`pour`), offen die Melodie mit einem Herz und Wassertropfen (`song`), am
 * Wasserloch das Brummen des Kamels (`hum`)
 */
export function erdFx(e: HeraldEvent): RideFx | undefined {
  if (e.id !== ERD) return undefined;
  switch (e.what) {
    case 'call':
      return { score: WHISTLE };
    case 'pop':
      return { score: popScore(POP_NOTES[e.n ?? 0] ?? C4) };
    case 'pour':
      return { score: SPLASH, who: 'player' };
    case 'song':
      return { score: CAMEL_SONG, who: 'player', heart: true, burst: SPRAY };
    case 'hum':
      return { score: HUM };
    default:
      return { score: [] };
  }
}

/**
 * Was dem Sandtor als nächster Schritt fehlt, solange es zu ist und die Erdmännchen kommen können (nach der Wald-Welt,
 * nur mit dem Schalter): die erste noch nicht getroffene Art, sonst ein Erdmännchen (schlafen gehen, morgens mit dem
 * Segler fahren). Nicht, solange das Kind fährt oder das Ritual läuft. Vorher nichts von hier: Das Tor zeigt das Zeichen
 * seiner Welt
 */
export const lacks = (
  state: Pick<Heralded, 'openGates' | 'met' | 'packs' | 'heave' | 'ride'> & Partial<Pick<Heralded, 'garden'>>,
  gate: GateId,
): SpeciesId | undefined => {
  if (gate !== GATE || state.openGates.includes(GATE) || !keyInPlay(GATE, state.openGates)) return undefined;
  if (state.ride || state.heave) return undefined;
  return unmet(state, OPENING.sand) ?? 'erdmaennchen';
};
