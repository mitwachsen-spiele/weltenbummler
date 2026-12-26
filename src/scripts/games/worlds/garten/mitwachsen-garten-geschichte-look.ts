// Garten oben von innen – Bild und Ton der Geschichte (#255 X1d), gleich für 2D und 3D – rein, ohne DOM und Three.js.
// Alles als Körper (`RideBody`, wie die Geschichte der Pyramide), nur wenn die Figur im Garten ist:
// - Lichtfänger im Saal: der hohe, klare Kristall mit lila Kern auf seinem Sockel. Läuft Jonas hinein, dreht er sich in
//   1 s ein Viertel (in 3D stufenlos, von oben in einem Schritt), auf seiner Vorderseite leuchtet eine warmweiße Fläche
//   auf, und ein schmaler Sonnenstrahl steigt von seiner Spitze hinauf zum Garten. Er bleibt gedreht.
// - Licht unter dem Schacht: in der Mitte des Gartens ein runder, hellgrüner Lichtfleck am Boden (flach, je Reihe ein
//   Körper; seit #255 X1e nie Weiß, damit nichts blendet), der mit jeder Blume im Album und jedem Strahl größer wird; ist
//   die Sonnenblume offen, ist er ganz groß, und Blütenblätter segeln langsam um die Figur unter dem Schacht herab, nie
//   höher als das Auge der Kamera und nie außerhalb des Lichtflecks (bei stillem Bild liegen sie im Moos).
// - Wegweiser am Korb-Aufzug: derselbe wie auf der Lichtung, mit dem Bett (#255 K3, hinter `WEGWEISER_LIVE`).
// - Album: Jede Blume einer Knospi kommt gepresst in die Leiste unten (`gartenFinds`, `View2D.finds`), noch nicht
//   gefunden als Umriss.
// Sonnengelb und Lichtfleck nie wie Aktionsgold (Hub-Seite), kein Rot. Töne nur als Antwort, leise, kurz, Pentatonik
// (Liste „Alle Töne im Garten“ in docs/games/garten-oben.md).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Garten oben: Zone 4 und die Geschichte (#255 X1d)“)

import type { Point, RegionId } from '../../../../data/games/mitwachsen';
import { DIRS, type Dir, type Part } from '../../../../lib/games/front';
import { flatRows, roundFlach } from '../../mitwachsen-inside-flach';
import { wayBackSign } from '../../mitwachsen-inside-geheim';
import { CLOCK } from '../../mitwachsen-inside-turn';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { AlbumFind } from '../../mitwachsen-view';
import { wayBackBody } from '../../mitwachsen-wegweiser-look';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { PLINTH } from './mitwachsen-garten-look';
import { GROW, TURN, gartenStory, geschichteOf, progressOf, shaftLight } from './mitwachsen-garten-geschichte';
import { GARTEN_WESEN_PLAN, gartenWesenOf, knospiBluete } from './mitwachsen-garten-wesen';

/** Farben: klarer Kristall, lila Kern, warmweißes Licht, Sonnenblatt (hell, nie wie das Gold der Aktionen) */
export const GESCHICHTE_COLORS = {
  clear: '#b9dcff',
  clearTop: '#eef8ff',
  core: '#cbacff',
  coreTop: '#e6d8ff',
  warm: '#fff6dc',
  warmTop: '#fffbef',
  // der Lichtfleck unter dem Schacht bleibt hellgrün, nie Weiß (Review X1e: sonst blendet der Boden um die Figur)
  pool: '#b4dc98',
  poolMid: '#bde2a2',
  poolCore: '#c6e6ac',
  petal: '#f8e27a',
  petalTop: '#fbeea6',
} as const;
const C = GESCHICHTE_COLORS;

/** Ein Quader im Modell um die Mitte: vorn, rechts, unten, Länge, Breite, Höhe */
const bx = (f: number, r: number, z: number, lf: number, wr: number, h: number, color: string, top?: string): Part => [
  f - lf / 2,
  r - wr / 2,
  z,
  lf,
  wr,
  h,
  color,
  top ?? color,
];

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;

/** Wie hoch der Sonnenstrahl eines gedrehten Lichtfängers über seine Spitze hinauf steigt (Felder) */
export const STRAHL = 5;

/**
 * Der Kristall eines Lichtfängers (auf dem Sockel): hoch und klar, um die Mitte ein lila Kern, vorn rechts ein kleiner
 * klarer, hinten links ein kleiner lila Kristall. Gedreht (`lit`): vorn eine warmweiße Fläche, oben der Sonnenstrahl
 */
export function lichtParts(lit: boolean): Part[] {
  const z = PLINTH;
  const out: Part[] = [
    bx(0, 0, z, 0.36, 0.36, 0.9, C.clear, C.clearTop),
    bx(0, 0, z + 0.37, 0.42, 0.42, 0.24, C.core, C.coreTop),
    bx(0, 0, z + 0.9, 0.2, 0.2, 0.18, C.clearTop, C.clearTop),
    bx(0.22, 0.24, z, 0.16, 0.16, 0.42, C.clear, C.clearTop),
    bx(-0.22, -0.24, z, 0.14, 0.14, 0.32, C.core, C.coreTop),
  ];
  if (lit)
    out.push(
      bx(0.2, 0, z + 0.62, 0.03, 0.24, 0.24, C.warm, C.warmTop),
      bx(0, 0, z + 1.08, 0.12, 0.12, STRAHL, C.warm, C.warmTop),
    );
  return out;
}

/** Der Lichtfänger im Bild: vor dem Drehen schaut er zur Treppe hinab, gedreht eine Vierteldrehung weiter */
function lichtBodies(world: World, state: State, at: RideAt): RideBody[] {
  const st = geschichteOf(state.packs, state.day);
  const sun = gartenWesenOf(world).find((b) => b.kind === 'sonnenblume');
  const base: Dir = sun?.dir ?? 's';
  const next = CLOCK[(CLOCK.indexOf(base) + 1) % 4]!;
  return gartenStory(world).licht.map(({ id, at: p }) => {
    const t = st.strahlen[id];
    const lit = t !== undefined;
    const q = still(at) ? (lit ? 1 : 0) : progressOf(t, state.tick + at.frac, TURN);
    const yaw = (d: Dir) => Math.atan2(DIRS[d][1], DIRS[d][0]); // stufenloser Kurs wie `RideBody.yaw`
    const turning = lit && q < 1;
    const [a, b] = [yaw(base), yaw(next)];
    const span = Math.atan2(Math.sin(b - a), Math.cos(b - a));
    return {
      id: `innen:${id}`,
      key: `innen:licht:${lit && q >= 1 ? 1 : 0}`,
      x: p[0],
      y: p[1],
      z: world.cell(p[0], p[1]).h,
      dir: q >= 0.5 ? next : base,
      ...(turning && { yaw: a + span * q }),
      parts: lichtParts(lit && q >= 1),
      landmark: true,
      foot: 0,
      ...(lit && q >= 1 && { shine: true as const, beacon: true as const }),
    };
  });
}

/** So groß ist der Lichtfleck unter dem Schacht (Halbmesser in Feldern): zu Beginn klein, ganz offen groß */
export const POOL = { min: 1.2, max: 4 } as const;

/**
 * Der Lichtfleck in der Mitte des Gartens: rund, drei Lagen, nach innen etwas heller, alle hellgrün wie besonntes Moos
 * (seit #255 X1e nicht mehr warmweiß: das Licht von oben macht ihn ohnehin hell, Weiß blendete); je Reihe ein Körper
 */
function poolBodies(world: World, light: number): RideBody[] {
  const mitte = gartenStory(world).mitte;
  if (!mitte) return [];
  const r = POOL.min + (POOL.max - POOL.min) * light;
  const [cx, cy] = [mitte[0] + 0.5, mitte[1] + 0.5];
  const h = world.cell(mitte[0], mitte[1]).h;
  // drei Lagen übereinander, jede etwas höher, damit nichts flimmert
  const rects = [
    ...roundFlach(cx, cy, r, 0.01, C.pool, C.pool),
    ...roundFlach(cx, cy, r * 0.66, 0.014, C.poolMid, C.poolMid),
    ...roundFlach(cx, cy, r * 0.33, 0.018, C.poolCore, C.poolCore),
  ];
  return flatRows('garten:licht', `garten:licht:${Math.round(light * 13)}`, rects, h);
}

/** So viele Blütenblätter segeln den Schacht hinunter, wenn die Sonnenblume offen ist */
export const PETALS = 9;
/**
 * Höhe über dem Boden, aus der sie kommen (Felder), wie schnell sie sinken (Felder je Sekunde) und wie weit von der
 * Mitte unter dem Schacht (Halbmesser innen und außen, dazu das Wiegen). Review X1e: Sie kamen aus 6 Feldern Höhe bis
 * 3,8 Felder weit und hingen über der Schulter als braune Latten im Himmel. Nun knapp unter dem Auge der Kamera
 * (`SHOULDER.up` 2,15) und nah um die Figur unter dem Schacht, klein und hell wie im Sonnenlicht (`shine`)
 */
export const PETAL_FALL = { from: 2, speed: 0.25, near: 0.7, far: 1.7, sway: 0.25 } as const;

/** Ein Blütenblatt der Sonnenblume: flach und spitz zulaufend (breit, dann schmaler), ringsum hellgelb */
const petalParts = (tilt: number): Part[] => [
  bx(-0.03, 0, 0, 0.14, 0.1, 0.03 + tilt * 0.02, C.petalTop, C.petalTop),
  bx(0.08, 0, 0.005, 0.08, 0.06, 0.025 + tilt * 0.02, C.petalTop, C.petalTop),
];

/**
 * Blütenblätter, die langsam den Schacht hinuntersegeln (nach der Uhr, nie nach dem Takt der Regeln), je Blatt eigener
 * Weg um die Mitte; bei stillem Bild liegen sie im Moos
 */
function petalBodies(world: World, at: RideAt): RideBody[] {
  const mitte = gartenStory(world).mitte;
  if (!mitte) return [];
  const h = world.cell(mitte[0], mitte[1]).h;
  const quiet = still(at);
  const { from, speed, near, far, sway: swing } = PETAL_FALL;
  const out: RideBody[] = [];
  for (let i = 0; i < PETALS; i++) {
    const ang = (i / PETALS) * Math.PI * 2 + 0.4;
    const rad = near + ((i % 3) / 2) * (far - near);
    const fall = quiet ? 0 : ((at.now / 1000) * speed + i * 0.73) % from;
    const z = quiet ? h + 0.02 : h + from - fall;
    const sway = quiet ? 0 : Math.sin(at.now / 900 + i) * swing;
    const dirs: Dir[] = ['n', 'e', 's', 'w'];
    out.push({
      id: `innen:garten:blatt${i}`,
      key: `innen:garten:blatt:${quiet ? 0 : i % 2}`,
      x: mitte[0] + Math.cos(ang) * rad + sway,
      y: mitte[1] + Math.sin(ang) * rad,
      z,
      dir: dirs[quiet ? i % 4 : Math.floor(at.now / 700 + i) % 4]!,
      parts: petalParts(i % 2),
      landmark: true,
      foot: 0,
      shine: true, // von der Sonne im Schacht beschienen: hell, auch von unten (Review X1e: sonst braune Latten)
      ...(!quiet && { aloft: true as const }),
    });
  }
  return out;
}

/** Der Wegweiser am Korb-Aufzug (#255 K3, hinter `WEGWEISER_LIVE`): derselbe wie auf der Lichtung, mit dem Bett */
function korbSign(world: World): RideBody[] {
  const korb = gartenStory(world).korb;
  if (!korb) return [];
  const sign = wayBackSign(world, { from: korb.from, into: korb.into });
  if (!sign) return [];
  const h = world.cell(Math.floor(sign.at[0]), Math.floor(sign.at[1])).h;
  return [wayBackBody('korb', sign.at, h, sign.to, sign.facing)];
}

const key = (p: Point) => `${p[0]},${p[1]}`;

/** Alles der Geschichte im Bild, nur wenn die Figur im Garten ist */
export function geschichteBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!world.insides?.has('garten') || world.realm(state.player.x, state.player.y) !== 'garten') return [];
  const st = geschichteOf(state.packs, state.day);
  const story = gartenStory(world);
  const out = [...lichtBodies(world, state, at), ...korbSign(world)];
  // Licht und Blütenblätter nur, wenn die Figur oben im Garten ist (der Garten ist eine eigene Karte)
  if (story.garten.has(key([state.player.x, state.player.y]))) {
    out.push(...poolBodies(world, shaftLight(world, st)));
    if (st.offen !== undefined) out.push(...petalBodies(world, at));
  }
  return out;
}

/* ---------- Album ---------- */

/** Eine gepresste Blume fürs Album: flach, vier Blätter in der Farbe der Knospi um eine helle Mitte, ein Stiel */
export function pressedParts(bloom: string): Part[] {
  return [
    [-0.02, 0.05, 0, 0.04, 0.22, 0.02, '#5f9a4c', '#7cc062'],
    [-0.16, -0.06, 0, 0.32, 0.12, 0.03, bloom, bloom],
    [-0.06, -0.16, 0, 0.12, 0.32, 0.03, bloom, bloom],
    [-0.12, -0.12, 0.01, 0.24, 0.24, 0.025, bloom, bloom],
    [-0.04, -0.04, 0.03, 0.08, 0.08, 0.01, C.warm, C.warm],
  ];
}

/**
 * Die Blumen der Knospis im Album (Leiste unten, `View2D.finds`), solange die Figur im Garten steht: je Knospi eine,
 * in ihrer Farbe; gefunden, sobald sie einmal aufgegangen ist. Gespeichert wird die Blume schon beim Gießen (so geht
 * mit Raus nichts verloren), zu sehen ist sie erst, wenn der Spross fertig gewachsen ist und die Knospi aufging
 */
export function gartenFinds(
  state: Pick<State, 'packs' | 'tick' | 'day'>,
  realm: RegionId,
): readonly AlbumFind[] | undefined {
  if (realm !== 'garten') return undefined;
  const st = geschichteOf(state.packs, state.day);
  const album = new Set(st.album);
  const open = (id: string) => {
    const t = st.gegossen[id];
    return t === undefined || progressOf(t, state.tick, GROW) >= 1;
  };
  return GARTEN_WESEN_PLAN.filter((w) => w.kind === 'knospi').map(({ id }) => ({
    id: `garten:${id}`,
    parts: pressedParts(knospiBluete(id)),
    scale: 1.4,
    found: album.has(id) && open(id),
  }));
}

/* ---------- Töne ---------- */

/**
 * Die Töne der Geschichte, nur als Antwort, leise (höchstens 0,03), kurz (unter 1 s), C-Pentatonik:
 * - 'bluete': eine Knospi geht auf, nach ihrem Gähnen zwei helle Töne E5 G5 (Sinus)
 * - 'lichtfaenger': er dreht sich, ein gläserner Klang C6, dann G6 (Dreieck, dann Sinus)
 * - 'lichtglanz': ein gedrehter glänzt nur, G6 sehr leise
 * - 'sonnenblume-auf': die Sonnenblume geht auf, C5 E5 G5 C6 nacheinander, weich
 */
export const GESCHICHTE_TOENE: Readonly<Record<string, readonly Scored[]>> = {
  bluete: [
    [659.25, 0.22, 'sine', 0.024, 1, 0.55],
    [783.99, 0.3, 'sine', 0.02, 1, 0.72],
  ],
  lichtfaenger: [
    [1046.5, 0.3, 'triangle', 0.018, 1, 0],
    [1567.98, 0.36, 'sine', 0.012, 1, 0.14],
  ],
  lichtglanz: [[1567.98, 0.2, 'sine', 0.01, 1, 0]],
  'sonnenblume-auf': [
    [523.25, 0.3, 'sine', 0.026, 1, 0],
    [659.25, 0.3, 'sine', 0.024, 1, 0.18],
    [783.99, 0.3, 'sine', 0.022, 1, 0.36],
    [1046.5, 0.4, 'sine', 0.02, 1, 0.54],
  ],
};

/** Ton zu einem Ereignis der Geschichte; ein anderes: undefined */
export function geschichteScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'innenwesen' || !(e.who in GESCHICHTE_TOENE)) return undefined;
  return [...GESCHICHTE_TOENE[e.who]!];
}
