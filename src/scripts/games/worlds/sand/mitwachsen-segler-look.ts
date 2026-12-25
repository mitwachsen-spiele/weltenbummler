// Der Sandsegler im Bild, gleich für 2D und 3D (Haken `View2D.bodies`, `rideFx` und `goodNight`, mitwachsen-ride-view.ts)
// – rein, ohne DOM und Three.js (#217 Aufgabe 9; Regeln: mitwachsen-segler.ts). Körper: an beiden Halten ein flacher
// Halteplatz aus Sandsteinplatten; der Wagen (darin die Figur, oben auf dem Mast im Ausguck-Korb Glitzi) am Halt der Gegend
// der Figur oder unterwegs. Unterwegs folgt er dem Bogen der Strecke (`seglerBend`), zwischen den Takten gleitend wie die
// Regeln fahren (`ridePos`), die Höhe sanft über Stufen (`smoothRamp`), in 3D stufenlos gedreht und leicht in die Kurve
// geneigt, bei reduzierter Bewegung in ruhigen Sprüngen (`JUMP`). Baum und Segel stehen zu der Seite aus, auf der die
// Kamera (aus Süden) das Tuch quer im Bild sieht (`sheetsOf`, #217 Aufgabe 9b; die Seite wechselt weich über `GYBE`
// Felder). Das Segel schwingt in Kurven zusätzlich nach außen (`billowAt`,
// im Geraden und am Halt gleich ausgestellt, beim An- und Abfahren über `EASE` Felder sanft ein und aus, `rampAt`),
// hängt abends schlaff (`RideAt.evening`, dann hängt auch die Laterne am Mast) und flattert bei der Ankunft einmal
// (`FLUTTER`); in der Oase angekommen, zeigt Glitzi im Korb mit dem ganzen Körper zur Pyramide (`Spare.turn`). Am Halt
// steht er in der Richtung der nächsten Fahrt; nach dem Ankommen dreht er sich in `TURN_TICKS` Takten auf der Stelle
// dorthin (wendet, statt zu springen).
// Töne (Entwurf, ruhig, „Glöckchen C5 einmal je Fahrt“): einmal beim Anfahren ein Wind-„Huii“ E4 → A4, beim Ankommen
// das Glöckchen C5 einmal, sonst ein leiser Windhauch beim Anstoßen; nie im Takt, unterwegs still. „Gute Nacht“: Steht er in Sichtweite
// des Lichtungsbetts, klingt das Glöckchen ganz leise.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Sandsegler)

import { bendFor, pointAt as pointOn, type Bend } from '../../../../lib/games/bend';
import { arcAt } from '../../../../lib/games/curve';
import { PER, faceAt, faces, wrap } from '../../../../lib/games/facing';
import type { Dir } from '../../../../lib/games/front';
import { ridePos } from '../../../../lib/games/glide-clock';
import { smoothRamp } from '../../../../lib/games/smooth-ramp';
import type { Point } from '../../../../data/games/mitwachsen';
import { pyramidBlock } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import {
  BASKET_Z,
  BILLOW_STEPS,
  SHEET_MAX,
  SHEET_STEP,
  SEGLER_PAD,
  SEGLER_SPARE,
  seglerKey,
  seglerParts,
  type SeglerLook,
} from '../../../../data/games/worlds/sand/mitwachsen-segler-model';
import { dirTo } from '../../mitwachsen-free';
import type { Ride, RideEvent } from '../../mitwachsen-pack-types';
import { bedSight, parked } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import type { GoodNight, RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import type { RideRoute } from '../../mitwachsen-rider';
import type { State } from '../../mitwachsen-state';
import { standHeight, type World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { sandField } from './mitwachsen-sand-rutsche';
import { EASE, SEGLER, SEGLER_SPEC } from './mitwachsen-segler';
import { segler, torOn } from './mitwachsen-segler-fahrt';
import { buriedAt } from './mitwachsen-erdmaennchen';
import { BURY, erdSeatOf } from './mitwachsen-erdmaennchen-look';
import { kindOut } from './mitwachsen-sand-giessen-look';

/** Kennung des Wagens, in dem die Figur sitzt (`ride:` trifft das Antippen) */
export const SEGLER_ID = `ride:${SEGLER}`;
/** Bei reduzierter Bewegung rückt er in Sprüngen so vieler Felder vor */
export const JUMP = 4;
/** So viele Takte dreht er sich nach dem Ankommen auf der Stelle in die Richtung der nächsten Fahrt */
export const TURN_TICKS = 12;
/** So viele Takte flattert das Segel bei der Ankunft (einmal, drei Schläge) */
export const FLUTTER = 10;
/** So viele Felder breit glättet er die Höhe über Stufen */
const RAMP = 1.5;
/**
 * Blähen des Segels: im Geraden keine Stufe (das Segel steht schon ausgestellt, `SHEET` im Modell), in einer Kurve nach
 * außen, gleich weit nach links wie nach rechts; volle Stufe bei so viel Drehung je Feld (ein Bogen mit Halbmesser 4);
 * gemessen über so viele Felder vor und hinter dem Wagen
 */
const BILLOW_TURN = 0.25;
const BILLOW_SPAN = 1;
/** Neigung in die Kurve (3D): höchstens so viel (Bogenmaß) */
const BANK = 0.06;
/** Ab so viel Abend (`RideAt.evening`, 0 … 1) hängt das Segel schlaff und die Laterne am Mast */
export const DUSK = 0.5;
/**
 * Zur Kamera ausstellen (#217 Aufgabe 9b): Die Kamera schaut aus Süden (2D immer, 3D in der Wüste immer); ein Segel, das
 * längs auf sie zu oder von ihr weg zeigt, sähe sie nur als Strich. Darum stellt der Wagen Baum und Segel zu der Seite
 * aus, auf der das Tuch quer im Bild steht (Ost–West), höchstens `SHEET_MAX` Stufen. Die Seite wechselt erst, wenn die
 * andere um so viel besser ist (|cos| des Baums, Hysterese), und dann weich über `GYBE` Felder (wie eine Halse)
 */
const GYBE_MARGIN = 0.3;
export const GYBE = 10;

type Spot = { x: number; y: number; z: number; yaw: number };
type H = (x: number, y: number) => number;

/** Der Sandsegler fährt gerade selbst */
const own = (state: Pick<State, 'ride'>) => (state.ride?.id === SEGLER ? state.ride : undefined);

/** Fortschritt (Feld der Strecke, gebrochen) an der Stelle `s` des Bogens */
function progressAt(arcs: readonly number[], s: number): number {
  const n = arcs.length - 1;
  if (s <= 0) return 0;
  if (s >= arcs[n]!) return n;
  let [lo, hi] = [0, n];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (arcs[mid]! <= s) lo = mid;
    else hi = mid;
  }
  const span = arcs[hi]! - arcs[lo]!;
  return lo + (span > 0 ? (s - arcs[lo]!) / span : 0);
}

const ramps = new WeakMap<RideRoute, (p: number) => number>();
/** Höhe längs der Strecke je Fortschritt, sanft über Stufen (je Strecke einmal) */
function heightOf(r: RideRoute, h: H): (p: number) => number {
  let f = ramps.get(r);
  if (!f)
    ramps.set(
      r,
      (f = smoothRamp(
        r.path.map(([x, y]) => h(x, y)),
        RAMP,
      )),
    );
  return f;
}

const looks = new WeakMap<Bend, Dir[][]>();
/** Blickrichtungen in 2D längs der Fahrt (`PER` Proben je Feld, mit Hysterese), je Bogen und Richtung einmal */
function facesOf(b: Bend, back: boolean): Dir[] {
  let l = looks.get(b);
  if (!l) looks.set(b, (l = []));
  const k = +back;
  if (!l[k]) {
    const n = b.arcs.length - 1;
    const yaws: number[] = [];
    for (let i = 0; i <= n * PER; i++) yaws.push(yawAt(b, arcAt(b.arcs, back ? n - i / PER : i / PER), back));
    l[k] = faces(yaws);
  }
  return l[k];
}

/**
 * Wie weit (Bogenmaß, rechts positiv) der Baum zur Seite `side` (1 rechts, −1 links) am besten aussteht, wenn das Heck
 * in Richtung `back` zeigt (Winkel der Karte, y nach Süden): der Baum (Richtung `back` − Ausstellen) möglichst nach Osten
 * oder Westen, quer im Bild; dazu, wie quer er dann steht (|cos|, 1 ganz quer)
 */
export function sheetFor(back: number, side: 1 | -1): { sheet: number; across: number } {
  const max = SHEET_MAX * SHEET_STEP;
  let best = { sheet: 0, across: -1 };
  for (const target of [0, Math.PI]) {
    const want = wrap(back - target);
    const sheet = side > 0 ? Math.max(0, Math.min(max, want)) : Math.max(-max, Math.min(0, want));
    const across = Math.abs(Math.cos(back - sheet));
    if (across > best.across + 1e-9) best = { sheet, across };
  }
  return best;
}

const sheets = new WeakMap<Bend, number[][]>();
/**
 * Ausstellen des Segels längs der Fahrt (in Stufen zu `SHEET_STEP`, gebrochen, rechts positiv), `PER` Proben je Feld vom
 * Anfang dieser Fahrt an, je Bogen und Richtung einmal: je Probe zur Seite, auf der das Tuch quer im Bild steht (`sheetFor`, mit
 * Hysterese), dann über `GYBE` Felder gemittelt (ein Wechsel der Seite schwingt weich über die Mitte)
 */
export function sheetsOf(b: Bend, back: boolean): readonly number[] {
  let l = sheets.get(b);
  if (!l) sheets.set(b, (l = []));
  const k = +back;
  if (!l[k]) {
    const n = b.arcs.length - 1;
    const raw: number[] = [];
    let side: 1 | -1 = 1;
    for (let i = 0; i <= n * PER; i++) {
      const at = Math.PI + yawAt(b, arcAt(b.arcs, back ? n - i / PER : i / PER), back);
      const [mine, other] = [sheetFor(at, side), sheetFor(at, side > 0 ? -1 : 1)];
      if (i === 0 ? other.across > mine.across : other.across > mine.across + GYBE_MARGIN) {
        side = side > 0 ? -1 : 1;
        raw.push(other.sheet);
      } else raw.push(mine.sheet);
    }
    const half = Math.round((GYBE * PER) / 2);
    // gleich breit gemittelt bis an die Enden (dort zählt der Halt mehrfach): sonst schwänge es dort schneller
    const end = raw.length - 1;
    l[k] = raw.map((_, i) => {
      let sum = 0;
      for (let j = i - half; j <= i + half; j++) sum += raw[Math.max(0, Math.min(end, j))]!;
      return sum / (2 * half + 1) / SHEET_STEP;
    });
  }
  return l[k];
}

/**
 * Ausstellen bei Fortschritt `q` (Felder ab dem Anfang dieser Fahrt), zwischen den Proben gleitend, erst dann auf ganze
 * Stufen gerundet: So schwingt es je Bild höchstens um eine Stufe
 */
function sheetAt(b: Bend, back: boolean, q: number): number {
  const s = sheetsOf(b, back);
  const at = Math.max(0, Math.min(s.length - 1, q * PER));
  const i = Math.floor(at);
  const v = s[i]! + ((s[Math.min(s.length - 1, i + 1)] ?? s[i]!) - s[i]!) * (at - i);
  return Math.round(v) || 0; // nie −0
}

/** Kurs auf dem Bogen bei der Stelle `s` in Fahrtrichtung (heim umgekehrt) */
const yawAt = (b: Bend, s: number, back: boolean) => pointOn(b.curve, s).yaw + (back ? Math.PI : 0);

/** Kurs zum Winkel als Blickrichtung in 2D (ohne Hysterese) */
const dirOf = (yaw: number): Dir => dirTo(Math.cos(yaw), Math.sin(yaw));

/**
 * Wie stark er an der Stelle `s` (Felder ab `home`) in Fahrtrichtung dreht: Drehung je Feld (mit Vorzeichen, positiv nach
 * rechts in der Karte, y nach unten), über `BILLOW_SPAN` Felder davor und dahinter gemittelt
 */
function turnRate(b: Bend, s: number, back: boolean): number {
  const a = Math.max(0, Math.min(b.curve.length, s - BILLOW_SPAN));
  const z = Math.max(0, Math.min(b.curve.length, s + BILLOW_SPAN));
  if (z - a < 1e-6) return 0;
  const d = wrap(pointOn(b.curve, z).yaw - pointOn(b.curve, a).yaw) / (z - a);
  return back ? -d : d;
}

/**
 * Blähen des Segels (−`BILLOW_STEPS` … `BILLOW_STEPS`, positiv nach rechts): im Geraden 0, in einer Kurve nach außen
 * (Rechtskurve: nach links), um so mehr, je enger sie ist; symmetrisch (`billowAt(-x) = -billowAt(x)`)
 */
export function billowAt(rate: number): number {
  const curve = Math.max(-1, Math.min(1, rate / BILLOW_TURN));
  return Math.round(-curve * BILLOW_STEPS) || 0; // nie −0
}

/**
 * Wie weit das Blähen beim An- und Abfahren schon zählt (0 … 1): über `EASE` Felder ab dem Halt sanft ein, vor dem Halt
 * sanft aus, wie das Tempo (`RideRoute.ease`). So springt das Segel beim Losfahren und Ankommen nie um eine Stufe
 */
export const rampAt = (q: number, len: number): number => Math.max(0, Math.min(1, Math.min(q, len - q) / EASE));

/** Wo der Wagen gerade ist (unterwegs oder am Halt), mit Blickrichtung in 2D, Blähen, Neigung; undefined, wenn nicht da */
function poseOf(
  state: State,
  world: World,
  r: RideRoute,
  b: Bend,
  h: H,
  at: RideAt,
): (Spot & { dir: Dir; billow: number; bank: number; sheet: number; end?: 'home' | 'out' }) | undefined {
  const len = r.path.length - 1;
  const z = heightOf(r, h);
  const ride = own(state);
  if (ride) return riding(r, b, ride, z, at);
  const stop = parked(SEGLER_SPEC, r, state, world);
  if (!stop) return undefined;
  // am Halt: in der Richtung der nächsten Fahrt
  const home = stop.end === 'home';
  const [sx, sy] = stop.seat;
  let yaw = yawAt(b, home ? 0 : b.curve.length, !home);
  // ausgestellt wie am Anfang der nächsten Fahrt
  let sheet = sheetAt(b, !home, 0);
  // gerade angekommen: Er dreht sich vom Ende der Fahrt auf der Stelle dorthin, der Baum schwingt mit
  const since = state.alighted?.id === SEGLER ? state.tick - state.alighted.at + at.frac : Infinity;
  if (since < TURN_TICKS && !at.reduced) {
    const from = yawAt(b, home ? 0 : b.curve.length, home);
    const t = Math.max(0, since) / TURN_TICKS;
    const e = t * t * (3 - 2 * t);
    yaw = from + wrap(yaw - from) * e;
    // Der Baum schwingt mit, je halben Takt eine Stufe (je Bild höchstens eine, wie unterwegs), vom Ende der Fahrt, mit
    // der er ankam; die größte Spanne (2 · `SHEET_MAX`) ist nach 8 Takten durch, vor dem Ende des Wendens
    const was = sheetAt(b, home, Infinity);
    const moved = Math.min(Math.abs(sheet - was), Math.floor(Math.max(0, since) * 2));
    sheet = was + Math.sign(sheet - was) * moved || 0;
  }
  return { x: sx, y: sy, z: z(home ? 0 : len), yaw, dir: dirOf(yaw), billow: 0, bank: 0, sheet, end: stop.end };
}

/** Unterwegs: zwischen den Takten weiter wie die Regeln fahren, bei reduzierter Bewegung in Sprüngen auf den Feldern */
function riding(r: RideRoute, b: Bend, ride: Ride, z: (p: number) => number, at: RideAt) {
  const len = r.path.length - 1;
  const back = ride.to !== 'out';
  let q = ridePos(ride, at); // Fortschritt dieser Fahrt
  if (at.reduced && q < len) q = Math.floor(q / JUMP) * JUMP;
  const p = back ? len - q : q; // Feld von `home` aus
  if (at.reduced) {
    const cell = (i: number) => r.path[Math.max(0, Math.min(len, Math.round(i)))]!;
    const [tx, ty] = cell(p);
    const [ax, ay] = cell(back ? p - 1 : p + 1);
    const yaw = Math.atan2(ay - ty, ax - tx);
    return { x: tx, y: ty, z: z(p), yaw, dir: dirOf(yaw), billow: 0, bank: 0, sheet: sheetAt(b, back, q) };
  }
  const s = arcAt(b.arcs, p);
  const pt = pointOn(b.curve, s);
  const yaw = pt.yaw + (back ? Math.PI : 0);
  const rate = turnRate(b, s, back);
  return {
    x: pt.x,
    y: pt.y,
    z: z(progressAt(b.arcs, s)),
    yaw,
    dir: faceAt(facesOf(b, back), q),
    billow: billowAt(rate * rampAt(q, len)),
    bank: Math.max(-BANK, Math.min(BANK, rate * BANK * 4)),
    sheet: sheetAt(b, back, q),
  };
}

const pyramids = new WeakMap<World, Point | null>();
/** Mitte der Pyramide in dieser Welt (je Welt einmal), null ohne Wüste */
function pyramidOf(world: World): Point | null {
  if (!pyramids.has(world)) {
    const at = sandField(world);
    const p = pyramidBlock();
    pyramids.set(world, at ? at((p.x0 + p.x1) / 2, (p.y0 + p.y1) / 2) : null);
  }
  return pyramids.get(world) ?? null;
}

/**
 * Vierteldrehungen nach rechts, mit denen Glitzi im Korb des Wagens mit Kurs `yaw` bei (x, y) zur Pyramide schaut (die
 * nächste der vier Richtungen); 0 ohne Pyramide
 */
export function pointTurn(world: World, x: number, y: number, yaw: number): number {
  const p = pyramidOf(world);
  if (!p) return 0;
  const rel = wrap(Math.atan2(p[1] - y, p[0] - x) - yaw); // positiv: rechts (y nach unten)
  return ((Math.round(rel / (Math.PI / 2)) % 4) + 4) % 4;
}

/** Halteplatz an beiden Halten */
function pads(r: RideRoute, h: H): RideBody[] {
  const flat = (id: string, [x, y]: Point): RideBody => ({
    id,
    key: 'segler:platz',
    x,
    y,
    z: h(x, y),
    dir: 's',
    parts: SEGLER_PAD,
    foot: 0,
  });
  return [flat('segler:platz:home', r.stops.home), flat('segler:platz:out', r.stops.out)];
}

const memo = new Map<string, RideBody['parts']>();
const model = (look: SeglerLook) => {
  const k = seglerKey(look);
  let parts = memo.get(k);
  if (!parts) memo.set(k, (parts = seglerParts(look)));
  return { key: `${SEGLER_ID}:${k}`, parts };
};

/** Flattern des Segels bei der Ankunft (−1, 0, 1), `since` Takte nach ihr: drei Schläge, dann still */
export function flutterAt(since: number): number {
  if (since < 0 || since >= FLUTTER) return 0;
  return Math.round(Math.sin((3 * Math.PI * since) / FLUTTER));
}

type Pose = NonNullable<ReturnType<typeof poseOf>>;

/**
 * Aussehen des Wagens in diesem Bild: Segel (gebläht unterwegs, abends schlaff, flatternd bei der Ankunft), Laterne,
 * Figur (`seated`: Sie sitzt darin), goldener Tritt bis zur ersten Fahrt; dazu Glitzis Platz im Korb (`spare`, in der
 * Oase angekommen zur Pyramide gedreht), solange er mitfährt
 */
function lookOf(state: State, world: World, pose: Pose, at: RideAt, seated: boolean) {
  const ride = own(state);
  const dusk = (at.evening ?? 0) >= DUSK;
  // angekommen (die Figur sitzt noch drin): Das Segel flattert einmal, in der Oase zeigt Glitzi zur Pyramide
  const arrived = ride?.phase === 'arrive' ? state.tick - ride.at + at.frac : -1;
  const flutter = at.reduced || dusk ? 0 : flutterAt(arrived);
  const perch = !!ride && state.animals.some((a) => a.aboard); // Glitzi sitzt vorn am Mast im Ausguck-Korb
  const turn = perch && arrived >= 0 && ride.to === 'home' ? pointTurn(world, pose.x, pose.y, pose.yaw) : 0;
  const gold = !ride && !state.ride && !ridden(state.packs, SEGLER) && !state.dozing?.includes(SEGLER);
  const billow = dusk || !ride ? 0 : pose.billow;
  const erd = erdSeatOf(state, at.reduced); // die Erdmännchen im Segler (Fahrt der Öffnung, Aufgabe 10)
  const look = model({
    sheet: pose.sheet,
    billow,
    flutter,
    slack: dusk,
    lit: dusk && !!at.lit,
    rider: seated,
    gold,
    erd,
  });
  return { ...look, spare: perch ? (turn ? { ...SEGLER_SPARE, turn } : SEGLER_SPARE) : undefined };
}

/**
 * Körper je Bild: Halteplätze an beiden Halten, der Wagen am Halt der Gegend der Figur oder unterwegs mit ihr. Leer ohne
 * Strecke (Sandtor zu, keine Wüste)
 */
export function seglerBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = segler.route(world, state);
  const b = r && bendFor(r);
  if (!r || !b) return [];
  const h: H = (x, y) => standHeight(world, state.openGates, x, y) ?? world.cell(x, y).h;
  // auf der Fahrt der Öffnung kein Halteplatz am Bett (dort liegt am Morgen der Sandhügel, Aufgabe 10)
  const out = torOn(state) ? [] : pads(r, h);
  const pose = poseOf(state, world, r, b, h, at);
  if (!pose) return out;
  // am Morgen der Öffnung steckt er im Sand, bis die Erdmännchen ihn ausbuddeln (bei reduzierter Bewegung steht er frei)
  if (!at.reduced) pose.z -= BURY * buriedAt(state, at.frac);
  // im Ritual steigt das Kind zum Gießen aus (Review nach Aufgabe 10): dann trägt seine Figur daneben den Sitz
  const seated = !!own(state) && !kindOut(state, at.frac, at.reduced);
  const look = lookOf(state, world, pose, at, seated);
  out.push({
    id: SEGLER_ID,
    key: look.key,
    x: pose.x,
    y: pose.y,
    z: pose.z,
    dir: pose.dir,
    yaw: pose.yaw,
    ...(pose.bank && { bank: pose.bank }),
    parts: look.parts,
    ...(seated && { seat: true as const }),
    ...(look.spare && { spare: look.spare }),
  });
  return out;
}

/** Die Mastspitze: alles, was ganz über dieser Höhe des Modells liegt (Ausguck-Korb samt Schale, Wimpel) */
const TIP_FROM = BASKET_Z - 0.08;
const tips = new Map<string, RideBody['parts']>();

/**
 * Am Morgen der Öffnung, solange der Segler ganz im Sand steckt (Review nach Aufgabe 10: „erst nur die Mastspitze“):
 * seine Mastspitze noch einmal, nach dem Sandhügel. 2D zeichnet Körper einer Reihe nacheinander, und der Hügel (aus
 * mitwachsen-erdmaennchen-look.ts, nach dem Segler) deckte sonst auch die Spitze zu; in 3D liegt sie genau auf der des
 * Seglers. Antippen trifft sie wie den Segler (Kennung `ride:segler:…`). Sonst leer
 */
export function seglerTip(state: State, world: World, at: RideAt): readonly RideBody[] {
  if (at.reduced || buriedAt(state, at.frac) < 1) return [];
  const b = seglerBodies(state, world, at).find((x) => x.id === SEGLER_ID);
  if (!b) return [];
  let parts = tips.get(b.key);
  if (!parts) tips.set(b.key, (parts = b.parts.filter((p) => p[2] >= TIP_FROM)));
  const { x, y, z, dir, yaw } = b;
  return [
    { id: `${SEGLER_ID}:spitze`, key: `${b.key}:spitze`, x, y, z, dir, ...(yaw !== undefined && { yaw }), parts },
  ];
}

const [E4, A4, C5] = SEGLER_SPEC.signal as readonly [number, number, number];
/**
 * Anfahren: ein weiches Wind-„Huii“ E4 → A4 (0,7 s, Entwurf „Segler fährt an“), ohne Glöckchen: Das klingt je Fahrt nur
 * einmal, beim Ankommen (`GLOECKCHEN`)
 */
export const HUII: readonly Scored[] = [
  [E4, 0.7, 'sine', 0.035, A4 / E4, 0],
  [E4 / 2, 0.6, 'sine', 0.015, A4 / E4, 0.05],
];
/** Ankommen: das Glöckchen C5 einmal, weich (das einzige Glöckchen der Fahrt) */
export const GLOECKCHEN: readonly Scored[] = [[C5, 0.6, 'sine', 0.03, 1, 0]];
/** Ein leiser Windhauch (A4, weich), wenn man ihn anstößt oder er vor einem Tier wartet */
const HAUCH: readonly Scored[] = [[A4, 0.12, 'sine', 0.025, 0.97, 0]];
/** Gute Nacht: das Glöckchen ganz leise */
export const SEGLER_NIGHT: readonly Scored[] = [[C5, 0.6, 'sine', 0.015, 1, 0]];

/**
 * Bild und Ton zu einem Ereignis des Sandseglers (ein anderes Fahrzeug: undefined): beim Einsteigen ein Herz (still),
 * beim Anfahren das „Huii“, beim Ankommen das Glöckchen einmal (je Fahrt nur dieses eine), beim Aussteigen ein Herz (still);
 * Anstoßen, vor einem Tier warten und dagegenlaufen: ein leiser Windhauch; ein schlafender: nur „Zzz“; Winken unterwegs
 * still
 */
export function seglerFx(e: RideEvent): RideFx | undefined {
  if (e.id !== SEGLER) return undefined;
  switch (e.what) {
    case 'board':
      return { score: [], who: 'player', heart: true };
    case 'go':
      return { score: HUII };
    case 'arrive':
      return { score: GLOECKCHEN };
    case 'alight':
      return { score: [], who: 'player', heart: true };
    case 'nudge':
    case 'stop':
    case 'snort':
    case 'leave':
      return { score: HAUCH };
    case 'snore':
      return { score: [], zzz: true };
    default:
      return { score: [] };
  }
}

/**
 * „Gute Nacht, Fahrzeuge“ (`View2D.goodNight`): Schläft die Figur im Bett der Lichtung und steht der Sandsegler an
 * seinem Halt in Sichtweite (`bedSight`), klingt sein Glöckchen ganz leise
 */
export function seglerGoodNight(state: State, world: World): GoodNight | undefined {
  const r = segler.route(world, state);
  if (!r || state.dozing?.includes(SEGLER)) return undefined;
  return bedSight(SEGLER_SPEC, r, state, world) ? { id: SEGLER, score: SEGLER_NIGHT } : undefined;
}
