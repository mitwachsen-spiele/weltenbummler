// Die Flaschenpost der Wasserwelt als Körper (#235 W6, Regeln in mitwachsen-wasser-orte.ts), gleich für 2D und 3D –
// rein, ohne DOM und Three.js: Die Flasche liegt am Strand, solange sie da ist (nach drei Nächten); liest das Kind sie,
// steigt eine Postkarte aus Creme mit Rand in Meertürkis auf, darauf von der Seite ein Tier aus einer anderen Welt, das
// das Kind schon getroffen hat (der Reihe nach; ohne eins der Hase der Lichtung), und sinkt am Ende wieder. Still.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Orte)

import { SPECIES, speciesOf, type SpeciesId } from '../../../../data/games/mitwachsen';
import { WASSER_SPECIES } from '../../../../data/games/mitwachsen-wasser';
import { WASSER_COLORS as C } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import type { Part } from '../../../../lib/games/front';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { postLies, type Answer, type Orte } from './mitwachsen-wasser-orte';
import { cube, ease, model, scaled, still } from './mitwachsen-wasser-orte-kit';

/* ---------- Flaschenpost ---------- */

/** Die Flasche liegt quer im Sand: Glas, Hals, Korken, darin das gerollte Papier */
const bottleParts = (): Part[] => [
  [-0.3, -0.11, 0, 0.46, 0.22, 0.2, C.flasche[0], C.flasche[1]],
  [0.16, -0.06, 0.05, 0.14, 0.12, 0.11, C.flasche[0], C.flasche[1]],
  [0.3, -0.05, 0.06, 0.07, 0.1, 0.09, C.korken[0], C.korken[1]],
  cube(-0.2, -0.05, 0.2, 0.28, 0.1, 0.008, C.papier),
];

/** Welches Tier die Karte `n` zeigt: der Reihe nach die Arten anderer Welten, die das Kind getroffen hat; sonst der Hase */
export function cardSpecies(met: readonly string[], n: number): SpeciesId {
  const seen: SpeciesId[] = [];
  for (const id of met) {
    const s = speciesOf(id);
    if (s && !Object.hasOwn(WASSER_SPECIES, s) && !seen.includes(s)) seen.push(s);
  }
  return seen.length ? seen[n % seen.length]! : 'hase';
}

/** Breite und Höhe der Postkarte (Felder) */
export const CARD = { w: 1.5, h: 1.05 } as const;

/** Die Postkarte (zur Kamera, `dir` 's'): Creme mit Rand in Meertürkis, Briefmarke oben rechts, das Tier davor */
function cardParts(species: SpeciesId): Part[] {
  const { w, h } = CARD;
  const [ks, kt] = C.karte;
  const rim = C.karteRand;
  const out: Part[] = [
    [0, -w / 2, 0, 0.03, w, h, ks, kt],
    cube(0.03, -w / 2, 0, 0.01, w, 0.05, rim),
    cube(0.03, -w / 2, h - 0.05, 0.01, w, 0.05, rim),
    cube(0.03, -w / 2, 0.05, 0.01, 0.05, h - 0.1, rim),
    cube(0.03, w / 2 - 0.05, 0.05, 0.01, 0.05, h - 0.1, rim),
    cube(0.03, -w / 2 + 0.1, h - 0.27, 0.012, 0.17, 0.17, C.marke),
  ];
  const sp = SPECIES[species];
  // das Tier mitten auf der Karte, von der Seite gesehen (wie gemalt: seine Länge längs der Karte, flach davor), so
  // groß, wie es auf ihr Platz hat
  const parts = scaled(sp.parts, 1);
  const top = Math.max(...parts.map((q) => q[2] + q[5]));
  const wide = Math.max(...parts.map((q) => Math.max(Math.abs(q[0]), Math.abs(q[0] + q[3]))));
  const s = Math.min((h - 0.3) / top, (w / 2 - 0.2) / wide);
  return [
    ...out,
    ...scaled(sp.parts, s).map(
      ([f, r, z, l, wd, ht, ...rest]) =>
        [0.06 + (r + 0.5 * s) * 0.2, -f - l, z + 0.15, wd * 0.2, l, ht, ...rest] as unknown as Part,
    ),
  ];
}

/** Die Flaschenpost am Strand, solange sie liegt; liest das Kind sie, steigt die Karte auf */
export function postBodies(state: State, world: World, o: Orte, at: RideAt, a: Answer | undefined): RideBody[] {
  const [x, y] = o.post;
  const z = world.cell(x, y).h;
  if (!a)
    return postLies(state.packs, state.day)
      ? [
          {
            id: 'wasser:flasche',
            key: 'wasser:flasche',
            x,
            y,
            z,
            dir: 'e',
            parts: model('flasche', bottleParts),
            foot: 0.16,
          },
        ]
      : [];
  const species = cardSpecies(state.met, a.n);
  const p = still(at) ? 0.5 : a.p;
  const rise = p < 0.15 ? ease(p / 0.15) : p > 0.9 ? 1 - ease((p - 0.9) / 0.1) : 1;
  return [
    {
      id: 'wasser:karte',
      key: `wasser:karte:${species}`,
      x,
      y: y - 0.4,
      z: z + 0.2 + 2 * rise,
      dir: 's',
      parts: model(`karte:${species}`, () => cardParts(species)),
      foot: 0,
      aloft: true,
    },
  ];
}
