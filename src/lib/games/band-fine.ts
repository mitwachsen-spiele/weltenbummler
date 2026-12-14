// Feine Spur auf einem Bogen (#175 Aufgabe D4: Rodelbahn, Piste der Schneeraupe, Kufenspur des Schlittens) – rein,
// generisch, läuft im Browser: Streifen quer zur Mittellinie eines Bogens (etwa die Eisrinne mit zwei Schneewällen, die
// gewalzte Piste, zwei Kufen) als Quader im Raster von einem Achtel Feld (ein Texel der Blöcke 8 × 8), genau längs des
// Bogens, auch schräg und über den Rand eines Felds (wie das feine Gleis, rail-fine.ts). Der Boden bleibt aus Blöcken.
// - `bandProbes`: Proben des Bogens (Lage und Kurs), daraus die Punkte der Mittellinie;
// - `bandTexels`: je Feld, das die Spur trägt, die Quader (Spalte, Zeile, Breite, Tiefe in Texeln, Streifen).
// Spezifikation: docs/specs/mitwachsen.md („Fahren auf dem Bogen“; „Der Schlitten“, „Der Rodelberg“, „Die Schneeraupe“)

import type { Curve } from './curve';

/** Raster der feinen Spur (Felder): ein Achtel, ein Texel der Blöcke 8 × 8 */
export const BAND_TEXEL = 1 / 8;

/** Ein Streifen quer zur Mittellinie: von `from` bis `to` Felder neben ihr (links negativ), Nummer des Streifens */
export type Strip = { readonly from: number; readonly to: number; readonly kind: number };

/** Eine Probe des Bogens: Lage und Kurs */
export type BandProbe = { x: number; y: number; yaw: number };

/**
 * Ein Quader der feinen Spur eines Felds: Spalte, Zeile des ersten Texels relativ zur linken oberen Ecke des Felds,
 * Breite, Tiefe in Texeln, Nummer des Streifens (`Strip.kind`), dazu wie viel höher als das Feld er liegt (über einem
 * Nachbarn mit anderer Höhe, mit `height`; sonst fehlt es)
 */
export type BandBox = readonly [number, number, number, number, number, number?];

const keyOf = (x: number, y: number) => `${x},${y}`;
/** So weit (Felder, Schachbrett) sucht ein Texel außerhalb von `cells` das Feld, das es zeichnet */
const REACH = 3;

/** Proben des Bogens alle `step` Felder (Anfang und Ende genau) */
export function bandProbes(curve: Curve, step = BAND_TEXEL): BandProbe[] {
  const n = Math.max(1, Math.ceil(curve.length / step));
  return Array.from({ length: n + 1 }, (_, i) => {
    const p = curve.at((curve.length * i) / n);
    return { x: p.x, y: p.y, yaw: p.yaw };
  });
}

/**
 * Die feine Spur längs des Bogens `curve` aus den Streifen `strips` im Raster `BAND_TEXEL`, je Feld von `cells` (die
 * Felder, die die Spur tragen, etwa die mit `Cell.ride`) die Quader. Jedes Texel zeichnet das Feld, in dem es liegt,
 * wenn es zu `cells` gehört, sonst das nächste Feld aus `cells` bis `REACH` Felder weit (über den Rand), von dem aus es
 * dort liegen darf: `clip`: Darf das Texel über dem Feld (x, y) liegen, wenn es von Feld `own` aus gezeichnet wird (zu
 * anders hoch, etwas darauf)? Darf es das von keinem, fehlt es dort (der Streifen endet kürzer). `height`: Höhe eines Felds; über einem Nachbarn anderer Höhe liegt
 * das Texel dann auf ihm (`BandBox` mit Höhenunterschied). Liegen zwei Streifen auf einem Texel, gewinnt der mit der
 * höheren Nummer. Texel einer Zeile werden zu Streifen, gleiche Streifen untereinander (in derselben Reihe der Felder)
 * zu einem Quader
 */
export function bandTexels(
  curve: Curve,
  strips: readonly Strip[],
  cells: readonly (readonly [number, number])[],
  clip?: (x: number, y: number, own: readonly [number, number]) => boolean,
  height?: (x: number, y: number) => number,
): BandBox[][] {
  const index = new Map(cells.map((p, i) => [keyOf(...p), i]));
  /**
   * das Feld aus `cells`, das ein Texel mit der Mitte (x, y) zeichnet (Felder: Mitte bei ganzen Zahlen): sein eigenes,
   * sonst das nächste, von dem aus es dort liegen darf (`clip`)
   */
  const ownerOf = (x: number, y: number): number | undefined => {
    const [cx, cy] = [Math.round(x), Math.round(y)];
    const here = index.get(keyOf(cx, cy));
    if (here !== undefined) return here;
    let best: { i: number; d: number } | undefined;
    for (let dy = -REACH; dy <= REACH; dy++)
      for (let dx = -REACH; dx <= REACH; dx++) {
        const i = index.get(keyOf(cx + dx, cy + dy));
        if (i === undefined || (clip && !clip(cx, cy, cells[i]!))) continue;
        const d = Math.hypot(cx + dx - x, cy + dy - y);
        if (!best || d < best.d - 1e-9) best = { i, d };
      }
    return best?.i;
  };
  // je Texel ("tx,ty", Ursprung an der linken oberen Ecke von Feld 0, 0) der Streifen mit der höchsten Nummer
  const texels = new Map<string, number>();
  const probe = BAND_TEXEL / 2;
  const line = bandProbes(curve, probe);
  for (const p of line) {
    const [dx, dy] = [Math.cos(p.yaw), Math.sin(p.yaw)];
    for (const s of strips) {
      // quer in gleichen Schritten, je in der Mitte (so liegen beide Kufen gleich weit neben der Mittellinie)
      const n = Math.max(1, Math.round((s.to - s.from) / probe));
      for (let j = 0; j < n; j++) {
        const u = s.from + ((j + 0.5) * (s.to - s.from)) / n;
        const [x, y] = [p.x - dy * u, p.y + dx * u];
        const k = keyOf(Math.floor((x + 0.5) / BAND_TEXEL + 1e-9), Math.floor((y + 0.5) / BAND_TEXEL + 1e-9));
        if ((texels.get(k) ?? -Infinity) < s.kind) texels.set(k, s.kind);
      }
    }
  }
  const out = cells.map(() => new Map<string, Set<string>>());
  for (const [k, kind] of texels) {
    const [tx, ty] = k.split(',').map(Number) as [number, number];
    const [mx, my] = [(tx + 0.5) * BAND_TEXEL - 0.5, (ty + 0.5) * BAND_TEXEL - 0.5];
    const own = ownerOf(mx, my);
    if (own === undefined) continue;
    const [cx, cy] = [Math.round(mx), Math.round(my)];
    const dz = height ? height(cx, cy) - height(...cells[own]!) : 0;
    const group = `${kind},${dz}`;
    const map = out[own]!;
    if (!map.has(group)) map.set(group, new Set());
    map.get(group)!.add(k);
  }
  return out.map((groups, i) => {
    const [cx, cy] = cells[i]!;
    return [...groups.keys()].sort().flatMap((group) => {
      const [kind, dz] = group.split(',').map(Number) as [number, number];
      return mergeTexels([...groups.get(group)!], cx, cy, kind, dz);
    });
  });
}

/** Texel (als „tx,ty“) zu Quadern: Streifen je Zeile, gleiche Streifen in Folgezeilen derselben Reihe der Felder vereint */
function mergeTexels(texels: readonly string[], cx: number, cy: number, kind: number, dz: number): BandBox[] {
  const rows = new Map<number, number[]>();
  for (const t of texels) {
    const [x, y] = t.split(',').map(Number) as [number, number];
    rows.set(y, [...(rows.get(y) ?? []), x]);
  }
  const runs: { x: number; y: number; w: number; d: number }[] = [];
  const open = new Map<string, { x: number; y: number; w: number; d: number }>();
  for (const y of [...rows.keys()].sort((a, b) => a - b)) {
    const xs = rows.get(y)!.sort((a, b) => a - b);
    const here: { x: number; w: number }[] = [];
    for (const x of xs) {
      const last = here.at(-1);
      if (last && last.x + last.w === x) last.w++;
      else here.push({ x, w: 1 });
    }
    for (const r of here) {
      const above = open.get(`${r.x},${r.w}`);
      if (above && above.y + above.d === y && Math.floor(above.y / 8) === Math.floor(y / 8)) above.d++;
      else {
        const run = { x: r.x, y, w: r.w, d: 1 };
        runs.push(run);
        open.set(`${r.x},${r.w}`, run);
      }
    }
  }
  return runs.map((r): BandBox =>
    dz ? [r.x - cx * 8, r.y - cy * 8, r.w, r.d, kind, dz] : [r.x - cx * 8, r.y - cy * 8, r.w, r.d, kind],
  );
}
