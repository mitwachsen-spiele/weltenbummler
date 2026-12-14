// Portal-Plattformen in der 2D-Ansicht (Ersatz ohne WebGL): je Feld die Voxel, die darauf liegen, als kleine Quader.
// Dieselben Zustände wie in 3D (schlafend, bereit mit Gold-Rahmen, nach der Ankunft goldene Pfeile), ohne Bewegung.
// Von jeder Säule nur der oberste Voxel, darunter sieht man von schräg oben ohnehin nichts. Dazu die Torplatten vor den
// großen Toren (mitwachsen-plate.ts) mit dem Bild ihrer Welt von der Portal-Plattform als eingelegtem Zeichen. Abgebaut
// (#187 E2, mitwachsen-abbau.ts) zieht sich eine Plattform zur Mitte zusammen (bei reduzierter Bewegung blendet sie aus), an ihrer
// Stelle wachsen Blumen in den Farben ihrer Welt (`meadowVoxels`); danach ist dort nur Wiese.

import { box, type Projection } from '../../lib/games/front';
import {
  GOLD,
  LOOKS,
  PALETTE,
  PORTALS,
  SUB,
  platformLook,
  voxelSpan,
  type PlatformVoxel,
  type PortalId,
} from '../../data/games/mitwachsen-portals';
import { meadowVoxels } from '../../data/games/mitwachsen-abbau';
import { awakeLook, meadowSeed, razeKey } from './mitwachsen-abbau';
import type { RazeFrame } from './mitwachsen-abbau-look';
import { PLATFORM_HALF, type PlatformSpot } from './mitwachsen-portal';
import type { State } from './mitwachsen-state';
import { mix, type World } from './mitwachsen-world';
import { THEME_COLORS, type GateId } from '../../data/games/mitwachsen';
import {
  PLATE_HALF,
  PLATE_STONE,
  PLATE_VOX,
  plateMid,
  plateSink,
  plateVoxel,
  type PlateFx,
  type PlateLook,
} from './mitwachsen-plate';

/**
 * Ein Feld (x, y) einer Plattform auf Höhe h zeichnen; `razing`: Plattformen, die gerade abgebaut werden (#187 E2). Eine
 * abgebaute zeigt nur noch ihre Blumen
 */
export function drawPlatform(
  ctx: CanvasRenderingContext2D,
  P: Projection,
  world: World,
  state: State,
  x: number,
  y: number,
  h: number,
  { id, side }: PlatformSpot,
  razing: ReadonlyMap<string, RazeFrame> = new Map(),
) {
  const pair = world.portals.get(id);
  if (!pair) return;
  const centre = side === 'gate' ? pair.gate : pair.home;
  const [cx, cy] = centre;
  const fx = (x - cx + PLATFORM_HALF) * SUB,
    fz = (y - cy + PLATFORM_HALF) * SUB;
  const key = razeKey(id, side);
  const f = razing.get(key);
  if (state.razed.includes(key)) {
    // abgebaut: Blumen wachsen (in der Szene nach und nach), darüber schwindet die Plattform bzw. blendet aus
    const g = f ? f.g : 1;
    if (g > 0) voxelColumns(ctx, P, meadowVoxels(PORTALS[id].theme, meadowSeed(centre)), x, y, h, fx, fz, g, true);
    if (!f || f.k >= 1) return;
  }
  const all = platformLook(PORTALS[id].theme, side, lookOf(state, id, centre, razing));
  if (!f) return voxelColumns(ctx, P, all, x, y, h, fx, fz, 1);
  // im Abbau zieht sie sich zur Mitte zusammen (von oben sähe man Einsinken nicht): ganz vom Mittelfeld aus gezeichnet
  if (!f.fade) return x === cx && y === cy ? shrunk(ctx, P, all, centre, h, 1 - f.k) : undefined;
  ctx.save();
  ctx.globalAlpha *= 1 - f.k; // reduzierte Bewegung: ausblenden statt schrumpfen
  voxelColumns(ctx, P, all, x, y, h, fx, fz, 1);
  ctx.restore();
}

/**
 * Wie eine Plattform aussieht: schlafend (matt), bereit (Gold-Rahmen) oder nach der Ankunft (goldene Pfeile). Wach nur,
 * wenn ihr Portal wach ist und noch ganz steht (`awakeLook`, #187 E2): Ist ihr Gegenstück abgebaut, schläft sie
 */
export function lookOf(
  state: Pick<State, 'portals' | 'razed' | 'arrived'>,
  id: PortalId,
  [cx, cy]: readonly [number, number],
  razing: ReadonlyMap<string, RazeFrame> = new Map(),
): 'asleep' | 'arrived' | 'ready' {
  if (!awakeLook(state.portals, state.razed, id, razing)) return 'asleep';
  return state.arrived && state.arrived[0] === cx && state.arrived[1] === cy ? 'arrived' : 'ready';
}

/** Die ganze Plattform um ihre Mitte auf `s` (0 … 1) verkleinert, je Säule ein Quader bis zum obersten Voxel */
function shrunk(
  ctx: CanvasRenderingContext2D,
  P: Projection,
  all: readonly (PlatformVoxel & { gold?: true })[],
  [cx, cy]: readonly [number, number],
  h: number,
  s: number,
) {
  const taken = new Set(all.map((v) => `${v.x},${v.z},${v.layer}`));
  const size = s / SUB;
  const tops = all
    .filter((v) => !taken.has(`${v.x},${v.z},${v.layer + 1}`))
    .sort((a, b) => a.z - b.z || a.layer - b.layer); // von hinten nach vorn, von unten nach oben
  for (const v of tops) {
    const [ox, oz] = [((v.x + 0.5) / SUB - 1.5) * s, ((v.z + 0.5) / SUB - 1.5) * s]; // Mitte des Voxels zur Mitte
    const side = v.gold ? GOLD.side : v.color;
    box(ctx, P, cx + 0.5 + ox - size / 2, cy + 0.5 + oz - size / 2, h, size, size, voxelSpan(v)[1] * s, side, v.color);
  }
}

/**
 * Die Voxel eines Felds (ab Spalte `fx`, Zeile `fz` im Raster der Plattform) als Säulen, je Säule ein Quader bis zum
 * obersten Voxel; `tall`: so hoch wie sonst (0 … 1, beim Abbau wachsen die Blumen); `each`: jeder
 * Voxel für sich (Blumen: grüner Stängel unter der Blüte)
 */
function voxelColumns(
  ctx: CanvasRenderingContext2D,
  P: Projection,
  all: readonly (PlatformVoxel & { gold?: true })[],
  x: number,
  y: number,
  h: number,
  fx: number,
  fz: number,
  tall: number,
  each = false,
) {
  const s = 1 / SUB;
  const taken = new Set(all.map((v) => `${v.x},${v.z},${v.layer}`));
  const mine = all
    .filter((v) => v.x >= fx && v.x < fx + SUB && v.z >= fz && v.z < fz + SUB)
    .filter((v) => each || !taken.has(`${v.x},${v.z},${v.layer + 1}`))
    .sort((a, b) => a.z - b.z || a.layer - b.layer); // von hinten nach vorn, von unten nach oben
  for (const v of mine) {
    const [y0, y1] = voxelSpan(v).map((t) => t * tall) as [number, number];
    if (y1 <= 0.005) continue;
    const side = v.gold ? GOLD.side : v.color;
    const [bx, by] = [x + (v.x - fx) * s, y + (v.z - fz) * s];
    if (each) box(ctx, P, bx, by, h + y0, s, s, y1 - y0, side, v.color);
    else box(ctx, P, bx, by, h, s, s, y1, side, v.color); // die ganze Säule als ein Quader
  }
}

/**
 * Bild der Welt `id` von ihrer Portal-Plattform (`LOOKS`, 8 × 8) als Zeichen ihrer Torplatte in 2D (`mark`, Zeilen quer
 * zur Platte): aufrecht, auch bei Toren im Osten und Westen, wo die Platte entlang y liegt (`along` falsch: gedreht);
 * ohne Rot (Rot der Plattformen wird warmes Orange, nie Rot auf dem Weg zum Tor); quer zeigt sie nur 6 Voxel (den Rest
 * deckt der Rand), also die 6 Reihen mit dem meisten Bild, bei Gleichstand die mittleren
 */
export function plateSign(id: GateId, along: boolean): string[] {
  const pic = LOOKS[id].picture.map((r) => r.replace(/[1BH]/g, '2'));
  const rows = along ? pic : [...pic[0]!].map((_, c) => pic.map((r) => r[c]).join(''));
  const ink = (w: number) =>
    rows
      .slice(w, w + 6)
      .join('')
      .split('')
      .filter((ch) => ch !== pic[0]![0]).length;
  const w = [1, 0, 2].reduce((a, b) => (ink(b) > ink(a) ? b : a));
  return ['', ...rows.slice(w, w + 6), ''];
}

/**
 * Ein Feld (x, y) der Torplatte vor dem Tor `id` auf Höhe h: Teil eines flachen, ovalen Steins aus Voxeln (einer dick),
 * Rand in der Farbe der Welt, eingelegt das Bild der Welt von ihrer Portal-Plattform (`plateSign`, keine eigene Grafik);
 * `look`: Schmuck aus dem Welt-Paket statt dessen (Eis: Scholle mit Schneeflocke). Steht die Figur
 * darauf (`fx`), ist er eingesunken (`plateSink`) und der Rand leuchtet heller; `gold` (0 … 1): so golden ist der
 * Rand, solange der Pinguin zu diesem Tor führt (pulsierend, `plateGold`).
 */
export function drawPlate(
  ctx: CanvasRenderingContext2D,
  P: Projection,
  world: World,
  id: GateId,
  x: number,
  y: number,
  h: number,
  fx: PlateFx | null,
  now: number,
  reduced: boolean,
  look?: PlateLook,
  gold = 0,
) {
  const g = world.gates.get(id)!; // die Platte liegt vor ihrem Tor
  const [mx, my] = plateMid(g);
  const along = g.out[1] !== 0; // Tor im Norden oder Süden: Die Platte liegt entlang x, sonst entlang y
  const i = ((along ? x - mx : y - my) + PLATE_HALF) * PLATE_VOX; // erstes Voxel dieses Felds entlang der Platte
  const z = h - plateSink(fx, id, now, reduced);
  const rim = mix(mix(THEME_COLORS[id].portal, GOLD.top, gold), '#ffffff', fx?.id === id && fx.on ? 0.5 : 0);
  const [side, top] = look?.face ?? PLATE_STONE;
  const s = 1 / PLATE_VOX;
  const mark = look?.mark ?? plateSign(id, along);
  // von hinten nach vorn, je Voxel ein Quader
  for (let b = 0; b < PLATE_VOX; b++)
    for (let a = 0; a < PLATE_VOX; a++) {
      const k = plateVoxel(i + (along ? a : b), along ? b : a, mark);
      if (k) box(ctx, P, x + a * s, y + b * s, z, s, s, s, side, k === 'rim' ? rim : (PALETTE[k] ?? top));
    }
}
