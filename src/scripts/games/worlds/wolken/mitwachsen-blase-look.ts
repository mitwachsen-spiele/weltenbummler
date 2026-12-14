// Die Glitzerblase im Bild (#27, mitwachsen-blase.ts), gleich für 2D und 3D – rein, ohne DOM und Three.js. Blasenring:
// ein Ring aus Wolkenbausch auf dem Boden. Zahlensteine: Wolkenbällchen mit ihrer Ziffer (der gewählte trägt obenauf
// einen kleinen hellen Stern; steht die Figur auf einem, schwebt die Ziffer groß über ihr wie bei den Sternchen). Die
// Blase: eine runde Hülle in den Bändern von `RAINBOW_SOFT`, durchscheinend (`RideBody.sheer`), darin ein runder Sitz
// aus Stoff, auf dem die Figur sitzt; am Ring schwebt sie sanft auf und ab, unterwegs steigt sie auf die Reisehöhe und
// sinkt am Ende wieder (`flightZ`), schwebt zur Sternwolke hin höher (Aufwind) und an der Hüpfwolke tief vorbei; am
// westlichsten Punkt der Schleife steht ein Regenbogenring, durch den sie fliegt und dabei stärker schillert. Nach dem
// Aussteigen macht sie „plopp“ und wird am Ring neu gepustet (sie wächst kurz). Bei reduzierter Bewegung fährt sie
// ruckweise, ohne Schillern, Wachsen und Funken; bei „Kamera bewegen: aus“ (`RideAt.calm`) steht still, was nur Bild ist
// (Schillern, Schaukeln). Töne in der C-Pentatonik, leise. Kein Gold.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Glitzerblase)

import { flightZ } from '../../../../lib/games/flight';
import type { Fine, Part } from '../../../../lib/games/front';
import { LOOK, figureParts, type Point } from '../../../../data/games/mitwachsen';
import { FIGURE_LEGS, dress } from '../../../../data/games/mitwachsen-fine';
import { RAINBOW_SOFT } from '../../../../data/games/mitwachsen-wolken';
import { WOLKEN, WOLKEN_COLORS as C } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import type { Ride, RideEvent } from '../../mitwachsen-pack-types';
import { offDip, parked, runOf } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import { VOICES } from '../../../../data/games/worlds/wolken/mitwachsen-wolken-stimmen';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import { ridePos } from '../../../../lib/games/glide-clock';
import { lapsIn, type RideRoute } from '../../mitwachsen-rider';
import type { State } from '../../mitwachsen-state';
import type { Box, DrawDeco } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { BLASE, BLASE_SPEC, blaseRoute, lanePath, stonesIn } from './mitwachsen-blase';
import { wolkenField } from './mitwachsen-ferry';
import { glide } from './mitwachsen-glide';
import { digitBoxes } from './mitwachsen-schafe-look';

const WOLKE: Fine = { skin: 'schnee' },
  TUCH: Fine = { skin: 'stoff' };
type Pair = readonly [string, string];
const q = (x: number, y: number, z: number, w: number, d: number, h: number, [s, t]: Pair, fine?: Fine): Box =>
  fine ? [x, y, z, w, d, h, s, t, undefined, fine] : [x, y, z, w, d, h, s, t];

/** Blasenring: vier Bausche im Quadrat, innen ein Hauch Lavendel */
export function ringBoxes(h: number, x: number, y: number): Box[] {
  return [
    q(x + 0.24, y + 0.24, h, 0.52, 0.52, 0.01, C.canvas),
    q(x + 0.1, y + 0.1, h, 0.8, 0.14, 0.14, C.cloud, WOLKE),
    q(x + 0.1, y + 0.76, h, 0.8, 0.14, 0.14, C.cloud, WOLKE),
    q(x + 0.1, y + 0.24, h, 0.14, 0.52, 0.14, C.cloud, WOLKE),
    q(x + 0.76, y + 0.24, h, 0.14, 0.52, 0.14, C.cloud, WOLKE),
  ];
}

/** Zahlenstein: ein flaches Wolkenbällchen, obenauf seine Ziffer in dunklem Lila */
export const stoneBoxes = (h: number, x: number, y: number, n: number): Box[] => [
  q(x + 0.18, y + 0.18, h, 0.64, 0.64, 0.12, C.cloud, WOLKE),
  q(x + 0.26, y + 0.26, h + 0.12, 0.48, 0.48, 0.06, C.cloud, WOLKE),
  ...digitBoxes(x, y, h + 0.18, n),
];

/** Blasenring und Zahlensteine für die Ansichten */
export const blaseDeco: DrawDeco = (_world, c, x, y) =>
  c.deco === 'bubblering' ? ringBoxes(c.h, x, y) : stoneBoxes(c.h, x, y, c.note ?? 1);

/** Die Hülle: fünf Schichten einer Kugel (Höhe unten, Höhe, Halbbreite) */
const SLICES = [
  [0, 0.1, 0.3],
  [0.1, 0.18, 0.46],
  [0.28, 0.5, 0.55],
  [0.78, 0.18, 0.46],
  [0.96, 0.1, 0.3],
] as const;
const R = RAINBOW_SOFT;
const band = (i: number) => R[i % R.length]!;
const HULLS = new Map<string, Part[]>();
/** Die Hülle in Bändern, um `phase` weitergedreht (Schillern), mal `k` groß (beim neu Pusten) */
function hull(phase: number, k: number): Part[] {
  const id = `${phase}:${k}`;
  let parts = HULLS.get(id);
  if (!parts) {
    parts = SLICES.map(([z, h, w], i): Part => [
      -w * k,
      -w * k,
      z * k,
      2 * w * k,
      2 * w * k,
      h * k,
      band(i + phase),
      band(i + phase + 1),
    ]);
    parts.push([0.2 * k, -0.3 * k, 0.82 * k, 0.04 * k, 0.12 * k, 0.1 * k, '#ffffff']); // Glanzpunkt
    HULLS.set(id, parts);
  }
  return parts;
}
/** Der runde Sitz aus Stoff; `seated`: die Figur darauf (ohne Beine) */
const seat = (seated: boolean): Part[] => [
  ...dress([[-0.28, -0.28, 0.02, 0.56, 0.56, 0.1, C.canvas[0], C.canvas[1]]], { [C.canvas[0]]: TUCH }),
  ...(seated
    ? figureParts(LOOK)
        .slice(FIGURE_LEGS)
        .map(([f, r, z, ...rest]): Part => [f, r, z - 0.12, ...rest])
    : []),
];
const SEATS = { leer: seat(false), figur: seat(true) } as const;

/** Der Regenbogenring: sechs Bänder um die Bahn, außen 1 Feld halb breit, innen Platz für die Blase */
const HOOP: Part[] = R.flatMap((color, j): Part[] => {
  const w = 1 - j * 0.05;
  const z = 0.55 - w;
  return [
    [-0.05, -w, z, 0.1, 0.05, 2 * w, color],
    [-0.05, w - 0.05, z, 0.1, 0.05, 2 * w, color],
    [-0.05, -w, z + 2 * w - 0.05, 0.1, 2 * w, 0.05, color],
  ];
});

/** Am Ring schwebt sie so hoch, auf und ab um so viel; bei reduzierter Bewegung rückt sie in Sprüngen so vieler Felder vor */
const HOVER = 0.05,
  BOB = 0.04,
  JUMP = 4;
/** So viele Felder steigt und sinkt sie; so viele Takte wächst sie am Ring neu */
const RISE = 4,
  GROW = 10;

/** Höhe und Lage längs der Strecke einer Welt (je Welt einmal): Höhe je Fortschritt, Fortschritt am Regenbogenring */
type Track = { z: (p: number) => number; hoop: number };
const tracks = new WeakMap<World, Track | null>();
function trackOf(world: World): Track | undefined {
  if (!tracks.has(world)) {
    const r = blaseRoute(world);
    const at = wolkenField(world);
    if (!r || !at) tracks.set(world, null);
    else {
      const [o0, eu, eo] = [at(0, 0), at(1, 0), at(0, 1)];
      const uo = ([x, y]: Point) => {
        const [dx, dy] = [x - o0[0], y - o0[1]];
        return [dx * (eu[0] - o0[0]) + dy * (eu[1] - o0[1]), dx * (eo[0] - o0[0]) + dy * (eo[1] - o0[1])] as const;
      };
      const { at: mid, rx, ry } = WOLKEN.lane;
      const { top, up, down } = WOLKEN.blase;
      const len = r.path.length - 1;
      const h0 = world.cell(...r.stops.home).h;
      const west = lanePath().reduce((a, b) => (b[0] < a[0] ? b : a));
      // das Feld der Fahrt, das dem westlichsten der Schleife am nächsten liegt (auf dem Bogen, #175 D6, liegt sie
      // nicht immer genau auf den Feldern der Schleife)
      const near = (p: Point) => Math.hypot(uo(p)[0] - west[0], uo(p)[1] - west[1]);
      const hoop = r.path.reduce((best, p, i) => (near(p) < near(r.path[best]!) ? i : best), 0);
      const z = (p: number) => {
        const base = flightZ(p, len, { from: h0, top, to: h0, rise: RISE, sink: RISE });
        const i = Math.max(0, Math.min(len, Math.round(p)));
        const [u, o] = uo(r.path[i]!);
        const [du, dv] = [(u - mid[0]) / rx, (o - mid[1]) / ry];
        const k = Math.max(0, Math.min(1, (base - h0) / (top - h0)));
        return base + k * (up * Math.max(0, dv) ** 2 - down * Math.max(0, du) ** 2);
      };
      tracks.set(world, { z, hoop });
    }
  }
  return tracks.get(world) ?? undefined;
}

type Spot = Pick<RideBody, 'x' | 'y' | 'z' | 'dir' | 'yaw' | 'bank'>;
/** Die Runde fährt immer vorwärts (`glide`) */
const OUT = { to: 'out' as const };

/**
 * Der Regenbogenring am westlichsten Punkt der Schleife, quer zur Bahn, so hoch, wie die Blase dort fliegt: auf ihrer
 * glatten Kurve, im 3D quer zu ihrem Kurs (so fliegt sie mitten hindurch)
 */
function hoopBody(r: RideRoute, t: Track): RideBody[] {
  if (!r.path[t.hoop]) return [];
  const { x, y, dir, yaw } = glide(r, OUT, t.hoop, { calm: true });
  return [{ id: 'blase:ring', key: 'blase:ring', x, y, z: t.z(t.hoop), dir, yaw, parts: HOOP, foot: 0, aloft: true }];
}

/**
 * Wo die Blase unterwegs ist (Fortschritt `p`, glatt über die Felder, #65; bei reduzierter Bewegung in Sprüngen). Zum
 * Aussteigen per Antippen (#168 Aufgabe C5, `Ride.off`) schwebt sie weich hinüber und hinab bis knapp über das Feld, auf
 * das die Figur aussteigt (so hoch, wie sie am Ring schwebt; `Vehicle.offReach`), und danach leer zurück auf ihre Runde
 * (`offDip`)
 */
function flying(ride: Ride, r: RideRoute, t: Track, at: RideAt, world: World): Spot & { p: number } {
  let p = ridePos(ride, at);
  if (at.reduced) p = Math.floor(p / JUMP) * JUMP;
  const z = t.z(p);
  const lane = { ...glide(r, OUT, p, at), z, p };
  if (!ride.off) return lane;
  // zum Aussteigen hinüber über das Feld, auf das die Figur aussteigt, und hinab bis knapp darüber
  const [sx, sy] = ride.off.spot;
  const k = offDip(ride, p);
  const low = world.cell(sx, sy).h + HOVER;
  return { ...lane, x: lane.x + (sx - lane.x) * k, y: lane.y + (sy - lane.y) * k, z: z + (low - z) * k };
}

/**
 * Sitz und Hülle an `spot`: schillernd (am Regenbogenring schneller, still bei reduzierter Bewegung und `calm`), nach
 * dem Aussteigen kurz kleiner (neu gepustet, nicht bei reduzierter Bewegung)
 */
function bubble(state: State, at: RideAt, spot: Spot, ride: boolean, near: boolean, moving = ride): RideBody[] {
  const phase = at.reduced || at.calm ? 0 : Math.floor(at.now / (near ? 110 : 420)) % R.length;
  const since = state.alighted?.id === BLASE ? state.tick - state.alighted.at + at.frac : GROW;
  // nach dem Aussteigen am Ring neu gepustet; fährt sie leer weiter (Aussteigen per Antippen), bleibt sie groß
  const k = moving || at.reduced || since >= GROW ? 1 : 0.25 + 0.25 * Math.floor((since / GROW) * 3);
  const kind = ride ? 'figur' : 'leer';
  const air = moving ? { aloft: true as const } : {};
  return [
    {
      id: `ride:${BLASE}`,
      key: `ride:${BLASE}:${kind}`,
      ...spot,
      parts: SEATS[kind],
      ...air,
      ...(ride && { seat: true as const }),
    },
    {
      id: `ride:${BLASE}:huelle`,
      key: `ride:${BLASE}:${phase}:${k}`,
      ...spot,
      parts: hull(phase, k),
      sheer: true,
      foot: 0,
      ...air,
    },
  ];
}

/**
 * Körper je Bild, solange die Figur in der Wolkenwelt ist: der Regenbogenring, die Blase (am Ring oder unterwegs, mit
 * Figur) und, sobald sie da ist, der kleine Stern auf dem gewählten Zahlenstein. Leer ohne Glitzerblase
 */
export function blaseBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = blaseRoute(world);
  const t = trackOf(world);
  if (!r || !t || world.realm(state.player.x, state.player.y) !== 'wolken') return [];
  const run = runOf(state, BLASE); // mit der Figur oder leer nach dem Aussteigen per Antippen (#168 Aufgabe C5)
  const ride = run?.rider ? run.ride : undefined;
  const out = hoopBody(r, t);
  if (run) {
    const f = flying(run.ride, r, t, at, world);
    out.push(...bubble(state, at, f, run.rider, Math.abs(f.p - t.hoop) < 4, true));
  } else if (parked(BLASE_SPEC, r, state, world)) {
    const [x, y] = r.stops.home;
    const bob = at.reduced || at.calm ? 0 : Math.sin(at.now / 500) * BOB;
    out.push(...bubble(state, at, { x, y, z: world.cell(x, y).h + HOVER + bob, dir: 's' }, false, false));
  }
  const chosen = stonesIn(world)[lapsIn(state.laps?.[BLASE]) - 1];
  if (chosen && !ride) {
    const [x, y] = chosen;
    out.push({
      id: 'blase:wahl',
      key: 'blase:wahl',
      x,
      y,
      z: world.cell(x, y).h + 0.2,
      dir: 's',
      parts: STAR,
      foot: 0,
    });
  }
  return out;
}
/** Kleiner heller Stern auf dem gewählten Zahlenstein (leuchtet weich, Vanille) */
const STAR: readonly Part[] = [
  [-0.04, -0.16, 0.06, 0.08, 0.32, 0.06, C.star[0], C.star[1], undefined, { halo: true }],
  [-0.16, -0.04, 0.06, 0.32, 0.08, 0.06, C.star[0], C.star[1], undefined, { halo: true }],
];

/** C-Pentatonik C5 D5 E5 G5: ein Zahlenstein klingt so oft wie seine Zahl, wie kleine Blasen hinauf */
const PENTA = [523.25, 587.33, 659.25, 783.99];
export const stoneScore = (n: number): Scored[] =>
  PENTA.slice(0, Math.max(1, Math.min(4, n))).map((f, i): Scored => [f, 0.14, 'sine', 0.045, 1.25, i * 0.17]);

const [G5, C6, E6] = BLASE_SPEC.signal as readonly [number, number, number];
/** Ihr Signal G5 → C6 → E6, weich, ab `at` s */
const signal = (at = 0, gain = 0.04): Scored[] =>
  [G5, C6, E6].map((f, i): Scored => [f, 0.16, 'sine', gain, 1, at + i * 0.13]);
/** Ein weiches „blubb“ (ein Ton, der hinaufgleitet) und das „plopp“ (kurz und hinab) */
const BLUBB: Scored = [330, 0.14, 'sine', 0.05, 1.8, 0];
const PLOPP: Scored = [880, 0.09, 'sine', 0.06, 0.4, 0];
const GLITTER = [...RAINBOW_SOFT, '#ffffff'];

/**
 * „Halt dich gut fest!“ (#28): vier leise Töne wie die vier Silben, nach dem „blubb“; zum Mitsprechen, bis es die
 * Aufnahme gibt (`VOICES.festhalten`), dann spricht sie es
 */
export const HOLD_ON: readonly Scored[] = [G5, 659.25, G5, C6].map((f, i): Scored => [
  f,
  0.12,
  'sine',
  0.03,
  1,
  0.3 + i * 0.16,
]);

/**
 * Bild und Ton zu einem Ereignis der Glitzerblase (ein anderes Fahrzeug: undefined); beim ersten Einsteigen (noch nie
 * mit ihr gefahren) dazu „Halt dich gut fest!“
 */
export function blaseFx(e: RideEvent, state?: Pick<State, 'packs'>): RideFx | undefined {
  if (e.id !== BLASE) return undefined;
  switch (e.what) {
    case 'board':
      return state && !ridden(state.packs, BLASE)
        ? { score: [BLUBB, ...HOLD_ON], who: 'player', heart: true, voice: VOICES.festhalten }
        : { score: [BLUBB], who: 'player', heart: true };
    case 'go': // sie hebt ab: ihr Signal und ein langer, leiser Ton, der mit ihr aufsteigt
      return { score: [...signal(), [392, 1.2, 'sine', 0.02, 1.5, 0.3]] };
    case 'wave':
      return { score: e.ring ? signal(0, 0.03) : [BLUBB], who: 'player' };
    case 'arrive': // sanft aufgesetzt
      return { score: [[523.25, 0.2, 'triangle', 0.04, 0.8, 0], ...signal(0.15, 0.025)] };
    case 'alight': // die Figur ist draußen: plopp, Glitzer, am Ring wird sie neu gepustet
      return { score: [PLOPP, [G5, 0.3, 'sine', 0.02, 1.3, 0.25]], who: 'player', heart: true, burst: GLITTER };
    default:
      return { score: e.what === 'nudge' || e.what === 'stop' ? signal() : [] };
  }
}
