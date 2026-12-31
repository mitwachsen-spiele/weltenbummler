// Das Pilzkarussell im Bild und im Ton (#298 PZ9, mitwachsen-karussell.ts), gleich für 2D und 3D – rein, ohne DOM und
// Three.js. Es hat keine Spur und kein Ding auf den Feldern (die Felder des Karussells zeichnen nichts, `KARUSSELL_DECOS`):
// Alles sind Körper (`karussellBodies`), die sich mit dem Fortschritt der Fahrt um den Stiel drehen (Fahrart „drehen am
// Ort“, mitwachsen-ride-spin.ts: so weit, wie der Sitz des Kinds auf seinem Kreis gekommen ist). Der Hut ist rund und
// sieht in jeder Drehung gleich aus; er liegt still in drei Streifen, je einer in der Reihe seiner Felder (`hutStrip`):
// So zeichnet die 2D-Ansicht Sitze, Tupfen und Figur auf seinem hinteren Teil vor dem vorderen Streifen, nicht darunter.
// Was sich dreht: vier Pilzsitze (der erste trägt das Kind, bis zur ersten Fahrt am Halt mit goldenem Rand), acht
// cremeweiße Tupfen auf dem Hut und der Mast mit der Spitze, auf der Glitzi sitzt (`SPITZE_SPARE`). Modell in
// src/data/games/worlds/pilze/mitwachsen-karussell-model.ts. Bei reduzierter Bewegung dreht es in festen Bildern (je
// ein Feld des Rings, ein Achtel). Ton (Konzept: „wenige, sanfte Töne, nur als Antwort“): beim Anfahren einmal eine ganz
// leise Spieluhr E5 → G5 → C6, beim Ankommen ein leises G5; sonst still (Einsteigen mit Hüpfer und Herz, Drehen,
// Aussteigen), nichts klingt im Takt der Runde. Das Bild der Ereignisse ist das jeder Rundfahrt (`loopFx`,
// mitwachsen-ride-loop.ts), samt Zzz, wenn es döst, bis sein Paket geladen ist.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Pilzkarussell)

import {
  HAT,
  SEATS,
  SEAT_HATS,
  SPITZE,
  SPITZE_SPARE,
  TUPFEN,
  hutStrip,
  seatKey,
  seatParts,
  trittKey,
  trittParts,
  tupfenParts,
  type SeatLook,
} from '../../../../data/games/worlds/pilze/mitwachsen-karussell-model';
import type { Part } from '../../../../lib/games/front';
import { ridePos } from '../../../../lib/games/glide-clock';
import { dirTo } from '../../mitwachsen-free';
import { loopFx } from '../../mitwachsen-ride-loop';
import type { Ride, RideEvent } from '../../mitwachsen-pack-types';
import { runOf } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import { spinPoint, spinSeat } from '../../mitwachsen-ride-spin';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { KARUSSELL, KARUSSELL_SPEC, karussellExit, karussellRoute } from './mitwachsen-karussell';

/** Kennung der Körper des Karussells (`ride:` trifft das Antippen: jeder Teil steigt ein oder aus) */
export const KARUSSELL_ID = `ride:${KARUSSELL}`;
/** Bei reduzierter Bewegung dreht es alle so viele Felder des Rings weiter (ein Achtel) */
export const JUMP = 1;

const memo = new Map<string, readonly Part[]>();
const model = (k: string, make: () => readonly Part[]) => memo.get(k) ?? (memo.set(k, make()), memo.get(k)!);

/** Die Felder des Karussells zeichnen nichts: Hut, Sitze und Spitze sind Körper (`karussellBodies`) */
export const karussellBoxes = (): readonly Box[] => [];
/** Ding des Karussells */
export const KARUSSELL_DECOS = ['karussell'] as const;

/** Fortschritt im Bild: nach der glatten Uhr, bei reduzierter Bewegung in festen Bildern (`JUMP`) */
function progressOf(ride: Ride | undefined, len: number, at: RideAt): number {
  if (!ride) return 0;
  const p = ridePos(ride, at);
  return at.reduced && p < len ? Math.floor(ride.pos / JUMP) * JUMP : p;
}

/**
 * Körper je Bild, solange die Figur im Pilzwald ist oder mit ihm fährt (auch leer nach dem Aussteigen per Antippen):
 * drei Streifen des Huts, die Tupfen, der Mast mit der Spitze (mit Glitzi, solange er mitfährt) und die vier Sitze, alle
 * so weit um den Stiel gedreht wie der Sitz des Kinds. Hinten zuerst (2D: in einer Reihe gilt die Reihenfolge). Leer
 * ohne Karussell
 */
export function karussellBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = karussellRoute(world);
  const run = runOf(state, KARUSSELL);
  if (!r?.spin || (!run && world.realm(state.player.x, state.player.y) !== 'pilze')) return [];
  const seat = spinSeat(r, progressOf(run?.ride, r.path.length - 1, at));
  if (!seat) return [];
  const [cx, cy] = r.spin.at;
  const h = world.cell(cx, cy).h;
  const rider = !!run?.rider;
  const gold = !run && !state.ride && !ridden(state.packs, KARUSSELL) && !state.dozing?.includes(KARUSSELL);
  const strips = ([-1, 0, 1] as const).map((row): RideBody => ({
    id: `${KARUSSELL_ID}:hut:${row}`,
    key: `karussell:hut:${row}`,
    x: cx,
    y: cy + row,
    z: h,
    dir: 'e',
    parts: model(`hut:${row}`, () => hutStrip(row)),
    foot: 0,
  }));
  const top = h + HAT.top;
  const tupfen = TUPFEN.map(([rad, off, size], i): RideBody => {
    const p = spinPoint(r, seat, rad, off);
    return {
      id: `${KARUSSELL_ID}:tupfen:${i}`,
      key: `karussell:tupfen:${size}`,
      x: p.x,
      y: p.y,
      z: top,
      dir: 'e',
      parts: model(`tupfen:${size}`, () => tupfenParts(size)),
      foot: 0,
      flat: true,
    };
  });
  const pillion = rider && state.animals.some((a) => a.aboard); // Glitzi oben auf der Spitze
  const mast: RideBody = {
    id: `${KARUSSELL_ID}:spitze`,
    key: 'karussell:spitze',
    x: cx,
    y: cy,
    z: h,
    dir: dirTo(Math.cos(seat.yaw), Math.sin(seat.yaw)),
    yaw: seat.yaw,
    parts: SPITZE,
    foot: 0,
    ...(pillion && { spare: SPITZE_SPARE }),
  };
  const seats = Array.from({ length: SEATS }, (_, k): RideBody => {
    const p = spinPoint(r, seat, r.spin!.r, (k * 2 * Math.PI) / SEATS);
    const look: SeatLook = { hat: SEAT_HATS[k]!, ...(k === 0 && gold && { gold }), ...(k === 0 && rider && { rider }) };
    const key = seatKey(look);
    return {
      id: `${KARUSSELL_ID}:sitz:${k}`,
      key,
      x: p.x,
      y: p.y,
      z: top,
      dir: dirTo(Math.cos(p.yaw), Math.sin(p.yaw)),
      yaw: p.yaw,
      parts: model(key, () => seatParts(look)),
      foot: 0,
      ...(k === 0 && rider && { seat: true as const }),
    };
  });
  const turning = [...tupfen, mast, ...seats].sort((a, b) => a.y - b.y);
  return [...trittOf(world, gold), ...strips, ...turning];
}

/**
 * Der Einstieg (#352 F2): der Trittpilz auf dem Feld vor dem Sitz am Halt (`karussellExit`, das erste), immer zu sehen,
 * in 2D und 3D derselbe Körper; bis zur ersten Fahrt mit goldenem Ring. Er gehört zum Karussell (`ride:`): Antippen
 * steigt ein wie am Hut
 */
function trittOf(world: World, gold: boolean): RideBody[] {
  const at = karussellExit(world)[0];
  if (!at) return [];
  const key = trittKey(gold);
  return [
    {
      id: `${KARUSSELL_ID}:tritt`,
      key,
      x: at[0],
      y: at[1],
      z: world.cell(...at).h,
      dir: 'e',
      parts: model(key, () => trittParts(gold)),
      foot: 0,
      flat: true,
    },
  ];
}

// ---------- Ton ----------

const [E5, G5, C6] = KARUSSELL_SPEC.signal as readonly [number, number, number];
/** Beim Anfahren einmal eine ganz leise Spieluhr: E5 → G5 → C6, weich (Dreieck), dann still */
export const SPIELUHR: readonly Scored[] = [
  [E5, 0.22, 'triangle', 0.02, 1, 0],
  [G5, 0.22, 'triangle', 0.018, 1, 0.26],
  [C6, 0.4, 'triangle', 0.016, 1, 0.52],
];
/** Beim Ankommen ein leises G5 */
export const ANKUNFT: readonly Scored[] = [[G5, 0.3, 'sine', 0.018, 1, 0]];

const loopLook = loopFx(KARUSSELL, (e) => (e.what === 'go' ? [...SPIELUHR] : e.what === 'arrive' ? [...ANKUNFT] : []));

/**
 * Bild und Ton zu einem Ereignis des Karussells (ein anderes Fahrzeug: undefined): wie jede Rundfahrt (`loopFx`: Herz
 * beim Aussteigen, Zzz beim Schnarchen, das Tier beim Beiseitehüpfen), dazu ein Hüpfer mit Herz beim Einsteigen und
 * Anstupsen; nur Anfahren und Ankommen klingen
 */
export function karussellFx(e: RideEvent): RideFx | undefined {
  const fx = loopLook(e);
  return fx && (e.what === 'board' || e.what === 'nudge') ? { ...fx, who: 'player', heart: true } : fx;
}
