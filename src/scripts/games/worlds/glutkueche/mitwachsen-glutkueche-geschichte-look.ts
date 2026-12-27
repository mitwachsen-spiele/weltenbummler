// Die Glutküche von innen – Bild und Ton der Geschichte (#255 X4d), gleich für 2D und 3D – rein, ohne DOM und Three.js.
// Alles als Körper (`RideBody`, wie die Geschichte des Gartens oben und der Eisgrotte), nur in der Zone der Figur:
// - Der Kessel in der Küchenhalle: ein großer, bauchiger Kessel aus Kupfer mit zwei Henkeln auf einem gekachelten Herd,
//   vorn hinter einem Gitter die Glut (Hub-Seite: „Glut nur hinter Ofenglas und unter dem Kessel“). Oben die Suppe: vor
//   der ersten Zutat eine helle Brühe, dann in der Mischfarbe der letzten Zutaten (Beeren himbeerrosa, Gewürz honig,
//   Keks karamell, Tee mint); ab und zu steigt eine Blase (nach der Uhr, langsam, nie im Takt eines Tons; bei
//   reduzierter Bewegung keine). Kommt etwas hinein, steigt ein kleiner Ring in der Farbe der Suppe auf (2 s); am Ende
//   der Geschichte ein großer bunter Ring aus Honig, Rosa, Lila, Himmelblau und Mint (4 s).
// - Der Plätzchen-Ofen in der Backstube: Steht Jonas auf der goldenen Trittplatte, glüht das Ofenglas Stufe für Stufe
//   heller; ist der Keks fertig, liegt er kurz leuchtend vor dem Glas, dann hat Jonas ihn in der Hand.
// - Die Hängelampen über der Tafel im Speisesaal: Ist die Suppe fertig, leuchten sie warm (für immer).
// - Die Durchreiche in der Ostwand der Halle: eine Klappe aus Holz mit Kupferband in einem Rahmen aus Kacheln. Läuft
//   Jonas hinein, schwingt sie in 1,2 s nach oben auf, dahinter scheint warmes Licht aus dem warmen Gang. Daneben
//   derselbe Wegweiser wie auf der Lichtung, mit dem Bett (#255 K3, hinter `WEGWEISER_LIVE`).
// - Album: Jede Keksform kommt in die Leiste unten (`glutkuecheFinds`, `View2D.finds`), flach wie ein Keks.
// Gold nur, wo es Aktion ist (Kochplatz und Trittplatte, beide im Aussehen), kein Rot. Töne nur als Antwort, leise,
// kurz, aus der Pentatonik (Liste „Alle Töne in der Glutküche“ in docs/games/glutkueche.md); kein „Pling, fertig“.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Glutküche: Zone 4 und die Geschichte (#255 X4d)“)

import type { Point, RegionId } from '../../../../data/games/mitwachsen';
import { GLUTKUECHE_RING } from '../../../../data/games/mitwachsen-geheimorte';
import type { Fine, Part } from '../../../../lib/games/front';
import { geheimBodies } from '../../mitwachsen-inside-geheim-look';
import { zoneOf } from '../../mitwachsen-inside-zonen';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { AlbumFind } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import { RAUSCHEN, type Scored } from '../../sfx';
import { GLUTKUECHE_PLACE } from './mitwachsen-glutkueche';
import { LAMPE, lampSpots } from './mitwachsen-glutkueche-dinge';
import {
  BACKEN,
  KEKS_FORMEN,
  RING,
  RINGLEIN,
  durchOf,
  durchOpen,
  geschichteOf,
  glutkuecheStory,
  progressOf,
  type KeksForm,
  type Zutat,
} from './mitwachsen-glutkueche-geschichte';
import { BACK } from './mitwachsen-glutkueche-teile';

/** Farben der Geschichte: Kupfer, Kacheln, Glut, Suppe, Ring, Lampen, Holz, Keks; kein Gold, kein Rot */
export const GESCHICHTE_COLORS = {
  copper: '#c47a3a',
  copperTop: '#d88e4e',
  copperDark: '#9a5a2a',
  copperGlint: '#f0b070',
  tile: '#f3dcc0',
  tileShade: '#e8c8a4',
  grate: '#4a3a32',
  ember: '#ffb04a',
  emberCore: '#ffe2a0',
  broth: '#f3d2a0',
  bubble: '#fff4e2',
  lampOn: '#ffe6a8',
  lampCore: '#fff8e0',
  wood: '#8a5a34',
  woodTop: '#a87444',
  passage: '#ffc890',
  passageCore: '#ffe8c8',
  cookie: '#e8a860',
  cookieTop: '#ffd8a0',
  cookieEdge: '#c88444',
} as const;
const C = GESCHICHTE_COLORS;
const GLOW: Fine = { halo: true, noShadow: true };
const METALL: Fine = { skin: 'metall' };
const WOOD: Fine = { skin: 'holz' };

/** Die Farbe jeder Zutat in der Suppe (himbeerrosa, honig, karamell, mint) */
export const SUPPE: Readonly<Record<Zutat, string>> = {
  beeren: '#e0608c',
  gewuerz: '#f0b050',
  keks: '#d89a5a',
  tee: '#7fd0b0',
};

/** Die Farben des großen bunten Rings am Ende, dieselben wie das Andenken draußen (eine Liste für beide, `GLUTKUECHE_RING`) */
export const RING_FARBEN = GLUTKUECHE_RING;

/** Ein Quader im Körper (Blick nach vorn): vorn, rechts, unten, tief, breit, hoch (nicht um die Mitte) */
const q = (
  f: number,
  r: number,
  z: number,
  d: number,
  w: number,
  h: number,
  color: string,
  top?: string,
  fine?: Fine,
) => [f, r, z, d, w, h, color, top ?? color, undefined, fine] as Part;

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;

/** Eine Farbe als RGB und zurück; die Mischung mehrerer Farben zu gleichen Teilen */
const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const hex = (v: readonly number[]) => `#${v.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}`;
export function mixed(colors: readonly string[]): string {
  if (!colors.length) return C.broth;
  const sum = colors.map(rgb).reduce((a, b) => a.map((x, i) => x + b[i]!));
  return hex(sum.map((x) => x / colors.length));
}

/**
 * Die Farbe der Suppe: vor der ersten Zutat helle Brühe; dann vor allem die Farbe der letzten Zutat (dreifach) mit einem
 * Hauch der vorletzten, so bleibt sie kräftig und wechselt mit jeder Zutat sichtbar (eine Mischung aller würde grau)
 */
export function soupColor(kessel: readonly Zutat[]): string {
  const [last, prev] = [kessel.at(-1), kessel.at(-2)];
  if (!last) return C.broth;
  return mixed([SUPPE[last], SUPPE[last], SUPPE[last], prev ? SUPPE[prev] : C.broth]);
}

/** Maße des Kessels (Felder, um seine Mitte): Herd und Topf, wie tief (vorn–hinten) und breit; Höhe der Suppe */
export const KESSEL_FORM = { hearthD: 2.9, hearthW: 3.9, hearthH: 0.3, potD: 2.6, potW: 3.4, soup: 1.27 } as const;

/** Eine runde Scheibe aus zwei gekreuzten Quadern (wie die Stufen des Kochtopfbergs): tief `d`, breit `w`, Ecken ab */
const disc = (d: number, w: number, z: number, h: number, color: string, top: string, cut = 0.3): Part[] => [
  q(-d / 2, -w / 2 + w * cut * 0.5, z, d, w * (1 - cut), h, color, top),
  q(-d / 2 + d * cut * 0.5, -w / 2, z, d * (1 - cut), w, h, color, top),
];

/**
 * Der Kessel auf seinem Herd, Blick nach vorn (zum Kochplatz): der gekachelte Herd, vorn das Gitter mit der Glut, darauf
 * der bauchige, runde Topf aus Kupfer (Scheiben übereinander, in der Mitte am breitesten, ein heller Streifen als
 * Glanz), oben ein dunkler Rand und die Suppe in `soup`, zwei Henkel; `bubble` (0 … 2) eine Blase an einer von drei
 * Stellen, sonst -1
 */
export function kesselParts(soup: string, bubble: number): Part[] {
  const K = KESSEL_FORM;
  const [hd, hw] = [K.hearthD / 2, K.hearthW / 2];
  const [D, W] = [K.potD, K.potW];
  const z0 = K.hearthH;
  const out: Part[] = [
    q(-hd, -hw, 0, K.hearthD, K.hearthW, K.hearthH, C.tileShade, C.tile),
    // vorn im Herd: das Gitter, dahinter die Glut (leuchtet weich)
    q(hd - 0.04, -1.2, 0.05, 0.04, 2.4, 0.2, C.ember, C.emberCore, GLOW),
    ...[-1, -0.5, 0, 0.5, 1].map((r) => q(hd - 0.02, r - 0.03, 0.04, 0.04, 0.06, 0.22, C.grate)),
    // der Topf: unten schmal, in der Mitte bauchig, oben wieder etwas schmaler
    ...disc(D * 0.72, W * 0.72, z0, 0.16, C.copperDark, C.copperDark, 0.4),
    ...disc(D * 0.9, W * 0.9, z0 + 0.16, 0.2, C.copper, C.copper, 0.36),
    ...disc(D, W, z0 + 0.36, 0.32, C.copper, C.copper, 0.32),
    ...disc(D * 1.02, W * 1.01, z0 + 0.5, 0.06, C.copperGlint, C.copperGlint, 0.32),
    ...disc(D * 0.94, W * 0.95, z0 + 0.68, 0.22, C.copper, C.copperTop, 0.34),
    // der Rand oben: Kupfer, innen dunkel, darin die Suppe
    ...disc(D * 0.9, W * 0.92, K.soup - 0.06, 0.06, C.copperTop, C.copperTop, 0.34),
    ...disc(D * 0.78, W * 0.82, K.soup - 0.02, 0.03, C.copperDark, C.copperDark, 0.36),
    ...disc(D * 0.72, W * 0.76, K.soup, 0.03, soup, soup, 0.36),
    // zwei Henkel an den Seiten
    q(-0.2, -W / 2 - 0.16, z0 + 0.6, 0.4, 0.14, 0.1, C.copperDark, C.copper),
    q(-0.2, W / 2 + 0.02, z0 + 0.6, 0.4, 0.14, 0.1, C.copperDark, C.copper),
  ];
  const SPOTS = [
    [0.3, -0.6],
    [-0.4, 0.5],
    [0.1, 0.9],
  ] as const;
  const b = SPOTS[bubble];
  if (b) out.push(q(b[0] - 0.09, b[1] - 0.09, K.soup + 0.03, 0.18, 0.18, 0.1, C.bubble, C.bubble));
  return out;
}

/** Eine Blase in der Suppe nach der Uhr: alle 2,3 s eine (eine von drei Stellen), 0,5 s zu sehen; dazwischen keine */
export function bubbleAt(now: number): number {
  const round = Math.floor(now / 2300);
  return now - round * 2300 < 500 ? round % 3 : -1;
}

/** So weit lehnt ein Ring nach hinten (vom Kochplatz weg), 45°: aus Jonas' Blick über der Schulter und von oben rund */
export const RING_TILT = Math.PI / 4;

/**
 * Ein Ring aus Wölkchen über dem Kessel (`p` 0 … 1, wie weit er gestiegen ist): `n` Wölkchen im Kreis in den Farben
 * `colors` der Reihe nach, im Halbmesser `r0` bis `r1`, von der Suppe bis `rise` darüber, oben kleiner. Er steht schräg
 * wie ein Rauchring, der zu Jonas schaut: um `RING_TILT` nach hinten gelehnt, die vordere Hälfte (zum Kochplatz, vorn im
 * Körper) unten. Review X4d: Flach lag er aus dem Blick über der Schulter fast auf der Kante und las sich als Band aus
 * bunten Kacheln; so ist er in 3D und in 2D von oben ein Ring
 */
export function ringParts(
  p: number,
  colors: readonly string[],
  n: number,
  r0: number,
  r1: number,
  rise: number,
): Part[] {
  const R = r0 + (r1 - r0) * p;
  const [lean, up] = [Math.cos(RING_TILT), Math.sin(RING_TILT)];
  const z = KESSEL_FORM.soup + 0.2 + R * up + rise * p; // die Mitte; der unterste Punkt bleibt über der Suppe
  const t = 0.17 * (1 - p * 0.35);
  return Array.from({ length: n }, (_, i): Part => {
    const a = (Math.PI * 2 * i) / n;
    const color = colors[i % colors.length]!;
    const [f, r] = [R * Math.sin(a), R * Math.cos(a)];
    // jedes zweite Wölkchen ein wenig dicker: ein weicher Ring, kein Band aus Kacheln
    const puff = (i % 2) * t * 0.3;
    return q(
      f * lean - t - puff,
      r - t - puff,
      z - f * up - t * 0.9 - puff,
      2 * (t + puff),
      2 * (t + puff),
      1.8 * (t + puff),
      color,
      color,
    );
  });
}

const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;
const body = (id: string, k: string, x: number, y: number, z: number, dir: RideBody['dir'], parts: Part[]) =>
  ({ id, key: k, x, y, z, dir, parts, landmark: true, fixed: true, foot: 0 }) satisfies RideBody;

/** Der Kessel und die Ringe über ihm, in der Küchenhalle */
function kesselBodies(world: World, state: State, at: RideAt): RideBody[] {
  const story = glutkuecheStory(world);
  if (!story.mitte || !story.kessel[0]) return [];
  const st = geschichteOf(state.packs);
  const soup = soupColor(st.kessel);
  const quiet = still(at);
  const bubble = quiet ? -1 : bubbleAt(at.now);
  const [x, y] = story.mitte;
  const z = world.cell(...story.kessel[0]).h;
  const face = BACK[story.zumKessel];
  const out: RideBody[] = [
    body('innen:kessel', `innen:kessel:${soup}:${bubble}`, x, y, z, face, kesselParts(soup, bubble)),
  ];
  const t = state.tick + at.frac;
  const small = st.zuletzt === undefined ? 1 : progressOf(st.zuletzt, t, RINGLEIN);
  if (small < 1) {
    const p = quiet ? 0.5 : Math.round(small * 10) / 10;
    out.push(
      body('innen:ringlein', `innen:ringlein:${soup}:${p}`, x, y, z, face, ringParts(p, [soup], 10, 0.45, 0.8, 0.9)),
    );
  }
  const big = st.fertig === undefined ? 1 : progressOf(st.fertig, t, RING);
  if (big < 1) {
    const p = quiet ? 0.5 : Math.round(big * 12) / 12;
    const parts = ringParts(p, RING_FARBEN, 30, 0.8, 1.4, 0.7);
    out.push({ ...body('innen:ring', `innen:ring:${p.toFixed(2)}`, x, y, z, face, parts), shine: true });
  }
  return out;
}

/**
 * Der Plätzchen-Ofen beim Backen (in der Backstube): Steht Jonas auf der Trittplatte, glüht das Ofenglas in vier Stufen
 * heller (`step` 1 … 4); ist der Keks fertig (gleich nach `BACKEN`, 1 s lang), liegt er leuchtend vor dem Glas
 */
export function backenParts(step: number, keks: boolean): Part[] {
  const out: Part[] = [];
  const w = 0.3 + step * 0.12;
  if (step > 0)
    out.push(q(0.43, -w, 0.72 - step * 0.04, 0.05, 2 * w, 0.26 + step * 0.06, C.emberCore, C.lampCore, GLOW));
  if (keks) {
    out.push(q(0.3, -0.18, 0.72, 0.05, 0.36, 0.36, C.cookie, C.cookieTop, GLOW));
    out.push(q(0.28, -0.12, 0.8, 0.03, 0.24, 0.2, C.cookieTop, C.cookieTop, GLOW));
  }
  return out;
}

function ofenBodies(world: World, state: State): RideBody[] {
  const story = glutkuecheStory(world);
  const me = key([state.player.x, state.player.y]);
  if (!story.trittMitte || !story.tritt.has(me) || state.still <= 0) return [];
  const step = Math.min(4, Math.ceil((state.still / BACKEN) * 4));
  const keks = state.still > BACKEN && state.still <= BACKEN + 10;
  const [x, y] = story.trittMitte;
  const z = world.cell(state.player.x, state.player.y).h;
  return [body('innen:backen', `innen:backen:${step}:${keks}`, x, y, z, story.zumOfen, backenParts(step, keks))];
}

/** Die Hängelampen über der Tafel, wenn die Suppe fertig ist: leuchtendes Glas und ein warmer Schein */
function lampenBodies(world: World, state: State): RideBody[] {
  if (geschichteOf(state.packs).fertig === undefined) return [];
  return lampSpots(world, (x, y) => world.cell(x, y).h).map(({ x, y, h }, i) => ({
    ...body(`innen:lampe:${i}`, 'innen:lampe', x - 0.5, y - 0.5, h + LAMPE.z, 'n', [
      q(-0.17, -0.17, -0.01, 0.34, 0.34, 0.22, C.lampOn, C.lampCore, GLOW),
      q(-0.09, -0.09, -0.06, 0.18, 0.18, 0.06, C.lampCore, C.lampCore, GLOW),
    ]),
    shine: true as const,
  }));
}

/**
 * Die Durchreiche (`p` 0 … 1: so weit aufgeschwungen): ein Rahmen aus Kacheln in der Wand (vorn bei 0,5, über 2 Felder),
 * darin die Klappe aus Holz mit Kupferband; sie schwingt nach hinten hinauf in den Durchgang (Jonas sieht dann ihre
 * Unterkante oben in der Öffnung). Dahinter warmes Licht aus dem warmen Gang
 */
export function durchreicheParts(p: number): Part[] {
  const out: Part[] = [
    q(0.42, -1.0, 0, 0.08, 0.12, 1.5, C.tileShade, C.tile),
    q(0.42, 0.88, 0, 0.08, 0.12, 1.5, C.tileShade, C.tile),
    q(0.42, -1.0, 1.4, 0.08, 2.0, 0.14, C.tileShade, C.tile),
  ];
  if (p > 0) {
    out.push(q(0.47, -0.86, 0, 0.03, 1.72, 1.38, C.passage, C.passage));
    out.push(q(0.45, -0.5, 0.2, 0.02, 1.0, 1.0, C.passageCore, C.passageCore, GLOW));
  }
  // die Klappe, oben angeschlagen: zu senkrecht (1,38 hoch), offen schwingt sie nach hinten in den Durchgang hinauf
  const a = (p * Math.PI) / 2;
  const [up, back] = [Math.max(0.06, 1.38 * Math.cos(a)), Math.max(0.06, Math.min(0.5, 1.38 * Math.sin(a)))];
  out.push(q(0.4, -0.86, 1.4 - up, back, 1.72, up, C.wood, C.woodTop, WOOD));
  if (p < 0.5) out.push(q(0.37, -0.86, 0.9, 0.04, 1.72, 0.08, C.copperDark, C.copper, METALL));
  return out;
}

/** Die Durchreiche und der Wegweiser daneben (neutral wie jede Geheimwand, `geheimBodies`) */
function durchBodies(world: World, state: State, at: RideAt): RideBody[] {
  const open = durchOpen(state.packs);
  return durchOf(world).flatMap((g) =>
    geheimBodies(world, g, open[g.id], state.tick, at, 'durchreiche', durchreicheParts),
  );
}

/** Alles der Geschichte im Bild, nur in der Zone der Figur (die anderen Zonen sind eigene Karten, nicht zu sehen) */
export function geschichteBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!world.insides?.has('glutkueche') || world.realm(state.player.x, state.player.y) !== 'glutkueche') return [];
  const me: Point = [state.player.x, state.player.y];
  const zone = zoneOf(world, 'glutkueche', GLUTKUECHE_PLACE, me);
  if (zone === 'kuechenhalle') return [...kesselBodies(world, state, at), ...durchBodies(world, state, at)];
  if (zone === 'backstube') return ofenBodies(world, state);
  if (zone === 'speisesaal') return lampenBodies(world, state);
  return [];
}

/* ---------- Album ---------- */

/**
 * Die Umrisse der Kekse (7 × 7, `#` ist Teig, die erste Zeile vorn): die acht Feuerwesen der Lava-Welt, eigene einfache
 * Formen (Hub-Seite: „Die Kekse brauchen eigene flache Umrisse“)
 */
export const KEKS_UMRISS: Readonly<Record<KeksForm, readonly string[]>> = {
  phoenix: ['...#...', '..###..', '#.###.#', '##.#.##', '.#####.', '...#...', '..#.#..'],
  feuersalamander: ['...##..', '#..##.#', '.#####.', '...##..', '.#####.', '#..##.#', '...#...'],
  lavawal: ['.......', '#......', '##.###.', '.######', '.######', '..####.', '.......'],
  glutseepferdchen: ['..##...', '.###...', '..##...', '..###..', '...##..', '..##...', '...#...'],
  flaemmchen: ['...#...', '...##..', '..###..', '.####..', '.#####.', '.#####.', '..###..'],
  glutqualle: ['..###..', '.#####.', '#######', '#.#.#.#', '#.#.#.#', '.#...#.', '.......'],
  glutraupe: ['.......', '.......', '#......', '##.##..', '#######', '.#.#.#.', '.......'],
  glutdino: ['....##.', '....###', '...##..', '#####..', '.####..', '.#..#..', '.......'],
};

/** Ein Keks flach: je Feld des Umrisses ein Quader (Rand dunkler), so groß wie eine gepresste Blume im Album */
export function keksParts(form: KeksForm): Part[] {
  const rows = KEKS_UMRISS[form];
  const s = 0.05;
  const filled = (r: number, c: number) => rows[r]?.[c] === '#';
  const out: Part[] = [];
  rows.forEach((row, r) =>
    [...row].forEach((ch, c) => {
      if (ch !== '#') return;
      const edge = !filled(r - 1, c) || !filled(r + 1, c) || !filled(r, c - 1) || !filled(r, c + 1);
      const color = edge ? C.cookieEdge : C.cookie;
      out.push(q((3 - r) * s - s / 2, (c - 3) * s - s / 2, 0, s, s, 0.03, color, edge ? C.cookie : C.cookieTop));
    }),
  );
  return out;
}

/** Die Kekse im Album (Leiste unten, `View2D.finds`), solange die Figur in der Glutküche ist: je Form einer */
export function glutkuecheFinds(state: Pick<State, 'packs'>, realm: RegionId): readonly AlbumFind[] | undefined {
  if (realm !== 'glutkueche') return undefined;
  const album = new Set(geschichteOf(state.packs).album);
  return KEKS_FORMEN.map((f) => ({ id: `glutkueche:keks-${f}`, parts: keksParts(f), scale: 1.4, found: album.has(f) }));
}

/* ---------- Töne ---------- */

/**
 * Die Töne der Geschichte, nur als Antwort, leise (höchstens 0,024), kurz (unter 1,5 s), C-Pentatonik, kein „Pling“:
 * - 'nehmen': Jonas nimmt eine Zutat, ein weiches „tock“ G4, dann C5
 * - 'keks': der Keks ist fertig, ein warmes Pusten aus dem Ofen (Rauschen um 0,5 kHz) und ein tiefes E4
 * - 'kessel': etwas kommt in den Kessel, „blubb-blubb“: drei tiefe Töne, jeder gleitet hinab (E4 bis C4, C4 bis G3, G4
 *   bis D4), in ungleichen Abständen
 * - 'blubb': mit leeren Händen am Kessel, ein einzelnes leises Blubb D4 hinab bis A3
 * - 'ring': der große bunte Ring, ein weiches Rauschen, dann C5 D5 E5 G5 A5 nacheinander, weich
 * - 'durchreiche': die Klappe schwingt auf, ein hölzernes G3, dann D3
 */
export const GESCHICHTE_TOENE = {
  nehmen: [
    [392.0, 0.08, 'sine', 0.014, 1, 0],
    [523.25, 0.1, 'sine', 0.011, 1, 0.08],
  ],
  keks: [
    [500, 0.45, RAUSCHEN, 0.01, 1, 0],
    [329.63, 0.3, 'sine', 0.014, 1, 0.2],
  ],
  // #255 X4e: jedes Blubb gleitet in einen Ton der Pentatonik (vorher 0,7: in Ais3, Fis3, Cis4 und Gis3); das dritte
  // kommt nach 0,5 s (vorher 0,47: die Abstände 0,19 und 0,28 lagen fast gleich)
  kessel: [
    [329.63, 0.12, 'sine', 0.02, 0.794, 0],
    [261.63, 0.14, 'sine', 0.016, 0.749, 0.19],
    [392.0, 0.1, 'sine', 0.012, 0.749, 0.5],
  ],
  blubb: [[293.66, 0.12, 'sine', 0.012, 0.749, 0]],
  ring: [
    [420, 1.0, RAUSCHEN, 0.012, 1, 0],
    [523.25, 0.3, 'sine', 0.024, 1, 0.3],
    [587.33, 0.3, 'sine', 0.022, 1, 0.48],
    [659.25, 0.3, 'sine', 0.02, 1, 0.66],
    [783.99, 0.35, 'sine', 0.018, 1, 0.84],
    [880.0, 0.4, 'sine', 0.016, 1, 1.02],
  ],
  durchreiche: [
    [196.0, 0.12, 'triangle', 0.012, 1, 0],
    [146.83, 0.18, 'sine', 0.012, 1, 0.15],
  ],
} satisfies Readonly<Record<string, readonly Scored[]>>;

/** Was der Geschichte gehört (Art im Ereignis `innenwesen`) */
export type GeschichteArt = keyof typeof GESCHICHTE_TOENE;

/** Ton zu einem Ereignis der Geschichte; ein anderes: undefined */
export function geschichteScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'innenwesen' || !(e.who in GESCHICHTE_TOENE)) return undefined;
  return GESCHICHTE_TOENE[e.who as GeschichteArt].map((t): Scored => [...t]);
}
