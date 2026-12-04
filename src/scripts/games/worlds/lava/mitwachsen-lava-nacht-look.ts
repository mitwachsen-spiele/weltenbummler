// Gute Nacht in der Lava-Welt (#96, Aufgabe 10 des Plans docs/games/lavawelt.md, Entwurf „Zum Aufhören“), gleich für
// 2D und 3D – rein, ohne DOM und Three.js. Schläft die Figur im Kachelofen-Bett, sagt die Lava-Welt gute Nacht
// (`View2D.goodNight`, unter der Kennung des Stapftopfs, dessen Deckel zuletzt zuklappt), zusammen höchstens
// `BEDTIME.max` s nach dem Schlaflied:
// - Herdplatte: Die Lava dunkelt nachts zu tiefem Bernstein (das macht schon die Herdplatten-Nacht, Aufgabe 9), die
//   Glutbäume leuchten zum Bett.
// - Die Tiere: Jedes Tier zu Hause auf der Wiese liegt auf einem warmen Stein, jede Art gibt noch einmal ganz leise
//   ihren Ton (der erste Ton ihres Rufs).
// - Fünf, vier, drei, zwei, eins: Pünktchen liegt eingerollt auf seinem warmen Stein links neben dem Bett, seine fünf
//   Punkte gehen einer nach dem anderen aus, mit fünf Tönen abwärts; über ihm zählt die Ziffer mit.
// - Letzter Ring: Der Kochtopfberg pustet einen letzten, ganz großen, blassen Ring.
// - Deckel drauf: Unten am See klappt der Stapftopf seinen Deckel zu, „klapp“, der letzte Ton (danach ist er für die
//   Spielseite „aus“, `RideAt.asleep`, und zeigt den Deckel zu, mitwachsen-topf-look.ts).
// Glitzi legt sich ans Fußende und deckt sich mit einem Flügel zu (Paket der Wolkenwelt, er gehört dorthin). Bei
// reduzierter Bewegung kommt dasselbe als ruhiges Bild ohne Wechsel: Pünktchen eingerollt mit Punkten aus, kein Ring,
// keine Ziffer. Der Satz zum Vorlesen steht in src/data/games/worlds/lava/mitwachsen-lava-saetze.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Gute Nacht)

import type { Part } from '../../../../lib/games/front';
import { LAVA_SPECIES, type LavaSpeciesId } from '../../../../data/games/mitwachsen-lava';
import { LAVA, LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { STONE_PARTS, curledParts } from '../../../../data/games/worlds/lava/mitwachsen-puenktchen-model';
import { BEDTIME } from '../../mitwachsen-bedtime';
import type { GoodNight, RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { yardOf } from './mitwachsen-lava';
import { digitBadge } from './mitwachsen-lava-spielorte-look';
import { BERG_AT, CRATER, facing } from './mitwachsen-lava-wetter-look';
import { lavaField } from './mitwachsen-lava-wetter';

/** Kennung, unter der die Lava-Welt gute Nacht sagt: der Stapftopf, dessen Deckel zuletzt zuklappt */
export const NIGHT_ID = 'topf' as const;
/**
 * Ablauf der guten Nacht in s ab ihrem Beginn (`BEDTIME.from` nach dem Einschlafen): die Tiere je `animal` s
 * nacheinander, ab `dots` die fünf Töne abwärts je `gap` s (je ein Punkt aus), ab `ring` der letzte Ring (`rise` s lang),
 * bei `lid` das „klapp“; zusammen unter `BEDTIME.max`
 */
export const NIGHT = { animal: 0.16, dots: 1.45, gap: 0.3, ring: 2.95, rise: 2, lid: 3.4 } as const;

/** Fünf Töne abwärts, A5 G5 E5 D5 C5, je ein Punkt geht aus */
const DOWN = [880, 783.99, 659.25, 587.33, 523.25];
/** „klapp“: ein kurzes, tiefes Klacken aus Metall, darüber ein heller Anschlag */
export const KLAPP: readonly Scored[] = [
  [196, 0.07, 'triangle', 0.06, 0.85, 0],
  [1046.5, 0.03, 'triangle', 0.02, 1, 0.01],
];

/** Arten der Lava-Welt, von denen ein Tier zu Hause wohnt, in der Reihe der Leiste */
const homeSpecies = (state: Pick<State, 'garden'>): LavaSpeciesId[] =>
  (Object.keys(LAVA_SPECIES) as LavaSpeciesId[]).filter((sp) => state.garden.some((g) => g.species === sp));

/**
 * Töne der guten Nacht ab 0 s: je Art, die zu Hause wohnt, ihr erster Ton ganz leise; fünf Töne abwärts; ein weicher
 * tiefer Hauch zum letzten Ring; „klapp“ zuletzt. Hört spätestens bei `BEDTIME.max` auf
 */
export function nightScore(state: Pick<State, 'garden'>): Scored[] {
  const animals = homeSpecies(state).map((sp, i): Scored => {
    const { notes, wave } = LAVA_SPECIES[sp].tone;
    return [notes[0]!, 0.14, wave, 0.018, 1, i * NIGHT.animal];
  });
  return [
    ...animals,
    ...DOWN.map((f, i): Scored => [f, i === 4 ? 0.4 : 0.2, 'sine', 0.035, 1, NIGHT.dots + i * NIGHT.gap]),
    [98, 0.45, 'sine', 0.025, 1.1, NIGHT.ring],
    ...KLAPP.map(([f, l, w, g, sl, d]): Scored => [f, l, w, g, sl, NIGHT.lid + d]),
  ];
}

/** Schläft die Figur im Kachelofen-Bett? */
const inLavaBed = (state: State, world: World) => {
  const bed = world.homes.lava?.bed;
  return !!bed && state.sleeping && world.realm(state.player.x, state.player.y) === 'lava';
};

/** „Gute Nacht, Lava-Welt“ (`View2D.goodNight`): nur im Kachelofen-Bett, sonst undefined */
export function lavaNight(state: State, world: World): GoodNight | undefined {
  return inLavaBed(state, world) ? { id: NIGHT_ID, score: nightScore(state) } : undefined;
}

/** Sekunden seit dem Beginn der guten Nacht (vor ihrem Beginn negativ) */
const since = (state: State, at: RideAt) => (state.tick - state.sleptAt + at.frac) / 10 - BEDTIME.from;

/**
 * Wie viele von Pünktchens Punkten zur Zeit `t` (s ab dem Beginn der guten Nacht) noch leuchten: fünf, bis der erste
 * Ton abwärts klingt, dann je Ton einer weniger; bei reduzierter Bewegung gleich keiner (ruhiges Bild)
 */
export function dotsLit(t: number, reduced: boolean): number {
  if (reduced) return 0;
  return Math.max(0, Math.min(5, 5 - (Math.floor((t - NIGHT.dots) / NIGHT.gap) + 1)));
}

/** Die Ziffer, die über Pünktchen mitzählt (5 … 1), oder undefined (vorher, danach, bei reduzierter Bewegung) */
export function countAt(t: number, reduced: boolean): number | undefined {
  const k = Math.floor((t - NIGHT.dots) / NIGHT.gap);
  return reduced || k < 0 || t > NIGHT.dots + 5 * NIGHT.gap + 0.3 ? undefined : 5 - Math.min(4, k);
}

/** Der letzte große Ring des Kochtopfbergs: weich, blass, ganz groß (Stufe `s` 1 … 4 steigt und wächst) */
const BIG_RINGS = new Map<number, readonly Part[]>();
export function bigRingParts(s: number): readonly Part[] {
  let parts = BIG_RINGS.get(s);
  if (!parts) {
    const back = LAVA.berg[1] - BERG_AT[1];
    const R = 1.6 + 0.7 * s;
    const z = CRATER + 0.8 + s * 1.1;
    const t = 0.42 - 0.04 * s;
    const pale = C.steam.shade;
    parts = Array.from({ length: 14 }, (_, i): Part => {
      const a = (Math.PI * 2 * i) / 14;
      return [-back + R * Math.cos(a) - t, R * Math.sin(a) - t, z, 2 * t, 2 * t, t, pale, pale];
    });
    BIG_RINGS.set(s, parts);
  }
  return parts;
}

/**
 * Körper der guten Nacht je Bild, solange die Figur im Kachelofen-Bett schläft: Pünktchen eingerollt auf seinem warmen
 * Stein (Punkte gehen aus, die Ziffer zählt mit), ein warmer Stein unter jedem Tier der Wiese, der letzte große Ring über
 * dem Kochtopfberg. Sonst leer
 */
export function nightBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  if (!inLavaBed(state, world)) return [];
  const t = since(state, at);
  const [wx, wy] = yardOf(world.homes.lava.bed).warm;
  const z = world.cell(wx, wy).h + 0.2;
  const lit = dotsLit(t, at.reduced);
  const out: RideBody[] = [
    {
      id: 'lava:punkt:nacht',
      key: `lava:punkt:nacht:${lit}`,
      x: wx,
      y: wy,
      z,
      dir: 's',
      parts: curledParts(lit),
      foot: 0,
    },
  ];
  const n = countAt(t, at.reduced);
  if (n)
    out.push({
      id: 'lava:zaehlt',
      key: `lava:zaehlt:${n}`,
      x: wx,
      y: wy,
      z,
      dir: 's',
      parts: digitBadge(n, 1.6),
      foot: 0,
    });
  // ein warmer Stein unter jedem Tier zu Hause in der Lava-Welt (unter dem Tier: eine Reihe davor gezeichnet)
  for (const a of state.animals)
    if (a.mode === 'home' && !a.aloft && world.realm(a.x, a.y) === 'lava' && world.cell(a.x, a.y).garden)
      out.push({
        id: `lava:schlafstein:${a.id}`,
        key: 'lava:schlafstein',
        x: a.x,
        y: a.y,
        z: world.cell(a.x, a.y).h,
        dir: 's',
        parts: STONE_PARTS,
        foot: 0,
      });
  const r = t - NIGHT.ring;
  const g = world.gates.get('lava');
  const field = lavaField(world);
  if (!at.reduced && r >= 0 && r < NIGHT.rise && g && field) {
    const [bx, by] = field(...BERG_AT);
    const s = Math.min(4, 1 + Math.floor((r / NIGHT.rise) * 4));
    out.push({
      id: 'lava:letzter-ring',
      key: `lava:letzter-ring:${s}`,
      x: bx,
      y: by,
      z: 0,
      dir: facing(g.out),
      parts: bigRingParts(s),
      foot: 0,
      sheer: true,
    });
  }
  return out;
}
