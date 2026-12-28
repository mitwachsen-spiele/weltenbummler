// Aussehen des Pilzwalls am Rand des Pilzwalds (#298 PZ2 „Rand Pilzwall“, Konzept Teil B „Rand“: „Riesenpilze, Stiel an
// Stiel, die Hüte überlappen wie ein Dach. Davor eine niedrige Moosbank. Man sieht sofort: Hier geht es nicht weiter. Kein
// Nebel als Rand, keine Mauer.“), gleich für 2D und 3D. Je Feld ein Riesenpilz: ein heller Stiel (je Feld etwas versetzt)
// und ein Hut aus gestuften Lagen (Konzept, Teil I „Leistung“: „jeder Hut nur drei gestufte Lagen“; tief im Pilzwall zwei,
// dort sieht die Kamera nur die Oberseiten), die unterste so breit wie das Feld: Nebeneinander, je Feld anders hoch
// (`wallHeight`, mitwachsen-pilzwall.ts), liegen die Hüte wie Dachziegel übereinander. Hutfarbe nach Gegend (`hutOf`):
// Rot, Blau, Orange, die Kuppe oben heller, beim roten Hut cremeweiß wie ein großer Tupfen. An jeder Seite zu einem
// Feld, auf dem man steht, die niedrige Moosbank in dunklem Lila (`PILZE_COLORS.bank`): Sie trägt den Kontrast 3 : 1 zu
// Moos und Erdpfad (die bunten Hüte und hellen Stiele hätten ihn gegen das helle Moos nicht überall); an Seiten nach Osten
// und Westen treten Stiel und Hut darum von ihr zurück, damit kein Hut sie im Bild verdeckt (`clearSides`). Was vor einem Feld
// liegt, auf dem man steht (bis `PILZE.wall.front` Reihen in seiner Spalte nach Norden), ist über der Moosbank
// durchscheinend wie Laub (`see`): Steht die Figur hinter einem Pilz, scheint sie durch (2D `View2D.crowns`, 3D der
// Durchblick des Shaders), wie Sandberge und Riff; die Moosbank bleibt fest, so bleibt die Linie des Rands geschlossen.
// Gelände wie Sandberge und Riff: ohne helle Oberkante und in 3D ohne Schattenwurf (`plain`, Bildrate). Alles bleibt im
// eigenen Feld; nichts ist golden. Rein (ohne DOM und Three.js), Teil des Welt-Pakets des Pilzwalds.
// Muster: das Riff der Wasserwelt (worlds/wasser/mitwachsen-wasser-riff-look.ts, #235 W2).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald (PZ2: Rand Pilzwall)“)

import type { Fine } from '../../../../lib/games/front';
import { hash } from '../../../../lib/games/rng';
import { PILZE, PILZE_COLORS as C } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import type { Cell } from '../../mitwachsen-cell';
import type { Box, DrawDeco } from '../../mitwachsen-view';
import { SIDES, sideStrip } from '../../mitwachsen-wall';
import { frontOf, hutOf, isPilzwall, standsIn, wallHeight, type WallWorld } from './mitwachsen-pilzwall';

/** Gelände wie Sandberge und Riff: ohne helle Oberkante, in 3D ohne Schattenwurf */
const PILZ: Fine = { plain: true };
/** Vor der Figur durchscheinend (`see`): auch dort ohne Schattenwurf (Laub-artig gezeichnet, `noShadow`) */
const PILZ_VORN: Fine = { plain: true, noShadow: true };

/** Maße eines Riesenpilzes je Feld (Anteile eines Felds und Blöcke) */
export const PILZ_MASS = {
  /**
   * Lagen des Huts von unten nach oben: so weit treten sie von der Kante zurück und welchen Anteil seiner Höhe
   * (`PILZE.wall.cap`) sie tragen; am Rand drei, tief im Pilzwall zwei. Die unterste füllt das Feld (die Hüte stoßen
   * aneinander wie ein Dach)
   */
  edge: [
    [0, 0.4],
    [0.12, 0.32],
    [0.27, 0.28],
  ],
  deep: [
    [0, 0.6],
    [0.2, 0.4],
  ],
  /** so weit liegen Stiel und obere Lagen je Feld höchstens versetzt (sie bleiben im Feld) */
  shift: 0.06,
  /** so viel breiter oder schmaler sind Stiel und obere Lagen je Feld höchstens: kein Pilz wie der andere */
  vary: 0.06,
} as const;

/** Offene Seiten (Norden, Osten, Süden, Westen): dort ein Feld des Pilzwalds, auf dem man steht */
export const openSides = (world: WallWorld, x: number, y: number) =>
  SIDES.map(([dx, dy]) => standsIn(world, x + dx, y + dy));

/**
 * So viele Reihen nach Norden reicht ein Riesenpilz im Bild höchstens (die Kamera schaut aus Süden; der höchste Hut steigt
 * je Reihe so steil wie die Sichtlinie in 2D, `slope`)
 */
export const REACH = Math.ceil((PILZE.wall.north + PILZE.wall.bump) / PILZE.wall.slope);

/**
 * Seiten [Osten, Westen], von denen Stiel und Hut des Riesenpilzes bei (x, y) um die Tiefe der Moosbank zurücktreten: wo
 * er selbst oder ein Riesenpilz bis `REACH` Reihen nördlich in derselben Spalte (ohne Lücke) dort eine Moosbank hat. Die
 * Hüte liegen im Bild über den Feldern nördlich von ihnen; so deckt kein Hut die dunkle Moosbank an einer Seite nach Osten
 * oder Westen, und die Linie des Rands bleibt dort geschlossen (Kontrast 3 : 1)
 */
export function clearSides(world: WallWorld, x: number, y: number): [east: boolean, west: boolean] {
  let [east, west] = [false, false];
  for (let k = 0; k <= REACH; k++) {
    if (k && (!isPilzwall(world.cell(x, y - k)) || world.realm(x, y - k) !== 'pilze')) break;
    east ||= standsIn(world, x + 1, y - k);
    west ||= standsIn(world, x - 1, y - k);
  }
  return [east, west];
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Quader eines Riesenpilzes des Pilzwalls bei (x, y) mit den offenen Seiten `open` (`openSides`); liegt er vor einem
 * Feld, auf dem man steht (`front`), sind Stiel und Hut durchscheinend (`see`), die Moosbank bleibt fest: an jeder
 * offenen Seite die niedrige Moosbank, ein heller Stiel, darauf der Hut aus gestuften Lagen (am Rand drei, tief im
 * Pilzwall zwei; `PILZ_MASS`) bis zur Höhe aus `note`, oben die Kuppe. Von den Seiten `clear` [Osten, Westen]
 * (`clearSides`) treten Stiel und Hut um die Tiefe der Moosbank zurück. Alles im eigenen Feld
 */
export function wallBoxes(
  c: Cell,
  x: number,
  y: number,
  open: readonly boolean[],
  front: boolean,
  clear: readonly [east: boolean, west: boolean] = [!!open[1], !!open[3]],
): Box[] {
  const see: Box[8] = front ? 'see' : undefined;
  const fine = front ? PILZ_VORN : PILZ;
  const { bank, bankDepth, cap, stalk } = PILZE.wall;
  const H = Math.max(wallHeight(c), cap + 1);
  const hut = C.hut[hutOf(c)];
  const n = hash(298, x, y, 1);
  const ox = (((n >>> 3) % 3) - 1) * PILZ_MASS.shift;
  const oy = (((n >>> 5) % 3) - 1) * PILZ_MASS.shift;
  const wide = (k: number) => (((n >>> (7 + 2 * k)) % 3) - 1) * PILZ_MASS.vary; // je Teil etwas breiter oder schmaler
  const out: Box[] = [];
  // die niedrige Moosbank an jeder Seite zu einem Feld, auf dem man steht: fest, auch vor der Figur
  open.forEach((o, i) => {
    if (!o) return;
    const [bx, by, bz, w, d, h] = sideStrip(x, y, i, bankDepth, 0, 1, c.h, bank);
    out.push([bx, by, bz, w, d, h, C.bank[0], C.bank[1], undefined, PILZ]);
  });
  // Stiel und Hut bleiben quer zwischen x0 und x0 + W: an einer Seite aus `clear` frei für die Moosbank
  const x0 = x + (clear[1] ? bankDepth : 0);
  const W = 1 - (clear[0] ? bankDepth : 0) - (clear[1] ? bankDepth : 0);
  /** quer: Anfang eines Teils der Breite `w`, um `d` versetzt, immer zwischen x0 und x0 + W */
  const across = (w: number, d: number) => x0 + clamp((W - w) / 2 + d, 0, W - w);
  // der Stiel bis unter den Hut
  const base = c.h + H - cap;
  const sw = stalk + wide(0);
  const s0 = (1 - sw) / 2;
  const sx = Math.min(sw, W);
  out.push([across(sx, ox), y + s0 + oy, c.h, sx, sw, base - c.h, C.stalk[0], C.stalk[1], see, fine]);
  // der Hut: gestufte Lagen, die unterste so breit wie das Feld (ohne den Streifen der Moosbank), oben die Kuppe
  const tiers = open.some(Boolean) ? PILZ_MASS.edge : PILZ_MASS.deep;
  let at = base;
  tiers.forEach(([step, share], k) => {
    const h = cap * share;
    const [side, top] = k === tiers.length - 1 ? hut.kuppe : hut.cap;
    const [dx, dy] = k ? [ox, oy] : [0, 0];
    const st = k ? step - wide(k) / 2 : 0; // die unterste füllt das Feld, die oberen je Pilz etwas anders breit
    const w = W * (1 - 2 * st);
    out.push([across(w, dx * W), y + st + dy, at, w, 1 - 2 * st, h, side, top, see, fine]);
    at += h;
  });
  return out;
}

/** Der Pilzwall für die Ansichten (Haken `drawDeco`): fragt die Welt nach den offenen Seiten und ob er vor der Figur liegt */
export const pilzwallDeco: DrawDeco = (world, c, x, y) =>
  c.deco === 'pilzwall'
    ? wallBoxes(c, x, y, openSides(world, x, y), frontOf(world, x, y) !== undefined, clearSides(world, x, y))
    : null;
