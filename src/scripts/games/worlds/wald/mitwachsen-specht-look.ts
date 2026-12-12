// Bild und Ton der Öffnung der Wald-Welt (#147 Aufgabe 9; Regeln: mitwachsen-specht.ts, mitwachsen-ritual.ts,
// mitwachsen-traktor-tor.ts), gleich für 2D und 3D (Haken `View2D.bodies`, `heraldFx`, `lacks` und `ajar`) – rein, ohne
// DOM und Three.js. In der Nacht, in der der alte Specht fällig wird, segelt ein einzelnes goldenes Eichenblatt pendelnd
// auf die Bettdecke und bleibt dort liegen (stumm; bei reduzierter Bewegung liegt es gleich da). Im Ritual fliegt der
// Specht vom Kabinendach des Traktors in einem Bogen ins Spechtloch über der Spitzbogentür (im Vorspiel, bis zum ersten
// Klopfer; dort klopft er im Bild des Torhauses, mitwachsen-gate-wald.ts, und bleibt danach im Nest). Töne (Entwurf H,
// Pentatonik, leise, nie im Takt): morgens einmal „tock-tock-tock“ (G3, A3, C4), im Ritual je Klopfer ein „tock“ (G3,
// A3, C4), offen einmal das Vogellied (E5 G5 A5 G5 E5, wie im Klangstein) mit ein paar Blättern in Grün und Gold; hält
// der Anhänger auf der Baumscheibe, ihr gebauter hohler Ton (im Fahrzeug klingt die Platte sonst nicht); sonst still
// (das Blatt, der Flug, das Einnicken). Was dem Tor im Spechtbaum fehlt (`lacks`, „Noch nicht“ an der
// Baumscheibe): die erste noch nicht getroffene Art (alle erreichten Welten samt Wolken und Lava), sonst der Umriss des
// alten Spechts (zu Fuß geht es nicht auf: Er kommt mit dem Traktor). Kein Rot außer seiner Kappe.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Öffnung)

import { keyInPlay, type GateId, type SpeciesId } from '../../../../data/games/mitwachsen';
import { SPECHT_FLY } from '../../../../data/games/worlds/wald/mitwachsen-traktor-model';
import { OPENING, unmet } from '../../mitwachsen-guide';
import type { HeraldEvent, Heralded } from '../../mitwachsen-herald';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import { spechtBett, spechtOf } from '../../mitwachsen-specht-save';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { plateTones, type Scored } from '../../sfx';
import { leafParts } from './mitwachsen-wald-orte-look';
import { KNOCK_TICKS, leadOf } from './mitwachsen-ritual';
import { GATE, SPECHT } from './mitwachsen-specht';

/** Gold des Nachtblatts (wie die goldene Krone des Riesenbaums; kein Rot) */
export const LEAF_GOLD = '#e8b84a';
/** So viele Takte (3,2 s) segelt das goldene Blatt in der Nacht auf die Decke, nach `LEAF_WAIT` Takten (1 s) */
export const LEAF_TICKS = 32;
export const LEAF_WAIT = 10;
/** So hoch über der Decke löst sich das Blatt */
const LEAF_FROM = 2.4;
/** So hoch über dem Boden vor der Tür liegt das Spechtloch (Felder; im Bild des Torhauses Voxel j 38) */
export const HOLE_Z = 4.75;
/** So weit vor der Tür (zur Lichtung) liegt die Stirn des Stamms mit dem Loch */
const HOLE_FRONT = 0.4;
/** So hoch steigt sein Flug in der Mitte über die gerade Linie */
const FLY_ARC = 1.2;

const NIGHT_LEAF = leafParts(LEAF_GOLD);
const G3 = 196;
const A3 = 220;
const C4 = 261.63;
/** Ein „tock“ wie Holz: kurzes, tiefes Dreieck (der Ton der Spechte) */
const tock = (hz: number, at = 0): Scored => [hz, 0.07, 'triangle', 0.12, 1, at];
/** Morgens auf dem Dach: einmal „tock-tock-tock“, G3 A3 C4 */
export const MORNING: readonly Scored[] = [tock(G3), tock(A3, 0.22), tock(C4, 0.44)];
/** Die drei Klopfer im Ritual, je einer: G3, A3, C4 */
export const KNOCKS: readonly number[] = [G3, A3, C4];
/** Das Vogellied, einmal, wenn das Tor offen ist: E5 G5 A5 G5 E5 (wie im Klangstein), leise */
export const SONG: readonly Scored[] = [659.25, 783.99, 880, 783.99, 659.25].map((hz, i): Scored => [
  hz,
  0.16,
  'sine',
  0.04,
  1,
  i * 0.18,
]);
/** Der hohle Ton der Baumscheibe (gebaut, `plateTones` in sfx.ts): Im Fahrzeug klingt die Platte sonst nicht */
export const DISC: Scored = plateTones('wald', 0)[0]!;
/** Ein paar Blätter rieseln, wenn das Tor aufgeht: Grün und Gold, nie Rot */
const LEAVES = ['#7fdc6a', '#5ab651', LEAF_GOLD, '#f2c86a'] as const;

/**
 * Ton und Bild zu einem Ereignis des alten Spechts (ein anderer Bote: undefined): fällig in der Nacht (`appear`) und
 * Einnicken (`nap`) still, morgens einmal „tock-tock-tock“ (`tap` ohne `n`), im Ritual je Klopfer ein „tock“ (`tap`
 * mit `n`), beim Halt auf der Baumscheibe ihr hohler Ton, sein Flug ins Spechtloch still (`arrive`), offen das
 * Vogellied mit Blättern und einem Herz (`song`)
 */
export function spechtFx(e: HeraldEvent): RideFx | undefined {
  if (e.id !== SPECHT) return undefined;
  switch (e.what) {
    case 'tap':
      return { score: e.n === undefined ? MORNING : [tock(KNOCKS[e.n] ?? G3)] };
    case 'arrive':
      return { score: [DISC] }; // der Anhänger hält auf der Baumscheibe: ihr hohler Ton (gebaut), der Specht fliegt still
    case 'song':
      return { score: SONG, who: 'player', heart: true, burst: LEAVES };
    default:
      return { score: [] };
  }
}

/**
 * Was dem Tor im Spechtbaum als nächster Schritt fehlt, solange es zu ist und der alte Specht kommen kann (nach der
 * Lava-Welt, nur mit dem Schalter): die erste noch nicht getroffene Art, sonst er selbst (schlafen gehen, morgens mit
 * dem Traktor fahren). Nicht, solange das Kind im Traktor sitzt oder das Ritual läuft. Vorher nichts von hier: Das Tor
 * zeigt das Zeichen seiner Welt
 */
export const lacks = (
  state: Pick<Heralded, 'openGates' | 'met' | 'packs' | 'heave' | 'ride'> & Partial<Pick<Heralded, 'garden'>>,
  gate: GateId,
): SpeciesId | undefined => {
  if (gate !== GATE || state.openGates.includes(GATE) || !keyInPlay(GATE, state.openGates)) return undefined;
  if (state.ride || state.heave) return undefined;
  return unmet(state, OPENING.wald) ?? 'specht';
};

/**
 * Körper je Bild: in der Nacht, in der er fällig wurde, das goldene Blatt auf der Decke des Betts, in dem das Kind
 * schläft, pendelnd von oben, dann liegt es dort (reduzierte Bewegung: gleich da). Seinen Flug im Ritual setzt das Bild
 * des Traktors dazu (`spechtFlight`, es weiß, wo das Dach ist)
 */
export function spechtBodies(state: State, world: World, at: RideAt): RideBody[] {
  const p = spechtOf(state.packs);
  const bett = spechtBett(state.packs);
  if (!state.sleeping || p?.stage !== 'faellig' || !bett || state.openGates.includes(GATE)) return [];
  const bed = world.homes[bett]?.bed;
  if (!bed || world.realm(state.player.x, state.player.y) !== bett) return [];
  const t = state.tick - state.sleptAt + at.frac - LEAF_WAIT;
  if (t < 0 && !at.reduced) return [];
  const q = at.reduced ? 1 : Math.min(1, t / LEAF_TICKS);
  const sway = 0.35 * Math.sin(q * Math.PI * 3) * (1 - q);
  const [bx, by] = bed;
  return [
    {
      id: 'wald:specht:blatt',
      key: 'wald:specht:blatt',
      x: bx + sway,
      y: by + 0.1,
      z: world.cell(bx, by).h + 0.45 + LEAF_FROM * (1 - q),
      dir: 's',
      parts: NIGHT_LEAF,
      foot: 0,
    },
  ];
}

/**
 * Sein Flug im Ritual: vom Kabinendach (`roof`: wo der Traktor gerade steht, mit Höhe) im Bogen ins Spechtloch über der
 * Tür, vom Beginn des Vorspiels bis zum ersten Klopfer; dann ist er im Loch (das Torhaus zeigt ihn). Bei reduzierter
 * Bewegung kein Flug
 */
export function spechtFlight(
  state: State,
  world: World,
  at: RideAt,
  roof: readonly [number, number, number],
): RideBody[] {
  const h = state.heave;
  const door = world.gates.get(GATE);
  if (h?.gate !== GATE || h.n >= 3 || !door || at.reduced) return [];
  const lead = leadOf(world);
  const span = lead + KNOCK_TICKS[0]!;
  const t = state.tick - (h.at - lead) + at.frac;
  if (t < 0 || t >= span) return [];
  const q = t / span;
  const e = q * q * (3 - 2 * q);
  const [mx, my] = door.mid;
  const [hx, hy, hz] = [mx - door.out[0] * HOLE_FRONT, my - door.out[1] * HOLE_FRONT, world.cell(mx, my).h + HOLE_Z];
  const [rx, ry, rz] = roof;
  return [
    {
      id: 'wald:specht:flug',
      key: 'wald:specht:flug',
      x: rx + (hx - rx) * e,
      y: ry + (hy - ry) * e,
      z: rz + (hz - rz) * e + FLY_ARC * 4 * q * (1 - q),
      dir: Math.abs(hx - rx) > Math.abs(hy - ry) ? (hx > rx ? 'e' : 'w') : hy > ry ? 's' : 'n',
      parts: SPECHT_FLY,
      foot: 0,
      aloft: true,
    },
  ];
}
