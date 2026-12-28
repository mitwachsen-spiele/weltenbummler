// Pilz-Probe des Pilzwalds (#298 PZ0, Plan docs/games/pilzwelt.md, „Bildrate“): Laufen viele Riesenpilze flüssig,
// bevor PZ4 sie baut (Konzept „Pilzwelt öffnen“, Teil I „Leistung und Budget“: „Viele Pilze in 3D: Bildrate auf Jonas'
// Tablet ist nie gemessen“, #189)? Platzhalter in der geplanten Dichte, gezeichnet als Körper (`View2D.bodies`, wie die
// See-Probe der Wasserwelt, #235 W0) rund um die Figur: ein Hain in der Größe der Fläche des Pilzwalds (Ellipse 32 × 37,
// `PILZE.shape`), je `every` Felder ein Riesenpilz mit kleinem Versatz, in den drei Hutfarben des Konzepts (Rot, Blau,
// Orange), drei Größen, jeder Hut drei gestufte Lagen, die Tupfen nur als Farbe der Oberseite (Konzept: „jeder Hut nur
// drei gestufte Lagen, Tupfen als Muster statt Quader“). Mit `dicht` doppelt so viele Riesenpilze und dazu kleine Pilze
// (der schwere Fall: Riesenpilze, Füllung und Hüpfhüte zugleich im Bild). Um die Figur bleiben zwei Felder frei; auf
// festen Feldern (Bett, Bäume, Fels) steht kein Pilz. Nichts bewegt sich, kein Ton. Nur mit dem Entwickler-Schalter
// `?entwickler=pilze&probe=pilze|dicht` (`probeOf`): Das Paket des Pilzwalds holt das Spiel für das Kind nie
// (`PILZ_LIVE` aus, das Pilztor hat keinen Schlüssel), und ohne `probe` liefert es nichts. Gemessen mit `node
// scripts/measure-pilze.ts` (nach dem Build). Farben aus dem Konzept (Teil G „Farben“); PZ4 ersetzt die Probe durch die
// echten Pilze als feine Dinge im Gelände (dann misst PZ4 wieder).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“)

import type { Part } from '../../../../lib/games/front';
import { PILZE } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import type { RideBody } from '../../mitwachsen-ride-view';
import type { World } from '../../mitwachsen-world';

/** Was die Probe zeichnet: Riesenpilze in geplanter Dichte, oder doppelt so dicht mit kleinen Pilzen dazu */
export type PilzProbe = { dicht: boolean };
/** Name des Parameters neben `?entwickler=pilze` */
export const PROBE_PARAM = 'probe';

/** Was `&probe=` verlangt (`pilze` oder `dicht`); ohne Pilzwald im Entwickler-Schalter oder ohne Wert nichts */
export function probeOf(search: string): PilzProbe | null {
  const q = new URLSearchParams(search);
  if (!(q.get('entwickler') ?? '').split(',').includes('pilze')) return null;
  const v = q.get(PROBE_PARAM);
  if (v === 'pilze') return { dicht: false };
  if (v === 'dicht') return { dicht: true };
  return null;
}

/**
 * Maße des Hains: Riesenpilze je `every` Felder (mit `dicht` je `denseEvery`), um höchstens `jitter` Felder versetzt;
 * mit `dicht` ein kleiner Pilz je `small` Felder dazwischen; um die Figur `clear` Felder frei
 */
export const HAIN = { every: 6, denseEvery: 4, jitter: 1, small: 3, clear: 2 } as const;

/** Hutfarben (Konzept, Teil G): Rot, Blau, Orange zum Rot hin; Oberseite heller (die Tupfen als Muster) */
export const HUETE = [
  { side: '#c8323a', top: '#f3efe6' },
  { side: '#4f7fd6', top: '#7fb0ff' },
  { side: '#e2702e', top: '#f3efe6' },
] as const;
/** Stiele (Konzept, Teil G) */
const STIEL = { side: '#e6dccb', top: '#f3efe6' } as const;

/** Ein fester Wert 0 … 1 je Stelle (ohne `Math.random`: in jeder Welt und jedem Bild gleich) */
const hash = (i: number) => {
  const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/** Ein Quader mit der Mitte über (0, 0): Breite `w` (quer und längs), Höhe `h`, Unterkante `z` */
const box = (w: number, z: number, h: number, side: string, top: string): Part => [
  -w / 2,
  -w / 2,
  z,
  w,
  w,
  h,
  side,
  top,
];

/**
 * Ein Riesenpilz der Größe `size` (0 … 2) in der Hutfarbe `color` (Index in `HUETE`): Stiel, darauf drei gestufte
 * Lagen des Huts, die oberste mit heller Oberseite. Höhe 2,6 bis 3,6 Felder: Die Figur geht darunter durch
 */
export function riesePartsOf(size: number, color: number): Part[] {
  const hut = HUETE[color % HUETE.length]!;
  const stem = 1.8 + 0.5 * size;
  const r = 1.4 + 0.5 * size;
  return [
    box(0.5 + 0.1 * size, 0, stem, STIEL.side, STIEL.top),
    box(2 * r, stem, 0.35, hut.side, hut.side),
    box(1.5 * r, stem + 0.35, 0.3, hut.side, hut.side),
    box(0.9 * r, stem + 0.65, 0.25, hut.side, hut.top),
  ];
}

/** Ein kleiner Pilz (Füllung, Konzept „viele kleine Pilze“) in der Hutfarbe `color` */
export function kleinPartsOf(color: number): Part[] {
  const hut = HUETE[color % HUETE.length]!;
  return [box(0.12, 0, 0.22, STIEL.side, STIEL.top), box(0.42, 0.22, 0.14, hut.side, hut.top)];
}

/** Stellen im Hain relativ zur Figur auf einem Raster je `step` Felder, versetzt um `jitter`, ohne die Mitte */
export function spotsOf(step: number, jitter: number, salt: number): [number, number][] {
  const { rx, ry } = PILZE.shape;
  const out: [number, number][] = [];
  let i = salt * 7919;
  for (let gy = -ry; gy <= ry; gy += step)
    for (let gx = -rx; gx <= rx; gx += step) {
      i++;
      const dx = gx + Math.round((hash(i) * 2 - 1) * jitter);
      const dy = gy + Math.round((hash(i + 5003) * 2 - 1) * jitter);
      if ((dx / rx) ** 2 + (dy / ry) ** 2 >= 1) continue;
      if (Math.max(Math.abs(dx), Math.abs(dy)) <= HAIN.clear) continue;
      out.push([dx, dy]);
    }
  return out;
}

/** Körper der Probe rund um die Figur (x, y) in der Welt `world`: leer ohne `probe`; ohne Zeit, nichts bewegt sich */
export function probeBodies(probe: PilzProbe | null, world: World, x: number, y: number): RideBody[] {
  if (!probe) return [];
  const [cx, cy] = [Math.round(x), Math.round(y)];
  const out: RideBody[] = [];
  const put = (kind: string, n: number, dx: number, dy: number, key: string, parts: Part[]) => {
    const cell = world.cell(cx + dx, cy + dy);
    if (cell.solid) return;
    out.push({ id: `pilze:probe:${kind}:${n}`, key, x: cx + dx, y: cy + dy, z: cell.h, dir: 's', parts, foot: 0 });
  };
  spotsOf(probe.dicht ? HAIN.denseEvery : HAIN.every, HAIN.jitter, 1).forEach(([dx, dy], n) => {
    const [size, color] = [Math.floor(hash(n + 17) * 3), Math.floor(hash(n + 29) * 3)];
    put('riese', n, dx, dy, `pilze:probe:riese:${size}:${color}`, riesePartsOf(size, color));
  });
  if (probe.dicht)
    spotsOf(HAIN.small, HAIN.jitter, 2).forEach(([dx, dy], n) => {
      const color = Math.floor(hash(n + 41) * 3);
      put('klein', n, dx, dy, `pilze:probe:klein:${color}`, kleinPartsOf(color));
    });
  return out;
}
