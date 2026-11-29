// Wolkenschafe bauen und Sternchen 1–9 (#35, Nachtrag in docs/games/wolkenwelt.md) – rein, ohne DOM. Bauen, was bleibt:
// Auf der Hüpfwolke liegen drei Wolkenhaufen (`'cloudheap'`, fest wie ein Busch, `note`: seine Nummer 0 … 2). Jedes
// Hineinlaufen lässt ihn wachsen (`sheep` mit der neuen Stufe), beim dritten Mal steht ein Wolkenschaf da, das bleibt
// und blökt (`bleat`, auch bei jedem weiteren Hineinlaufen); gleich gespeichert in `packs.wolken.schafe`
// (mitwachsen-wolken-save.ts), wie die Schneemänner im Eis. Zahlen: Auf der Sternwolke liegt ein Pfad aus neun flachen
// Sternchen (`'numstar'`, begehbar, `note`: die Zahl 1 … 9); betritt die Figur eines, klingt es, höher mit der Zahl, und
// zeigt seine Ziffer (`numstar`), wie die Zahlen-Fähnchen im Eis; nichts wird gespeichert. Beide sind Sehenswürdigkeiten:
// die Haufen, bis der erste gewachsen ist, die Sternchen, bis eines geklungen hat (gelockt wird nur auf der Sternwolke,
// dorthin führen die Halte der Trage-Wölkchen). Gesetzt werden beide vor der Suche, was man erreicht (dort wohnt kein
// Tier). Bild und Ton: mitwachsen-schafe-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Wolkenschafe und Sternchen)

import type { Point } from '../../../../data/games/mitwachsen';
import { WOLKEN, WOLKEN_COLORS } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import type { Cell } from '../../mitwachsen-cell';
import { lookUp } from '../../mitwachsen-listen';
import type { WorldRules } from '../../mitwachsen-pack-types';
import { cellsOf, type Sight } from '../../mitwachsen-sight';
import type { World } from '../../mitwachsen-world';
import { wolkenField } from './mitwachsen-ferry';
import { SHEEP, heapAt, withHeap } from './mitwachsen-wolken-save';

const key = (x: number, y: number) => `${x},${y}`;
/** So lange schauen die Tiere ringsum zu (Takte), wenn ein Wolkenhaufen wächst */
const WATCH = 20;

/** Abbildung [quer, vom Tor weg] → Feld der Wolkenwelt */
type At = (across: number, out: number) => Point;

/** Freier Wolkenboden auf der Höhe `h`: nichts darauf, nicht fest, kein Garten, keine Plattform, keine Schleife */
const free = (c: Cell | undefined, h: number): c is Cell =>
  !!c &&
  c.ground === 'cloud' &&
  c.region === 'wolken' &&
  c.h === h &&
  !c.deco &&
  !c.solid &&
  !c.garden &&
  !c.portal &&
  !c.lane;

/** Erst der Platz selbst, dann seine Nachbarn (auch schräg), die nächsten zuerst */
const NEAR: readonly (readonly [number, number])[] = [
  [0, 0],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

/**
 * Wolkenhaufen und Sternchen in die Karte setzen (aus `buildWolken`, vor der Suche, was man erreicht): je Haufen der
 * Platz aus `WOLKEN.heaps` oder das nächste freie Feld daneben auf der Hüpfwolke; je Sternchen genau sein Platz aus
 * `WOLKEN.stars` auf der Sternwolke (ist er nicht frei, fehlt die Zahl, wie bei den Fähnchen)
 */
export function placeFlock(at: At, map: Map<string, Cell>, put: (p: Point, c: Cell) => void) {
  const { huepf, stern } = WOLKEN.isles;
  WOLKEN.heaps.forEach(([du, dv], n) => {
    for (const [a, b] of NEAR) {
      const p = at(huepf.at[0] + du + a, huepf.at[1] + dv + b);
      const c = map.get(key(...p));
      if (!free(c, huepf.h)) continue;
      put(p, { ...c, deco: 'cloudheap', solid: true, note: n });
      return;
    }
  });
  WOLKEN.stars.forEach(([du, dv], i) => {
    const p = at(stern.at[0] + du, stern.at[1] + dv);
    const c = map.get(key(...p));
    if (free(c, stern.h)) put(p, { ...c, deco: 'numstar', note: i + 1 });
  });
}

/**
 * Die Figur läuft in einen Wolkenhaufen: Er wächst um eine Stufe (`sheep`, gleich gespeichert), die Figur bleibt
 * stehen, die Tiere ringsum schauen zu; ist er schon ein Wolkenschaf, blökt es (`bleat`). Die Figur betritt ein
 * Sternchen: Es klingt und zeigt seine Ziffer (`numstar`), sie läuft weiter
 */
export const flockBump: WorldRules['bump'] = (s, c, x, y, events, { walks }) => {
  if (c.deco === 'cloudheap' && c.note !== undefined) {
    const stage = heapAt(s.packs, c.note);
    lookUp(s, WATCH);
    if (stage >= SHEEP) events.push({ type: 'bleat', x, y });
    else {
      s.packs = withHeap(s.packs, c.note, stage + 1);
      events.push({ type: 'sheep', x, y, stage: stage + 1 });
    }
    return true;
  }
  if (walks && c.deco === 'numstar' && c.note) events.push({ type: 'numstar', x, y, n: c.note });
  return false;
};

/** Die Wolkenhaufen einer Welt (Feld und Nummer), vom Bett aus gesucht, je Welt einmal */
export const heapsIn = (world: World): { at: Point; n: number }[] =>
  cellsOf(world, 'wolken', 'wolkenhaufen', (c) => c.deco === 'cloudheap').map((at) => ({
    at,
    n: world.cell(...at).note ?? -1,
  }));

const stars = new WeakMap<World, readonly Point[]>();
/**
 * Die Sternchen einer Welt (in der Reihe ihrer Zahlen), je Welt einmal. Nicht über `cellsOf`: Den Boden der Sternwolke
 * umschließt ihr Wulst, die Suche vom Bett käme nie hin
 */
export function starsIn(world: World): readonly Point[] {
  let out = stars.get(world);
  if (out) return out;
  const at = wolkenField(world);
  const { stern } = WOLKEN.isles;
  out = at
    ? WOLKEN.stars
        .map(([du, dv]) => at(stern.at[0] + du, stern.at[1] + dv))
        .filter((p) => world.cell(...p).deco === 'numstar')
    : [];
  stars.set(world, out);
  return out;
}

/** Steht (x, y) auf der Sternwolke (samt Wulst)? */
export function onStarCloud(world: World, x: number, y: number): boolean {
  const at = wolkenField(world);
  if (!at) return false;
  const { stern } = WOLKEN.isles;
  const [mx, my] = at(...stern.at);
  return Math.hypot(x - mx, y - my) < stern.r;
}

const HEAPS = 'wolken:wolkenhaufen';
const STARS = 'wolken:sternchen';

/**
 * Sehenswürdigkeiten: die Wolkenhaufen (es lockt der nächste, der noch kein Wolkenschaf ist; gefunden mit dem ersten
 * Wachsen) und die Sternchen (gefunden mit dem ersten Klang; gelockt wird erst auf der Sternwolke, über den Himmel führt
 * kein Weg, dorthin locken die Halte der Trage-Wölkchen). Kein Gold beim Hinführen
 */
export const FLOCK_SIGHTS: readonly Sight[] = [
  {
    id: HEAPS,
    cells: (world, s) => heapsIn(world).flatMap((h) => (heapAt(s.packs, h.n) < SHEEP ? [h.at] : [])),
    call: (_, [x, y]) => ({ type: 'sheep', x, y, stage: 1 }),
    color: WOLKEN_COLORS.face[0], // auf der hellen Karte der Wolken gut zu sehen
    marks: (world, s) => (s.found.includes(HEAPS) ? heapsIn(world).map((h) => h.at) : []), // auch die fertigen Schafe
  },
  {
    id: STARS,
    cells: starsIn,
    ready: (s, world) => onStarCloud(world, s.player.x, s.player.y),
    call: (world, [x, y]) => ({ type: 'numstar', x, y, n: world.cell(x, y).note ?? 1 }),
    color: WOLKEN_COLORS.star[0],
  },
];
