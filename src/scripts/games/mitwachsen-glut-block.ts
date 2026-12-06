// Block-Lava (#125, Aufgabe 1): Jede Lava im Spiel ist wieder ein Block mit 8 × 8 Bildpunkten wie der Boden und sieht
// überall gleich aus (Lava-Welt, Lava draußen in der Landschaft, vor dem Lavator). Seit #137 Aufgabe 3 in Feuerfarben
// (Entscheidung des Vaters vom 06.12.2026: „es ist eine Lava- und Feuerwelt“): außen Rot, dann Orangerot, im Herz eine
// helle, gelbweiße Glut; bis dahin „Schoko und Honig“ ohne Rot.
// Rein gerechnet, gleich für 2D (mitwachsen-glut-2d.ts) und 3D (mitwachsen-glut-3d.ts):
// - Bildwechsel: Jede Kachel hat vier Bilder (`GLUT_FRAMES`, ein heller Fleck rückt einen Block weiter, eine eckige Blase
//   wächst und ist weg). Jedes Feld gehört zu einem von `GLUT_SLOTS` Takten (`slotOf`), jeder Takt wechselt alle 1 bis
//   1,5 s zu einer eigenen Zeit (`frameOf`): nie alle zugleich. Bei reduzierter Bewegung steht das Bild.
// - Ringe: Die Farbe hängt vom Abstand zum Ufer ab, in klaren Stufen (`ringOf`): außen tiefes Orange, dann Honig, in der
//   Mitte ein Herz in Vanille (`GLUT_DAY`); seit #137 außen Rot, dann Orangerot, im Herz Gelbweiß. Nie Schwarz, und das
//   Herz bleibt das Hellste.
// - Atmen: Langsam wird nacheinander jeder Ring heller und wieder dunkler, vom Herz nach außen (`breathOf`), alle
//   `BREATH_MS`; weich an- und abschwellend in `BREATH_LEVELS` kleinen Stufen (nie ein Sprung, kein Blinken); bei
//   reduzierter Bewegung ruht es.
// - Glut-Nacht (vorher Herdplatten-Nacht): Zur Bettzeit und nachts mischt sich jeder Ring in `COOL_STEPS` Stufen zu
//   ruhigerer Glut (`GLUT_NIGHT`): Der Rand bleibt leuchtend Rot, das gelbweiße Herz wird Orange; so bleibt die Lava
//   nachts das Hellste und gut zu lesen. Wie stark, sagt die Welt der Lava (`View2D.cool`, `View3D.cool`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, „Block-Lava“)

import { hash } from '../../lib/games/rng';
import type { Cell } from './mitwachsen-cell';

/** Farben eines Rings: Grund, dunkler und heller Fleck (#rrggbb) */
export type GlutRing = { readonly base: string; readonly dark: string; readonly light: string };

/** So viele Ringe: 0 am Ufer (Rot), 1 Orangerot, 2 das Herz (Gelbweiß) */
export const GLUT_RINGS = 3;
/** Farben je Ring am Tag (#137 Aufgabe 3: Feuerfarben) */
export const GLUT_DAY: readonly GlutRing[] = [
  { base: '#ec4a20', dark: '#e0421c', light: '#fa6230' },
  { base: '#fa7a24', dark: '#f0661e', light: '#ff9638' },
  { base: '#ffe07a', dark: '#ffc650', light: '#fff6d0' },
];
/**
 * Farben je Ring ganz abgekühlt (Glut-Nacht): der Rand ein ruhigeres Rot, das Herz Orange; nie Schwarz. Der Rand bleibt
 * so hell, dass die Kruste davor auch unter dem Abendlicht klar dunkler ist (Browser-Test „Krustensaum …“)
 */
export const GLUT_NIGHT: readonly GlutRing[] = [
  { base: '#dc4820', dark: '#d4421e', light: '#e85a28' },
  { base: '#ea6424', dark: '#de561e', light: '#f47a30' },
  { base: '#f8a640', dark: '#f09234', light: '#fcbc58' },
];
/** So viele Stufen hat ein Atemzug bis zum hellsten Ton (feste Farben, Kacheln und Textur bleiben gemerkt) */
export const BREATH_LEVELS = 3;
/** So viel wird ein Ring auf der höchsten Stufe heller (Anteil zu `BREATH_TO`); je Stufe ein Drittel davon */
const BREATH_K = 0.3;
/**
 * Wohin ein Ring beim Atmen glüht, je Ring: Rot zu hellem Orangerot, Orangerot zu Gelb, das Herz zu Weiß (ein Rot, das
 * zu Weiß gemischt wird, sähe rosa aus)
 */
const BREATH_TO = ['#ff8a3c', '#ffc050', '#fffbe8'] as const;

/** Bilder der Kachel: `.` Grund, `d` dunkler Fleck, `e` heller Fleck (Zeile 0 hinten, Spalte 0 links) */
export const GLUT_FRAMES: readonly (readonly string[])[] = [
  ['........', '.e....d.', '........', '...dd...', '........', 'd.....e.', '...e....', '.d......'],
  ['........', '..e...d.', '........', '....d...', '.....d..', 'd......e', '........', '.d.e....'],
  ['......d.', '..e.....', '........', '....ee..', 'd...ee..', '........', '.d.....e', '........'],
  ['......d.', '...e....', '.d......', '........', 'd.......', '..d.....', '.......e', '.e......'],
];
/** So viele Takte für den Bildwechsel */
export const GLUT_SLOTS = 12;
/** Bildwechsel: der langsamste und der schnellste Takt in ms */
export const FRAME_MS = [1000, 1500] as const;

/** Takt des Felds (x, y): fest je Feld */
export const slotOf = (x: number, y: number) => hash(125, x, y) % GLUT_SLOTS;

/** Takt `slot`: Dauer eines Bilds, Versatz, erstes Bild */
const SLOT = Array.from({ length: GLUT_SLOTS }, (_, k) => {
  const period = FRAME_MS[0] + Math.round(((FRAME_MS[1] - FRAME_MS[0]) * k) / (GLUT_SLOTS - 1));
  return { period, offset: hash(126, k) % period, first: k % GLUT_FRAMES.length };
});

/** Bild des Takts `slot` zur Zeit `now` (ms); bei reduzierter Bewegung immer sein erstes */
export function frameOf(slot: number, now: number, reduced: boolean): number {
  const s = SLOT[slot % GLUT_SLOTS]!;
  if (reduced) return s.first;
  return (s.first + Math.floor((now + s.offset) / s.period)) % GLUT_FRAMES.length;
}

/** Ein Atemzug dauert so lange; darin schwillt jeder Ring `BREATH_ON` ms an und ab, der nächste `BREATH_STEP` ms später */
export const BREATH_MS = 12_000;
const BREATH_ON = 3600;
const BREATH_STEP = 1600;

/**
 * Wie hell ist der Ring `ring` zur Zeit `now` (0 … `BREATH_LEVELS`)? Ein Dreieck über `BREATH_ON`, in Stufen geteilt:
 * Stufe für Stufe hinauf und wieder hinab, jede gut 0,5 s. Erst das Herz, dann nach außen; reduziert: 0
 */
export function breathOf(ring: number, now: number, reduced: boolean): number {
  if (reduced) return 0;
  const t = (((now - (GLUT_RINGS - 1 - ring) * BREATH_STEP) % BREATH_MS) + BREATH_MS) % BREATH_MS;
  if (t >= BREATH_ON) return 0;
  return Math.round(BREATH_LEVELS * (1 - Math.abs((2 * t) / BREATH_ON - 1)));
}

/** So viele Stufen hat das Abkühlen (feste Farben, keine Rechnung je Feld und Bild) */
export const COOL_STEPS = 8;
/** Stufe des Abkühlens (0 … `COOL_STEPS`) zu `cool` (0 … 1) */
export const coolStep = (cool: number) => Math.round(Math.min(1, Math.max(0, cool)) * COOL_STEPS);

const rgbOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const mixRgb = (a: string, b: string, k: number) => {
  const [p, q] = [rgbOf(a), rgbOf(b)];
  return p.map((v, i) => Math.round(v + (q[i]! - v) * k)) as [number, number, number];
};
const hexOf = (c: readonly number[]) => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;

const palettes = new Map<number, GlutRing>();
/**
 * Farben des Rings `ring` beim Abkühlen `step` (0 … `COOL_STEPS`) und Atmen `breath` (0 … `BREATH_LEVELS`); einmal je
 * Art gerechnet (in 2D fragt jedes Lavafeld in jedem Bild)
 */
export function ringColors(ring: number, breath: number, step: number): GlutRing {
  const r = Math.min(GLUT_RINGS - 1, Math.max(0, Math.round(ring)));
  const s = Math.min(COOL_STEPS, Math.max(0, Math.round(step)));
  const l = Math.min(BREATH_LEVELS, Math.max(0, Math.round(breath)));
  const key = (r * (BREATH_LEVELS + 1) + l) * (COOL_STEPS + 1) + s;
  const known = palettes.get(key);
  if (known) return known;
  const [k, b] = [s / COOL_STEPS, (l / BREATH_LEVELS) * BREATH_K];
  const one = (part: keyof GlutRing) => {
    const cooled = hexOf(mixRgb(GLUT_DAY[r]![part], GLUT_NIGHT[r]![part], k));
    return b ? hexOf(mixRgb(cooled, BREATH_TO[r]!, b)) : cooled;
  };
  const pal = { base: one('base'), dark: one('dark'), light: one('light') };
  palettes.set(key, pal);
  return pal;
}

const tiles = new Map<string, Uint8ClampedArray>();
/**
 * Bildpunkte einer Kachel: Bild `frame`, Ring `ring`, Atmen `breath`, Abkühlen `step`; 8 × 8 RGBA, Zeile 0 hinten.
 * Einmal je Art gebaut
 */
export function glutPixels(frame: number, ring: number, breath: number, step: number): Uint8ClampedArray {
  const k = `${frame}|${ring}|${breath}|${step}`;
  const known = tiles.get(k);
  if (known) return known;
  const pal = ringColors(ring, breath, step);
  const grid = GLUT_FRAMES[frame % GLUT_FRAMES.length]!;
  const out = new Uint8ClampedArray(8 * 8 * 4);
  grid.forEach((row, j) => {
    for (let i = 0; i < 8; i++) {
      const ch = row[i];
      out.set([...rgbOf(ch === 'd' ? pal.dark : ch === 'e' ? pal.light : pal.base), 255], (j * 8 + i) * 4);
    }
  });
  tiles.set(k, out);
  return out;
}

/** Was `ringOf` von einer Welt braucht */
type Cells = { cell(x: number, y: number): Pick<Cell, 'ground'> };
const rings = new WeakMap<object, Map<number, number>>();
const at = (x: number, y: number) => (x & 0xffff) * 65536 + (y & 0xffff);

/**
 * Ring des Lavafelds (x, y): 0, wenn ein Nachbar (auch schräg) keine Lava ist, 1 im Abstand zwei, sonst 2 (Herz).
 * Gemerkt je Welt (die Lava ändert sich nie, eine neue Welt ist ein neues Objekt)
 */
export function ringOf(world: Cells, x: number, y: number): number {
  let known = rings.get(world);
  if (!known) rings.set(world, (known = new Map<number, number>()));
  const k = at(x, y);
  const hit = known.get(k);
  if (hit !== undefined) return hit;
  let ring = GLUT_RINGS - 1;
  for (let r = 1; r < GLUT_RINGS && ring === GLUT_RINGS - 1; r++)
    for (let dy = -r; dy <= r && ring === GLUT_RINGS - 1; dy++)
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (world.cell(x + dx, y + dy).ground !== 'lava') {
          ring = r - 1;
          break;
        }
      }
  known.set(k, ring);
  return ring;
}
