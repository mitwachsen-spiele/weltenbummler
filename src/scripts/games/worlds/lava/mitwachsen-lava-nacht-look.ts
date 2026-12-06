// Gute Nacht in der Lava-Welt (#96, Aufgabe 10 des Plans docs/games/lavawelt.md, Entwurf „Zum Aufhören“), gleich für
// 2D und 3D – rein, ohne DOM und Three.js. Schläft die Figur im Kachelofen-Bett, sagt die Lava-Welt gute Nacht
// (`View2D.goodNight`, unter der Kennung des Topfboots, das danach mit geschlossenem Deckel am Steg steht), zusammen
// höchstens `BEDTIME.max` s nach dem Schlaflied. Seit #125 Aufgabe 6 (Gute Nacht A „Kleine Gute Nacht direkt am Bett“)
// passiert alles, was das Kind beim Einschlafen sehen soll, neben dem Bett; der ferne Ring des Kochtopfbergs und das
// „klapp“ am Steg sind weg:
// - Herdplatte: Die Lava dunkelt nachts zu tiefem Bernstein (das macht schon die Herdplatten-Nacht, Aufgabe 9), die
//   Glutbäume leuchten zum Bett.
// - Die Tiere: Wer der Figur folgte, ist beim Einschlafen heimgegangen (wie in jeder Welt); jedes Tier, das in der
//   Lava-Welt schläft (zu Hause oder frei unterwegs), liegt eingerollt auf einem warmen Stein (`Species.curled`) und gibt
//   noch einmal ganz leise seinen Ton (der erste Ton seines Rufs; höchstens acht, die nächsten am Bett).
// - Blick auf den Glutsee: Rechts oben über dem Bett steht ein Schlafbild, eine weiße Dampfwolke mit dem Glutsee und
//   der Insel; links davon bleibt der kleine Topf frei zu sehen.
// - Fünf, vier, drei, zwei, eins: Pünktchen liegt eingerollt auf seinem warmen Stein links neben dem Bett, seine fünf
//   Punkte gehen einer nach dem anderen aus, mit fünf Tönen abwärts; über ihm zählt die Ziffer mit.
// - Deckel drauf: Oben auf der Kachelrückwand des Betts steht ein kleiner Topf (`nachtTopfParts`, auch am Tag, mit
//   offenem Deckel). Sein Deckel klappt sachte zu, „klapp“, ein einziger weicher Ton, der letzte; dann steigt aus ihm ein
//   letzter kleiner weißer Dampfring auf, stumm. Das Topfboot am Steg ist danach für die Spielseite „aus“
//   (`RideAt.asleep`) und zeigt den Deckel zu (mitwachsen-topf-look.ts).
// Glitzi legt sich ans Fußende und deckt sich mit einem Flügel zu (Paket der Wolkenwelt, er gehört dorthin). Bei
// reduzierter Bewegung kommt dasselbe als ruhiges Bild ohne Wechsel: Pünktchen eingerollt mit Punkten aus, der kleine
// Topf zu, kein Ring, keine Ziffer. Die Sätze zum Vorlesen stehen in src/data/games/worlds/lava/mitwachsen-lava-saetze.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Gute Nacht)

import type { Part } from '../../../../lib/games/front';
import { LAVA_SPECIES, type LavaSpeciesId } from '../../../../data/games/mitwachsen-lava';
import { LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { KEEPER, STONE_PARTS, curledParts, grow } from '../../../../data/games/worlds/lava/mitwachsen-puenktchen-model';
import { NACHT_TOP, nachtTopfParts, ringParts } from '../../../../data/games/worlds/lava/mitwachsen-topf-model';
import { BEDTIME } from '../../mitwachsen-bedtime';
import type { GoodNight, RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { yardOf } from './mitwachsen-lava';
import { digitBadge } from './mitwachsen-lava-spielorte-look';

/** Kennung, unter der die Lava-Welt gute Nacht sagt: das Topfboot, das danach mit geschlossenem Deckel am Steg steht */
export const NIGHT_ID = 'topf' as const;
/**
 * Ablauf der guten Nacht in s ab ihrem Beginn (`BEDTIME.from` nach dem Einschlafen): die Tiere je `animal` s
 * nacheinander, ab `dots` die fünf Töne abwärts je `gap` s (je ein Punkt aus), bei `lid` klappt der kleine Topf am Bett
 * zu („klapp“), ab `ring` steigt sein letzter Dampfring auf (`rise` s lang, stumm); die Töne zusammen unter `BEDTIME.max`
 */
export const NIGHT = { animal: 0.16, dots: 1.45, gap: 0.3, lid: 3.3, ring: 3.4, rise: 2 } as const;

/** Fünf Töne abwärts, A5 G5 E5 D5 C5, je ein Punkt geht aus */
const DOWN = [880, 783.99, 659.25, 587.33, 523.25];
/** „klapp“ des kleinen Topfs am Bett: ein einziger weicher, tiefer Ton, kein heller Anschlag (#125 Aufgabe 6) */
export const KLAPP: readonly Scored[] = [[220, 0.14, 'sine', 0.03, 0.8, 0]];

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
 * `NIGHT_VOICES`, die nächsten am Bett); fünf Töne abwärts; „klapp“ des kleinen Topfs zuletzt (der Dampfring danach ist
 * stumm). Hört spätestens bei `BEDTIME.max` auf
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

/**
 * Blick auf den Glutsee beim Einschlafen (aus Aufgabe 2): ein Schlafbild über dem Kachelofen-Bett, eine runde weiße
 * Dampfwolke, darin der Glutsee in sanftem Bernstein mit dem Kochtopfberg auf seiner Insel (#125 Aufgabe 2); drei kleine
 * Wölkchen steigen vom Bett zu ihm auf. Seit #125 Aufgabe 6 steht die Wolke rechts oben über dem Bett (`DREAM_SIDE`), so
 * bleibt links über der Kachelrückwand der kleine Topf mit seinem letzten Dampfring frei zu sehen. Ruhig, ohne Wechsel
 * (auch bei reduzierter Bewegung gleich), Rot nur in den Farben der Glut, nichts Begehbares
 */
const PX = 0.1;
const LIFT = 1.55;
/** Hier steht die Mitte der Wolke, rechts im Bild (Blick `s`: „rechts“ des Körpers ist links im Bild, also negativ) */
export const DREAM_SIDE = -0.62;
const D = DREAM_SIDE;
export const LAKE_DREAM: readonly Part[] = [
  // drei Wölkchen vom Bett hinauf, nach rechts im Bild zur Wolke
  [-0.05, -0.24, LIFT - 0.62, 0.1, 0.1, 0.1, C.steam.white, C.steam.white],
  [-0.07, -0.44, LIFT - 0.42, 0.14, 0.14, 0.14, C.steam.white, C.steam.white],
  [-0.08, -0.62, LIFT - 0.2, 0.16, 0.16, 0.16, C.steam.white, C.steam.white],
  // die Wolke: zwei gekreuzte Quader, rund genug, von jeder Seite der Kamera zu sehen
  [-0.15, D - 0.62, LIFT + PX, 0.3, 1.24, 0.78 - 2 * PX, C.steam.shade, C.steam.white],
  [-0.15, D - 0.62 + PX, LIFT, 0.3, 1.24 - 2 * PX, 0.78, C.steam.shade, C.steam.white],
  // vorn der Glutsee darin, gekreuzt zum Oval
  [0.15, D - 0.42, LIFT + 0.24, 0.03, 0.84, 0.3, C.cool.orange, C.cool.yellow],
  [0.15, D - 0.32, LIFT + 0.16, 0.03, 0.64, 0.46, C.cool.orange, C.cool.yellow],
  [0.18, D - 0.22, LIFT + 0.46, 0.02, 0.24, 0.04, C.cool.glint, C.cool.glint], // ein Glanz
  // der Kochtopfberg auf seiner Insel in der Mitte: zwei Stufen aus Basalt
  [0.18, D - 0.06, LIFT + 0.28, 0.03, 0.26, 0.1, C.berg.side, C.berg.top],
  [0.19, D - 0.02, LIFT + 0.38, 0.03, 0.14, 0.1, C.berg.side, C.berg.top],
];

const CURLED = new Map<number, readonly Part[]>();
/** Pünktchen eingerollt, so groß wie als Hüter am Bett (`KEEPER`), je Zahl leuchtender Punkte einmal */
const keeperCurled = (lit: number) =>
  CURLED.get(lit) ?? (CURLED.set(lit, grow(curledParts(lit), KEEPER)), CURLED.get(lit)!);

/**
 * Wo der kleine Topf am Bett steht, in den Maßen eines Körpers auf dem Feld des Betts (Blick `s`: vorn zur Kamera,
 * rechts im Bild links): oben auf der Kachelrückwand (`bedBoxes` in mitwachsen-yard-look.ts: hinten bei 0,03 … 0,11,
 * 0,84 hoch), am linken Ende im Bild über dem Kissen, fern vom Zzz der Figur und vom Schlafbild rechts oben: Topf
 * und Ring liegen im Bild neben der Wolke, nie in ihr (vor dunklem Grund, so sieht man den weißen Ring)
 */
export const NACHT_POT_AT = { f: -0.43, r: 0.3, z: 0.84 } as const;
const shift = (parts: readonly Part[], dz = 0): Part[] =>
  parts.map(([f, r, z, ...rest]): Part => [f + NACHT_POT_AT.f, r + NACHT_POT_AT.r, z + NACHT_POT_AT.z + dz, ...rest]);
const NACHT_POT = { open: shift(nachtTopfParts(false)), shut: shift(nachtTopfParts(true)) } as const;

/**
 * Der letzte kleine Dampfring aus dem kleinen Topf, Stufe `s` 1 … 4: steigt und wird dabei etwas größer, weiß, mit
 * dicken Leisten (`RING_T`), damit er im Bild nicht zum Strich wird
 */
const RING_T = 0.05;
const RINGS = new Map<number, readonly Part[]>();
export function lastRingParts(s: number): readonly Part[] {
  let parts = RINGS.get(s);
  if (!parts) {
    parts = shift(ringParts(0.34 + 0.08 * s, RING_T), NACHT_TOP + 0.04 + 0.12 * s);
    RINGS.set(s, parts);
  }
  return parts;
}

/** Ist der Deckel des kleinen Topfs zur Zeit `t` (s ab dem Beginn der guten Nacht) zu? Bei reduzierter Bewegung gleich */
export const lidShut = (t: number, reduced: boolean) => reduced || t >= NIGHT.lid;

/**
 * Der kleine Topf oben auf dem Kachelofen-Bett (#125 Aufgabe 6), gleich in 2D und 3D: tagsüber mit offenem Deckel; schläft
 * die Figur dort, klappt er zur guten Nacht zu und bleibt zu, bis sie aufwacht. Ohne Bett der Lava-Welt keiner
 */
export function bedPotBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const bed = world.homes.lava?.bed;
  if (!bed || world.realm(...bed) !== 'lava') return [];
  const shut = inLavaBed(state, world) && lidShut(since(state, at), at.reduced);
  return [
    {
      id: 'lava:nachttopf',
      key: `lava:nachttopf:${shut ? 'zu' : 'offen'}`,
      x: bed[0],
      y: bed[1],
      z: world.cell(...bed).h,
      dir: 's',
      parts: shut ? NACHT_POT.shut : NACHT_POT.open,
      foot: 0,
    },
  ];
}

/**
 * Körper der guten Nacht je Bild, solange die Figur im Kachelofen-Bett schläft: Pünktchen eingerollt auf seinem warmen
 * Stein (Punkte gehen aus, die Ziffer zählt mit), ein warmer Stein unter jedem Tier, das in der Lava-Welt schläft, das
 * Schlafbild mit dem Glutsee über dem Bett, der letzte kleine Dampfring aus dem kleinen Topf. Sonst leer (den Topf
 * selbst zeigt `bedPotBodies`)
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
  if (!at.reduced && r >= 0 && r < NIGHT.rise) {
    const s = Math.min(4, 1 + Math.floor((r / NIGHT.rise) * 4));
    out.push({
      id: 'lava:letzter-ring',
      key: `lava:letzter-ring:${s}`,
      x: bx,
      y: by,
      z: world.cell(bx, by).h, // über dem kleinen Topf auf dem Bett
      dir: 's',
      parts: lastRingParts(s), // ganz weiß, nicht durchscheinend: vor dem dunklen Grund gut zu sehen
      foot: 0,
    });
  }
  return out;
}
