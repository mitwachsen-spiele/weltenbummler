// Feines Gleis auf einem Bogen (#175, aus dem Gleis der Höhlenbahn, Aufgabe D2; seit Aufgabe D3 auch für das schmale
// Gleis der Grubenbahn) – rein, generisch, läuft im Browser: Schienen und Schwellen als Quader im Raster von einem Achtel
// Feld (ein Texel der Blöcke 8 × 8) genau auf einer Mittellinie, auch schräg und über den Rand eines Felds. Spurweite und
// Schwellen kommen als Parameter (`RailGauge`): die Höhlenbahn breit, die Grubenbahn schmal.
// - `along`: Proben eines Bogens je mit dem Feld der Treppe darunter (daraus die Punkte der Mittellinie je Feld);
// - `railMarks`: die Punkte, an denen Schienen und Schwellen liegen;
// - `railTexels`: je Feld einer Linie die Quader, die es zeichnet (offene Linie oder geschlossene Runde).
// Spezifikation: docs/specs/mitwachsen.md („Fahren auf dem Bogen“; „Tok und die Bahn“, „Die Grubenbahn Funkel“)

import type { Curve } from './curve';

/** Raster des feinen Gleises (Felder): ein Achtel, ein Texel der Blöcke 8 × 8 */
export const TEXEL = 1 / 8;

/**
 * Spur eines Gleises: so weit (Felder) liegt jede Schiene neben der Mittellinie; Schwellen mit halber Länge quer zum
 * Gleis, Tiefe längs, Abstand längs des Bogens und Stelle der ersten (Felder ab dem Anfang der Linie)
 */
export type RailGauge = {
  gauge: number;
  sleeper: { half: number; depth: number; every: number; first: number };
};

/** Ein Feld (x, y) */
type Cell = readonly [number, number];

/** Eine Probe des Bogens: Lage, Kurs, Stelle auf dem Bogen und Index des Felds der Treppe, zu dem sie gehört */
export type Probe = { x: number; y: number; yaw: number; s: number; k: number };

/**
 * Ein Quader des feinen Gleises eines Felds: Spalte, Zeile des ersten Texels relativ zur linken oberen Ecke des Felds,
 * Breite, Tiefe in Texeln, Schicht (0 Schwelle, 1 Schiene), dazu wie viel höher als das Feld er liegt (über einem
 * Nachbarn mit anderer Höhe; sonst fehlt es)
 */
export type Fine = readonly [number, number, number, number, 0 | 1, number?];

const keyOf = (x: number, y: number) => `${x},${y}`;

/**
 * Je Probe des Bogens (alle `step` Felder, Anfang und Ende genau) Lage, Kurs und das Feld der Treppe `path`, zu dem sie
 * gehört: das Feld unter ihr, wenn es das nächste der Reihe ist (auch über eine Ecke hinweg das übernächste), sonst das
 * zuletzt erreichte
 */
export function along(curve: Curve, path: readonly Cell[], step: number): Probe[] {
  const out: Probe[] = [];
  const n = Math.max(1, Math.ceil(curve.length / step));
  let k = 0;
  for (let i = 0; i <= n; i++) {
    const s = (curve.length * i) / n;
    const p = curve.at(s);
    const [cx, cy] = [Math.round(p.x), Math.round(p.y)];
    for (const d of [1, 2]) {
      const q = path[k + d];
      if (q && q[0] === cx && q[1] === cy) {
        k += d;
        break;
      }
    }
    out.push({ x: p.x, y: p.y, yaw: p.yaw, s, k });
  }
  return out;
}

/** Ein Punkt, an dem das feine Gleis liegt, mit Schicht (0 Schwelle, 1 Schiene) und Index der Probe, zu der er gehört */
export type Mark = { x: number; y: number; layer: 0 | 1; owner: number };

/**
 * Die Punkte des feinen Gleises längs der Mittellinie `line` (Proben mit Kurs und Feld, `along`): je Probe zwei Punkte
 * der Schienen (`gauge` links und rechts), je `sleeper.every` Felder eine Schwelle als Fläche quer zum Gleis. `start`:
 * Stelle des ersten Punkts auf der ganzen Linie (für die Lage der Schwellen); `probe`: so fein (Felder) abgetastet
 */
export function railMarks(line: readonly Probe[], g: RailGauge, start = 0, probe = TEXEL / 2): Mark[] {
  const out: Mark[] = [];
  if (line.length < 2) return out;
  const { gauge, sleeper } = g;
  // fein nachtasten: je Stück zwischen zwei Punkten so viele Proben, dass keine Lücke bleibt
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i]!, line[i + 1]!];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.max(1, Math.ceil(len / probe));
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const [x, y] = [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t];
      const dx = Math.cos(a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * t);
      const dy = Math.sin(a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * t);
      const owner = t < 0.5 ? i : i + 1;
      for (const side of [-1, 1]) out.push({ x: x - dy * gauge * side, y: y + dx * gauge * side, layer: 1, owner });
    }
  }
  const last = line.at(-1)!;
  for (const side of [-1, 1])
    out.push({
      x: last.x - Math.sin(last.yaw) * gauge * side,
      y: last.y + Math.cos(last.yaw) * gauge * side,
      layer: 1,
      owner: line.length - 1,
    });
  // Schwellen an festen Stellen der ganzen Linie
  const end = start + (line.at(-1)!.s - line[0]!.s);
  const k0 = Math.ceil((start - sleeper.first) / sleeper.every - 1e-9);
  let i = 0;
  for (let k = Math.max(0, k0); sleeper.first + k * sleeper.every <= end + 1e-9; k++) {
    const s = sleeper.first + k * sleeper.every - start + line[0]!.s;
    while (i + 1 < line.length - 1 && line[i + 1]!.s <= s) i++;
    const [a, b] = [line[i]!, line[Math.min(line.length - 1, i + 1)]!];
    const t = b.s > a.s ? Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s))) : 0;
    const [x, y] = [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t];
    const yaw = Math.atan2(b.y - a.y, b.x - a.x) || a.yaw;
    const [dx, dy] = [Math.cos(yaw), Math.sin(yaw)];
    const owner = t < 0.5 ? i : i + 1;
    for (let u = -sleeper.half; u <= sleeper.half + 1e-9; u += probe)
      for (let v = -sleeper.depth / 2; v <= sleeper.depth / 2 + 1e-9; v += probe)
        out.push({ x: x + dx * v - dy * u, y: y + dy * v + dx * u, layer: 0, owner });
  }
  return out;
}

/** Texel (Spalte, Zeile im Raster `TEXEL`, Ursprung an der linken oberen Ecke von Feld 0, 0) eines Punkts */
export const texelOf = (x: number, y: number): [number, number] => [
  Math.floor((x + 0.5) / TEXEL + 1e-9),
  Math.floor((y + 0.5) / TEXEL + 1e-9),
];

/**
 * Schienen und Schwellen der ganzen Linie `cells` (in Reihe) im Raster `TEXEL` mit der Spur `g`, je Feld der Linie die
 * Quader, die es zeichnet: aus den Punkten der Mittellinie `spots` je Feld. Eine offene Linie geht an beiden Enden ein
 * halbes Feld gerade weiter (dort schneidet das Bild am Prellbock ab); eine Runde (`loop`: Der letzte Punkt ist wieder
 * der erste) schließt sich, ihre Schwellen liegen gleichmäßig über die ganze Runde (nie zwei übereinander am Anfang).
 * `clip`: Darf auf dem Feld (x, y) neben der Linie etwas liegen? Wenn nicht, endet eine Schwelle dort kürzer (die
 * Schienen prüft der Aufrufer selbst).
 * Jedes Texel zeichnet das Feld, in dem es liegt, wenn das zur Linie gehört, sonst das Feld der Linie, über dem die
 * Mittellinie dort liegt (Schwellen über den Rand); Texel einer Zeile werden zu Streifen, gleiche Streifen
 * untereinander (in derselben Reihe der Felder) zu einem Quader
 */
export function railTexels(
  cells: readonly Cell[],
  spots: readonly (readonly (readonly [number, number])[])[],
  height: (x: number, y: number) => number,
  g: RailGauge,
  loop = false,
  clip?: (x: number, y: number) => boolean,
): Fine[][] {
  const pts: { x: number; y: number; k: number }[] = [];
  spots.forEach((list, k) =>
    list.forEach(([x, y]) => {
      const last = pts.at(-1);
      if (!last || Math.hypot(last.x - x, last.y - y) > 1e-6) pts.push({ x, y, k });
    }),
  );
  if (pts.length < 2) return cells.map(() => []);
  const ext = (a: { x: number; y: number; k: number }, b: { x: number; y: number }) => {
    const l = Math.hypot(a.x - b.x, a.y - b.y) || 1;
    return { x: a.x + ((a.x - b.x) / l) * 0.5, y: a.y + ((a.y - b.y) / l) * 0.5, k: a.k };
  };
  const all = loop ? pts : [ext(pts[0]!, pts[1]!), ...pts, ext(pts.at(-1)!, pts.at(-2)!)];
  let s = loop ? 0 : -0.5;
  const line = all.map((p, i) => {
    if (i) s += Math.hypot(p.x - all[i - 1]!.x, p.y - all[i - 1]!.y);
    // in einer Runde sind die Nachbarn des ersten und des letzten Punkts die über den Anfang hinweg
    const [a, b] = loop
      ? [all[i ? i - 1 : all.length - 2] ?? p, all[i < all.length - 1 ? i + 1 : 1] ?? p]
      : [all[Math.max(0, i - 1)]!, all[Math.min(all.length - 1, i + 1)]!];
    return { x: p.x, y: p.y, yaw: Math.atan2(b.y - a.y, b.x - a.x), s, k: p.k };
  });
  // eine Runde: Schwellen gleichmäßig über die ganze Länge, die erste einen halben Abstand nach dem Anfang
  const every = loop ? s / Math.max(1, Math.round(s / g.sleeper.every)) : g.sleeper.every;
  const gauge: RailGauge = loop ? { ...g, sleeper: { ...g.sleeper, every, first: every / 2 } } : g;
  const index = new Map(cells.map((p, i) => [keyOf(...p), i]));
  // je Feld der Linie, Schicht und Höhe über dem Feld die Texel
  const texels = cells.map(() => new Map<string, Set<string>>());
  for (const m of railMarks(line, gauge, loop ? 0 : -0.5)) {
    const [tx, ty] = texelOf(m.x, m.y);
    const [cx, cy] = [Math.floor(tx / 8), Math.floor(ty / 8)];
    const mine = index.get(keyOf(cx, cy));
    // eine Schwelle über einem Feld neben der Linie, auf dem nichts liegen darf (`clip`): dort endet sie kürzer
    if (mine === undefined && m.layer === 0 && clip && !clip(cx, cy)) continue;
    const own = mine ?? line[m.owner]!.k;
    const dz = height(cx, cy) - height(...cells[own]!);
    const group = `${m.layer},${dz}`;
    const map = texels[own]!;
    if (!map.has(group)) map.set(group, new Set());
    map.get(group)!.add(`${tx},${ty}`);
  }
  return texels.map((groups, i) => {
    const [cx, cy] = cells[i]!;
    return [...groups.keys()].sort().flatMap((group) => {
      const [layer, dz] = group.split(',').map(Number) as [0 | 1, number];
      return boxesOf([...groups.get(group)!], cx, cy, layer, dz);
    });
  });
}

/** Texel (als „tx,ty“) zu Quadern: Streifen je Zeile, gleiche Streifen in Folgezeilen derselben Reihe der Felder vereint */
function boxesOf(texels: readonly string[], cx: number, cy: number, layer: 0 | 1, dz: number): Fine[] {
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
  return runs.map((r): Fine =>
    dz ? [r.x - cx * 8, r.y - cy * 8, r.w, r.d, layer, dz] : [r.x - cx * 8, r.y - cy * 8, r.w, r.d, layer],
  );
}
