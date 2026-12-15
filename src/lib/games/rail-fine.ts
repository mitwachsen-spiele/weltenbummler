// Feines Gleis auf einem Bogen (#175, aus dem Gleis der Höhlenbahn, Aufgabe D2; seit Aufgabe D3 auch für das schmale
// Gleis der Grubenbahn) – rein, generisch, läuft im Browser: Schienen und Schwellen genau auf einer Mittellinie, auch
// schräg und über den Rand eines Felds; seit #188 Aufgabe F2 als glatte Stücke (Schienen als durchgehende Bänder,
// Schwellen als gedrehte Rechtecke, src/lib/games/ribbon.ts) statt als Quader im Raster von einem Achtel Feld. Spurweite
// und Schwellen kommen als Parameter (`RailGauge`): die Höhlenbahn breit, die Grubenbahn schmal.
// - `along`: Proben eines Bogens je mit dem Feld der Treppe darunter (daraus die Punkte der Mittellinie je Feld);
// - `railMarks`: die Punkte, an denen Schienen und Schwellen liegen (nur für die Regeln: Welche Felder deckt das Gleis?
//   Dafür bleibt das Raster `TEXEL`, gezeichnet wird nichts daraus);
// - `railSheets`: je Feld einer Linie die glatten Stücke, die es zeichnet (offene Linie oder geschlossene Runde).
// Spezifikation: docs/specs/mitwachsen.md („Fahren auf dem Bogen“; „Tok und die Bahn“, „Die Grubenbahn Funkel“)

import type { Curve } from './curve';
import { pointProbes, rectSheets, stripSheets, type Sheet } from './ribbon';

/** Raster, in dem die Regeln die Felder unter dem Gleis abtasten (Felder): ein Achtel; gezeichnet wird glatt */
export const TEXEL = 1 / 8;

/**
 * Spur eines Gleises: so weit (Felder) liegt jede Schiene neben der Mittellinie; Schwellen mit halber Länge quer zum
 * Gleis, Tiefe längs, Abstand längs des Bogens und Stelle der ersten (Felder ab dem Anfang der Linie)
 */
export type RailGauge = {
  gauge: number;
  /** halbe Breite einer Schiene (Felder; ohne: `RAIL_HALF`) */
  rail?: number;
  sleeper: { half: number; depth: number; every: number; first: number };
};

/** Ein Feld (x, y) */
type Cell = readonly [number, number];

/** Eine Probe des Bogens: Lage, Kurs, Stelle auf dem Bogen und Index des Felds der Treppe, zu dem sie gehört */
export type Probe = { x: number; y: number; yaw: number; s: number; k: number };

/** Ein glattes Stück des feinen Gleises eines Felds (`Sheet`, Schicht 0 Schwelle, 1 Schiene) */
export type Fine = Sheet;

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

/** Halbe Breite einer Schiene (Felder), wenn die Spur nichts anderes sagt */
export const RAIL_HALF = 1 / 16;

/**
 * Schienen und Schwellen der ganzen Linie `cells` (in Reihe) mit der Spur `g` als glatte Stücke (#188 Aufgabe F2,
 * src/lib/games/ribbon.ts), je Feld der Linie die Stücke, die es zeichnet: aus den Punkten der Mittellinie `spots` je
 * Feld. Jede Schiene ist ein durchgehendes glattes Band genau neben der Mittellinie (Schicht 1), jede Schwelle ein
 * gedrehtes Rechteck genau quer zu ihr (Schicht 0), ohne Raster. Eine offene Linie geht an beiden Enden ein halbes Feld
 * gerade weiter (dort schneidet das Bild am Prellbock ab); eine Runde (`loop`: Der letzte Punkt ist wieder der erste)
 * schließt sich, ihre Schwellen liegen gleichmäßig über die ganze Runde (nie zwei übereinander am Anfang).
 * `clip`: Darf auf dem Feld (x, y) neben der Linie etwas liegen? Wenn nicht, endet eine Schwelle dort genau an der Kante
 * (die Schienen prüft der Aufrufer selbst). Eine Schiene über einem Feld außerhalb der Linie zeichnet das nächste Feld der
 * Linie, eine Schwelle das Feld, über dem die Mittellinie dort liegt; über einem Nachbarn anderer Höhe auf dessen Höhe
 */
export function railSheets(
  cells: readonly Cell[],
  spots: readonly (readonly (readonly [number, number])[])[],
  height: (x: number, y: number) => number,
  g: RailGauge,
  loop = false,
  clip?: (x: number, y: number) => boolean,
): Sheet[][] {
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
  const start = loop ? 0 : -0.5;
  const line = pointProbes(
    all.map((p) => [p.x, p.y] as const),
    loop,
  ).map((p) => ({ ...p, s: p.s + start }));
  const total = line.at(-1)!.s - start;
  const half = g.rail ?? RAIL_HALF;
  const out = stripSheets(
    line,
    [
      { from: -g.gauge - half, to: -g.gauge + half, kind: 1 },
      { from: g.gauge - half, to: g.gauge + half, kind: 1 },
    ],
    cells,
    { height, ends: !loop },
  );
  // Schwellen an festen Stellen der ganzen Linie; eine Runde: gleichmäßig über die ganze Länge, die erste einen halben
  // Abstand nach dem Anfang
  const every = loop ? total / Math.max(1, Math.round(total / g.sleeper.every)) : g.sleeper.every;
  const first = loop ? every / 2 : g.sleeper.first;
  const index = new Map(cells.map((p, i) => [`${p[0]},${p[1]}`, i]));
  const sleepers: Sheet[][] = cells.map(() => []);
  let i = 0;
  for (let k = Math.max(0, Math.ceil((start - first) / every - 1e-9)); first + k * every <= start + total + 1e-9; k++) {
    const s = first + k * every;
    while (i + 1 < line.length - 1 && line[i + 1]!.s <= s) i++;
    const [a, b] = [line[i]!, line[Math.min(line.length - 1, i + 1)]!];
    const t = b.s > a.s ? Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s))) : 0;
    const yaw = Math.atan2(b.y - a.y, b.x - a.x) || a.yaw;
    const owner = all[t < 0.5 ? i : Math.min(all.length - 1, i + 1)]!.k;
    const rect = {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      yaw,
      along: g.sleeper.depth / 2,
      across: g.sleeper.half,
    };
    for (const q of rectSheets(rect, 0, owner, cells, { height, clip }, index)) sleepers[q.own]!.push(q.sheet);
  }
  return out.map((list, k) => [...sleepers[k]!, ...list]);
}
