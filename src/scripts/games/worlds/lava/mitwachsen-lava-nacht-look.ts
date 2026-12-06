// Gute Nacht in der Lava-Welt (#96, Aufgabe 10 des Plans docs/games/lavawelt.md, Entwurf „Zum Aufhören“), gleich für
// 2D und 3D – rein, ohne DOM und Three.js. Schläft die Figur im Kachelofen-Bett, sagt die Lava-Welt gute Nacht
// (`View2D.goodNight`, unter der Kennung des Stapftopfs, dessen Deckel zuletzt zuklappt), zusammen höchstens
// `BEDTIME.max` s nach dem Schlaflied:
// - Herdplatte: Die Lava dunkelt nachts zu tiefem Bernstein (das macht schon die Herdplatten-Nacht, Aufgabe 9), die
//   Glutbäume leuchten zum Bett.
// - Die Tiere: Wer der Figur folgte, ist beim Einschlafen heimgegangen (wie in jeder Welt); jedes Tier, das in der
//   Lava-Welt schläft (zu Hause oder frei unterwegs), liegt eingerollt auf einem warmen Stein (`Species.curled`) und gibt
//   noch einmal ganz leise seinen Ton (der erste Ton seines Rufs; höchstens acht, die nächsten am Bett).
// - Blick auf den Glutsee: Über dem Bett steht ein Schlafbild, eine weiße Dampfwolke mit dem Glutsee und der Insel.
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
import { LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { KEEPER, STONE_PARTS, curledParts, grow } from '../../../../data/games/worlds/lava/mitwachsen-puenktchen-model';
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

/** So viele Tiere geben zur guten Nacht ihren Ton, die nächsten am Bett zuerst (alle vor den fünf Tönen abwärts) */
export const NIGHT_VOICES = 8;

/**
 * Die Tiere der Lava-Welt, die zur guten Nacht in ihr schlafen, die nächsten am Bett zuerst: wer zu Hause wohnt und wer
 * frei umherläuft (wer der Figur folgte, ist beim Einschlafen heimgegangen, `sleep` in mitwachsen-state.ts); nicht in
 * der Luft
 */
export function sleepers(state: Pick<State, 'animals'>, world: World): State['animals'] {
  const [bx, by] = world.homes.lava?.bed ?? [0, 0];
  return state.animals
    .filter(
      (a) =>
        a.species in LAVA_SPECIES &&
        (a.mode === 'home' || a.mode === 'wander') &&
        !a.aloft &&
        world.realm(a.x, a.y) === 'lava',
    )
    .sort((a, b) => Math.hypot(a.x - bx, a.y - by) - Math.hypot(b.x - bx, b.y - by));
}

/**
 * Töne der guten Nacht ab 0 s: je Tier, das in der Lava-Welt schläft, sein erster Ton ganz leise (höchstens
 * `NIGHT_VOICES`, die nächsten am Bett); fünf Töne abwärts; ein weicher tiefer Hauch zum letzten Ring; „klapp“ zuletzt.
 * Hört spätestens bei `BEDTIME.max` auf
 */
export function nightScore(state: Pick<State, 'animals'>, world: World): Scored[] {
  const animals = sleepers(state, world)
    .slice(0, NIGHT_VOICES)
    .map((a, i): Scored => {
      const { notes, wave } = LAVA_SPECIES[a.species as LavaSpeciesId].tone;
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
  return inLavaBed(state, world) ? { id: NIGHT_ID, score: nightScore(state, world) } : undefined;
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
    const back = 0; // die Mitte des Bergs (seit dem Krater genau an `BERG_AT`)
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
 * Blick auf den Glutsee beim Einschlafen (aus Aufgabe 2): ein Schlafbild über dem Kachelofen-Bett, eine runde weiße
 * Dampfwolke, darin der Glutsee in sanftem Bernstein mit dem Kochtopfberg auf seiner Insel (#125 Aufgabe 2); drei kleine
 * Wölkchen steigen vom Bett
 * zu ihm auf. Ruhig, ohne Wechsel (auch bei reduzierter Bewegung gleich), nichts Rotes, nichts Begehbares
 */
const PX = 0.1;
const LIFT = 1.55;
export const LAKE_DREAM: readonly Part[] = [
  // drei Wölkchen vom Bett hinauf
  [-0.05, 0.12, LIFT - 0.62, 0.1, 0.1, 0.1, C.steam.white, C.steam.white],
  [-0.07, 0.22, LIFT - 0.42, 0.14, 0.14, 0.14, C.steam.white, C.steam.white],
  [-0.08, 0.34, LIFT - 0.2, 0.16, 0.16, 0.16, C.steam.white, C.steam.white],
  // die Wolke: zwei gekreuzte Quader, rund genug, von jeder Seite der Kamera zu sehen
  [-0.15, -0.62, LIFT + PX, 0.3, 1.24, 0.78 - 2 * PX, C.steam.shade, C.steam.white],
  [-0.15, -0.62 + PX, LIFT, 0.3, 1.24 - 2 * PX, 0.78, C.steam.shade, C.steam.white],
  // vorn der Glutsee darin, gekreuzt zum Oval
  [0.15, -0.42, LIFT + 0.24, 0.03, 0.84, 0.3, C.cool.orange, C.cool.yellow],
  [0.15, -0.32, LIFT + 0.16, 0.03, 0.64, 0.46, C.cool.orange, C.cool.yellow],
  [0.18, -0.22, LIFT + 0.46, 0.02, 0.24, 0.04, C.cool.glint, C.cool.glint], // ein Glanz
  // der Kochtopfberg auf seiner Insel in der Mitte: zwei Stufen aus Basalt
  [0.18, -0.06, LIFT + 0.28, 0.03, 0.26, 0.1, C.berg.side, C.berg.top],
  [0.19, -0.02, LIFT + 0.38, 0.03, 0.14, 0.1, C.berg.side, C.berg.top],
];

const CURLED = new Map<number, readonly Part[]>();
/** Pünktchen eingerollt, so groß wie als Hüter am Bett (`KEEPER`), je Zahl leuchtender Punkte einmal */
const keeperCurled = (lit: number) =>
  CURLED.get(lit) ?? (CURLED.set(lit, grow(curledParts(lit), KEEPER)), CURLED.get(lit)!);

/**
 * Körper der guten Nacht je Bild, solange die Figur im Kachelofen-Bett schläft: Pünktchen eingerollt auf seinem warmen
 * Stein (Punkte gehen aus, die Ziffer zählt mit), ein warmer Stein unter jedem Tier, das in der Lava-Welt schläft, das
 * Schlafbild mit dem Glutsee über dem Bett, der letzte große Ring über dem Kochtopfberg. Sonst leer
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
      parts: keeperCurled(lit), // so groß wie tags als Hüter am Bett (#125 Aufgabe 5)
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
  // ein warmer Stein unter jedem Tier, das hier schläft (unter dem Tier: eine Reihe davor gezeichnet); eingerollt zeigt
  // es die Ansicht selbst (`Species.curled`, `curledOf` in mitwachsen-roost.ts)
  for (const a of sleepers(state, world))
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
  const [bx, by] = world.homes.lava.bed;
  out.push({
    id: 'lava:seebild',
    key: 'lava:seebild',
    x: bx,
    y: by,
    z: world.cell(bx, by).h,
    dir: 's',
    parts: LAKE_DREAM,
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
      z: world.cell(bx, by).h, // auf der Insel im See (#125 Aufgabe 2)
      dir: facing(g.out),
      parts: bigRingParts(s),
      foot: 0,
      sheer: true,
    });
  }
  return out;
}
