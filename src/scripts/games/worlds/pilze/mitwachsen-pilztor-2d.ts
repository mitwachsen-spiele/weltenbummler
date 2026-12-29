// Das Pilztor in 2D (#298 PZ11 Review) – rein, ohne DOM: Die Tür des großen Tors zeichnet der Kern in 2D für jede Welt
// gleich (Flügel aus Holz, Torbogen in den Farben der Welt, mitwachsen-gate-look.ts; so schon vor PZ11). Liegt das Tor
// im Osten oder Westen, sieht man die Flügel von oben kaum: Das Öffnen im Ritual am blauen Pilzhut wäre in 2D nicht zu
// sehen. Darum legt das Paket des Pilzwalds die Ranken auf den Torbogen (Haken `View2D.gate`), wie sie in 3D den
// Durchgang zuwachsen lassen (mitwachsen-gate-pilze.ts: rosa, weiß und türkis, mit leuchtenden Spitzen): je Feld der Tür
// zwei Ranken, die sich ineinander schlingen, mit einer Locke und einer leuchtenden Spitze. Beim Öffnen (`open` aus
// `View2D.ajar`, `pilzAjar`) rollen sie sich von der Mitte her zu den beiden Pfosten hin auf; offen ist der Bogen frei.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Öffnung)

import type { GatePlace } from '../../mitwachsen-world';
import type { Box } from '../../mitwachsen-view';

/** Ranken wie in 3D (mitwachsen-gate-pilze.ts): Seite (dunkel) und Oberseite (hell), leuchtende Spitze */
export const RANKEN = [
  { side: '#a95cc4', top: '#f4b0ee', tip: '#ffd6ff' }, // rosa
  { side: '#9f86cc', top: '#fdfaff', tip: '#fffbe6' }, // weiß
  { side: '#2f8a84', top: '#7fe0d4', tip: '#d4fff8' }, // türkis
] as const;

/** So hoch liegt die Oberkante des Torbogens über dem Boden (`ARCH` + Höhe des Bogens in mitwachsen-gate-look.ts) */
export const ARCH_TOP = 5.9;
/** Halbe Breite des Durchgangs bis an die Pfosten (Felder, `HALF` in mitwachsen-gate-look.ts) */
export const PASS_HALF = 2.5;
/** Geschlossen reichen die Ranken von jedem Pfosten so weit in den Durchgang (über die Mitte: sie schlingen sich dort) */
export const REACH = 3;
/** Dicke einer Ranke (quer und hoch), Abstand der beiden Ranken eines Felds quer zur Tür, wie weit sie sich wiegen */
const THICK = 0.2;
const APART = 0.3;
const WAVE = 0.1;
/** Ein Stück Ranke so lang (entlang der Tür): so viele Stücke ergeben die Welle */
const STEP = 0.25;
/** Hütchen auf den Ranken (wie in 3D: flach, auf der Ranke): Hut (hell, Unterseite) und Stiel */
export const HUETCHEN = { hat: ['#c48ae8', '#8f56c0'], stem: '#efe4d2' } as const;

/**
 * Die Ranken auf dem Torbogen über dem Feld (x, y) der Tür des Pilztors `g` auf Höhe `h`: geschlossen (`open` 0) über
 * den ganzen Durchgang, gewellt, mit Locke und Hütchen je Feld; beim Öffnen von der Mitte her kürzer, am Ende ein
 * Knäuel, das wächst, je weiter sie sich zu den Pfosten hin aufrollen, mit leuchtender Spitze; offen (1) keine
 */
export function rankenBoxes(g: Pick<GatePlace, 'mid' | 'out'>, x: number, y: number, h: number, open: number): Box[] {
  const closed = 1 - Math.max(0, Math.min(1, open));
  if (closed <= 0) return [];
  const across = g.out[1] !== 0; // Tor im Norden oder Süden: die Tür liegt entlang x
  const u = across ? x - g.mid[0] : y - g.mid[1]; // Lage des Felds entlang der Tür (−2 … 2)
  const reach = REACH * closed;
  const rolling = reach < PASS_HALF; // die Ranken der beiden Pfosten berühren sich nicht mehr
  // was von den Ranken der beiden Pfosten über diesem Feld liegt (entlang der Tür, in u), samt Pfosten
  const spans = [
    [-PASS_HALF, -PASS_HALF + reach],
    [PASS_HALF - reach, PASS_HALF],
  ]
    .map(([a, b], s) => [Math.max(a!, u - 0.5), Math.min(b!, u + 0.5), s] as const)
    .filter(([a, b]) => b - a > 0.04);
  const z = h + ARCH_TOP;
  const out: Box[] = [];
  // ein Quader entlang der Tür von `a` bis `b` (in u, im Feld gehalten), quer bei `c` (0 … 1 im Feld), auf Höhe `bz`
  const piece = (
    a: number,
    b: number,
    c: number,
    bz: number,
    w: number,
    hh: number,
    side: string,
    top: string,
    glow?: 'glow',
  ) => {
    const [lo, hi] = [Math.max(a, u - 0.5), Math.min(b, u + 0.5)];
    const along = lo - (u - 0.5);
    const cc = Math.max(w / 2, Math.min(1 - w / 2, c));
    const [bx, by, bw, bd] = across ? [x + along, y + cc - w / 2, hi - lo, w] : [x + cc - w / 2, y + along, w, hi - lo];
    if (hi - lo > 0.01)
      out.push(glow ? [bx, by, bz, bw, bd, hh, side, top, glow] : [bx, by, bz, bw, bd, hh, side, top]);
  };
  const k = Math.round(u) + 3; // je Feld andere Farben
  const rolled = 1 - reach / REACH; // so weit haben sie sich aufgerollt (0 … 1)
  for (const [a, b, s] of spans) {
    const left = s === 0; // die Ranke vom ersten Pfosten (wächst zu größerem u)
    for (const n of [0, 1]) {
      const r = RANKEN[(k + n + s) % RANKEN.length]!;
      const c0 = 0.5 + (n ? APART : -APART) / 2;
      // gewellt: Stück für Stück quer versetzt (die Welle läuft über die Felder weiter)
      for (let t = a; t < b - 1e-9; t += STEP) {
        const c = c0 + WAVE * Math.sin(((t + STEP / 2) / 1) * Math.PI * 2 + n * Math.PI);
        piece(t, Math.min(b, t + STEP), c, z, THICK, THICK, r.side, r.top);
      }
      const m = (a + b) / 2;
      // zu: eine Locke (ein Bogen über der Ranke) und ein Hütchen je Feld, im Wechsel auf den beiden Ranken
      if (!rolling && b - a > 0.5 && n === (k + s) % 2) {
        piece(m - 0.2, m - 0.1, c0, z + THICK, 0.12, 0.22, r.side, r.top);
        piece(m - 0.2, m + 0.2, c0, z + THICK + 0.22, 0.12, 0.1, r.side, r.top);
        piece(m + 0.1, m + 0.2, c0, z + THICK + 0.1, 0.12, 0.12, r.side, r.top);
      } else if (!rolling && b - a > 0.5) {
        piece(m - 0.04, m + 0.04, c0, z + THICK, 0.08, 0.1, HUETCHEN.stem, HUETCHEN.stem);
        piece(m - 0.15, m + 0.15, c0, z + THICK + 0.1, 0.3, 0.07, HUETCHEN.hat[1], HUETCHEN.hat[0]);
      }
      // beim Aufrollen: am Ende ein Knäuel, das wächst, je weiter sie sich aufgerollt haben, die Spitze leuchtet
      const tipAt = left ? -PASS_HALF + reach : PASS_HALF - reach;
      if (rolling && tipAt >= u - 0.5 && tipAt < u + 0.5) {
        const size = 0.22 + 0.3 * rolled;
        const [ca, cb] = left ? [tipAt - size, tipAt] : [tipAt, tipAt + size];
        piece(ca, cb, c0, z + THICK / 2, size, size, r.side, r.top);
        const d = size / 3;
        piece((ca + cb) / 2 - d / 2, (ca + cb) / 2 + d / 2, c0, z + THICK / 2 + size, d, 0.05, r.tip, r.tip, 'glow');
      }
    }
  }
  return out;
}
