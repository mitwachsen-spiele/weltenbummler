// Rand der Kristallgrotte: Tiefstein mit Felsbuckeln (Issue 124, Spieltest vom 05.12.2026) – rein, im Welt-Paket der
// Höhlenwelt, nach dem Muster der Eis-Welt (worlds/eis/mitwachsen-ice-rim.ts, Issue 37). Die Felswände trugen oben
// dasselbe zarte Lila-Grau wie der Grottenboden: In 2D war die Oberseite der Wand genau die Farbe des Bodens, in 3D kaum
// heller. Darum ist die innerste Reihe der Wände (`Cell.rim`: jede Felswand mit einem offenen Nachbarn der Grotte, auch
// schräg; auch was unerreichbar war und zu Fels wurde, auch der Glitzergang der Grubenbahn, solange er Fels ist) dunkler
// Tiefstein in Nachtlila, eine Farbe, die es auf dem Boden nie gibt, mit runden Felsbuckeln obenauf (keine Spitzen:
// Stalagmiten stehen auf dem Boden und sind hoch und spitz, die Buckel sind flach und rund). Die Wand dahinter bleibt in
// den Schichten des Höhlentors. Höhen und Felder bleiben, wie sie waren, auch in alten Spielständen; nichts leuchtet.
// Gräbt der Maulwurf den Glitzergang, wird der Fels dort Boden ohne Rand (mitwachsen-funkel.ts, `layGrube`); danach
// markiert das Paket der Höhle die Felswände neben dem neuen Boden (`settleCaveRim`, `WorldPack.settle`).
// Regel für alle Ränder: docs/specs/mitwachsen.md (Abschnitt „Welt“)

import { GROTTE_COLORS } from '../../../../data/games/worlds/hoehle/mitwachsen-grotte';
import type { Cell } from '../../mitwachsen-cell';
import type { Laid } from '../../mitwachsen-pack-types';
import type { Box } from '../../mitwachsen-view';
import { isWall } from './mitwachsen-glow';

const key = (x: number, y: number) => `${x},${y}`;
const N8 = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => [dx, dy] as const)).filter(([dx, dy]) => dx || dy);

/** Offen: ein Feld der Grotte, das nicht fest ist (Boden oder Wasser) */
const open = (c: Cell | undefined) => !!c && c.region === 'hoehle' && !c.solid;

/** Die innerste Reihe der Felswände unter den Feldern `realm` markieren (`map` wird geändert); liefert ihre Felder */
export function markCaveRim(realm: Iterable<string>, map: Map<string, Cell>): string[] {
  const out: string[] = [];
  for (const k of realm) {
    const c = map.get(k);
    if (!c || !isWall(c) || c.rim) continue;
    const [x, y] = k.split(',').map(Number) as [number, number];
    if (!N8.some(([dx, dy]) => open(map.get(key(x + dx, y + dy))))) continue;
    out.push(k);
  }
  for (const k of out) map.set(k, { ...map.get(k)!, rim: true }); // erst danach: das Merkmal ändert nichts an `open`
  return out;
}

/**
 * Nach dem Legen aller Pakete (`WorldPack.settle`): die innerste Reihe der Felswände neu bestimmen, denn die Grubenbahn
 * macht aus dem Fels des Glitzergangs Boden (die Klippen daneben grenzen dann an offene Grotte) und stellt Zaunkristalle
 * auf den Boden (eine Wand, deren einziger offener Nachbar dort lag, ist nicht mehr die innerste Reihe). Vor dem Graben
 * ändert es nichts (`markCaveRim` lief schon beim Bauen)
 */
export function settleCaveRim({ map }: Pick<Laid, 'map'>): void {
  for (const [k, c] of map) {
    if (!c.rim || !isWall(c)) continue;
    const [x, y] = k.split(',').map(Number) as [number, number];
    if (!N8.some(([dx, dy]) => open(map.get(key(x + dx, y + dy))))) map.set(k, { ...c, rim: undefined });
  }
  markCaveRim([...map.keys()], map);
}

/**
 * Felsbuckel auf einem Feld des Tiefsteins: zwei oder drei flache, runde Buckel verschiedener Größe, fest aus der Lage,
 * jeder aus einem breiten Fuß und einer schmaleren, etwas helleren Kuppe (rund im Blockstil). Für 2D und 3D dieselben
 * Quader; sonst null (die Ansicht zeichnet wie bisher)
 */
export function knobBoxes(c: Cell, x: number, y: number): Box[] | null {
  if (!c.rim || c.biome !== 'hoehle') return null;
  const n = (((x * 73856093) ^ (y * 19349663)) >>> 0) % 4;
  const { side, top, knob } = GROTTE_COLORS.wall;
  const hump = (dx: number, dy: number, w: number, h: number): Box[] => [
    [x + dx, y + dy, c.h, w, w, h, side, top],
    [x + dx + w * 0.2, y + dy + w * 0.2, c.h + h, w * 0.6, w * 0.6, h * 0.45, top, knob],
  ];
  return [
    ...hump(0.06 + 0.04 * n, 0.1 + 0.03 * n, 0.36, 0.2 + 0.03 * n),
    ...hump(0.56, 0.5 - 0.04 * n, 0.36 + 0.02 * n, 0.26 - 0.02 * n),
    ...(n % 2 ? [] : hump(0.62 - 0.05 * n, 0.08, 0.26, 0.15)),
  ];
}
