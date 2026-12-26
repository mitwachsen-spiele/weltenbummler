// Garten oben von innen – die Wesen (#255 X1; Hub-Seite „Der Garten oben“, Wesen: „die Knospis auf den Moosstufen, die
// Tropfis am Teich und die große Sonnenblume … Gegossen und geweckt, nie gesammelt“). Wo sie stehen und was sie tun; die
// Regeln dafür sind neutral (mitwachsen-inside-wesen.ts, wie die Wesen der Pyramide), Bild und Ton liegen in
// mitwachsen-garten-wesen-look.ts.
// Schritt b bringt das erste Wesen: die Tropfis, kleine Wassertropfen-Wesen. Ihr Teich liegt im Glashaus (Schritt c);
// schon im Wurzeltunnel wohnen zwei an der Tropfquelle (A), denn dort holt Jonas wie am Teich Wasser (Hub-Seite:
// „An der Tropfquelle oder am Tropfi-Teich Wasser holen“). Einer sitzt gleich neben der Quelle, der andere hüpft auf einer
// kurzen Bahn an der Wand des Nebenraums auf und ab, nie auf Jonas zu, nie hinter ihn; ist er nah, wartet er. Läuft
// Jonas hinein, hüpft ein Tropfi einmal in die Höhe („plip“), dann ruht er wieder. Jonas darf ihnen folgen, gesammelt
// werden sie nie; keiner steht im Weg zu Tür, Treppe oder Quelle.
// Seit Schritt c (#255 X1c) die Knospis auf den Moosstufen und zwei weitere Tropfis an ihrem Teich im Glashaus:
// - Knospis (Hub-Seite: „runde Blütenknospen mit Gesicht … Auf jeder Moosstufe schlafen Knospis“): auf jedem Erdhügel
//   `h` eine, zehn auf den drei Stufen, jede mit eigener Farbe, die oben aus der Knospe lugt. Sie schlafen und stehen
//   fest auf ihrem Hügel (der Hügel ist fest, sie rollen nie). Läuft Jonas in einen Hügel, blinzelt die Knospi, reckt
//   sich, gähnt leise („mmh“) und schläft weiter. Geweckt und gegossen werden sie mit der Geschichte (Schritt d).
// - Tropfis am Teich: einer sitzt auf einem Seerosenblatt gleich am Fund C, einer hüpft auf den Blättern der vorderen
//   Reihe hin und her; Jonas kann am Ufer neben ihm hergehen. Beide antworten wie die an der Quelle.
// Seit Schritt d (#255 X1d) die große Sonnenblume hinten im Garten (Hub-Seite: „die große Sonnenblume, die am Ende
// aufwacht und gähnt“): Sie steht fest auf ihren vier Feldern `O` mit dem Gesicht zur Wurzeltreppe, schläft, bis die
// Geschichte erzählt ist (mitwachsen-garten-geschichte.ts), und antwortet wie jedes Wesen auf Hineinlaufen: schlafend
// nickt sie und brummt leise, offen gähnt sie und lächelt. Gegossen werden die Knospis seit Schritt d (die Geschichte).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Garten oben: Tür und Zone 1 (#255 X1b)“, „Garten oben: Zonen
// 2 und 3 (#255 X1c)“ und „Garten oben: Zone 4 und die Geschichte (#255 X1d)“)

import type { BeingKind, BeingPlan, Beings } from '../../mitwachsen-inside-wesen';
import { dirOf } from '../../mitwachsen-inside-look';
import { planCells, placeMap } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { GARTEN_PLACE } from './mitwachsen-garten';
import { GARTEN_BUILT } from './mitwachsen-garten-bau';

/** Die Arten der Wesen im Garten (seit Schritt b die Tropfis, seit c die Knospis, seit d die Sonnenblume) */
export type GartenArt = 'tropfi' | 'knospi' | 'sonnenblume';

/**
 * Was jede Art tut (Takte zu 100 ms): Ein Tropfi hüpft 1,5 s lang (hoch, kurz oben, wieder herab) und hüpft auf seiner
 * Bahn alle 2,5 bis 4 s ein Feld weiter (nie im Takt). Eine Knospi antwortet 3 s lang (blinzeln, recken, gähnen,
 * wieder einschlafen) und rollt nie. Die Sonnenblume antwortet 3 s lang (nicken oder gähnen) und steht fest
 */
export const GARTEN_ARTEN: Readonly<Record<GartenArt, BeingKind>> = {
  tropfi: { answer: 15, roll: { every: 25, spread: 15 } },
  knospi: { answer: 30 },
  sonnenblume: { answer: 30 },
};

/**
 * Die Farben, die oben aus den Knospen lugen (die Blüte darin), reihum je Knospi: Lila, Rosa, Himmelblau, Sonnengelb
 * (hell und kühl, nie wie das Gold der Aktionen), Mint, Weiß. Kein Rot
 */
export const KNOSPI_BLUETEN = ['#c9a6ff', '#ffb3dc', '#9fd4ff', '#fff2a8', '#a8f0cf', '#f6f2ff'] as const;

/**
 * Ein Wesen im Plan: Zone, Felder (Spalte, Zeile wie im Text) und Blick im Plan (`look`: wohin es schaut, als Schritt
 * Spalte, Zeile); mit `lane` hüpft es auf dieser Bahn (das erste Feld ist sein Platz zu Beginn)
 */
export type GartenWesenPlan = {
  readonly id: string;
  readonly kind: GartenArt;
  readonly floor: string;
  readonly at: readonly [number, number];
  readonly look: readonly [number, number];
  readonly lane?: readonly (readonly [number, number])[];
  /** weitere Felder, die es einnimmt (die Sonnenblume steht auf 2 × 2) */
  readonly more?: readonly (readonly [number, number])[];
};

/** Die Knospis: auf jedem Erdhügel `h` der Moosstufen eine, mit dem Gesicht nach unten zur Treppe, woher Jonas kommt */
const KNOSPIS: readonly GartenWesenPlan[] = planCells(GARTEN_PLACE, 'moosstufen', 'h').map(([c, r], i) => ({
  id: `knospi-${i + 1}`,
  kind: 'knospi',
  floor: 'moosstufen',
  at: [c, r],
  look: [0, 1],
}));

/**
 * Die Wesen des Gartens: im Wurzeltunnel zwei Tropfis an der Tropfquelle `Q` (Spalte 4, Zeile 13). Einer sitzt rechts
 * neben ihr und schaut in den Nebenraum hinein (Spalte 5, Zeile 13), der andere hüpft an der rechten Wand des
 * Nebenraums auf und ab (Spalte 6, Zeilen 14 bis 16) und schaut zur Quelle; die Spalten 3 bis 5 bleiben frei, der Weg zur
 * Quelle ist offen. Seit Schritt c die Knospis auf den Moosstufen (`KNOSPIS`) und im Glashaus zwei Tropfis am Teich
 * (Zeilen 15 und 16, Spalten 8 bis 11): einer sitzt auf dem Blatt gleich über dem Fund `C` (Spalte 8, Zeile 16) und
 * schaut zu ihm, einer hüpft auf der vorderen Reihe (Spalten 9 bis 11, Zeile 16), am Ufer davor geht Jonas mit. Seit
 * Schritt d hinten im Garten die Sonnenblume
 */
export const GARTEN_WESEN_PLAN: readonly GartenWesenPlan[] = [
  { id: 'tropfi-quelle', kind: 'tropfi', floor: 'wurzeltunnel', at: [5, 13], look: [0, 1] },
  {
    id: 'tropfi-hupf',
    kind: 'tropfi',
    floor: 'wurzeltunnel',
    at: [6, 14],
    look: [-1, 0],
    lane: [
      [6, 14],
      [6, 15],
      [6, 16],
    ],
  },
  ...KNOSPIS,
  { id: 'tropfi-teich', kind: 'tropfi', floor: 'glashaus', at: [8, 16], look: [0, 1] },
  {
    id: 'tropfi-blatt',
    kind: 'tropfi',
    floor: 'glashaus',
    at: [11, 16],
    look: [0, 1],
    lane: [
      [11, 16],
      [10, 16],
      [9, 16],
    ],
  },
  // seit Schritt d: die Sonnenblume auf ihren vier Feldern `O` (Spalten 18 und 19, Zeilen 6 und 7), Gesicht nach unten
  // zur Wurzeltreppe `W`, woher Jonas kommt
  {
    id: 'sonnenblume',
    kind: 'sonnenblume',
    floor: 'garten',
    at: [18, 7],
    look: [0, 1],
    more: [
      [19, 7],
      [18, 6],
      [19, 6],
    ],
  },
];

/** Die Farbe der Blüte einer Knospi (aus ihrer Kennung `knospi-<n>`, reihum `KNOSPI_BLUETEN`) */
export function knospiBluete(id: string): string {
  const n = Number(id.slice(id.lastIndexOf('-') + 1)) || 1;
  return KNOSPI_BLUETEN[(n - 1) % KNOSPI_BLUETEN.length]!;
}

const MEMO = new WeakMap<World, readonly BeingPlan[]>();

/** Die Wesen des gebauten Gartens auf der Karte (ohne Innenraum keine; nur in gebauten Zonen; je Welt einmal) */
export function gartenWesenOf(world: World): readonly BeingPlan[] {
  const memo = MEMO.get(world);
  if (memo) return memo;
  const map = placeMap(world, 'garten', GARTEN_PLACE);
  const out: BeingPlan[] = [];
  if (map)
    for (const w of GARTEN_WESEN_PLAN) {
      if (!GARTEN_BUILT.some((f) => f.id === w.floor)) continue;
      const here = map(w.floor, w.at[0], w.at[1]);
      const dir = dirOf(here, map(w.floor, w.at[0] + w.look[0], w.at[1] + w.look[1]));
      if (!dir) continue;
      const lane = w.lane?.map(([c, r]) => map(w.floor, c, r));
      const more = (w.more ?? []).map(([c, r]) => map(w.floor, c, r));
      out.push({ id: w.id, kind: w.kind, cells: [here, ...more], dir, ...(lane && { lane }) });
    }
  MEMO.set(world, out);
  return out;
}

/** Die Wesen des Gartens für die neutralen Regeln (`withBeings`) und das Bild */
export const GARTEN_WESEN: Beings = { pack: 'garten', realm: 'garten', kinds: GARTEN_ARTEN, of: gartenWesenOf };
