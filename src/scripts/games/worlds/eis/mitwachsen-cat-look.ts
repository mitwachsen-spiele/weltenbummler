// Aussehen und Klang der Schneeraupe (Issue 54), gleich für 2D und 3D (Haken `View2D.bodies` und `rideFx`,
// mitwachsen-ride-view.ts) – rein, ohne DOM und Three.js: Sie steht vom ersten Besuch an an ihrem Halt
// (`RideSpec.always`, #96), solange die Figur in der Eis-Welt ist (bis zur ersten Fahrt mit goldenem Tritt), oder fährt
// ihre Runde mit der Figur in der Kabine: Sie gleitet zwischen den Takten weiter; bei reduzierter Bewegung steht sie in
// festen Bildern (alle `JUMP` Felder). Die Lampe leuchtet während der Fahrt und am Abend. Am Halt steht ein Schild mit
// der Zahl 4. Töne: ihr Signal C5 → E5 und ein tiefes Brummen beim Losfahren, C-Pentatonik.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Schneeraupe“)

import { bandSheets, type Strip } from '../../../../lib/games/band-fine';
import { bendFor } from '../../../../lib/games/bend';
import { heightUnder, poseOnBend } from '../../../../lib/games/bend-pose';
import { rollAt } from '../../../../lib/games/track';
import { CAT_COLORS, CAT_SIGN, catParts } from '../../../../data/games/worlds/eis/mitwachsen-cat-model';
import type { RideEvent } from '../../mitwachsen-pack-types';
import { parked, runOf, standOf } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import type { RideRoute } from '../../mitwachsen-rider';
import { ridePos } from '../../../../lib/games/glide-clock';
import type { State } from '../../mitwachsen-state';
import { sheetBox } from '../../mitwachsen-sheet';
import type { Box, DrawRails } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { CAT_SPEC, FLAT, catRoute } from './mitwachsen-cat';
import { CAT, loopOf } from './mitwachsen-loop';
import { key } from './mitwachsen-flood';

/** Kennung des Körpers (`ride:` trifft das Antippen) */
export const CAT_ID = `ride:${CAT}`;
/** Bei reduzierter Bewegung springt sie alle so viele Felder weiter */
export const JUMP = 12;

const memo = new Map<string, ReturnType<typeof catParts>>();
const model = (k: string, look: Parameters<typeof catParts>[0]) =>
  memo.get(k) ?? (memo.set(k, catParts(look)), memo.get(k)!);

/**
 * Punkt bei Fortschritt `p` (0 … Länge) auf der Runde (sie schließt sich): genau auf dem Bogen der Runde (#175 Aufgabe
 * D4: dem gemeinsamen Bogen-Modul, `poseOnBend`), Kurs stufenlos (`glide`, auch am Halt; nicht bei reduzierter
 * Bewegung), Blick in 2D mit Hysterese, Höhe aus dem Boden darunter (`heightUnder`, weich über Stufen). Ohne
 * Bogen (gibt es nicht) von Feld zu Feld
 */
function along(r: RideRoute, p: number, world: World, glide: boolean) {
  const h = (x: number, y: number) => world.cell(x, y).h;
  const b = bendFor(r);
  if (!b) {
    const step = rollAt(r.path, p, { loop: true });
    return { x: step.x, y: step.y, z: heightUnder(h, step.x, step.y), dir: step.dir };
  }
  const n = r.path.length - 1;
  const q = poseOnBend(b, p < n ? p : 0); // angekommen steht sie, wo sie losfährt (die Runde schließt sich am Halt)
  return { x: q.x, y: q.y, z: heightUnder(h, q.x, q.y), dir: q.dir, ...(glide && { yaw: q.yaw }) };
}

/**
 * Körper der Schneeraupe je Bild: das Schild am Halt (auf dem ersten Warteplatz) und die Raupe am Halt oder unterwegs.
 * Leer, solange sie noch nicht da ist (erster Besuch), ohne Runde im Tal oder wenn die Figur woanders ist
 */
export function catBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = catRoute(world);
  if (!r) return [];
  // mit der Figur oder leer nach dem Aussteigen per Antippen (#168 Aufgabe C5)
  const run = runOf(state, CAT);
  const ride = run?.ride;
  if (!ride && !parked(CAT_SPEC, r, state, world)) return [];
  // ohne Fahrt an ihrem Halt: dem ersten, mit weiteren Halten (#217 Aufgabe 7, im Test) dem, an dem sie zuletzt hielt
  let p = standOf(state, CAT);
  if (ride) {
    p = ridePos(ride, at);
    if (at.reduced && p < r.path.length - 1) p = Math.floor(ride.pos / JUMP) * JUMP;
  }
  const spot = along(r, p, world, !at.reduced); // am Halt schon im Kurs der Abfahrt: Beim Einsteigen dreht nichts
  const rider = !!run?.rider;
  const look = {
    lit: !!ride || at.lit,
    // goldener Tritt bis zur ersten Fahrt, nur solange das Kind einsteigen kann
    gold: !ride && !state.ride && !ridden(state.packs, CAT) && !state.dozing?.includes(CAT),
    rider,
  };
  const k = `${CAT_ID}:${+look.lit}${+look.gold}${+look.rider}`;
  const sign = r.seats.home.at(-1);
  return [
    ...(sign
      ? [
          {
            id: 'raupe:schild',
            key: 'raupe:schild',
            x: sign[0],
            y: sign[1],
            z: world.cell(...sign).h,
            dir: 's' as const,
            parts: CAT_SIGN,
          },
        ]
      : []),
    { id: CAT_ID, key: k, ...spot, parts: model(k, look), ...(rider && { seat: true as const }) },
  ];
}

/**
 * Die Piste quer zur Mitte des Bogens (#175 Aufgabe D4): gewalzter Schnee, so breit wie die Raupe, ein Streifen (je
 * Zeile ein Quader: Kettenspuren darin teilten jede Zeile in fünf, gemessen 4 000 statt 1 000 Quader je Runde, im Bild
 * in 3D spürbar)
 */
export const PISTE: readonly Strip[] = [{ from: -0.42, to: 0.42, kind: 0 }];
/** Höhe der Piste über dem Schnee */
const PISTE_H = 0.012;

const pistes = new WeakMap<object, Map<string, Box[]>>();
/**
 * Die Piste der Runde je Feld der Runde (`Cell.ride` `'raupe'`, als "x,y"): glatte Bänder genau längs des Bogens
 * (`bandSheets`, seit #188 F2 ohne Raster), auch über den Rand eines Felds (dort auf dessen Höhe, höchstens eine Stufe, ohne
 * Festes darauf); je Strecke einmal. Ohne Bogen leer
 */
export function pisteOf(world: World): Map<string, Box[]> {
  const r = catRoute(world);
  if (!r) return new Map();
  let out = pistes.get(r);
  if (out) return out;
  out = new Map();
  const b = bendFor(r);
  // die Felder der Runde tragen die Piste: Nur auf ihnen fragen beide Ansichten nach Gleis (`railed`, `Cell.ride`).
  // Seit #188 F1 holt der Bogen weiter aus (seine Mitte bis 2,5 Felder neben der Runde, gemessen über Seeds 1–20); ihre
  // Stücke zeichnet dann das nächste Feld der Runde über den Rand (`bandSheets`, bis drei Felder weit)
  const cells = loopOf(world);
  if (b) {
    const clip = (x: number, y: number, own: readonly [number, number]) => {
      const c = world.cell(x, y);
      return !c.solid && Math.abs(c.h - world.cell(...own).h) <= 1 && (!c.deco || FLAT.has(c.deco));
    };
    const height = (x: number, y: number) => world.cell(x, y).h;
    bandSheets(b.curve, PISTE, cells, clip, height).forEach((list, i) => {
      const [x, y] = cells[i]!;
      const h = world.cell(x, y).h;
      out.set(
        key(x, y),
        list.map(({ pts, caps }): Box => sheetBox(x, y, h, { pts, caps }, PISTE_H, ...CAT_COLORS.piste)),
      );
    });
  }
  pistes.set(r, out);
  return out;
}

/**
 * Piste auf einem Feld der Runde (`DrawRails`, 2D und 3D): ihre Quader längs des Bogens, auch die über den Rand, sonst
 * null (auf anderen Feldern nie: Dort läge sonst die Piste statt der Rinne des Rodelbergs)
 */
export const pisteRails: DrawRails = (c, x, y, _at, world) =>
  c.ride === CAT && world ? (pisteOf(world).get(key(x, y)) ?? null) : null;

const [C5, E5] = CAT_SPEC.signal as readonly [number, number];
/** Ihr Signal C5 → E5, weich, ab `at` s */
const signal = (at = 0, gain = 0.05): Scored[] => [
  [C5, 0.14, 'triangle', gain, 1, at],
  [E5, 0.22, 'triangle', gain, 1, at + 0.16],
];

/** Töne zu einem Ereignis der Schneeraupe */
export function catScores(e: RideEvent): Scored[] {
  switch (e.what) {
    case 'nudge':
      return signal();
    case 'board':
      return [
        [E5, 0.1, 'sine', 0.04, 1, 0],
        [783.99, 0.16, 'sine', 0.04, 1, 0.1],
      ];
    case 'go': // los: das Signal, darunter brummt der Motor an (C3, G3)
      return [...signal(), [130.81, 0.9, 'triangle', 0.05, 1, 0.1], [196, 0.9, 'triangle', 0.035, 1, 0.3]];
    case 'stop':
      return [...signal(), ...signal(0.45)];
    case 'wave':
      return e.ring ? signal(0, 0.04) : [[E5, 0.08, 'sine', 0.03, 1, 0]];
    case 'arrive': // angekommen: das Signal abwärts
      return [
        [E5, 0.14, 'triangle', 0.05, 1, 0],
        [C5, 0.3, 'triangle', 0.05, 1, 0.16],
      ];
    case 'leave':
      return [[E5, 0.1, 'sine', 0.05, 0.8, 0]];
    case 'alight':
      return [
        [E5, 0.12, 'triangle', 0.06, 1, 0],
        [1046.5, 0.24, 'triangle', 0.06, 1, 0.1],
      ];
    case 'snore':
      return [[C5, 0.5, 'sine', 0.02, 0.9, 0]];
    default:
      return [];
  }
}

/** Was die Ansicht zu einem Ereignis der Schneeraupe zeigt (ein anderes Fahrzeug: undefined) */
export function catFx(e: RideEvent): RideFx | undefined {
  if (e.id !== CAT) return undefined;
  const score = catScores(e);
  switch (e.what) {
    case 'alight':
      return { score, who: 'player', heart: true };
    case 'wave':
      return { score, who: 'player' };
    case 'shoo':
      return { score, who: e.who };
    case 'snore':
      return { score, zzz: true };
    default:
      return { score };
  }
}
