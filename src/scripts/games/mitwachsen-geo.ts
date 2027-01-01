// Bausteine der 3D-Ansicht: Textur-Atlas aus den 8 × 8-Rastern der Seite und ein Baukasten, der Quader und Flächen
// zu einer Geometrie zusammenfügt. Gehört zur 3D-Ansicht und wird nur mit ihr nachgeladen (Three.js).

import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Matrix4,
  NearestFilter,
  SRGBColorSpace,
  Vector3,
} from 'three';
import type { Fine, HaloAt } from '../../lib/games/front';
import { hash } from '../../lib/games/rng';
import { edgeAlpha, edgeVisible, haloCompact, vertexShade, type Corners } from '../../lib/games/shade';
import { SKINS, SKIN_PERIOD } from '../../lib/games/skins';
import {
  DIRT,
  GRASS_SIDE,
  GRASS_TOP,
  LEAVES,
  LOG_SIDE,
  LOG_TOP,
  PAL_GRASS,
  PAL_LOG,
  PAL_PATH,
  PAL_SAND,
  PAL_SHELF,
  PAL_STONE,
  PLANKS,
  STONE,
  type Grid,
  type Palette,
} from '../../lib/voxel/textures';
import { RAINBOW_SOFT } from '../../data/games/mitwachsen-wolken';

// ---------- Textur-Kacheln ----------

export type Tile =
  | 'grassTop'
  | 'grassSide'
  | 'dirt'
  | 'stone'
  | 'sand'
  | 'path'
  | 'leaves'
  | 'log'
  | 'logTop'
  | 'planks'
  | 'white'
  | 'lava'
  | 'ice'
  | 'cave'
  | 'water'
  // Welten hinter den Toren
  | 'snowTop'
  | 'snowSide'
  | 'basalt'
  | 'cloud'
  | 'mossTop'
  | 'mossSide'
  | 'sandstone'
  | 'rainbow' // Regenbogenbrücke der Wolkenwelt: sechs Pastellbänder längs (`RAINBOW_SOFT`)
  | 'fur'; // feine helle Körnung für Tiere und Figur (die Farbe kommt aus dem Modell)
const TILES: Tile[] = [
  'grassTop',
  'grassSide',
  'dirt',
  'stone',
  'sand',
  'path',
  'leaves',
  'log',
  'logTop',
  'planks',
  'white',
  'lava',
  'ice',
  'cave',
  'water',
  'snowTop',
  'snowSide',
  'basalt',
  'cloud',
  'mossTop',
  'mossSide',
  'sandstone',
  'fur',
  'rainbow', // als 24. Kachel: Der Atlas bleibt sechs Reihen hoch, die UV aller anderen Kacheln bleiben gleich
];
const TPX = 16; // Pixel je Kachel: 8 × 8-Raster mit feiner Körnung in 2 × 2 Unterpixeln
const COLS = 4;
// Themen-Blöcke auf den großen Toren
// Lava der Torhäuser in den Farben der Block-Lava (mitwachsen-glut-block.ts): seit #137 Aufgabe 3 Feuer, Orangerot mit
// roten Flecken und gelbweißer Glut
const PAL_LAVA: Palette = { D: [['#fa7a24', 1]], d: [['#ec4a20', 1]], e: [['#ffe07a', 1]] };
const PAL_ICE: Palette = { S: [['#bfe6f5', 1]], s: [['#a2d6ee', 1]], r: [['#f2fbff', 1]] };
const PAL_CAVE: Palette = { S: [['#3c3f47', 1]], s: [['#2a2c33', 1]], r: [['#5a5f70', 1]] };
const PAL_WATER: Palette = { D: [['#3f8fd8', 1]], d: [['#2f6fb8', 1]], e: [['#8cc6f0', 1]] };
// Böden der Welten hinter den Toren
const PAL_SNOW: Palette = {
  G: [['#f4f8fb', 1]],
  g: [['#e2ecf3', 1]],
  l: [['#ffffff', 1]],
  D: [['#9b6a43', 1]],
  d: [['#7d5232', 1]],
  e: [['#b27f53', 1]],
};
// dunkler Basalt wie in 2D (`BASALT` in mitwachsen-ground-2d.ts; seit #137 Aufgabe 3 „Feuer“ statt Schokobraun)
const PAL_BASALT: Palette = { S: [['#4a4446', 1]], s: [['#3a3537', 1]], r: [['#585153', 1]] };
const PAL_CLOUD: Palette = { D: [['#fbfdff', 1]], d: [['#e6eef7', 1]], e: [['#ffffff', 1]] };
/** Moos (Boden des Pilzwalds und der Landschaft hinter dem Pilztor); exportiert für den Kontrast-Test des Pilzwalls (#298 PZ2) */
export const PAL_MOSS: Palette = {
  G: [['#8a76cc', 1]],
  g: [['#7462b4', 1]],
  l: [['#a594e3', 1]],
  D: [['#6a4a3a', 1]],
  d: [['#56392c', 1]],
  e: [['#7f5a46', 1]],
};
const PAL_SANDSTONE: Palette = { A: [['#e2c78e', 1]], a: [['#d1b273', 1]], z: [['#b9965c', 1]] };
/** Regenbogen: sechs Bänder längs über die Kachel, die äußeren doppelt breit */
const RAINBOW_GRID: Grid = Array.from({ length: 8 }, () => '11234566');
const PAL_RAINBOW: Palette = Object.fromEntries(RAINBOW_SOFT.map((c, i) => [`${i + 1}`, [[c, 1]]]));
// Blätter in Grau: Die Baumart färbt sie über die Vertex-Farbe (grün, orange, rosa)
const PAL_LEAVES_GRAY: Palette = {
  F: [['#e6e6e6', 1]],
  f: [['#cccccc', 1]],
  k: [['#ffffff', 1]],
  q: [['#b4b4b4', 1]],
};
const SOURCES: Record<Tile, [Grid, Palette] | null> = {
  grassTop: [GRASS_TOP, PAL_GRASS],
  grassSide: [GRASS_SIDE, PAL_GRASS],
  dirt: [DIRT, PAL_GRASS],
  stone: [STONE, PAL_STONE],
  sand: [DIRT, PAL_SAND],
  path: [DIRT, PAL_PATH],
  leaves: [LEAVES, PAL_LEAVES_GRAY],
  log: [LOG_SIDE, PAL_LOG],
  logTop: [LOG_TOP, PAL_LOG],
  planks: [PLANKS, PAL_SHELF],
  white: null,
  lava: [DIRT, PAL_LAVA],
  ice: [STONE, PAL_ICE],
  cave: [STONE, PAL_CAVE],
  water: [DIRT, PAL_WATER],
  snowTop: [GRASS_TOP, PAL_SNOW],
  snowSide: [GRASS_SIDE, PAL_SNOW],
  basalt: [STONE, PAL_BASALT],
  cloud: [DIRT, PAL_CLOUD],
  mossTop: [GRASS_TOP, PAL_MOSS],
  mossSide: [GRASS_SIDE, PAL_MOSS],
  sandstone: [PLANKS, PAL_SANDSTONE],
  fur: [DIRT, { D: [['#ffffff', 1]], d: [['#ececec', 1]], e: [['#f6f6f6', 1]] }],
  rainbow: [RAINBOW_GRID, PAL_RAINBOW],
};

export function atlas(): CanvasTexture {
  const rows = Math.ceil(TILES.length / COLS);
  const canvas = document.createElement('canvas');
  canvas.width = COLS * TPX;
  canvas.height = rows * TPX;
  const ctx = canvas.getContext('2d')!;
  TILES.forEach((t, i) => {
    const ox = (i % COLS) * TPX,
      oy = Math.floor(i / COLS) * TPX;
    const src = SOURCES[t];
    if (!src) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox, oy, TPX, TPX);
      return;
    }
    const [grid, pal] = src;
    const px = TPX / grid.length;
    grid.forEach((row, r) => {
      for (const [c, ch] of [...row].entries())
        for (const [color, alpha] of pal[ch] ?? []) {
          ctx.globalAlpha = alpha;
          ctx.fillStyle = color;
          ctx.fillRect(ox + c * px, oy + r * px, px, px);
        }
    });
    ctx.globalAlpha = 1;
    // feine Körnung wie in der 2D-Ansicht
    for (let r = 0; r < TPX; r++)
      for (let c = 0; c < TPX; c++) {
        const v = hash(i + 1, c, r) / 4294967296 - 0.5;
        ctx.fillStyle = v > 0 ? `rgba(255,255,255,${(v * 0.14).toFixed(3)})` : `rgba(0,0,0,${(-v * 0.14).toFixed(3)})`;
        ctx.fillRect(ox + c, oy + r, 1, 1);
      }
  });
  const tex = new CanvasTexture(canvas);
  tex.magFilter = NearestFilter;
  tex.minFilter = NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/** Ausschnitt einer Kachel im Atlas: u0, v0 (unten links), u1, v1 (oben rechts) */
export function tileUV(t: Tile): [number, number, number, number] {
  const i = TILES.indexOf(t);
  const rows = Math.ceil(TILES.length / COLS);
  const w = COLS * TPX,
    h = rows * TPX;
  const e = 0.02; // etwas nach innen, damit Nachbarkacheln nicht durchblitzen
  const x = (i % COLS) * TPX,
    y = Math.floor(i / COLS) * TPX;
  return [(x + e) / w, 1 - (y + TPX - e) / h, (x + TPX - e) / w, 1 - (y + e) / h];
}

// ---------- Geometrie aus Quadern und Flächen ----------

export type V3 = [number, number, number];
/** Farbe ohne Alphakanal: rgba(…) wird zu rgb(…), Three.js kennt in Vertex-Farben keine Deckkraft */
export const col = (c: string | Color) =>
  typeof c === 'string' ? new Color(c.replace(/^rgba\(([^,]+),([^,]+),([^,]+),[^)]+\)$/, 'rgb($1,$2,$3)')) : c;

/**
 * Feinheit einer Fläche für den Shader der feinen Dinge (mitwachsen-fine-3d.ts): Größe in Feldern (u waagerecht entlang
 * a→b, v entlang a→d), Muster (`SKINS`-Stelle + 1, 0: keins) samt Kacheln je Feld, Deckkraft der hellen Kante (0: keine)
 */
type FaceFine = { w: number; h: number; skin: number; per: number; edge: number };

export class Geo {
  private pos: number[] = [];
  private nor: number[] = [];
  private uv: number[] = [];
  private rgb: number[] = [];
  private idx: number[] = [];
  private fineUv: number[] = [];
  private skin: number[] = [];
  private fine = false;
  /** Leuchten der kompakten Teile mit `halo` (Mitte in der Welt: x, y nach vorn, z Höhe), für den Leuchten-Durchgang */
  readonly halos: HaloAt[] = [];

  /**
   * Viereck a-b-c-d gegen den Uhrzeigersinn von außen gesehen; a-b unten, c-d oben. `corners`: Faktoren je Ecke auf die
   * Farbe (a, b, c, d; weicher Schatten am Boden), `face`: Feinheit der Fläche (nur Dinge, nie Gelände)
   */
  quad(
    a: V3,
    b: V3,
    c: V3,
    d: V3,
    n: V3,
    tile: Tile,
    color: Color,
    corners?: readonly [number, number, number, number],
    face?: FaceFine,
  ) {
    const base = this.pos.length / 3;
    const [u0, v0, u1, v1] = tileUV(tile);
    for (const p of [a, b, c, d]) this.pos.push(...p);
    for (let i = 0; i < 4; i++) {
      const k = corners?.[i] ?? 1;
      this.nor.push(...n);
      this.rgb.push(color.r * k, color.g * k, color.b * k);
    }
    this.uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    // Feinheit je Ecke erst ab der ersten feinen Fläche (davor mit 0 aufgefüllt): Gelände trägt nichts davon
    if (face && !this.fine) {
      this.fine = true;
      this.fineUv = new Array<number>(base * 4).fill(0);
      this.skin = new Array<number>(base * 3).fill(0);
    }
    if (!this.fine) return;
    const { w = 0, h = 0, skin = 0, per = 0, edge = 0 } = face ?? {};
    this.fineUv.push(0, 0, w, h, w, 0, w, h, w, h, w, h, 0, h, w, h);
    for (let i = 0; i < 4; i++) this.skin.push(skin, edge, per);
  }

  /**
   * Viereck wie `quad`, aber mit eigener Farbe und eigenen Texturkoordinaten je Ecke (u, v je Ecke a, b, c, d): die
   * feine Fläche der Lava mit ihrer Fließ-Textur (mitwachsen-shore-3d.ts). Nie fein
   */
  paint(a: V3, b: V3, c: V3, d: V3, n: V3, colors: readonly Color[], uvs: readonly number[]) {
    const base = this.pos.length / 3;
    for (const p of [a, b, c, d]) this.pos.push(...p);
    for (let i = 0; i < 4; i++) {
      const k = colors[i] ?? colors[0]!;
      this.nor.push(...n);
      this.rgb.push(k.r, k.g, k.b);
    }
    this.uv.push(...uvs.slice(0, 8));
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    if (this.fine) {
      this.fineUv.push(...new Array<number>(16).fill(0));
      this.skin.push(...new Array<number>(12).fill(0));
    }
  }

  /**
   * Quader (x, y = Höhe, z) mit Größe (w, h, d); Seiten und Oberseite einzeln einfärb- und texturierbar. Mit `fine` ein
   * feines Ding (Entwurf „Feine Grafik“): Seiten unten dunkler, Oberseite hinten heller (`vertexShade`), Muster je
   * Fläche, helle Oberkante, wenn er groß genug ist, und Leuchten kompakter Teile (`halos`). `scale`: Größe, in der das
   * Modell gezeigt wird (Muster und Kante gleich dicht wie bei Dingen in voller Größe)
   */
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    side: string | Color,
    top?: string | Color | null,
    tile: Tile = 'white',
    topTile?: Tile,
    fine?: Fine,
    scale = 1,
  ) {
    const s = col(side),
      t = col(top ?? side);
    const [x0, y0, z0, x1, y1, z1] = [x, y, z, x + w, y + h, z + d];
    const tt = topTile ?? tile;
    const f = fine && faceOf(fine, edgeVisible(w * scale, d * scale, h * scale));
    const v = vertexShade(fine?.halo);
    const sides = fine ? ([v.sideBottom, v.sideBottom, v.sideTop, v.sideTop] as const) : undefined;
    const tops = fine ? ([v.topFront, v.topFront, v.topBack, v.topBack] as const) : undefined;
    const at = (fw: number, fh: number, edge = false) =>
      f && { ...f, w: fw * scale, h: fh * scale, edge: edge ? f.edge : 0 };
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], tt, t, tops, at(w, d, true));
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], tile, s, sides, at(w, h));
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], tile, s, sides, at(w, h));
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], tile, s, sides, at(d, h));
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], tile, s, sides, at(d, h));
    if (fine?.halo && haloCompact(w * scale, d * scale, h * scale))
      this.halos.push({
        x: x + w / 2,
        y: z + d / 2,
        z: y + h / 2,
        size: Math.max(w, d, h),
        color: `#${s.getHexString()}`,
      });
  }

  /**
   * Ein glattes Feinteil (#188 Aufgabe F2, `Ribbon`: Paare von Ecken links, rechts je x, y nach vorn, z Höhe, relativ zu
   * x0, y0, z0, Dicke `r.h`) fein in die Geometrie: oben je Stück zwischen zwei Paaren ein Viereck (auch geneigt, das
   * Seil), ringsum die Seiten (senkrecht), unten nichts (es liegt auf oder wird von oben gesehen). Wie `box` mit Verlauf
   * und Muster je Fläche, ohne helle Kante (zu dünn). `scale`: Größe, in der das Modell gezeigt wird (wie bei `box`: Das
   * Mesh wird als Ganzes skaliert, das Muster bleibt so gleich dicht wie bei Dingen in voller Größe)
   */
  ribbon(
    x0: number,
    y0: number,
    z0: number,
    r: { readonly pts: readonly number[]; readonly h: number; readonly base?: number },
    side: string | Color,
    top?: string | Color | null,
    fine?: Fine,
    scale = 1,
  ) {
    const s = col(side),
      t = col(top ?? side);
    const p = r.pts;
    const n = Math.floor(p.length / 6);
    if (n < 2) return;
    const f = fine && faceOf(fine, false);
    const v = vertexShade(fine?.halo);
    const sides = fine ? ([v.sideBottom, v.sideBottom, v.sideTop, v.sideTop] as const) : undefined;
    const at = (fw: number, fh: number) => f && { ...f, w: fw * scale, h: fh * scale, edge: 0 };
    /** Ecke k (Stelle in `pts`) in der Geometrie (x, Höhe, z nach vorn), `up` über ihr */
    const V = (k: number, up = 0): V3 => [x0 + p[k]!, z0 + p[k + 2]! + up, y0 + p[k + 1]!];
    const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const cross = (a: V3, b: V3): V3 => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
    const unit = (a: V3): V3 => {
      const l = Math.hypot(...a) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    };
    const dist = (a: V3, b: V3) => Math.hypot(...sub(a, b));
    // mit ebenem Boden (`r.base`, der Keil unter einer Rutsche) ohne Oberseite: Sie liegt immer unter der Rinne, man sähe
    // sie nie (Füllrate; gemessen 3D knapp 1 ms je Bild beim Rodelreifen, #352 F4)
    for (let i = 0; r.base === undefined && i + 1 < n; i++) {
      // oben: a links hier, b links dort, c rechts dort, d rechts hier; gegen den Uhrzeigersinn von oben gesehen
      const [a, c] = [V(i * 6, r.h), V((i + 1) * 6 + 3, r.h)];
      let [b, d] = [V((i + 1) * 6, r.h), V(i * 6 + 3, r.h)];
      // Normale aus (b − a) × (c − a), bei einer spitzen Ecke (a = d oder a = b) aus (c − a) × (d − a)
      let nrm = cross(sub(b, a), sub(c, a));
      if (Math.hypot(...nrm) < 1e-12) nrm = cross(sub(c, a), sub(d, a));
      if (nrm[1] < 0) {
        [b, d] = [d, b];
        nrm = [-nrm[0], -nrm[1], -nrm[2]];
      }
      // ohne Verlauf vorn/hinten: Die Stücke eines Bands liegen verschieden herum, ein Verlauf zeigte ihre Kanten
      this.quad(a, b, c, d, unit(nrm), 'white', t, undefined, at(dist(a, b), dist(a, d)));
    }
    // ohne Dicke keine Seiten (sie hätten keine Fläche; ein Hang aus vielen Stücken kostete sonst viermal so viele Vierecke),
    // außer mit ebenem Boden (`r.base`, der Keil unter einer Rutsche): Dann reichen sie von ihm bis zur Oberseite
    if (r.h <= 0 && r.base === undefined) return;
    /** unten an der Ecke k: auf ihr oder auf dem ebenen Boden */
    const low = (k: number): V3 => (r.base === undefined ? V(k) : [x0 + p[k]!, z0 + r.base, y0 + p[k + 1]!]);
    // Seiten: links und rechts je Stück, dazu Anfang und Ende; jede nach außen (weg von der Mitte ihres Stücks)
    const mid = (i: number): V3 => {
      const q = [V(i * 6), V(i * 6 + 3), V((i + 1) * 6), V((i + 1) * 6 + 3)];
      return [0, 1, 2].map((j) => q.reduce((sum, w) => sum + w[j]!, 0) / 4) as V3;
    };
    const wall = (ka: number, kb: number, inside: V3) => {
      const [a, b] = [low(ka), low(kb)];
      const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
      if (len < 1e-6) return;
      let o: V3 = [(b[2] - a[2]) / len, 0, -(b[0] - a[0]) / len];
      if (o[0] * (inside[0] - a[0]) + o[2] * (inside[2] - a[2]) > 0) o = [-o[0], 0, -o[2]];
      // von außen gesehen gegen den Uhrzeigersinn: unten a, unten b, oben b, oben a, wenn (b − a) × oben = (−dz, 0, dx)
      // nach außen zeigt, sonst andersherum
      const ccw = -(b[2] - a[2]) * o[0] + (b[0] - a[0]) * o[2] > 0;
      const [p0, p1] = ccw ? [a, b] : [b, a];
      const [k0, k1] = ccw ? [ka, kb] : [kb, ka];
      const tall = r.base === undefined ? r.h : Math.max(V(k0, r.h)[1] - p0[1], V(k1, r.h)[1] - p1[1]);
      if (tall <= 0) return;
      this.quad(p0, p1, V(k1, r.h), V(k0, r.h), o, 'white', s, sides, at(len, tall));
    };
    for (let i = 0; i + 1 < n; i++) {
      const m = mid(i);
      wall(i * 6, (i + 1) * 6, m);
      wall(i * 6 + 3, (i + 1) * 6 + 3, m);
    }
    wall(0, 3, mid(0));
    wall((n - 1) * 6, (n - 1) * 6 + 3, mid(n - 2));
  }

  get empty() {
    return this.idx.length === 0;
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.rgb), 3));
    // nur, wenn feine Dinge darin sind: Gelände und Torhäuser bleiben, wie sie sind
    if (this.fine) {
      g.setAttribute('aFine', new BufferAttribute(new Float32Array(this.fineUv), 4));
      g.setAttribute('aSkin', new BufferAttribute(new Float32Array(this.skin), 3));
    }
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

/** Feinheit der Flächen eines Quaders: Muster und Kacheln je Feld, Kante (nur an der Oberseite, wenn groß genug) */
function faceOf(fine: Fine, edge: boolean): FaceFine {
  const skin = fine.skin ? SKINS.indexOf(fine.skin) + 1 : 0;
  return {
    w: 0,
    h: 0,
    skin,
    per: fine.skin ? 1 / SKIN_PERIOD[fine.skin] : 0,
    edge: edge && !fine.plain ? edgeAlpha(fine.halo) : 0,
  };
}

/** Faktoren der Ecken einer Bodenoberseite (`cornerShade`) in der Reihenfolge, in der `terrain` sie legt */
export const topCorners = (c: Corners): [number, number, number, number] => [c.x0y1, c.x1y1, c.x1y0, c.x0y0];

// ---------- Licht ----------

/**
 * Ziel der Sonne auf das Raster der Schattenkarte legen. Folgt die Schattenkamera der Figur stufenlos, verschiebt sich
 * ihr Raster in jedem Bild um Bruchteile eines Pixels, und Schattenkanten flimmern beim Laufen. Eingerastet bewegt sie
 * sich nur in ganzen Pixeln: Quer zum Licht wird gerundet, entlang des Lichts nicht (das ändert das Bild nicht).
 * `offset`: wo die Sonne vom Ziel aus steht; `texel`: Breite eines Pixels der Schattenkarte in Feldern.
 */
export function snapToShadowTexel(target: Vector3, offset: Vector3, texel: number): Vector3 {
  const basis = new Matrix4().lookAt(offset, new Vector3(), new Vector3(0, 1, 0));
  const right = new Vector3().setFromMatrixColumn(basis, 0);
  const up = new Vector3().setFromMatrixColumn(basis, 1);
  const along = new Vector3().setFromMatrixColumn(basis, 2);
  const snap = (v: number) => Math.round(v / texel) * texel;
  return right
    .multiplyScalar(snap(target.dot(right)))
    .add(up.multiplyScalar(snap(target.dot(up))))
    .add(along.multiplyScalar(target.dot(along)));
}
