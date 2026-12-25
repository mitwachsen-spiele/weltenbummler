// Geheimorte an der Stelle weit weg (#255 K0, Plan docs/games/geheimorte.md): die freie Stelle eines Orts aus seinem
// Platz (`FAR_SLOTS` in src/data/games/mitwachsen-geheimorte.ts) und der Tür, die seine Welt draußen meldet
// (`Kessel.doors`), und das Bauen jeder Gegend in einer Gegend (`buildWithin`, aus `buildBehind` in mitwachsen-world.ts),
// der Pyramide in der Wüste wie eines Geheimorts weit weg.
// Spezifikation: docs/specs/mitwachsen.md, Abschnitt „Die Stelle weit weg (#255 K0)“

import { FAR_SLOTS, type GeheimortId } from '../../data/games/mitwachsen-geheimorte';
import { REGIONS, type Region, type RegionId } from '../../data/games/mitwachsen';
import { insideOn } from '../../data/games/mitwachsen-live';
import type { Behind } from './mitwachsen-behind';
import type { Cell } from './mitwachsen-cell';
import type { InsideDoor, InsideSlot, WorldPack } from './mitwachsen-pack-types';

/**
 * Freie Stelle des Geheimorts `id` mit der Tür `door` draußen: das Rechteck seines Platzes in eigenen Lagen [quer, nach
 * Norden] ab (0, 0), quer nach Osten, nach Norden zu kleineren y (wie eine Etage gezeichnet ist: oben fern der Tür). So
 * baut ein Paket seine Etagen dort wie die Pyramide in der Stelle der Wüste (`buildInside`), ohne die Lage zu kennen
 */
export function farSlot(id: GeheimortId, door: InsideDoor): InsideSlot {
  const a = FAR_SLOTS[id].area;
  return {
    ...door,
    area: { x0: 0, y0: 0, x1: a.x1 - a.x0, y1: a.y1 - a.y0 },
    at: (u, v) => [a.x0 + u, a.y1 - v],
  };
}

/**
 * Wo eine Gegend in einer Gegend (`Region.within`) gebaut wird: ein Geheimort (`Region.far`) in seinem Platz weit weg,
 * sobald seine Welt die Tür meldet (`Kessel.doors`); jede andere in der freien Stelle ihrer Welt (`Kessel.inside`, die
 * Pyramide). undefined: Die Welt meldet nichts, gebaut wird nichts
 */
export function slotOf(
  region: Pick<Region, 'far'>,
  host: { inside?: InsideSlot; doors?: Partial<Record<GeheimortId, InsideDoor>> },
): InsideSlot | undefined {
  if (!region.far) return host.inside;
  const door = host.doors?.[region.far];
  return door && farSlot(region.far, door);
}

/**
 * Jede Gegend in einer Gegend (`Region.within`, in der Reihe von `regions`) in die Karte bauen, nach allen Welten hinter
 * Toren (`inner`): nur wenn ihre Welt gebaut ist und ihr eine Stelle meldet (`slotOf`), ihr Schalter an ist
 * (`Region.inside`, `insideOn`) und ihr Paket da ist (`WorldPack.inside`). Sonst bleibt jedes Feld, wie es ist, und die
 * Gegend hat keine Felder. Das Paket ändert kein Feld außerhalb seiner Stelle
 */
export function buildWithin(
  seed: number,
  inner: Map<RegionId, Behind>,
  packs: readonly WorldPack[],
  map: Map<string, Cell>,
  regions: readonly Region[] = REGIONS,
): void {
  for (const r of regions) {
    const host = r.within && inner.get(r.within);
    const pack = packs.find((p) => p.id === r.id);
    const slot = host && host.built && slotOf(r, host);
    if (slot && r.inside && insideOn(r.inside) && pack?.inside)
      inner.set(r.id, { ...pack.inside(seed, slot, map), portals: [], stones: [], built: true });
  }
}
