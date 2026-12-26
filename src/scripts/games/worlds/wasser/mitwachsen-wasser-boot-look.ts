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
// schaut von oben hinein: alles flach knapp über der Wasserlinie und gedämpft; der Rand des Kreises aus Vierteln der
// Felder, nach außen in zwei Stufen durchscheinender (rund und weich statt einer harten Kante aus ganzen Feldern). Nur Bild, kein Ton, kein Treffen; still bei reduzierter Bewegung und „Kamera bewegen: aus“.
// Der Möwenfelsen (`moewenfels`, am Haken `decos`): ein warmgrauer Fels, der sich über alle seine Felder zu einer Kuppel
// hebt (`ROCK_DOME`), auf einem nassen, dunklen Fuß an der Wasserlinie, darum weiße Schaumflocken.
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
  quarterParts,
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
import { parked, runOf, standOf } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import { haltBell, loopFx } from '../../mitwachsen-ride-loop';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { Ride } from '../../mitwachsen-pack-types';
import type { RideRoute } from '../../mitwachsen-rider';
import type { State } from '../../mitwachsen-state';
import type { Box, DrawDeco } from '../../mitwachsen-view';
import { WATER_TOP, type World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { BOOT_SPEC, GLASBOOT, bootRoute, openWater } from './mitwachsen-wasser-boot';
import { ROCK_H } from './mitwachsen-wasser-boot-place';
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

/**
 * Halbmesser des klaren Kreises um das Boot (Felder), in wie vielen Takten er auf- und zugeht, und wo der Rand weich wird:
 * bis `clear` des Halbmessers klar, bis `veil` leicht durchscheinend (`RideBody.veil`), außen durchscheinend (`sheer`)
 */
export const WINDOW = { r: 2.6, open: 12, clear: 0.6, veil: 0.82 } as const;
/** So hoch über der Wasserlinie liegt alles im Fenster (flach, man schaut von oben hinein) */
const LIFT = 0.012;
/** Von der Mitte eines Felds zu seiner Ecke */
const CORNER = Math.SQRT1_2;
/** Die vier Viertel eines Felds (Mitte des Viertels von der Mitte des Felds) */
const QUARTERS = [
  [-0.25, -0.25],
  [0.25, -0.25],
  [-0.25, 0.25],
  [0.25, 0.25],
] as const;

/** Wie klar es im Fenster mit Halbmesser `r` in der Entfernung `d` vom Boot ist: 0 klar, 1 Schleier, 2 durchscheinend */
export const levelOf = (d: number, r: number): Level => (d < r * WINDOW.clear ? 0 : d < r * WINDOW.veil ? 1 : 2);
type Level = 0 | 1 | 2;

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

/** Ein flacher Körper im Fenster bei (x, y): klar, im weichen Rand des Kreises nach außen immer durchscheinender (`level`) */
function under(
  id: string,
  kind: string,
  x: number,
  y: number,
  level: Level,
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
    ...(level > 0 && { sheer: true as const }),
    ...(level === 1 && { veil: true as const }),
  };
}

/**
 * Das Fenster unter Wasser um das Boot bei `spot` (nur mit dem Kind an Bord): je Feld des Sees innen im klaren Kreis ein
 * Stück klares Wasser über dem Sand des Grunds mit dem, was dort liegt (im Raster der Karte, gleich in jeder Fahrt: Das
 * Boot gleitet darüber, der Grund bleibt liegen); am Rand je Viertel eines Felds, dessen Mitte im Kreis liegt, nach außen
 * in zwei Stufen durchscheinender (`levelOf`). Darin, was dort schwimmt: die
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
  const out: RideBody[] = [];
  // ganz im Kreis, aber nicht im äußeren Rand: ein ganzes Feld mit dem, was dort liegt; am Rand die Viertel, deren Mitte
  // im Kreis liegt, je nach Entfernung durchscheinender: So ist der Rand rund und weich, nicht ein Kreuz aus Feldern
  for (let y = Math.floor(spot.y - r); y <= Math.ceil(spot.y + r); y++)
    for (let x = Math.floor(spot.x - r); x <= Math.ceil(spot.x + r); x++) {
      const d = seen(x, y);
      if (d > r + CORNER || !water(x, y)) continue;
      if (d + CORNER <= r * WINDOW.veil) {
        const kind = floorOf(x, y);
        const dir = TURNS[hash(235, x, y, 9) % 4]!;
        const id = `${GLASBOOT}:fenster:${x},${y}`;
        out.push(under(id, `feld:${kind ?? 'sand'}`, x, y, levelOf(d, r), () => tileParts(kind), { dir }, LIFT));
        continue;
      }
      QUARTERS.forEach(([qx, qy], q) => {
        const dq = seen(x + qx, y + qy);
        if (dq > r) return;
        const id = `${GLASBOOT}:fenster:${x},${y}:${q}`;
        out.push(under(id, 'viertel', x + qx, y + qy, levelOf(dq, r), quarterParts, { dir: 'e' }, LIFT));
      });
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
        under(`${GLASBOOT}:fisch:${i}:${k}`, `fisch${look}`, x, y, levelOf(d, r), () => fishParts(look), {
          dir: dirTo(tx, ty),
          yaw: Math.atan2(ty, tx),
        }),
      );
    }
  });
  // die Seekuh am Grund und das leuchtende Wesen an der Wasserfallbucht (es schwebt sacht)
  const [cx, cy] = place(...WASSER.boot.cow);
  const cd = seen(cx, cy);
  if (cd < r - 0.3) out.push(under(`${GLASBOOT}:seekuh`, 'seekuh', cx, cy, levelOf(cd, r), cowParts, { dir: 'n' }));
  const [bx, by] = place(...WASSER.boot.being);
  const sway = still ? 0 : 0.08 * Math.sin(at.now / 2300);
  const bd = seen(bx, by + sway);
  if (bd < r - 0.2) out.push(under(`${GLASBOOT}:wesen`, 'wesen', bx, by + sway, 0, beingParts, { dir: 's' }));
  return out;
}

// ---------- Möwenfelsen ----------

/** Fels ohne helle Oberkante je Lage (wie das Riff) */
const ROCK: Fine = { plain: true };

/** So weit tritt der Fels an einer offenen Seite (zum Wasser) zurück: Von oben wirkt er rund, nicht wie ein Kreuz */
export const ROUND_IN = 0.28;

/**
 * Die Lagen des ganzen Möwenfelsens, von unten nach oben: so weit (Felder) tritt jede vom Rand des ganzen Felsens zurück,
 * so weit sind ihre Ecken schräg abgeschnitten (ein Achteck, von oben rund) und bis zu welcher Höhe (Blöcke) sie reicht.
 * Zusammen eine Kuppel über alle Felder: unten breit wie der Fels, über den Mitten der Seiten höher als über den Ecken,
 * oben nur noch die Kuppe über der Mitte
 */
export const ROCK_DOME = [
  [0, 0, ROCK_H.corner],
  [0.3, 0.55, ROCK_H.side],
  [0.75, 0.35, (ROCK_H.side + ROCK_H.top) / 2],
  [1.1, 0.2, ROCK_H.top],
] as const;

/** Die Felder des Möwenfelsens um (x, y) als Rechteck [x0, y0, x1, y1) (Felder mit `moewenfels`, höchstens 3 weit) */
function rockFrame(world: World, x: number, y: number): [number, number, number, number] {
  let [x0, y0, x1, y1] = [x, y, x + 1, y + 1];
  for (let dy = -3; dy <= 3; dy++)
    for (let dx = -3; dx <= 3; dx++)
      if (world.cell(x + dx, y + dy).deco === 'moewenfels') {
        [x0, y0] = [Math.min(x0, x + dx), Math.min(y0, y + dy)];
        [x1, y1] = [Math.max(x1, x + dx + 1), Math.max(y1, y + dy + 1)];
      }
  return [x0, y0, x1, y1];
}

/**
 * Der Möwenfelsen auf einem Feld (`moewenfels`): ein nasser, dunkler Fuß an der Wasserlinie, darauf ein Fels, der sich
 * über alle Felder zu einer Kuppel hebt (`ROCK_DOME`: Lagen über den ganzen Felsen, je Feld das Stück davon, das auf ihm
 * liegt; zum Nachbarn hin ohne Spalt und in einem Ton, also ein Fels, nicht neun), warmgrau (`moewe`), oben die Kuppe.
 * Zum Wasser tritt die unterste Lage zurück (`ROUND_IN`), dort liegen weiße Schaumflocken
 */
export function rockBoxes(world: World, _c: Cell, x: number, y: number): Box[] {
  const foot = WATER_TOP + 0.1;
  // offen zur Seite: links (x − 1), rechts (x + 1), vorn (y + 1), hinten (y − 1)
  const open = (dx: number, dy: number) => world.cell(x + dx, y + dy).deco !== 'moewenfels';
  const [l, r, f, b] = [open(-1, 0), open(1, 0), open(0, 1), open(0, -1)].map((o) => (o ? ROUND_IN : 0)) as [
    number,
    number,
    number,
    number,
  ];
  const [fx0, fy0, fx1, fy1] = rockFrame(world, x, y);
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
    const [px, py] = [x + 0.5 + dx * 0.36 + (dy ? along : 0), y + 0.5 + dy * 0.36 + (dx ? along : 0)];
    return [[px - 0.06, py - 0.05, WATER_TOP, 0.12, 0.1, 0.02, WASSER_COLORS.schaum, WASSER_COLORS.schaum]];
  });
  const dome: Box[] = [];
  let at = foot;
  ROCK_DOME.forEach(([step, cut, top], k) => {
    const h = top - at;
    const last = k === ROCK_DOME.length - 1;
    const [side, face] = last ? WASSER_COLORS.moeweKuppe : WASSER_COLORS.moewe[Math.min(k, 2)]!;
    // die Lage über den ganzen Felsen als Achteck aus drei Streifen (Mitte, oben, unten), unten zum Wasser rund wie der
    // Fuß; davon das Stück auf diesem Feld, ohne Spalt zum Nachbarn
    const [ix0, iy0, ix1, iy1] = [fx0 + step, fy0 + step, fx1 - step, fy1 - step];
    const bands: [number, number, number, number][] = cut
      ? [
          [ix0, iy0 + cut, ix1, iy1 - cut],
          [ix0 + cut, iy0, ix1 - cut, iy0 + cut],
          [ix0 + cut, iy1 - cut, ix1 - cut, iy1],
        ]
      : [[ix0, iy0, ix1, iy1]];
    const [cx0, cy0, cx1, cy1] = k ? [x, y, x + 1, y + 1] : [x + l, y + b, x + 1 - r, y + 1 - f];
    for (const [bx0, by0, bx1, by1] of bands) {
      const [ax, ay, ex, ey] = [Math.max(cx0, bx0), Math.max(cy0, by0), Math.min(cx1, bx1), Math.min(cy1, by1)];
      if (ex - ax > 1e-6 && ey - ay > 1e-6 && h > 0)
        dome.push([ax, ay, at, ex - ax, ey - ay, h, side, face, undefined, ROCK]);
    }
    at = top;
  });
  return [[x + l, y + b, 0, 1 - l - r, 1 - b - f, foot, ...WET, undefined, ROCK], ...dome, ...foam];
}
/** Nasser Fuß: derselbe Ton wie am Fuß des Riffs */
const WET = WASSER_COLORS.riffNass;

/** Der Möwenfelsen als Ding der Wasserwelt (`View2D.decos`, `View3D.decos`): in 2D und 3D dieselben Quader */
export const rockDeco: DrawDeco = (world, c, x, y) => (c.deco === 'moewenfels' ? rockBoxes(world, c, x, y) : null);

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
    case 'halt': // die Glocke nur, wenn es leer an dem Halt ankommt, an dem das Kind wartet
      return haltBell(e, state, BELL);
    case 'snore':
      return [[A3, 0.5, 'sine', 0.02, 0.9, 0]];
    default: // weiter am Halt: das zeigt das Bild
      return [];
  }
}

/** Was die Ansicht zu einem Ereignis des Boots zeigt (ein anderes Fahrzeug: undefined) */
export const bootFx = loopFx(GLASBOOT, bootScores);
