// Das Glasbodenboot im Bild und im Ton (#235 W8, mitwachsen-wasser-boot.ts), gleich für 2D und 3D (Haken `View2D.bodies`,
// `decos` und `rideFx`) – rein, ohne DOM und Three.js. Körper: das Boot (Modell in
// src/data/games/worlds/wasser/mitwachsen-glasboot-model.ts) am Halt, an dem es steht (`standOf`: dem ersten oder dem,
// an dem es zuletzt hielt), solange die Figur in der Wasserwelt ist, oder unterwegs auf der Runde (mit der Figur oder
// leer): Es gleitet zwischen den Takten weiter auf dem Bogen der Runde (`ridePos`, gemeinsames Bogen-Modul), der Bug in
// Fahrtrichtung (3D stufenlos), der Rumpf zur Hälfte im Wasser. Bei reduzierter Bewegung steht es in festen Bildern
// (alle `JUMP` Felder, am Halt genau dort). Glitzi sitzt oben auf dem Sonnendach (`spare`). Während der Fahrt des Kinds
// kommt das Sonnendach als eigener Körper und durchscheinend (`sheer`, wie bei der Dattelbahn), sonst verdeckten die
// Streifen in 3D von schräg oben das Kind.
// Das Fenster unter Wasser (Konzept: „Während das Boot fährt, wird das Wasser in einem weichen Kreis um das Boot klar.
// Man sieht Fische, die Seekuh und an der Wasserfallbucht ein freundliches, leuchtendes Wesen“): Fährt das Kind mit,
// öffnet sich um das Boot ein weicher Kreis aus hellem, klarem Wasser (`windowBodies`, in gut einer Sekunde auf, am Ende
// der Fahrt wieder zu); darin liegt, was auf dem Grund an seiner festen Stelle ist (Sand mit Rippeln, Kiesel, Muscheln,
// Seegras; je Feld aus seiner Lage gewürfelt, gleich in jeder Fahrt), und was dort schwimmt: kleine Fischschwärme an
// festen Stellen, die Seekuh am Grund östlich des Möwenfelsens und das leuchtende Wesen an der Wasserfallbucht. Man
// schaut von oben hinein: alles flach knapp über der Wasserlinie und gedämpft, am Rand des Kreises durchscheinend (weich
// statt einer harten Kante). Nur Bild, kein Ton, kein Treffen; still bei reduzierter Bewegung und „Kamera bewegen: aus“.
// Der Möwenfelsen (`moewenfels`, am Haken `decos`): runde, helle Felsen wie das Riff (`rockTiers`) auf einem nassen,
// dunklen Fuß an der Wasserlinie, darum weiße Schaumflocken.
// Töne: sein Signal, ein weiches, tiefes Tuten A3 → E4 → A4, beim Losfahren und Anstoßen, sanfte Töne beim Ein- und
// Aussteigen; am Halt unterwegs still (`halt`, `onward`). Die Glocke E5 läutet nur, wenn es leer an dem Halt ankommt,
// an dem das Kind wartet (nie bei jedem Halt, nie im Takt der Runden).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Glasbodenboot)

import {
  BOOT_DRAFT,
  BOOT_SPARE,
  beingParts,
  bootParts,
  bootRoof,
  cowParts,
  fishParts,
  tileParts,
  type BootLook,
} from '../../../../data/games/worlds/wasser/mitwachsen-glasboot-model';
import { WASSER, WASSER_COLORS } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { arcOfBend, bendFor } from '../../../../lib/games/bend';
import { poseOnBend } from '../../../../lib/games/bend-pose';
import type { Dir, Fine, Part } from '../../../../lib/games/front';
import { dirTo } from '../../mitwachsen-free';
import { ridePos } from '../../../../lib/games/glide-clock';
import { hash } from '../../../../lib/games/rng';
import type { Cell } from '../../mitwachsen-cell';
import type { RideEvent } from '../../mitwachsen-pack-types';
import { TAP_REACH, parked, runOf, standOf } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import type { Ride } from '../../mitwachsen-pack-types';
import type { RideRoute } from '../../mitwachsen-rider';
import type { State } from '../../mitwachsen-state';
import type { Box, DrawDeco } from '../../mitwachsen-view';
import { WATER_TOP, type World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { RIFF_MASS, rockTiers } from './mitwachsen-wasser-riff-look';
import { BOOT_SPEC, GLASBOOT, bootRoute, openWater } from './mitwachsen-wasser-boot';
import { wasserField } from './mitwachsen-wasser-schwimmer';

/** Kennung der Körper (`ride:` trifft das Antippen) */
export const BOOT_ID = `ride:${GLASBOOT}`;
/** Bei reduzierter Bewegung springt es alle so viele Felder weiter (am Halt steht es genau dort) */
export const JUMP = 8;

const memo = new Map<string, readonly Part[]>();
/** Teile je Schlüssel einmal (die 3D-Ansicht baut jede Form nur einmal) */
const model = (k: string, make: () => readonly Part[]) => memo.get(k) ?? (memo.set(k, make()), memo.get(k)!);

/** Lage bei Fortschritt `p` der Runde, genau auf dem Bogen, auch über das Ende der Runde hinweg; Kurs stufenlos für 3D */
function spotAt(r: RideRoute, p: number, glide: boolean) {
  const b = bendFor(r)!;
  const n = r.path.length - 1;
  const len = b.curve.length;
  const s = ((arcOfBend(b, ((p % n) + n) % n) % len) + len) % len;
  const q = poseOnBend(b, 0, false, s);
  return { x: q.x, y: q.y, dir: q.dir, ...(glide && { yaw: q.yaw }) };
}

/** Wo das Boot im Bild ist (Fortschritt auf der Runde) und ob es fährt; undefined: nicht zu sehen */
function shown(
  state: State,
  world: World,
  at: RideAt,
): { r: RideRoute; p: number; ride?: Ride; rider: boolean } | undefined {
  const r = bootRoute(world);
  if (!r || !bendFor(r)) return undefined;
  const run = runOf(state, GLASBOOT);
  const ride = run?.ride;
  if (!ride && !parked(BOOT_SPEC, r, state, world)) return undefined;
  const n = r.path.length - 1;
  let p = standOf(state, GLASBOOT);
  if (ride) {
    p = ridePos(ride, at);
    if (at.reduced && !ride.stay && p < n) p = Math.floor(ride.pos / JUMP) * JUMP;
  }
  return { r, p, ...(ride && { ride }), rider: !!run?.rider };
}

/**
 * Körper des Glasbodenboots je Bild: das Boot an seinem Halt (solange die Figur in der Wasserwelt ist) oder unterwegs, mit
 * der Figur oder leer; fährt das Kind mit, dazu das Sonnendach durchscheinend über ihm (`sheer`, ohne Fleck) und das
 * Fenster unter Wasser. Leer ohne Boot
 */
export function bootBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const s = shown(state, world, at);
  if (!s) return [];
  const { r, p, ride, rider } = s;
  const pillion = rider && state.animals.some((a) => a.aboard); // Glitzi oben auf dem Sonnendach
  // goldene Leiste bis zur ersten Fahrt, nur solange das Kind einsteigen kann
  const gold = !ride && !state.ride && !ridden(state.packs, GLASBOOT) && !state.dozing?.includes(GLASBOOT);
  const look: BootLook = { rider, gold, roofless: rider };
  const k = `${BOOT_ID}:${+rider}${+gold}`;
  const spot = spotAt(r, p, !at.reduced);
  const still = at.reduced || !!at.calm;
  // sacht auf und ab, langsam und ohne Takt der Regeln (nach der Zeit); still bei reduzierter Bewegung
  const bob = still ? 0 : 0.012 * Math.sin(at.now / 900) + 0.006 * Math.sin(at.now / 1530 + 1);
  const z = WATER_TOP - BOOT_DRAFT + bob;
  const boat: RideBody = {
    id: BOOT_ID,
    key: k,
    ...spot,
    z,
    parts: model(k, () => bootParts(look)),
    foot: 0,
    ...(rider && { seat: true as const }),
    ...(pillion && { spare: BOOT_SPARE }),
  };
  if (!rider) return [boat];
  const roof: RideBody = {
    id: `${BOOT_ID}:dach`,
    key: `${BOOT_ID}:dach`,
    ...spot,
    z,
    parts: bootRoof(),
    sheer: true,
    foot: 0,
  };
  // das Fenster zuerst: In 2D liegt es in der Reihe des Boots unter ihm
  return [...windowBodies(state, world, at, spot, ride!), boat, roof];
}

// ---------- Fenster unter Wasser ----------

/** Halbmesser des klaren Kreises um das Boot (Felder) und in wie vielen Takten er auf- und zugeht */
export const WINDOW = { r: 2.4, open: 12, soft: 0.7 } as const;
/** So hoch über der Wasserlinie liegt alles im Fenster (flach, man schaut von oben hinein) */
const LIFT = 0.012;

/**
 * Wie weit das Fenster offen ist (0 … 1): ab dem Einsteigen in `WINDOW.open` Takten auf, beim Ankommen am Halt des
 * Einsteigens wieder zu; bei reduzierter Bewegung gleich ganz offen (oder zu)
 */
export function openOf(ride: Pick<Ride, 'phase' | 'at'>, tick: number, frac: number, reduced: boolean): number {
  const t = (tick - ride.at + frac) / WINDOW.open;
  if (ride.phase === 'arrive') return reduced ? 0 : Math.max(0, 1 - t);
  return reduced ? 1 : Math.max(0, Math.min(1, t));
}

/** Was auf dem Grund liegt, je Feld aus seiner Lage (gleich in jeder Fahrt): Rippel, Kiesel, Muschel, Seegras oder nichts */
export function floorOf(x: number, y: number): 'ripple' | 'pebble' | 'shell' | 'weed' | null {
  const n = hash(235, x, y, 8) % 20;
  return n < 4 ? 'ripple' : n < 7 ? 'pebble' : n < 9 ? 'shell' : n < 11 ? 'weed' : null;
}

const TURNS = ['n', 'e', 's', 'w'] as const;

/** Ein flacher Körper im Fenster bei (x, y): durchscheinend im weichen Rand des Kreises (`edge`), sonst deutlich */
function under(
  id: string,
  kind: string,
  x: number,
  y: number,
  edge: boolean,
  parts: () => readonly Part[],
  turn: { dir: Dir; yaw?: number } = { dir: 'e' },
  lift = LIFT * 2,
): RideBody {
  return {
    id,
    key: `${GLASBOOT}:fenster:${kind}`,
    x,
    y,
    z: WATER_TOP + lift,
    ...turn,
    parts: model(`${GLASBOOT}:fenster:${kind}`, parts),
    foot: 0,
    flat: true,
    ...(edge && { sheer: true as const }),
  };
}

/**
 * Das Fenster unter Wasser um das Boot bei `spot` (nur mit dem Kind an Bord): je Feld des Sees im klaren Kreis ein Stück
 * klares Wasser über dem Sand des Grunds mit dem, was dort liegt (im Raster der Karte, gleich in jeder Fahrt: Das Boot
 * gleitet darüber, der Grund bleibt liegen); am Rand des Kreises durchscheinend. Darin, was dort schwimmt: die
 * Fischschwärme, die Seekuh, das leuchtende Wesen. Nur auf freiem Wasser (nicht unter Stegen, Felsen, Seegras am Ufer);
 * leer, solange es zu ist
 */
export function windowBodies(
  state: State,
  world: World,
  at: RideAt,
  spot: { x: number; y: number },
  ride: Ride,
): RideBody[] {
  const open = openOf(ride, state.tick, at.frac, at.reduced);
  const r = WINDOW.r * open;
  if (r < 0.5) return [];
  const place = wasserField(world);
  const still = at.reduced || !!at.calm;
  const seen = (x: number, y: number) => Math.hypot(x - spot.x, y - spot.y);
  const water = (x: number, y: number) => openWater(world, [Math.round(x), Math.round(y)]);
  const inner = r - WINDOW.soft;
  const out: RideBody[] = [];
  for (let y = Math.floor(spot.y - r); y <= Math.ceil(spot.y + r); y++)
    for (let x = Math.floor(spot.x - r); x <= Math.ceil(spot.x + r); x++) {
      const d = seen(x, y);
      if (d > r || !water(x, y)) continue;
      const kind = floorOf(x, y);
      const rim = d > inner;
      const dir = TURNS[hash(235, x, y, 9) % 4]!;
      out.push(
        under(
          `${GLASBOOT}:fenster:${x},${y}`,
          `feld:${kind ?? 'sand'}`,
          x,
          y,
          rim,
          () => tileParts(kind),
          { dir },
          LIFT,
        ),
      );
    }
  if (!place) return out;
  // kleine Fischschwärme an festen Stellen: je drei Fische ziehen langsam im Kreis
  WASSER.boot.fish.forEach(([u, v], i) => {
    const [fx, fy] = place(u, v);
    if (seen(fx, fy) > r + 1) return;
    for (let k = 0; k < 3; k++) {
      const a = (still ? 0 : at.now / (5200 + i * 700)) + (k * 2 * Math.PI) / 3 + i;
      const rad = 0.45 + 0.12 * k;
      const [x, y] = [fx + rad * Math.cos(a), fy + rad * Math.sin(a)];
      const d = seen(x, y);
      if (d > r - 0.15 || !water(x, y)) continue;
      const [tx, ty] = [-Math.sin(a), Math.cos(a)]; // der Kopf voraus auf dem Kreis
      const look = (i + k) % 3;
      out.push(
        under(`${GLASBOOT}:fisch:${i}:${k}`, `fisch${look}`, x, y, d > inner, () => fishParts(look), {
          dir: dirTo(tx, ty),
          yaw: Math.atan2(ty, tx),
        }),
      );
    }
  });
  // die Seekuh am Grund und das leuchtende Wesen an der Wasserfallbucht (es schwebt sacht)
  const [cx, cy] = place(...WASSER.boot.cow);
  const cd = seen(cx, cy);
  if (cd < r - 0.3) out.push(under(`${GLASBOOT}:seekuh`, 'seekuh', cx, cy, cd > inner, cowParts, { dir: 'n' }));
  const [bx, by] = place(...WASSER.boot.being);
  const sway = still ? 0 : 0.08 * Math.sin(at.now / 2300);
  const bd = seen(bx, by + sway);
  if (bd < r - 0.2) out.push(under(`${GLASBOOT}:wesen`, 'wesen', bx, by + sway, false, beingParts, { dir: 's' }));
  return out;
}

// ---------- Möwenfelsen ----------

/** Fels ohne helle Oberkante je Lage (wie das Riff) */
const ROCK: Fine = { plain: true };

/** So weit tritt der Fels an einer offenen Seite (zum Wasser) zurück: Von oben wirkt er rund, nicht wie ein Kreuz */
export const ROUND_IN = 0.28;

/**
 * Der Möwenfelsen auf einem Feld (`moewenfels`): ein nasser, dunkler Fuß an der Wasserlinie, darauf runde, helle Felsen
 * wie im Riff (drei Lagen, nach oben schmaler, oben die helle Kuppe; Höhe im Bild aus `note`). Zu Feldern des Felsens hin
 * schließt er an (ein Fels, nicht neun), zum Wasser tritt er zurück (`ROUND_IN`), dort liegen weiße Schaumflocken
 */
export function rockBoxes(world: World, c: Cell, x: number, y: number): Box[] {
  const top = (c.note ?? 12) / 10;
  const foot = WATER_TOP + 0.1;
  const rest = Math.max(0.3, top - foot);
  const tiers = RIFF_MASS.deep;
  // offen zur Seite: links (x − 1), rechts (x + 1), vorn (y + 1), hinten (y − 1)
  const open = (dx: number, dy: number) => world.cell(x + dx, y + dy).deco !== 'moewenfels';
  const sock = [open(-1, 0), open(1, 0), open(0, 1), open(0, -1)].map((o) => (o ? ROUND_IN : 0)) as [
    number,
    number,
    number,
    number,
  ];
  const [l, r, f, b] = sock;
  const n = hash(235, x, y, 7);
  const foam: Box[] = (
    [
      [-1, 0],
      [1, 0],
      [0, 1],
      [0, -1],
    ] as const
  ).flatMap(([dx, dy], k): Box[] => {
    if (!open(dx, dy)) return [];
    const along = (((n >>> (k * 3)) % 5) - 2) * 0.12;
    const [fx, fy] = [x + 0.5 + dx * 0.36 + (dy ? along : 0), y + 0.5 + dy * 0.36 + (dx ? along : 0)];
    return [[fx - 0.06, fy - 0.05, WATER_TOP, 0.12, 0.1, 0.02, WASSER_COLORS.schaum, WASSER_COLORS.schaum]];
  });
  return [
    [x + l, y + b, 0, 1 - l - r, 1 - b - f, foot, ...WET, undefined, ROCK],
    ...rockTiers(
      x,
      y,
      foot,
      tiers,
      tiers.map(([, share]) => rest * share),
      sock,
      [undefined, undefined],
      ROCK,
    ),
    ...foam,
  ];
}
/** Nasser Fuß: derselbe Ton wie am Fuß des Riffs */
const WET = WASSER_COLORS.riffNass;

/** Der Möwenfelsen als Ding der Wasserwelt (`View2D.decos`, `View3D.decos`): in 2D und 3D dieselben Quader */
export const rockDeco: DrawDeco = (world, c, x, y) => (c.deco === 'moewenfels' ? rockBoxes(world, c, x, y) : null);

/** Das Glasbodenboot im Bild (`View2D.bodies`): Boot, Dach und Fenster unter Wasser */
export const glasbootBodies = (state: State, world: World, at: RideAt): readonly RideBody[] =>
  bootBodies(state, world, at);

// ---------- Töne ----------

const [A3, E4, A4] = BOOT_SPEC.signal as readonly [number, number, number];
const E5 = 659.25;
/** Sein Signal: ein weiches, tiefes Tuten A3 → E4 → A4 im Dreieck, ab `at` s */
export const signal = (at = 0, gain = 0.045): Scored[] => [
  [A3, 0.18, 'triangle', gain, 1, at],
  [E4, 0.14, 'triangle', gain, 1, at + 0.2],
  [A4, 0.24, 'triangle', gain, 1, at + 0.36],
];
/** Die Glocke am Halt: ein einziges weiches E5, das ausklingt */
export const BELL: readonly Scored[] = [[E5, 0.9, 'sine', 0.04, 1, 0]];

/** Töne zu einem Ereignis des Boots; `state`: Wartet das Kind am Halt (für die Glocke)? */
export function bootScores(e: RideEvent, state?: Pick<State, 'ride' | 'player'>): Scored[] {
  switch (e.what) {
    case 'nudge':
    case 'go':
      return signal();
    case 'board':
      return [
        [E4, 0.1, 'sine', 0.04, 1, 0],
        [A4, 0.16, 'sine', 0.04, 1, 0.1],
      ];
    case 'arrive': // angekommen: abwärts
      return [
        [A4, 0.14, 'triangle', 0.045, 1, 0],
        [E4, 0.14, 'triangle', 0.045, 1, 0.16],
        [A3, 0.3, 'triangle', 0.045, 1, 0.32],
      ];
    case 'leave':
      return [[E4, 0.1, 'sine', 0.045, 0.8, 0]];
    case 'wave': // gedrosselt das Signal, sonst ein leiser Ton: Jeder Druck hört etwas
      return e.ring ? signal(0, 0.035) : [[A4, 0.08, 'sine', 0.03, 1, 0]];
    case 'alight':
      return [
        [A4, 0.12, 'triangle', 0.05, 1, 0],
        [E5, 0.22, 'triangle', 0.04, 1, 0.1],
      ];
    case 'halt': {
      // leer am Halt angekommen, an dem das Kind wartet (zu Fuß, höchstens `TAP_REACH` Felder vom Sitz): die Glocke;
      // am Halt unterwegs mit dem Kind und leer an einem anderen Halt still
      const near =
        !!state && !state.ride && Math.max(Math.abs(state.player.x - e.x), Math.abs(state.player.y - e.y)) <= TAP_REACH;
      return near ? [...BELL] : [];
    }
    case 'snore':
      return [[A3, 0.5, 'sine', 0.02, 0.9, 0]];
    default: // weiter am Halt: das zeigt das Bild
      return [];
  }
}

/** Was die Ansicht zu einem Ereignis des Boots zeigt (ein anderes Fahrzeug: undefined) */
export function bootFx(e: RideEvent, state?: Pick<State, 'ride' | 'player'>): RideFx | undefined {
  if (e.id !== GLASBOOT) return undefined;
  const score = bootScores(e, state);
  switch (e.what) {
    case 'alight':
      return { score, who: 'player', heart: true };
    case 'wave':
      return { score, who: 'player' };
    case 'snore':
      return { score, zzz: true };
    default:
      return { score };
  }
}
