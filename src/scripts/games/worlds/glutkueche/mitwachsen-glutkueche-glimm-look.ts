// Die Glutküche von innen – Bild von Oma Glimm und dem Blasebalg (#255 X4d), gleich für 2D und 3D – rein, ohne DOM und
// Three.js. Beide sind Körper (`RideBody`) wie die übrigen Wesen der Glutküche (mitwachsen-glutkueche-wesen-look.ts).
// - Oma Glimm, die Salamanderfrau (Hub-Seite: „Oma Glimm döst auf der Ofenbank neben dem Kessel. Steht Jonas auf dem
//   Kochplatz, gähnt sie, rührt einmal und kichert. Sie kommt nie auf ihn zu.“): eine runde, freundliche Salamanderin in
//   Apricot mit honigfarbenen Tupfen, einer cremefarbenen Schürze und einem lila Kopftuch; ihr Schwanz ringelt sich
//   über die Bank. In der Hand neben dem Kessel hält sie einen großen Holzlöffel. Dösend: Augen zu. Antwort (3 s): Sie
//   gähnt (Mund auf, Augen zu), rührt einmal im Kessel (der Löffel taucht hinein und kommt wieder) und kichert (Augen als
//   Bögen, sie wippt ein wenig). Kein Rot, kein Gold.
// - Der Blasebalg der Blasebalgkammer: zwei Bretter aus Holz mit Falten aus Leder dazwischen und einer Düse aus Kupfer,
//   an der Wand. Antwort (3 s): Er zieht sich dreimal zusammen (in ungleichen Abständen, nie im Takt) und pustet ein
//   kleines Wölkchen aus der Düse.
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ steht jedes Bild still (Oma Glimm kichernd, der Blasebalg halb
// zusammen).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Glutküche: Zone 4 und die Geschichte (#255 X4d)“)

import type { Fine, Part } from '../../../../lib/games/front';

/** Farben von Oma Glimm und dem Blasebalg: Apricot, Honig, Creme, Lila, Holz, Leder, Kupfer; kein Rot, kein Gold */
export const GLIMM_COLORS = {
  skin: '#f0a06a',
  skinTop: '#f8b882',
  spot: '#ffd27a',
  belly: '#ffe2bc',
  apron: '#fff4e4',
  apronShade: '#f0dcc4',
  scarf: '#b8a8f0',
  scarfTop: '#cfc4f8',
  eye: '#3a2418',
  mouth: '#8a4a3a',
  wood: '#8a5a34',
  woodTop: '#a87444',
  leather: '#7a5240',
  leatherTop: '#946650',
  copper: '#c47a3a',
  copperTop: '#d88e4e',
  puff: '#fff4e4',
} as const;
const C = GLIMM_COLORS;
const METALL: Fine = { skin: 'metall' };
const WOOD: Fine = { skin: 'holz' };

/** Ein Quader um die Mitte: vorn, rechts, unten, Länge, Breite, Höhe */
const bx = (
  f: number,
  r: number,
  z: number,
  lf: number,
  wr: number,
  h: number,
  color: string,
  top?: string,
  fine?: Fine,
): Part => [f - lf / 2, r - wr / 2, z, lf, wr, h, color, top ?? color, undefined, fine];

/** Wie hoch Oma Glimm sitzt (Sitz der Ofenbank über dem Boden) und wie groß sie ist */
export const GLIMM_FORM = { seat: 0.45, body: 0.62, head: 0.36 } as const;

/** Was Oma Glimm gerade tut: döst, gähnt, rührt oder kichert */
export type GlimmPose = 'doest' | 'gaehnt' | 'ruehrt' | 'kichert';

/** Die Pose bei der Antwort (`p` 0 … 1): erst gähnen, dann rühren, dann kichern; still: kichern; ohne Antwort: dösen */
export function glimmPose(p: number | undefined, quiet: boolean): GlimmPose {
  if (p === undefined) return 'doest';
  if (quiet) return 'kichert';
  return p < 0.35 ? 'gaehnt' : p < 0.7 ? 'ruehrt' : 'kichert';
}

/**
 * Oma Glimm in der Pose `pose`, Blick nach vorn; der Kessel steht rechts neben ihr (`kessel` +1) oder links (-1), dort
 * hält sie den Löffel. Ihre Mitte ist die Mitte der zwei Felder der Ofenbank
 */
export function glimmParts(pose: GlimmPose, kessel: 1 | -1 = 1): Part[] {
  const z = GLIMM_FORM.seat;
  const bob = pose === 'kichert' ? 0.04 : 0;
  const zb = z + bob;
  const hz = zb + GLIMM_FORM.body;
  const out: Part[] = [
    // der Schwanz, über die Bank geringelt (links von ihr)
    bx(-0.05, -0.55 * kessel, z, 0.22, 0.5, 0.12, C.skin, C.skinTop),
    bx(0.12, -0.78 * kessel, z, 0.22, 0.16, 0.14, C.skin, C.skinTop),
    bx(0.1, -0.7 * kessel, z + 0.12, 0.08, 0.08, 0.06, C.spot, C.spot),
    // der runde Leib mit Bauch und Schürze
    bx(-0.02, 0, zb, 0.5, 0.56, GLIMM_FORM.body * 0.55, C.skin, C.skinTop),
    bx(-0.02, 0, zb + GLIMM_FORM.body * 0.55, 0.42, 0.46, GLIMM_FORM.body * 0.45, C.skin, C.skinTop),
    bx(0.22, 0, zb + 0.04, 0.06, 0.4, GLIMM_FORM.body * 0.75, C.apron, C.apronShade),
    bx(0.25, 0, zb + 0.32, 0.03, 0.18, 0.08, C.apronShade, C.apronShade), // eine Tasche
    // honigfarbene Tupfen am Rücken
    bx(-0.27, 0.12, zb + 0.3, 0.02, 0.1, 0.1, C.spot, C.spot),
    bx(-0.27, -0.14, zb + 0.44, 0.02, 0.08, 0.08, C.spot, C.spot),
    // die Füße vorn auf der Bank
    bx(0.24, -0.14, z, 0.14, 0.12, 0.06, C.skin, C.skinTop),
    bx(0.24, 0.14, z, 0.14, 0.12, 0.06, C.skin, C.skinTop),
    // der Kopf, breit und rund wie ein Salamander, mit lila Kopftuch
    bx(0.04, 0, hz, 0.42, 0.5, GLIMM_FORM.head, C.skin, C.skinTop),
    bx(0.0, 0, hz + GLIMM_FORM.head - 0.04, 0.4, 0.52, 0.14, C.scarf, C.scarfTop),
    bx(-0.22, 0, hz + 0.12, 0.1, 0.18, 0.16, C.scarf, C.scarfTop), // Knoten hinten
  ];
  // Augen: dösend und gähnend Striche, rührend offen, kichernd Bögen (zwei kleine Striche schräg)
  const eyeZ = hz + 0.18;
  const open = pose === 'ruehrt';
  const eyeH = open ? 0.08 : 0.025;
  for (const s of [-1, 1]) {
    out.push([0.25, s * 0.12 - 0.04, eyeZ + (pose === 'kichert' ? 0.02 : 0), 0.02, 0.08, eyeH, C.eye, C.eye, 'f']);
  }
  // der Mund: gähnend rund und offen, sonst ein kleines Lächeln
  out.push(
    pose === 'gaehnt'
      ? [0.25, -0.07, hz + 0.04, 0.02, 0.14, 0.1, C.mouth, C.mouth, 'f']
      : [0.25, -0.06, hz + 0.07, 0.02, 0.12, 0.025, C.mouth, C.mouth, 'f'],
  );
  // der Holzlöffel in der Hand zum Kessel hin: rührend taucht er in den Kessel, sonst lehnt er an ihr
  const reach = pose === 'ruehrt' ? 0.55 : 0.32;
  const dip = pose === 'ruehrt' ? -0.2 : 0;
  out.push(bx(0.12, kessel * reach, zb + 0.3 + dip, 0.06, 0.06, 0.7, C.wood, C.woodTop, WOOD));
  out.push(bx(0.12, kessel * reach, zb + 0.24 + dip, 0.1, 0.16, 0.08, C.woodTop, C.woodTop, WOOD));
  out.push(bx(0.12, kessel * 0.26, zb + 0.34, 0.12, 0.12, 0.12, C.skin, C.skinTop)); // die Hand
  return out;
}

/** Ein Zug des Blasebalgs bei der Antwort: drei, in ungleichen Abständen (Anteil der Antwort: Beginn, Ende) */
export const BALG_ZUEGE: readonly (readonly [number, number])[] = [
  [0.0, 0.22],
  [0.3, 0.52],
  [0.66, 0.9],
];

/** Wie weit der Blasebalg zusammengedrückt ist (0 offen … 1 zu) bei der Antwort `p`; still halb, ohne Antwort offen */
export function balgOf(p: number | undefined, quiet: boolean): number {
  if (p === undefined) return 0;
  if (quiet) return 0.5;
  const zug = BALG_ZUEGE.find(([a, b]) => p >= a && p < b);
  if (!zug) return 0;
  const u = (p - zug[0]) / (zug[1] - zug[0]);
  return Math.round(Math.sin(u * Math.PI) * 4) / 4;
}

/**
 * Der Blasebalg (`squeeze` 0 offen … 1 zu): unten ein Brett auf zwei Klötzen, darüber die Falten aus Leder, oben das
 * zweite Brett mit Griff, vorn die Düse aus Kupfer; zusammengedrückt pustet vorn ein Wölkchen. Mitte zwischen den zwei
 * Feldern, Blick nach vorn in die Kammer, die Düse zeigt quer zur Wand
 */
export function balgParts(squeeze: number): Part[] {
  const lift = 0.42 - squeeze * 0.22;
  const out: Part[] = [
    bx(-0.15, 0, 0, 0.5, 0.2, 0.14, C.wood, C.woodTop, WOOD),
    bx(-0.15, 0, 0.14, 0.7, 1.4, 0.06, C.wood, C.woodTop, WOOD),
    bx(-0.15, 0, 0.2, 0.62, 1.2, lift * 0.5, C.leather, C.leatherTop),
    bx(-0.15, 0, 0.2 + lift * 0.5, 0.56, 1.06, lift * 0.5, C.leatherTop, C.leather),
    bx(-0.15, 0, 0.2 + lift, 0.7, 1.4, 0.06, C.wood, C.woodTop, WOOD),
    bx(-0.15, 0.62, 0.26 + lift, 0.12, 0.3, 0.12, C.wood, C.woodTop, WOOD), // Griff
    bx(-0.15, -0.82, 0.22 + lift * 0.4, 0.12, 0.3, 0.12, C.copper, C.copperTop, METALL), // die Düse
  ];
  if (squeeze >= 0.5) out.push(bx(-0.15, -1.08, 0.2 + lift * 0.4, 0.2, 0.2, 0.2, C.puff, C.puff));
  return out;
}
