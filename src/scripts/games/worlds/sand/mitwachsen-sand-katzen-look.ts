// Die drei Pharaonenkatzen am Eingang der Pyramide (#217 Aufgabe 11c, Wunsch des Vaters vom 24.12.2026) – rein, ohne
// DOM, gleich für 2D und 3D: Statuen aus cremigem Kalkstein in Tiergestalt, freundlich (runde Gesichter, verschlafene
// Augen, keine Waffen, nichts Gruseliges). Bastet sitzt groß und aufrecht mittig auf dem Sturz über dem Tor (Halsband
// und Ohrring in Bernstein), Sekhmet liegt als Löwin mit kleiner Sonnenscheibe auf dem Sockel links der Treppe, Mafdet
// sitzt schlank und gefleckt rechts davon. Sockel und die Leiber von Sekhmet und Mafdet sind feste Quader (`STATUES`, mit
// dem Eingang in mitwachsen-sand-eingang-look.ts), ihre Köpfe Körper je Bild (`katzenBodies`); Bastet ist als ganze
// Statue ein Körper (sie sitzt auf dem Sturz in einer Reihe und ragt in 2D über die Pyramide: So scheint sie mit dem
// Stein unter ihr durch, `RideBody.fixed`, statt allein ganz im Bild zu stehen). Steht das Kind auf der goldenen Platte,
// drehen sie langsam die Köpfe zu ihm (Augen und Schnauze rücken zur Seite, der Blick senkt sich), wachen auf und
// blinzeln, eins nach dem anderen, danach selten und nie im Takt (Stelle aus Fenster und Katze). Brennen alle sechs
// Feuerschalen, glühen ihre Augen warm, und Bastet gähnt einmal je Besuch. Bei reduzierter Bewegung (und „Kamera
// bewegen: aus“) dreht, blinzelt und gähnt nichts, die Augen sind gleich offen. Nichts davon wird gespeichert; still.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Pyramidenplatte und Eingang)

import type { Fine, Part } from '../../../../lib/games/front';
import { hash } from '../../../../lib/games/rng';
import {
  EINGANG as E,
  EINGANG_COLORS as C,
  KATZEN as K,
} from '../../../../data/games/worlds/sand/mitwachsen-sand-eingang';
import { stillFire } from '../../mitwachsen-fire';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { frameOf, partOf, toMap, type Frame, type Local } from './mitwachsen-sand-eingang-rahmen';
import { stormGone } from './mitwachsen-sand-fackeln';
import { roundQuads } from './mitwachsen-sand-rund';

/** Eine der drei Katzen */
export type Katze = 'bastet' | 'sekhmet' | 'mafdet';
export const KATZE_IDS: readonly Katze[] = ['bastet', 'sekhmet', 'mafdet'];

const STEIN: Fine = { noShadow: true };
const GLANZ: Fine = { halo: true, noShadow: true };
const [SIDE, TOP] = C.stone;

/** Höhe des Sockels samt Gesims */
export const SOCLE_TOP = E.socle.tall;
/** Oberkante des Sturzes samt Gesims: darauf sitzt Bastet */
export const LINTEL_TOP = E.lintel.z + E.lintel.tall + E.lintel.cornice;

/**
 * Wo eine Katze sitzt (Maße des Eingangs): Mitte quer `r`, Mitte in der Tiefe `f`, Boden `z`; ihr Kopf relativ dazu
 * (`head`: r, f, z) und wohin sie in Ruhe schaut (`rest`: −1 nach links … 1 nach rechts, wie das Kind es sieht, in Achteln)
 */
export type Seat = {
  r: number;
  f: number;
  z: number;
  s: number;
  /** Größe des Kopfs (ohne Angabe wie der Leib) */
  hs?: number;
  head: readonly [number, number, number];
  rest: number;
};
export const SEATS: Readonly<Record<Katze, Seat>> = {
  // Bastet genau auf der Grenze der Reihe ihres Sturzes: 2D zeichnet sie gleich nach ihm, vor der Fassade dahinter
  bastet: { r: 0, f: -1.5, z: LINTEL_TOP, s: K.bastet.scale, head: [0, -0.05, 1.22], rest: 0 },
  sekhmet: {
    r: -E.socle.at,
    f: -1.98,
    z: SOCLE_TOP,
    s: K.sekhmet.scale,
    hs: K.sekhmet.head,
    // der Kopf über der Mitte des Sockels, ein wenig tiefer: So steht er von der Platte aus in jeder Lage frei neben der
    // Feuerschale an der Tür, deren Flamme vorher vor ihrem Gesicht stand (#217 Aufgabe 11d, Review)
    head: [-0.05, -0.12, 0.62],
    rest: -0.875,
  },
  mafdet: { r: E.socle.at, f: -1.9, z: SOCLE_TOP, s: K.mafdet.scale, head: [0, -0.12, 1.42], rest: 0.875 },
};

/**
 * Quader in Maßen relativ zur Katze (mal ihrer Größe), Laub-Art: vor der Figur durchscheinend; `local`: relativ zu ihrem
 * Sitz statt im Eingang (Bastet als Körper)
 */
const at = (
  seat: Seat,
  q: readonly [number, number, number, number, number, number],
  color: string = SIDE,
  top: string = TOP,
  fine: Fine = STEIN,
  local = false,
): Local => {
  const [r, f, z, w, d, h] = q;
  const s = seat.s;
  const [r0, f0, z0] = local ? [0, 0, 0] : [seat.r, seat.f, seat.z];
  return [r0 + r * s, f0 + f * s, z0 + z * s, w * s, d * s, h * s, color, top, fine, 'see'];
};

/* ---------- Leiber und Sockel (fest) ---------- */

type Q = readonly [number, number, number, number, number, number];
/** Spiegelt ein Teil quer zur Mitte der Katze */
const mirror = (q: Q): Q => [-q[0] - q[3], q[1], q[2], q[3], q[4], q[5]];
const pair = (q: Q): Q[] => [q, mirror(q)];

/**
 * Bastet (relativ zu ihrem Sitz, ein Körper): aufrecht sitzend, der Schwanz um die Pfoten gelegt, Halsband in Creme mit
 * einem Stein in Bernstein
 */
function bastet(seat: Seat): Local[] {
  const own = (q: Q, color: string = SIDE, top: string = TOP, fine: Fine = STEIN) =>
    at(seat, q, color, top, fine, true);
  return [
    own([-0.42, -0.18, 0, 0.84, 0.55, 0.4]), // Hinterbeine, rund
    own([-0.36, -0.25, 0, 0.72, 0.62, 0.5]),
    own([-0.46, -0.37, 0, 0.78, 0.12, 0.09], C.shade, C.shade), // Schwanz um die Pfoten
    own([0.3, -0.4, 0, 0.12, 0.14, 0.2], C.shade, C.shade),
    ...pair([-0.25, -0.44, 0, 0.17, 0.2, 0.11]).map((q) => own(q)), // Pfoten
    ...pair([-0.23, -0.36, 0.08, 0.14, 0.14, 0.7]).map((q) => own(q)), // Vorderbeine
    own([-0.28, -0.3, 0.45, 0.56, 0.5, 0.42]), // Brust, oben schmaler
    own([-0.24, -0.28, 0.87, 0.48, 0.44, 0.2]),
    own([-0.2, -0.34, 0.55, 0.4, 0.06, 0.45]),
    own([-0.19, -0.22, 1.05, 0.38, 0.34, 0.2]), // Hals
    own([-0.25, -0.33, 1.02, 0.5, 0.46, 0.09], C.collar, C.collar), // Halsband
    own([-0.05, -0.37, 0.93, 0.1, 0.05, 0.12], C.amber, C.amber, GLANZ), // Stein am Halsband
  ];
}

/**
 * Sekhmet: eine liegende Löwin, so lang wie ihr Sockel (wie die liegenden Löwen alter Tempel), die Vorderpfoten lang
 * nach vorn zur Treppe gestreckt, das Hinterteil außen, der Schwanz hinten am Leib entlang; die Brust aufgerichtet wie
 * bei einer Sphinx, darauf hebt sie den großen Kopf mit der Mähne und wendet ihn dem Kind zu (der Kopf ist ein Körper,
 * `headLocal`; #217 Aufgabe 11d: vorher klein und flach, schwer zu lesen)
 */
function sekhmet(seat: Seat): Local[] {
  return [
    at(seat, [-0.72, -0.3, 0, 1.0, 0.6, 0.42]), // Leib, lang
    at(seat, [-0.66, -0.24, 0.42, 0.86, 0.48, 0.07]), // Rücken, eingerückt (rund)
    at(seat, [-0.8, -0.34, 0, 0.46, 0.68, 0.52]), // Hinterteil außen
    at(seat, [-0.76, -0.29, 0.52, 0.38, 0.58, 0.06]),
    at(seat, [-0.66, -0.44, 0, 0.32, 0.12, 0.12]), // Hinterpfote vorn am Hinterteil
    at(seat, [-0.7, 0.3, 0, 0.6, 0.08, 0.07], C.shade, C.shade), // Schwanz hinten am Leib entlang
    at(seat, [-0.16, 0.29, 0, 0.1, 0.1, 0.1], C.mane, C.mane), // Quaste
    at(seat, [-0.24, -0.3, 0, 0.44, 0.6, 0.62]), // Brust, aufgerichtet, unter dem Kopf
    at(seat, [-0.19, -0.25, 0.62, 0.34, 0.5, 0.06]),
    ...[-0.32, 0.15].map((f) => at(seat, [0.18, f, 0, 0.58, 0.16, 0.13])), // Vorderbeine lang nach vorn
    ...[-0.33, 0.14].map((f) => at(seat, [0.74, f, 0, 0.06, 0.18, 0.12], TOP, TOP)), // Pfoten
  ];
}

/** Flecken der Gepardenkatze: dunkle Tupfen vorn auf Brust, Beinen und Hinterbeinen, keine Streifen [quer, hoch, vorn] */
const SPOTS: readonly (readonly [number, number, number])[] = [
  [-0.13, 0.62, -0.32],
  [0.05, 0.7, -0.32],
  [-0.06, 0.88, -0.32],
  [0.09, 0.98, -0.32],
  [-0.15, 1.02, -0.32],
  [0.0, 0.5, -0.32],
  [-0.26, 0.12, -0.17],
  [0.18, 0.22, -0.17],
  [-0.17, 0.32, -0.17],
  [0.24, 0.06, -0.17],
  [-0.15, 0.5, -0.43],
  [0.07, 0.3, -0.43],
];
/** Mafdet: schlank und aufrecht wie Bastet, aber zierlicher, mit langen Beinen und langem Hals, gefleckt */
function mafdet(seat: Seat): Local[] {
  return [
    at(seat, [-0.32, -0.15, 0, 0.64, 0.52, 0.46]), // Hinterbeine
    at(seat, [0.3, -0.5, 0, 0.1, 0.62, 0.08], C.shade, C.shade), // Schwanz um die Seite
    at(seat, [-0.36, -0.52, 0, 0.7, 0.1, 0.08], C.shade, C.shade),
    ...pair([-0.19, -0.5, 0, 0.14, 0.16, 0.09]).map((q) => at(seat, q)), // Pfoten
    ...pair([-0.17, -0.42, 0.06, 0.12, 0.12, 0.86]).map((q) => at(seat, q)), // lange Vorderbeine
    at(seat, [-0.22, -0.3, 0.42, 0.44, 0.4, 0.72]), // schlanke Brust
    at(seat, [-0.17, -0.33, 0.55, 0.34, 0.04, 0.5]),
    at(seat, [-0.15, -0.22, 1.08, 0.3, 0.28, 0.36]), // langer Hals
    ...SPOTS.map(([r, z, f]) => at(seat, [r, f - 0.025, z, 0.075, 0.03, 0.075], C.spot, C.spot)),
  ];
}

/**
 * Sockel links und rechts der Treppe (fest, zwei Felder tief: vorn auf dem Vorplatz, hinten an der Pyramide), in
 * dunklerem Sandstein mit Gesims: Darauf heben sich die hellen Statuen ab (#217 Aufgabe 11d)
 */
function socle(r: number): Local[] {
  const { half, tall } = E.socle;
  return [
    [r - half, -2.95, 0, 2 * half, 1.92, tall - 0.08, C.plinth[0], C.plinth[1], STEIN, 'see'],
    [r - half - 0.05, -3.0, tall - 0.08, 2 * half + 0.1, 2.0, 0.08, C.plinthTop[0], C.plinthTop[1], STEIN, 'see'],
  ];
}

/** Sockel und die Leiber von Sekhmet und Mafdet als feste Quader in den Maßen des Eingangs (Bastet ist ein Körper) */
export const STATUES: readonly Local[] = [
  ...socle(-E.socle.at),
  ...socle(E.socle.at),
  ...sekhmet(SEATS.sekhmet),
  ...mafdet(SEATS.mafdet),
];

/* ---------- Köpfe (Körper je Bild) ---------- */

/** Wie ein Kopf gerade aussieht: Blick quer (−1 … 1), Blick gesenkt (0 … 1), Augen, Gähnen (0 … 2: zu, halb, weit) */
export type Pose = { look: number; down: number; eyes: 'schlaf' | 'offen' | 'zu' | 'glut'; yawn: number };

/**
 * Kopfteile relativ zum Anker des Kopfs, in Maßen des Eingangs (mal Größe): rund aus Lagen, die oben, unten und vorn
 * eingerückt sind, mit breiten Backen; spitze Ohren (Bastet, Mafdet) aus schmaler werdenden Stufen, wie ein Dreieck; die
 * Löwin mit runden Ohren und der Mähne als Kranz um das Gesicht
 */
function headLocal(k: Katze, p: Pose): Q[] {
  const lr = p.look * 0.07; // Augen und Schnauze rücken zur Seite, der Kopf ein wenig mit
  const dz = -p.down * 0.025;
  const shift = (q: Q, m = 1): Q => [q[0] + lr * m, q[1], q[2] + dz * m, q[3], q[4], q[5]];
  const slim = k === 'mafdet' ? SLIM : 1;
  const sk = (q: Q): Q => [q[0] * slim, q[1], q[2] * slim, q[3] * slim, q[4], q[5] * slim];
  const head: Q[] = [
    [-0.25, -0.2, 0.05, 0.5, 0.36, 0.3], // Kopf
    [-0.21, -0.17, 0.35, 0.42, 0.3, 0.05], // Scheitel, eingerückt
    [-0.15, -0.13, 0.4, 0.3, 0.22, 0.03],
    [-0.3, -0.18, 0.06, 0.6, 0.3, 0.16], // breite Backen
    [-0.25, -0.16, 0, 0.5, 0.28, 0.06], // Kinn, eingerückt
    [-0.21, -0.235, 0.08, 0.42, 0.035, 0.25], // das Gesicht vorn, eingerückt: rund nach vorn
  ];
  const out = head.map((q) => shift(sk(q), 0.4));
  if (k === 'sekhmet')
    out.push(
      ...pair([-0.31, -0.12, 0.5, 0.13, 0.08, 0.08]), // runde Ohren oben auf der Mähne
      ...pair([-0.3, -0.115, 0.58, 0.11, 0.07, 0.035]),
    );
  else
    out.push(
      ...[
        [-0.25, -0.06, 0.38, 0.18, 0.09, 0.08], // spitze Ohren: außen gerade, innen schräg, oben schmal
        [-0.245, -0.055, 0.46, 0.13, 0.08, 0.08],
        [-0.24, -0.05, 0.54, 0.08, 0.07, 0.07],
        [-0.235, -0.045, 0.61, 0.04, 0.05, 0.05],
      ].flatMap((q) => pair(sk(q as unknown as Q))),
    );
  return out;
}

/** Mafdet ist zierlicher: ihr Kopf so viel kleiner als der von Bastet */
const SLIM = 0.92;

/** Gesicht: Schnauze aus zwei runden Backen, Nase, Augen und Mund in ihren Farben (mit Blick und Gähnen) */
function faceParts(k: Katze, p: Pose): [Q, string, Fine?][] {
  const lr = p.look * 0.07;
  const dz = -p.down * 0.025;
  const sh = (q: Q): Q => [q[0] + lr, q[1], q[2] + dz, q[3], q[4], q[5]];
  const slim = k === 'mafdet' ? SLIM : 1;
  const ez = 0.2 * slim;
  const open = p.yawn > 0 ? 0.05 + 0.05 * p.yawn : 0;
  const out: [Q, string, Fine?][] = [
    ...pair([-0.115 * slim, -0.3, 0.06 + open, 0.115 * slim, 0.08, 0.11]).map((q): [Q, string] => [sh(q), TOP]), // Schnauze
    [sh([-0.06, -0.27, 0.02, 0.12, 0.05, 0.05]), TOP], // Kinn
    [sh([-0.045, -0.315, 0.155 + open, 0.09, 0.02, 0.035]), C.spot], // Nase, unten schmaler
    [sh([-0.02, -0.315, 0.13 + open, 0.04, 0.02, 0.03]), C.spot],
  ];
  if (open) out.push([sh([-0.07, -0.29, 0.04, 0.14, 0.03, open + 0.02]), C.mouth]); // der Mund beim Gähnen
  for (const side of [-1, 1]) {
    const x = side < 0 ? -0.2 * slim : 0.06 * slim;
    const w = 0.14 * slim;
    // ein dunkler Strich unter jedem Auge, außen ein wenig länger, wie Kajal (#217 Aufgabe 11d): So liest man die
    // Augen in Bernstein auf hellem Stein
    out.push([sh([side < 0 ? x - 0.045 : x, -0.252, ez - 0.03, w + 0.045, 0.012, 0.022]), C.dark]);
    if (p.eyes === 'zu' || p.yawn === 2) {
      out.push([sh([x, -0.255, ez + 0.035, w, 0.015, 0.025]), C.dark]);
    } else if (p.eyes === 'schlaf') {
      out.push([sh([x, -0.25, ez - 0.005, w, 0.015, 0.06]), C.eye]); // halb offen, verschlafen
      out.push([sh([x + w / 2 - 0.016, -0.257, ez - 0.002, 0.032, 0.01, 0.05]), C.dark]); // Pupille
      out.push([sh([x - 0.01, -0.255, ez + 0.055, w + 0.02, 0.015, 0.03]), TOP]); // das schwere Lid darüber
    } else {
      const glow = p.eyes === 'glut';
      out.push([sh([x, -0.25, ez - 0.01, w, 0.015, 0.11]), glow ? C.glow : C.eye, glow ? GLANZ : undefined]);
      out.push([sh([x + w / 2 - 0.016, -0.257, ez - 0.002, 0.032, 0.01, 0.094]), C.dark]); // Pupille als Schlitz
    }
  }
  // das Innere der spitzen Ohren, ein wenig dunkler
  if (k !== 'sekhmet')
    for (const q of pair([-0.225 * slim, -0.07, 0.4 * slim, 0.1 * slim, 0.01, 0.17 * slim])) out.push([q, C.shade]);
  // Mafdet: die dunklen Tränenlinien der Gepardenkatze von den Augen zur Schnauze
  if (k === 'mafdet') for (const x of [-0.145, 0.125]) out.push([sh([x, -0.255, 0.07, 0.02, 0.01, 0.12]), C.dark]);
  return out;
}

/**
 * Schmuck am Kopf: Bastets Ohrring in Bernstein; Sekhmets Mähne in warmem Ocker als runder Kranz um das Gesicht (aus
 * Lagen, oben und unten eingerückt) und ihre kleine Sonnenscheibe
 */
function jewels(k: Katze): [Q, string, Fine?][] {
  if (k === 'bastet')
    return [
      [[-0.32, -0.02, 0.3, 0.05, 0.08, 0.14], C.amber, GLANZ],
      [[-0.325, -0.01, 0.2, 0.06, 0.06, 0.08], C.amber, GLANZ],
    ];
  // Sekhmets Mähne: ein runder Kranz um das Gesicht, außen ein weicher, hellerer Saum, unten die Halskrause; hinter den
  // Ohren ihre kleine Sonnenscheibe in einem dunkleren Ring (#217 Aufgabe 11d)
  if (k === 'sekhmet')
    return [
      // vorn zwischen Gesicht und Backen, so rahmt die Mähne das Gesicht (vorher lag sie hinten und zeigte nur einen Saum)
      ...round(0, 0.2, 0.5, -0.16, 0.12).map((q): [Q, string] => [q, C.maneSoft]),
      ...round(0, 0.2, 0.43, -0.19, 0.14).map((q): [Q, string] => [q, C.mane]),
      [[-0.24, -0.12, -0.16, 0.48, 0.2, 0.1], C.mane], // die Halskrause
      [[-0.15, -0.1, -0.22, 0.3, 0.16, 0.07], C.maneSoft],
      ...round(0, 0.78, 0.17, 0.07, 0.04).map((q): [Q, string] => [q, C.sunRim]),
      ...round(0, 0.78, 0.13, 0.06, 0.01).map((q): [Q, string] => [q, C.sun[0]]),
    ];
  return [];
}

/**
 * Eine runde Scheibe quer zum Blick (in r und z, Mitte `cz`, Halbmesser `r`, ab `f` nach hinten `d` dick): drei Quader
 * über Kreuz ergeben ein Zwölfeck (`roundQuads`)
 */
const round = (cr: number, cz: number, r: number, f: number, d: number): Q[] =>
  roundQuads(r).map(([a, b]): Q => [cr - a, f, cz - b, 2 * a, d, 2 * b]);

/** Alle Teile eines Kopfs als Teile eines Körpers in dieser Welt, um `off` (Maße des Eingangs) vom Anker versetzt */
export function headParts(fr: Frame, k: Katze, p: Pose, off: readonly [number, number, number] = [0, 0, 0]): Part[] {
  const seat = SEATS[k];
  const s = seat.hs ?? seat.s;
  const sc = (q: Q, color: string, top: string, fine: Fine = STEIN): Local => [
    off[0] + q[0] * s,
    off[1] + q[1] * s,
    off[2] + q[2] * s,
    q[3] * s,
    q[4] * s,
    q[5] * s,
    color,
    top,
    fine,
  ];
  return [
    ...headLocal(k, p).map((q) => partOf(fr, sc(q, SIDE, TOP))),
    ...[...faceParts(k, p), ...jewels(k)].map(([q, c, f]) => partOf(fr, sc(q, c, c, f ?? STEIN))),
  ];
}

/* ---------- Was die Köpfe gerade tun ---------- */

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

/** Steht das Kind gerade auf der Platte (wach, zu Fuß)? Ihre Felder bringt der Eingang mit (`plate`) */
const onPlate = (state: State, plate: ReadonlySet<string>) =>
  !state.sleeping && !state.ride && plate.has(`${state.player.x},${state.player.y}`);

/** Wann das Kind zuletzt auf die Platte trat oder sie verließ und wie weit die Köpfe da gedreht waren (nur Bild) */
const memo = new WeakMap<World, { on: boolean; at: number; from: number }>();

/** Wie weit die Köpfe zum Kind gedreht sind (0 … 1) und seit wann es auf der Platte steht (sonst null) */
export function turnOf(world: World, on: boolean, now: number): { k: number; since: number | null } {
  let m = memo.get(world);
  if (!m || now < m.at) memo.set(world, (m = { on, at: now, from: on ? 1 : 0 })); // neue Welt: gleich so
  const k = Math.max(0, Math.min(1, m.from + ((m.on ? 1 : -1) * (now - m.at)) / K.turnMs));
  if (on !== m.on) memo.set(world, (m = { on, at: now, from: k }));
  return { k, since: m.on ? m.at - m.from * K.turnMs : null };
}

/** Blinzelt die Katze `i` gerade? Erst eins nach dem anderen nach dem Drehen, dann je Fenster einmal an einer Stelle aus Fenster und Katze */
export function blinks(i: number, t: number): boolean {
  const first = K.blinkAfter[i] ?? 0;
  if (t >= first && t < first + K.blinkMs) return true;
  if (t < first + K.every / 2) return false;
  const w = Math.floor(t / K.every);
  const spot = (hash(7, i, w, 131) % (K.every - 2 * K.blinkMs)) + K.blinkMs;
  const e = t - w * K.every;
  return e >= spot && e < spot + K.blinkMs;
}

/**
 * Wie die Katze `k` gerade schaut: in Ruhe verschlafen zur Seite (`rest`), auf der Platte zum Kind (`look` aus der Lage
 * der Platte), wach, mit Blinzeln und, wenn alle Feuerschalen brennen, glühend; Bastet gähnt dann einmal
 */
export function poseOf(
  k: Katze,
  lit: boolean,
  turn: { k: number; since: number | null },
  now: number,
  still: boolean,
): Pose {
  const seat = SEATS[k];
  const toward = Math.max(-1, Math.min(1, -seat.r / 6)); // die Platte liegt mittig vor der Treppe
  const awake = turn.since !== null && (still || turn.k > 0.5);
  if (still) return { look: seat.rest, down: 0, eyes: awake ? (lit ? 'glut' : 'offen') : 'schlaf', yawn: 0 };
  const e = smooth(turn.k);
  const look = Math.round((seat.rest + (toward - seat.rest) * e) * 8) / 8;
  const down = Math.round(e * 4) / 4;
  if (!awake || turn.since === null) return { look, down, eyes: 'schlaf', yawn: 0 };
  const t = now - turn.since;
  const [from, long] = K.yawn;
  const yawning = lit && k === 'bastet' && t >= from && t < from + long;
  const yawn = yawning ? (t - from < long * 0.25 || t - from > long * 0.75 ? 1 : 2) : 0;
  const shut = blinks(KATZE_IDS.indexOf(k), t);
  return { look, down, eyes: shut ? 'zu' : lit ? 'glut' : 'offen', yawn };
}

/** Anker des Körpers der Katze `k` in Maßen des Eingangs: Bastet an ihrem Sitz (ganze Statue), die anderen am Kopf */
export function katzeAnchor(k: Katze): [number, number, number] {
  const seat = SEATS[k];
  if (k === 'bastet') return [seat.r, seat.f, seat.z];
  const [hr, hf, hz] = seat.head;
  return [seat.r + hr * seat.s, seat.f + hf * seat.s, seat.z + hz * seat.s];
}

/** Teile des Körpers der Katze `k` relativ zu seinem Anker: Bastet als ganze Statue samt Kopf, die anderen der Kopf */
export function katzeParts(fr: Frame, k: Katze, p: Pose): Part[] {
  if (k !== 'bastet') return headParts(fr, k, p);
  const seat = SEATS.bastet;
  const [hr, hf, hz] = seat.head;
  return [...bastet(seat).map((q) => partOf(fr, q)), ...headParts(fr, k, p, [hr * seat.s, hf * seat.s, hz * seat.s])];
}

/** Anker des Körpers der Katze `k` in Feldern der Karte (Mitte) und Höhe */
function headAt(fr: Frame, k: Katze): [number, number, number] {
  const [r, f, z] = katzeAnchor(k);
  const [x, y] = toMap(fr, r, f);
  return [x, y, fr.h + z];
}

/**
 * Felder, nach denen 3D fragt, ob die Köpfe (Bastet: die Statue) zu sehen sind (erkundet, wie jeder Körper: gerundete Ecke): Sie kommen mit
 * der Pyramide aus dem Nebel (`pyramidLandmarks`)
 */
export function headCells(world: World): [number, number][] {
  const fr = frameOf(world);
  return fr ? KATZE_IDS.map((k) => headAt(fr, k)).map(([x, y]) => [Math.round(x - 0.5), Math.round(y - 0.5)]) : [];
}

/** Die drei Köpfe je Bild, Bastet als ganze Statue (gleich in 2D und 3D) */
export function katzenBodies(state: State, world: World, at: RideAt, plate: ReadonlySet<string>): RideBody[] {
  const fr = frameOf(world);
  if (!fr || !plate.size) return [];
  const turn = turnOf(world, onPlate(state, plate), at.now);
  const lit = stormGone(state.packs);
  const still = stillFire(at);
  return KATZE_IDS.map((k) => {
    const p = poseOf(k, lit, turn, at.now, still);
    const [x, y, z] = headAt(fr, k);
    const key = `sand:katze:${k}:${p.look}:${p.down}:${p.eyes}:${p.yawn}:${fr.F.join()}`;
    return {
      id: `sand:katze:${k}`,
      key,
      x: x - 0.5,
      y: y - 0.5,
      z,
      dir: 'n',
      parts: katzeParts(fr, k, p),
      foot: 0,
      fixed: true, // der Kopf einer Statue macht ihren Leib und den Sturz nicht durchsichtig
    };
  });
}
