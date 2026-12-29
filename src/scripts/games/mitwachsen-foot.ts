// Sonderfall Wolkenbett für jedes Fahrzeug der Öffnung – rein, ohne DOM. Über die Treppe der Wolkenwelt fährt kein Rad
// (Entscheidung J 3 b, #147): Wartet morgens ein Fahrzeug der Öffnung (der Traktor der Wald-Welt, später der
// Sandsegler der Wüste, #217), fliegt Glitzi das Kind vom Wolkenbett nur bis zum Fuß der Treppe auf der Lichtung
// (`footOf`, das Ende des Wegs hinaus, mitwachsen-way-out.ts), und das Fahrzeug wartet dort (`footSeat` in
// mitwachsen-bedside.ts). Bis #217 Aufgabe 1 lag das im Paket der Wald-Welt (worlds/wald/mitwachsen-traktor-tor.ts,
// mitwachsen-specht.ts); die Pakete importieren einander nicht, darum liegt es hier und wird wie die Bucht
// (mitwachsen-bay.ts) nur von Paketen importiert, nie vom Kern: von der Wolkenwelt (Glitzis Flug zum Fuß der Treppe,
// `waitsAtFoot`) und von jeder Welt, deren Fahrzeug dort wartet.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Öffnung)

import type { GateId, Point, RegionId } from '../../data/games/mitwachsen';
import { erdWaits } from './mitwachsen-erdmaennchen-save';
import { otterWaits } from './mitwachsen-otter-save';
import { schnirkelWaits } from './mitwachsen-schnirkel-save';
import { spechtWaits } from './mitwachsen-specht-save';
import { wayOut } from './mitwachsen-way-out';
import type { World } from './mitwachsen-world';

/** Das Bett, von dem kein Rad losfährt (Gegend und Tor der Wolkenwelt): Von dort fliegt Glitzi zum Fuß der Treppe */
export const FLOWN = 'wolken' as const satisfies RegionId & GateId;
/** Glitzis Fahrzeug (`RIDE` im Paket der Wolkenwelt; hier ohne den Import, Pakete importieren einander nicht) */
export const GLITZI = 'wolken';
/** So nah (Schachbrett) am Platz des Fahrzeugs steigt das Kind am Fuß der Treppe aus Glitzis Sattel */
export const FOOT_NEAR = 16;

/**
 * Der Fuß der Treppe der Wolkenwelt auf der Lichtung: wo Glitzi das Kind vom Wolkenbett absetzt (das Ende des Wegs
 * hinaus, `wayOut`, `OUT` Reihen vor der Platte des Wolkentors neben ihr); null ohne Wolkentor
 */
export function footOf(world: World): Point | null {
  return wayOut(world, FLOWN)?.at(-1) ?? null;
}

/**
 * Der Weg eines Fahrzeugs am Boden aus der Welt des Betts `bett` hinaus (`wayOut`): am Wolkenbett leer, denn dort
 * beginnt es am Fuß der Treppe auf der Lichtung; null ohne das Tor dieser Gegend
 */
export const wheelsOut = (world: World, bett: RegionId): Point[] | null => (bett === FLOWN ? [] : wayOut(world, bett));

/**
 * Wartet morgens ein Fahrzeug der Öffnung wach am Fuß der Treppe? Dann fliegt Glitzi das Kind vom Wolkenbett nur bis
 * dorthin (Paket der Wolkenwelt, `footRoute`): der Traktor mit dem alten Specht (`spechtWaits`), seit #217
 * Aufgabe 10 der Sandsegler mit den Erdmännchen (`erdWaits`), seit #235 W11 das Muschelboot mit den Ottern
 * (`otterWaits`) oder, seit #298 PZ11, Schnirkel mit dem Blattwägelchen (`schnirkelWaits`)
 */
export const waitsAtFoot = (packs: Readonly<Record<string, unknown>>, open: readonly GateId[]): boolean =>
  spechtWaits(packs, open) || erdWaits(packs, open) || otterWaits(packs, open) || schnirkelWaits(packs, open);

/**
 * Setzt Glitzi das Kind gerade am Fuß der Treppe ab, nah beim Platz `seat` des Fahrzeugs, das am Wolkenbett wartet
 * (Bett `bett`)? Das Aussteigen aus Glitzis Sattel ist ein Ereignis, so zählt es je Landung einmal (dann grüßt der
 * Bote: Er grüßt nur, wo das Kind ihn sieht)
 */
export function landsAtFoot(
  bett: RegionId,
  player: { readonly x: number; readonly y: number },
  seat: Readonly<Point>,
  events: readonly { readonly type: string }[],
): boolean {
  if (bett !== FLOWN || Math.max(Math.abs(player.x - seat[0]), Math.abs(player.y - seat[1])) > FOOT_NEAR) return false;
  return events.some((e) => {
    const r = e as { type: string; what?: string; id?: string };
    return r.type === 'ride' && r.what === 'alight' && r.id === GLITZI;
  });
}
