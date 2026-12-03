// Festfahrt Glitzis im Bild (#26, Lieferung 6 des Plans docs/games/wolkenwelt.md, Teil A „Nach der Öffnung“), gleich für
// 2D und 3D – rein, ohne DOM und Three.js. Beim ersten Heimflug mit voller Wolken-Leiste fliegt Glitzi eine Schleife über
// die Lichtung (mitwachsen-flight.ts, `feastRoute`); die Tiere winken (Fahr-Engine). Am Ziel tuten alle Fahrzeuge, die
// das Kind schon kennt, nacheinander (ihre Signale, zusammen höchstens `TOOT_MAX` s), dann wächst über der Figur ein
// großer Regenbogen Band für Band in `RAINBOW_SOFT` (bei reduzierter Bewegung gleich ganz), und der erste Stern leuchtet
// darüber (weich, `halo`), zusammen `FEAST_TICKS` lang. Kein Aktionsgold, kein Rot.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Festfahrt)

import type { Part } from '../../../../lib/games/front';
import { dress } from '../../../../data/games/mitwachsen-fine';
import { RAINBOW_SOFT } from '../../../../data/games/mitwachsen-wolken';
import type { GateId } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import type { RideEvent } from '../../mitwachsen-pack-types';
import { stageOf } from '../../mitwachsen-ride-save';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { RIDE } from './mitwachsen-drache';

/** So lange stehen Regenbogen und Stern nach der Landung (Takte, 9 s) */
export const FEAST_TICKS = 90;
/** Alle Fahrzeuge tuten zusammen höchstens so lange (s) */
export const TOOT_MAX = 6;
/** So viele Takte nach dem Vorigen kommt das nächste Band des Regenbogens, danach der Stern */
const BAND_TICKS = 4;

/** Wo und wann die Festfahrt zuletzt gelandet ist (das Bild merkt es sich, nicht der Spielstand) */
let fest: { x: number; y: number; tick: number } | undefined;

/** Vergessen, wo sie gelandet ist (für Tests) */
export const forgetFeast = () => void (fest = undefined);

/**
 * Die Signale aller Fahrzeuge, die das Kind schon kennt (ohne Glitzi selbst), nacheinander, zusammen höchstens
 * `TOOT_MAX` s. Bekannt ist ein Fahrzeug mit Stufe im Spielstand und jede Rundfahrt mit `always` (Schneeraupe,
 * Glitzerblase), deren Welt offen ist: Sie steht dort vom ersten Besuch an (#96), auch wenn das Kind sie nie gefahren ist
 */
export function toots(packs: Readonly<Record<string, unknown>>, open: readonly GateId[] = []): Scored[] {
  const known = RIDES.filter((r) => r.id !== RIDE && (!!stageOf(packs, r.id) || (!!r.always && open.includes(r.gate))));
  const gap = known.length ? Math.min(0.7, (TOOT_MAX - 0.4) / known.length) : 0;
  return known.flatMap((r, i) =>
    r.signal.map((f, j): Scored => [f, 0.14, 'triangle', 0.035, 1, i * gap + j * Math.min(0.13, gap / 3)]),
  );
}

/** Glitzis Triller G5–A5–C6 */
const TRILL: Scored[] = [783.99, 880, 1046.5].map((f, i): Scored => [f, 0.12, 'sine', 0.05, 1, i * 0.1]);
const GLITTER = ['#ffe9a8', '#fff6c2', '#f6c1d1', '#8fe0c4', '#9fd3f2'] as const;

/**
 * Am Ziel der Festfahrt (`feast` von Glitzi): Triller, alle bekannten Fahrzeuge tuten, Glitzer, Herz; danach Regenbogen
 * und Stern im Bild. Andere Ereignisse: undefined
 */
export function feastFx(e: RideEvent, state: State): RideFx | undefined {
  if (e.id !== RIDE || e.what !== 'feast') return undefined;
  fest = { x: e.x, y: e.y, tick: state.tick };
  return {
    score: [
      ...TRILL,
      ...toots(state.packs, state.openGates).map((t): Scored => [t[0], t[1], t[2], t[3], t[4], t[5] + 0.5]),
    ],
    who: 'player',
    heart: true,
    burst: GLITTER,
  };
}

/** Ein Band des großen Regenbogens (0 außen … 5 innen) als Bogen aus kleinen Quadern quer zur Kamera */
const band = (b: number): Part[] => {
  const r = 2.4 - b * 0.22;
  return Array.from({ length: 13 }, (_, k): Part => {
    const a = (Math.PI * k) / 12;
    return [-0.05, r * Math.cos(a) - 0.12, r * Math.sin(a), 0.1, 0.24, 0.24, RAINBOW_SOFT[b]!, RAINBOW_SOFT[b]!];
  });
};
const STAR = '#fff6c2';
/** Der erste Stern: vier Zacken um einen hellen Kern, leuchtet weich */
const STAR_PARTS: readonly Part[] = dress(
  [
    [-0.04, -0.2, 3.1, 0.08, 0.4, 0.12, STAR, STAR],
    [-0.04, -0.06, 2.96, 0.08, 0.12, 0.4, STAR, STAR],
  ],
  { [STAR]: { halo: true } },
);
const ARCS = new Map<number, Part[]>();
const arc = (bands: number): Part[] => {
  let parts = ARCS.get(bands);
  if (!parts) ARCS.set(bands, (parts = Array.from({ length: bands }, (_, b) => band(b)).flat()));
  return parts;
};

/** Regenbogen und Stern über dem Ziel der Festfahrt, `FEAST_TICKS` lang nach der Landung */
export function feastBodies(state: State, _world: World, at: RideAt): readonly RideBody[] {
  if (!fest || state.tick < fest.tick || state.tick - fest.tick > FEAST_TICKS) return [];
  const since = state.tick - fest.tick;
  const bands = at.reduced ? RAINBOW_SOFT.length : Math.min(RAINBOW_SOFT.length, 1 + Math.floor(since / BAND_TICKS));
  const star = at.reduced || since >= RAINBOW_SOFT.length * BAND_TICKS;
  const spot = { x: fest.x, y: fest.y, z: 0, dir: 's' as const, foot: 0, aloft: true as const };
  return [
    { id: 'wolken:fest', key: `wolken:fest:${bands}`, ...spot, parts: arc(bands) },
    ...(star ? [{ id: 'wolken:stern', key: 'wolken:stern', ...spot, parts: STAR_PARTS }] : []),
  ];
}
