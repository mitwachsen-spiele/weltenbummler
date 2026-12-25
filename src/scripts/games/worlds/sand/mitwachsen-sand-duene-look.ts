// Aussehen der weichen Dünen im Inneren der Wüstenwelt (#217 Review B, mitwachsen-sand-duene.ts), gleich für 2D und 3D –
// rein, ohne DOM und Three.js. Gebaut wie der Hang der Sandberge am Rand (`quarterBox`, `hangTone`, `HANG_MASS` aus
// mitwachsen-sand-berg-look.ts): je Feld mit `Cell.swell` vier geneigte Viertel als glatte Stücke (`Ribbon`) über den
// 3 × 3 Punkten des Hangs (`swellSurface`), oben je Viertel ein Ton nach der Neigung zur Sonne aus `SAND_COLORS.duene`
// (eben: der Ton des Sands, auf dem man steht; in 3D halb so weit, dort schattiert schon das Licht, `TONE_3D`), ohne
// helle Kante und ohne Schattenwurf. Auf einem Feld freier Sand am
// Fuß nur die Viertel, die steigen (die ebenen zeichnet der Kern als Sand); unter einer Düne in 2D eine Säule bis knapp
// unter den Hang (2D zeichnet die Reihen nur bis zum Rand des Erkundeten). Steht vor dem Feld (bis `SEE_ROWS` Reihen nach
// Norden) ein Feld, auf dem man tiefer steht, ist der Hang Laub-artig durchscheinend (`see`): Die Figur hinter einer
// Düne scheint durch (2D `View2D.crowns`, 3D der Durchblick des Shaders). Keine Terrassen, keine Kisten.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Weiche Dünen)

import { SAND_COLORS as C } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import type { Cell } from '../../mitwachsen-cell';
import type { Box } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import type { Fine } from '../../../../lib/games/front';
import { HANG_MASS, hangTone, quarterBox, type DuneView } from './mitwachsen-sand-berg-look';
import { swellSurface } from './mitwachsen-sand-duene-hang';
import { key } from './mitwachsen-sand-hang';

/** So viele Reihen nach Norden kann eine Düne die Figur verdecken (Kamera aus Süden; die Dünen sind höchstens 3 hoch) */
export const SEE_ROWS = 3;
/**
 * Gelände wie am Rand (ohne helle Oberkante), dazu in 3D ohne Schattenwurf auch dort, wo es durchscheint: Die Dünen sind
 * flach, ihr Schatten wäre kaum zu sehen und kostete in 3D Bildrate (gemessen)
 */
export const DUENE: Fine = { plain: true, noShadow: true };
/** Ein Viertel am Fuß steigt, wenn ein Punkt so viel über dem Feld liegt (Blöcke); sonst zeichnet der Kern den Sand */
const RISE = 1e-6;
/** Höhe, mit der `hangTone` rechnet: der mittlere Ton, nicht heller nach oben (eben = der Sand, auf dem man steht) */
const LEVEL = 3.5;
/** Stelle des ebenen Tons in `SAND_COLORS.duene` */
export const FLAT_TONE = 3;
/**
 * So weit weicht der Ton eines Viertels in 3D vom ebenen ab wie in 2D (Anteil): Das Licht der Szene schattiert den Hang
 * dort schon nach seiner Neigung, mit dem vollen Ton läge er doppelt im Schatten (harte, dunkle Dreiecke)
 */
export const TONE_3D = 0.5;

/** Ton (Stelle in `SAND_COLORS.duene`) eines Viertels mit den Höhen a, b, c, d (wie `hangTone`) in der Ansicht `view` */
export function duneTone(a: number, b: number, c: number, d: number, view: DuneView): number {
  const t = hangTone(a, b, c, d, LEVEL);
  return view === '3d' ? Math.round(FLAT_TONE + (t - FLAT_TONE) * TONE_3D) : t;
}

/** Steht man auf dem Feld (nicht fest, kein Wasser, kein Tor)? */
const stand = (c: Cell) => !c.solid && !c.gate && c.ground !== 'water';

/**
 * Kann der Hang des Felds (x, y) mit der Oberkante `top` etwas verdecken: steht man `s` Reihen nördlich (bis `SEE_ROWS`)
 * auf einem Feld, dessen Boden mindestens `s` Blöcke tiefer liegt? Flacher sieht die Kamera von schräg oben darüber
 * hinweg (die Figur ist gut einen Block hoch); nur dort scheint der Hang durch (in 3D kostet das Durchscheinen Bildrate)
 */
export function hidesBehind(world: World, x: number, y: number, top: number): boolean {
  for (let s = 1; s <= SEE_ROWS; s++) {
    const n = world.cell(x, y - s);
    if (stand(n) && n.h <= top - s + RISE) return true;
  }
  return false;
}

/** Quader eines Felds mit `swell` (ohne Zwischenspeicher): Säule (nur 2D, nur unter einer Düne) und Viertel des Hangs */
function build(world: World, c: Cell, x: number, y: number, view: DuneView): Box[] {
  const base = c.swell ?? c.h;
  const s = swellSurface(world, x, y);
  const P = (i: number, j: number) => s[j * 3 + i]!;
  const dune = c.h > base;
  const see = hidesBehind(world, x, y, Math.max(...s)) ? ('see' as const) : undefined;
  const out: Box[] = [];
  const low = Math.min(...s) - HANG_MASS.sink;
  if (dune && view === '2d' && low - base > HANG_MASS.sink)
    out.push([x, y, base, 1, 1, low - base, C.duene[0], C.duene[3], see, DUENE]);
  for (const j of [0, 1])
    for (const i of [0, 1]) {
      const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)] as const;
      if (!dune && Math.max(...q) <= c.h + RISE) continue; // eben am Fuß: Sand des Kerns
      const tone = C.duene[duneTone(q[0], q[1], q[2], q[3], view)]!;
      out.push(quarterBox(x, y, i, j, q, 0, [C.duene[0], tone], see, false, DUENE));
    }
  return out;
}

const cache = new WeakMap<World, Map<string, readonly Box[]>>();

/**
 * Quader des weichen Hangs eines Felds mit `Cell.swell` bei (x, y) für 2D und 3D (`view`: die Säule nur in 2D); ohne
 * `swell` keine. Je Welt, Feld und Ansicht einmal gerechnet
 */
export function swellBoxes(world: World, c: Cell, x: number, y: number, view: DuneView = '2d'): readonly Box[] {
  if (c.swell === undefined) return [];
  let byField = cache.get(world);
  if (!byField) cache.set(world, (byField = new Map<string, readonly Box[]>()));
  const k = `${key(x, y)},${c.h},${c.swell},${view}`;
  let got = byField.get(k);
  if (!got) byField.set(k, (got = build(world, c, x, y, view)));
  return got;
}
