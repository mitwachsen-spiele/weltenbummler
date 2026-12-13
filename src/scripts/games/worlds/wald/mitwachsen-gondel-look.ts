// Die Eichelgondel im Bild und im Ton (#147 Aufgabe 6, mitwachsen-gondel.ts), gleich für 2D und 3D – rein, ohne DOM und
// Three.js. Station: eine große runde Holzscheibe mit Jahresringen am Südfuß des Riesenbaums, davor die drei
// Baumscheiben der Runden (wie der Zahlenpfad: Ziffer und so viele Eicheln; auf der gewählten liegt eine kleine goldene
// Eichel). Die Gondel (Modell in src/data/games/worlds/wald/mitwachsen-gondel-model.ts) steht auf der Station, bis zur
// ersten Fahrt mit goldenem Rand am Hut, und fährt mit der Figur und Glitzi oben auf dem Hut (`spare`, `RideSpec.perch`)
// über die Wipfel: auf dem Bogen ihrer Runde (`kroneBend`), Kurs und Blickrichtung stufenlos (wie Glutballon und
// Topfboot: `yawAt`, `faces`), zwischen den Takten gleitend (`Ride.was`), niedrig in der Höhe des Ballons: zwei über der
// Reisehöhe der Flüge (`flightTop` + `LIFT`, knapp über den Wipfeln und neben der Krone des Riesenbaums), sanft hinauf
// und hinab (`flightZ`). Sie hängt mit Bügel und Klemme immer am durchgehenden Seil der Runde (#168 Aufgabe C2,
// mitwachsen-gondel-seil-look.ts), darum pendelt sie nicht; hoch genug zeichnet 2D sie nach allen Reihen (`aloft`), so
// verdeckt sie kein Baum. An jedem
// Höhepunkt leuchtet über ihr die Ziffer: 1 am Biberdamm spritzt das Wasser, wo der Biber mit dem Schwanz klatscht, 2 an
// der Riesenkrone rieseln goldene Blätter und ein junger Specht flattert aus der Krone kurz neben die Gondel, 3 über
// der Blätterlichtung wirbelt Laub hoch; die Tiere dort hüpfen (`cheer`). Bei reduzierter Bewegung steht sie in festen Bildern (alle
// `JUMP` Felder, am Seil auf ihrem Bogen) ohne Blätter und Spritzer; die Ziffer zeigt sie trotzdem. Töne in der
// C-Pentatonik, leise (Entwurf H): ein Holzklang C4 beim Losfahren, je ein sanfter Ton an den drei Höhepunkten (am Damm
// dazu das kurze Klatschen des Bibers), G4 C5 beim Ankommen; dazwischen still (#122).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Eichelgondel)

import { arcAt } from '../../../../lib/games/curve';
import { PER, faceAt, faces, flightTop, flightZ, wrap, yawAt } from '../../../../lib/games/flight';
import { rollAt } from '../../../../lib/games/track';
import type { Dir, Part } from '../../../../lib/games/front';
import { ridePos } from '../../../../lib/games/glide-clock';
import { WALD_COLORS as C } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import { WALD_FINE_MODELS } from '../../../../data/games/worlds/wald/mitwachsen-wald-models';
import {
  GONDEL_SIZE,
  GONDEL_SPARE,
  ROPE,
  gondelParts,
} from '../../../../data/games/worlds/wald/mitwachsen-gondel-model';
import type { Cell } from '../../mitwachsen-cell';
import type { PackEvent, Ride, RideEvent } from '../../mitwachsen-pack-types';
import { offDip, parked, runOf } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import { lapsIn, type RideRoute } from '../../mitwachsen-rider';
import type { State } from '../../mitwachsen-state';
import type { Box, DrawDeco } from '../../mitwachsen-view';
import { surfaceOf, type World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { KRONE, KRONE_SPEC, kroneBend, kroneRoute, markSpots, marksOf, stonesIn, type Bend } from './mitwachsen-gondel';
import { ORTE_COLORS, badgeParts, leafParts, sliceBoxes } from './mitwachsen-wald-orte-look';
import { crownPeek } from './mitwachsen-wald-baum-look';
import { LOW, dropBodies } from './mitwachsen-gondel-drop-look';
import { meetScore } from './mitwachsen-wald-tiere';

/** Kennung des Körpers (`ride:` trifft das Antippen) */
export const KRONE_ID = `ride:${KRONE}`;
/** Bei reduzierter Bewegung springt sie alle so viele Felder weiter */
export const JUMP = 8;
/** So viele Felder nach einem Höhepunkt leuchtet seine Ziffer, spritzt und rieselt es */
export const SHOW = 8;
/** Springt der Fortschritt zwischen zwei Aufrufen von `KroneFx.ambient` weiter (Pause, Menü), bleibt sie still */
export const SKIP = 2;
/** So viel höher als die Reisehöhe der Flüge (`flightTop`) fährt sie (Plan, Aufgabe 6: `flightTop` + 2) */
export const LIFT = 2;
/** Über so viele Felder steigt sie von der Station auf ihre Höhe und sinkt am Ende wieder auf die Station */
export const RISE = 10;
/** So hoch ist die Holzscheibe der Station: Darauf steht die Gondel */
export const DISK = 0.08;
/** Höher als so viel über der Station zeichnet 2D sie nach allen Reihen (`aloft`) */
export const ALOFT = 1;
const memo = new Map<string, readonly Part[]>();
/** Teile einer Variante, je Schlüssel einmal (die 3D-Ansicht baut jede Form nur einmal) */
const model = (k: string, make: () => readonly Part[]) => memo.get(k) ?? (memo.set(k, make()), memo.get(k)!);

// ---------- Station und Baumscheiben ----------

/** Die Station: eine große runde Holzscheibe mit zwei Jahresringen und einer kleinen Eichel in der Mitte (flach, begehbar) */
export function stationBoxes(c: Cell, x: number, y: number): Box[] {
  const [side, top] = ORTE_COLORS.slice;
  const z = c.h + DISK;
  const ring = ORTE_COLORS.ring;
  const wood = { skin: 'holz' } as const;
  return [
    [x + 0.04, y + 0.16, c.h, 0.92, 0.68, DISK, side, top, undefined, wood],
    [x + 0.16, y + 0.04, c.h, 0.68, 0.92, DISK, side, top, undefined, wood],
    [x + 0.12, y + 0.1, z, 0.76, 0.04, 0.005, ring, ring],
    [x + 0.12, y + 0.86, z, 0.76, 0.04, 0.005, ring, ring],
    [x + 0.1, y + 0.14, z, 0.04, 0.72, 0.005, ring, ring],
    [x + 0.86, y + 0.14, z, 0.04, 0.72, 0.005, ring, ring],
    [x + 0.44, y + 0.44, z, 0.12, 0.12, 0.06, ...ORTE_COLORS.nut],
    [x + 0.45, y + 0.45, z + 0.06, 0.1, 0.1, 0.03, ORTE_COLORS.cap, ORTE_COLORS.cap],
  ];
}

/** Station und Baumscheiben für die Ansichten */
export const gondelDeco: DrawDeco = (_world, c, x, y) =>
  c.deco === 'gondelhalt' ? stationBoxes(c, x, y) : c.deco === 'gondelzahl' ? sliceBoxes(c, x, y) : null;

/** Deko-Arten der Eichelgondel, die `gondelDeco` zeichnet (die Masten zeichnet mitwachsen-gondel-seil-look.ts) */
export const GONDEL_DECOS = ['gondelhalt', 'gondelzahl'] as const;

// ---------- Lauf ----------

type Look = { yaws: number[]; faces: Dir[] };
const looks = new WeakMap<Bend, Look>();
/** Kurs längs der Runde (`PER` Proben je Feld) und Blickrichtungen in 2D (mit Hysterese), je Bogen einmal */
function courseOf(b: Bend): Look {
  let l = looks.get(b);
  if (!l) {
    const len = b.arcs.length - 1;
    const yaws = Array.from({ length: len * PER + 1 }, (_, i) => b.curve.at(arcAt(b.arcs, i / PER)).yaw);
    looks.set(b, (l = { yaws, faces: faces(yaws) }));
  }
  return l;
}

const tops = new WeakMap<RideRoute, number>();
/** Reisehöhe der Runde: `LIFT` über der Reisehöhe der Flüge über den Feldern darunter (je Runde einmal) */
export const topOf = (r: RideRoute, world: World): number =>
  tops.get(r) ?? (tops.set(r, flightTop(r.path.map(([x, y]) => world.cell(x, y).h)) + LIFT), tops.get(r)!);

/** Höhe der Station (Oberkante ihrer Holzscheibe): Dort steht die Gondel */
export const baseOf = (r: RideRoute, world: World): number => world.cell(...r.path[0]!).h + DISK;

/**
 * Höhe der Gondel (Unterkante) bei Fortschritt `p`: von der Station in `RISE` Feldern sanft hinauf auf die Reisehöhe,
 * dazwischen ein flacher Bogen, in den letzten `RISE` Feldern sanft wieder hinab auf die Station (`flightZ`)
 */
export function heightAt(r: RideRoute, world: World, p: number): number {
  const base = baseOf(r, world);
  return flightZ(p, r.path.length - 1, { from: base, top: topOf(r, world), to: base, rise: RISE, sink: RISE });
}

/** Wo die Gondel ist (Lage, Höhe, Kurs); `drop`: so tief hängt sie unter dem Seil (Aussteigen per Antippen) */
type Spot = { x: number; y: number; z: number; dir: Dir; yaw?: number; drop?: number };

/**
 * Höhe der Gondel bei Fortschritt `p` einer Fahrt `ride`: auf ihrer Runde (`heightAt`); zum Aussteigen per Antippen
 * (#168 Aufgabe C5, `Ride.off`) sinkt sie weich an einem Seil unter der Klemme bis auf den Boden des Felds, über dem sie
 * hält, und steigt danach leer wieder hinauf (`offDip`). Liefert Höhe und wie tief sie unter dem Seil hängt
 */
export function lowAt(r: RideRoute, world: World, ride: Ride | undefined, p: number): { z: number; drop: number } {
  const z = heightAt(r, world, p);
  const at = ride?.off && r.path[ride.off.at];
  if (!ride || !at) return { z, drop: 0 };
  const drop = (z - world.cell(...at).h) * offDip(ride, p);
  return { z: z - drop, drop };
}

/**
 * Wo die Gondel bei Fortschritt `p` der Runde ist: auf ihrem Bogen (stufenloser Kurs), genau unter dem Seil (#168 Aufgabe
 * C2: Sie hängt am Bügel, darum pendelt und neigt sie sich nicht mehr, sonst rutschte die Klemme vom Seil); bei
 * reduzierter Bewegung an denselben Stellen des Bogens in festen Bildern (`progressOf`), ohne stufenlosen Kurs
 */
function along(world: World, r: RideRoute, p: number, at: RideAt, ride?: Ride): Spot {
  const { z, drop } = lowAt(r, world, ride, p);
  const b = kroneBend(r);
  if (!b) {
    const roll = rollAt(r.path, p, { loop: true, reduced: true });
    return { x: roll.x, y: roll.y, z, dir: roll.dir, drop };
  }
  const len = r.path.length - 1;
  const q = Math.max(0, Math.min(len, p));
  const { x, y } = b.curve.at(arcAt(b.arcs, q));
  const l = courseOf(b);
  const dir = faceAt(l.faces, q);
  if (at.reduced) return { x, y, z, dir, drop };
  return { x, y, z, dir, drop, yaw: wrap(yawAt(l.yaws, q)) };
}

/** Welcher Höhepunkt (1 bis 3) gerade läuft und wie weit (0 … 1); undefined dazwischen */
export function markAt(p: number, marks: readonly number[]): { n: number; t: number } | undefined {
  const i = marks.findIndex((m) => p >= m && p < m + SHOW);
  return i < 0 ? undefined : { n: i + 1, t: (p - marks[i]!) / SHOW };
}

/** Fortschritt der Fahrt im Bild (zwischen den Takten weiter; bei reduzierter Bewegung in Sprüngen), an der Station 0 */
function progressOf(ride: Ride | undefined, len: number, at: RideAt): number {
  if (!ride) return 0;
  const p = ridePos(ride, at);
  return at.reduced && p < len ? Math.floor(ride.pos / JUMP) * JUMP : p;
}

/**
 * Die Gondel bei Fortschritt `p`: Lage auf der Runde, goldener Rand am Hut bis zur ersten Fahrt (nur solange das Kind
 * einsteigen kann), Figur und Glitzis Platz (`spare`) nur mit ihr; Bügel und Klemme am Seil immer
 */
function gondelBody(
  state: State,
  world: World,
  r: RideRoute,
  ride: Ride | undefined,
  p: number,
  at: RideAt,
  rider = !!ride,
): RideBody {
  const { drop = 0, ...spot } = along(world, r, p, at, ride);
  const up = spot.z - baseOf(r, world) > ALOFT;
  const look = {
    gold: !ride && !state.ride && !ridden(state.packs, KRONE) && !state.dozing?.includes(KRONE),
    rider,
    low: drop > LOW,
  };
  const k = `${KRONE_ID}:${+look.gold}${+look.rider}${look.low ? ':tief' : ''}`;
  const pillion = rider && state.animals.some((a) => a.aboard); // Glitzi oben auf dem Hut
  return {
    id: KRONE_ID,
    key: k,
    ...spot,
    parts: model(k, () => gondelParts(look)),
    foot: 0, // sie steht auf ihrer Holzscheibe bzw. hängt in der Luft: kein Fleck
    ...(up && { aloft: true as const }),
    ...(rider && { seat: true as const, ...(pillion && { spare: GONDEL_SPARE }) }),
  };
}

const still = (at: RideAt) => at.reduced || !!at.calm;

/** Wasser gleich neben (x, y) (bis zwei Felder weit): dort spritzt es, wenn der Biber klatscht */
function waterNear(world: World, x: number, y: number): readonly [number, number] | undefined {
  for (let d = 1; d <= 2; d++)
    for (const [dx, dy] of [
      [0, -d],
      [0, d],
      [-d, 0],
      [d, 0],
    ] as const)
      if (world.cell(x + dx, y + dy).ground === 'water') return [x + dx, y + dy];
  return undefined;
}

/** Am Biberdamm (Höhepunkt 1): Zwei Ringe laufen übers Wasser, wo der Biber mit dem Schwanz klatscht */
function splashBodies(world: World, t: number): RideBody[] {
  const spot = markSpots(world)[0];
  const w = spot && waterNear(world, ...spot);
  if (!w) return [];
  const z = (surfaceOf(world.cell(...w)) ?? 0) + 0.01;
  const [s, top] = C.stone;
  return [0, 1].flatMap((j): RideBody[] => {
    const q = t * 1.4 - j * 0.3;
    if (q <= 0 || q >= 1) return [];
    const r = Math.round((0.12 + 0.4 * q) * 20) / 20; // wenige feste Größen (die 3D-Ansicht hält jede Form)
    const th = 0.04;
    return [
      {
        id: `${KRONE_ID}:spritzer:${j}`,
        key: `krone:spritzer:${r}`,
        x: w[0],
        y: w[1],
        z,
        dir: 's',
        parts: model(`spritzer:${r}`, () => [
          [-r, -r, 0, 2 * r, th, 0.01, s, top],
          [-r, r - th, 0, 2 * r, th, 0.01, s, top],
          [-r, -r, 0, th, 2 * r, 0.01, s, top],
          [r - th, -r, 0, th, 2 * r, 0.01, s, top],
        ]),
        foot: 0,
      },
    ];
  });
}

/** An der Riesenkrone (Höhepunkt 2): sechs grüne Blätter rieseln neben der Gondel aus der Krone und sinken pendelnd (seit #161 grün wie die Krone) */
function trickleBodies(spot: Spot, t: number): RideBody[] {
  return Array.from({ length: 6 }, (_, i): RideBody | null => {
    const q = (t - i * 0.08) / 0.6;
    if (q <= 0 || q >= 1) return null;
    const dx = ((i * 37) % 7) / 3.5 - 1;
    const dy = ((i * 53) % 5) / 2.5 - 1;
    return {
      id: `${KRONE_ID}:blatt:${i}`,
      key: `krone:blatt:${i % 4}`,
      x: spot.x + dx + 0.25 * Math.sin(q * 7 + i),
      y: spot.y + dy * 0.8,
      z: spot.z + GONDEL_SIZE.top - 2.4 * q,
      dir: 's',
      parts: leafParts([...C.crown, C.crownLight][i % 4]!),
      foot: 0,
    };
  }).filter((b): b is RideBody => b !== null);
}

/** Über der Blätterlichtung (Höhepunkt 3): acht Blätter wirbeln im Kreis vom Boden hoch und sinken zurück */
function whirlBodies(world: World, t: number): RideBody[] {
  const spot = markSpots(world)[2];
  if (!spot) return [];
  const h = world.cell(...spot).h;
  const up = Math.min(1, t / 0.35) * (1 - Math.max(0, (t - 0.35) / 0.65));
  return Array.from({ length: 8 }, (_, i): RideBody => {
    const ang = (i / 8) * 2 * Math.PI + t * 5;
    const r = 0.3 + 0.6 * up;
    return {
      id: `${KRONE_ID}:laub:${i}`,
      key: `krone:laub:${i % 4}`,
      x: spot[0] + Math.cos(ang) * r,
      y: spot[1] + Math.sin(ang) * r * 0.8,
      z: h + 0.3 + (1 + (i % 3) * 0.3) * up,
      dir: 's',
      parts: leafParts(ORTE_COLORS.leaves[i % 4]!),
      foot: 0,
    };
  });
}

/** So weit (Felder) neben der Gondel flattert der junge Specht an der Riesenkrone, so hoch über ihrer Unterkante */
export const VISIT = { side: 1, z: 0.45 } as const;

/** Richtung (n, s, e, w) eines Wegs (dx, dy): die größere Achse */
const dirOf = (dx: number, dy: number): Dir =>
  Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'e' : 'w') : dy >= 0 ? 's' : 'n';

/**
 * An der Riesenkrone (Höhepunkt 2): Ein junger Specht flattert aus dem Laub der Krone (am Rand des Büschels zur Gondel
 * hin, `crownPeek`) zur Gondel, schaut neben ihr kurz zum Fenster hinein (`VISIT`, quer zur Seite der Krone) und
 * flattert zurück. Nicht aus seinem Loch: Die Löcher sitzen vorn am Stamm, die Gondel fährt hinter ihm herum, und die
 * Kamera folgt ihr (in 2D nur der Lage, die Gondel steht in der Luft oben im Bild); weder Loch noch Krone wären dort
 * immer im Bild. Neben der Gondel ist er es
 */
function visitBodies(world: World, spot: Spot, t: number): RideBody[] {
  const [gx, gy] = [spot.x + 0.5, spot.y + 0.5];
  const from = crownPeek(world, gx, gy);
  if (!from) return [];
  const side = Math.sign(from.x - gx) || 1;
  const to = { x: gx + side * VISIT.side, y: gy, z: spot.z + VISIT.z };
  const smooth = (q: number) => q * q * (3 - 2 * q);
  const e = smooth(Math.min(1, t / 0.3)) * (1 - smooth(Math.max(0, (t - 0.7) / 0.3)));
  const back = t > 0.7;
  const x = from.x + (to.x - from.x) * e;
  const y = from.y + (to.y - from.y) * e;
  const flap = 0.05 * Math.sin(t * 60); // flattern: ein wenig auf und ab
  return [
    {
      id: `${KRONE_ID}:specht`,
      key: 'wald:specht:flattert',
      x: x - 0.5,
      y: y - 0.5,
      z: from.z + (to.z - from.z) * e + flap,
      // hin und neben der Gondel zu ihr, zurück zur Krone
      dir: e > 0.98 ? (side > 0 ? 'w' : 'e') : back ? dirOf(from.x - x, from.y - y) : dirOf(to.x - x, to.y - y),
      parts: WALD_FINE_MODELS.jungspecht,
      foot: 0,
      aloft: true,
    },
  ];
}

/** So hoch über der Gondel schwebt die Ziffer eines Höhepunkts (über dem Seil) */
export const DIGIT_Z = ROPE.z + 0.2;

/**
 * Bild an einem Höhepunkt: die Ziffer über der Gondel; 1 Spritzer am Damm, 2 goldene Blätter und ein junger Specht, der
 * kurz neben die Gondel flattert, 3 Laub über der Lichtung (nicht bei reduzierter Bewegung)
 */
function highlight(world: World, spot: Spot, m: { n: number; t: number }, at: RideAt): RideBody[] {
  const out: RideBody[] = [
    {
      id: `${KRONE_ID}:ziffer`,
      key: `krone:ziffer:${m.n}`,
      x: spot.x,
      y: spot.y,
      z: spot.z + DIGIT_Z,
      dir: 's',
      parts: badgeParts(m.n),
      foot: 0,
      aloft: true,
    },
  ];
  if (still(at)) return out;
  if (m.n === 1) out.push(...splashBodies(world, m.t));
  if (m.n === 2) {
    out.push(...trickleBodies(spot, m.t), ...visitBodies(world, spot, m.t));
  }
  if (m.n === 3) out.push(...whirlBodies(world, m.t));
  return out;
}

/** Kleine goldene Eichel auf der gewählten Baumscheibe */
const CHOSEN: readonly Part[] = [
  [-0.07, -0.07, 0, 0.14, 0.14, 0.12, ORTE_COLORS.lit, ORTE_COLORS.lit],
  [-0.06, -0.06, 0.12, 0.12, 0.12, 0.03, ORTE_COLORS.cap, ORTE_COLORS.cap],
];
function chosen(state: State, world: World): RideBody[] {
  const n = state.laps?.[KRONE];
  const p = n === undefined ? undefined : stonesIn(world)[lapsIn(n) - 1];
  if (!p) return [];
  const [x, y] = p;
  return [
    {
      id: 'krone:wahl',
      key: 'krone:wahl',
      x,
      y: y - 0.2,
      z: world.cell(x, y).h + 0.07,
      dir: 's',
      parts: CHOSEN,
      foot: 0,
    },
  ];
}

/**
 * Körper je Bild, solange die Figur in der Wald-Welt ist oder mit ihr fährt: die Gondel auf der Station (bis zur ersten
 * Fahrt mit goldenem Rand) oder unterwegs mit Figur, Glitzis Platz (`spare`) und an den Höhepunkten Ziffer,
 * Spritzer, Blätter und Specht; die kleine goldene Eichel auf der gewählten Baumscheibe. Leer ohne Gondel
 */
export function gondelBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = kroneRoute(world);
  const run = runOf(state, KRONE); // mit der Figur oder leer nach dem Aussteigen per Antippen (#168 Aufgabe C5)
  const ride = run?.ride;
  if (!r || (!ride && world.realm(state.player.x, state.player.y) !== 'wald')) return [];
  if (!ride)
    return parked(KRONE_SPEC, r, state, world)
      ? [gondelBody(state, world, r, ride, 0, at), ...chosen(state, world)]
      : chosen(state, world);
  const p = progressOf(ride, r.path.length - 1, at);
  const body = gondelBody(state, world, r, ride, p, at, run.rider);
  const hang = [body, ...dropBodies(body, lowAt(r, world, ride, p).drop, KRONE_ID)];
  if (!run.rider) return [...hang, ...chosen(state, world)]; // leer: still zurück zur Station, ohne Höhepunkte
  const mark = markAt(at.reduced ? ride.pos : p, marksOf(world)); // die Ziffer auch zwischen den festen Bildern
  return mark ? [...hang, ...highlight(world, body, mark, at)] : hang;
}

// ---------- Ton ----------

const [C4, G4, C5] = KRONE_SPEC.signal as readonly [number, number, number];
/** Ein Holzklang: warm (Dreieck), leise die Oktave darüber, ab `at` s */
const wood = (f: number, at = 0, gain = 0.05): Scored[] => [
  [f, 0.3, 'triangle', gain, 1, at],
  [f * 2, 0.18, 'sine', gain / 4, 1, at + 0.01],
];

/** Eine Baumscheibe klingt so oft wie ihre Zahl, C4 E4 G4 hinauf (Holz) */
export const stoneScore = (n: number): Scored[] =>
  [261.63, 329.63, 392]
    .slice(0, Math.max(1, Math.min(3, n)))
    .map((f, i): Scored => [f, 0.14, 'triangle', 0.045, 1, i * 0.18]);

/**
 * Töne eines Höhepunkts, je ein sanfter Ton: 1 am Damm E4 (davor das kurze, tiefe Klatschen des Bibers), 2 an der Krone
 * A4, 3 über der Lichtung C5
 */
export function markScore(n: number): Scored[] {
  if (n === 1)
    return [
      [196, 0.08, 'triangle', 0.035, 0.7, 0],
      [329.63, 0.45, 'sine', 0.035, 1, 0.15],
    ];
  return [[n === 2 ? 440 : C5, 0.45, 'sine', 0.035, 1, 0]];
}

/**
 * Töne aus dem Fortschritt der Fahrt (`View2D.ambient`, je Bild): nur an jedem Höhepunkt sein Ton, jeder einmal je Runde,
 * in der Reihe der Runde; dazwischen still (#122). Springt der Fortschritt um mehr als `SKIP` Felder (das Spiel stand,
 * etwa im Menü, und holt auf), bleibt es still: keine Höhepunkte auf einmal
 */
export class KroneFx {
  private last: number | undefined;

  ambient(world: World, state: State): Scored[] {
    const ride = state.ride?.id === KRONE ? state.ride : undefined;
    if (!ride || ride.phase !== 'go') {
      this.last = ride ? this.last : undefined;
      return [];
    }
    const [from, to] = [this.last, ride.pos];
    this.last = to;
    if (from === undefined || to < from || to - from > SKIP) return []; // neue Runde an der Station, oder nach einer Pause
    const out: Scored[] = [];
    marksOf(world).forEach((m, i) => {
      if (from < m && m <= to) out.push(...markScore(i + 1));
    });
    return out;
  }
}

/** Das erste Treffen (wie `Sfx.friend` zu Fuß): C5 E5 G5 C6 hinauf, nach der Stimme des Tiers */
export const FRIEND: readonly Scored[] = [523.25, 659.25, 783.99, 1046.5].map((f, i): Scored => [
  f,
  0.16,
  'triangle',
  0.1,
  1,
  0.6 + i * 0.08,
]);

/**
 * Bild und Ton zu einem Ereignis der Eichelgondel (ein anderes Fahrzeug: undefined). Ein Tier, das der Gondel
 * antwortet (`cheer`), hüpft; war es noch nicht getroffen, mit Herz, und das erste im Takt (`first`) mit seiner Stimme
 * und dem Klang des ersten Treffens (die anderen still: Treffen mehrere zugleich, etwa die vier jungen Spechte an der
 * Krone, klingt es nur einmal); schon getroffene hüpfen still
 */
export function kroneFx(e: RideEvent, state?: Pick<State, 'animals'>): RideFx | undefined {
  if (e.id !== KRONE) return undefined;
  switch (e.what) {
    case 'board': // hinein aufs Kissen: ein leiser Holzklang
      return { score: wood(C4, 0, 0.03), who: 'player', heart: true };
    case 'go': // Holzklang C4 beim Losfahren (Entwurf H)
      return { score: wood(C4) };
    case 'wave': // jeder Druck ein Winken, die Gondel klingt kurz mit
      return { score: e.ring ? wood(G4, 0, 0.03) : [[G4, 0.1, 'sine', 0.03, 1, 0]], who: 'player' };
    case 'cheer': {
      if (!e.who) return { score: [] };
      if (!e.persist) return { score: [], who: e.who }; // schon getroffen: still hüpfen
      if (!e.first) return { score: [], who: e.who, heart: true }; // zugleich mit einem anderen getroffen: still, mit Herz
      const species = state?.animals.find((a) => a.id === e.who)?.species;
      return { score: [...(species ? meetScore(species) : []), ...FRIEND], who: e.who, heart: true };
    }
    case 'arrive': // zurück auf der Station: G4 C5
      return {
        score: [
          [G4, 0.25, 'sine', 0.04, 1, 0],
          [C5, 0.35, 'sine', 0.04, 1, 0.22],
        ],
      };
    case 'alight':
      return {
        score: [
          [C5, 0.12, 'triangle', 0.05, 1, 0],
          [G4, 0.24, 'triangle', 0.04, 1, 0.1],
        ],
        who: 'player',
        heart: true,
      };
    case 'shoo':
      return { score: [[G4, 0.1, 'sine', 0.03, 1, 0]], who: e.who };
    case 'snore':
      return { score: [[C4, 0.5, 'sine', 0.02, 0.9, 0]], zzz: true };
    default:
      return { score: e.what === 'nudge' || e.what === 'stop' ? wood(C4, 0, 0.035) : [] };
  }
}

/** Ton einer Baumscheibe der Gondel (Ereignis `gondelzahl`), sonst undefined */
export const gondelScore = (e: PackEvent): Scored[] | undefined =>
  e.type === 'gondelzahl' ? stoneScore(e.n) : undefined;
