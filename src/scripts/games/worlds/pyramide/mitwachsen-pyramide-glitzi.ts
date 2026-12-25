// Pyramide von innen – Glitzi zeigt den Weg (#234 P10; Konzeptseite „Damit man sich nicht verläuft“: „Glitzi zeigt den
// Weg wie heute beim Hinführen: Er fliegt eine Abzweigung voraus und wartet. Wie heute höchstens 2 Rufe am Tag, mit
// Eltern-Schalter“, „Jeder Raum hat einen Ort, zu dem Glitzi hinführen kann“). Die Wesen sind die Sehenswürdigkeiten
// drinnen (dort kann Jonas etwas tun: hineinlaufen, und sie antworten), je Art eine: Skarabäus, Krug, Mumie, Pharao.
// Gefunden ist eine Art, sobald ein Wesen dieser Art antwortet (`innenSight` in mitwachsen-sight.ts). Gelockt wird nur
// zu Wesen auf der Etage, auf der Jonas steht: Über Treppen führt kein Weg der Breitensuche, und Glitzi soll nie durch
// Mauern zeigen. Rufen, Vorausfliegen, Aufgeben und Ruhe sind die des Hinführens (mitwachsen-sight.ts, mit Glitzi als
// Begleiter `Friend.by`); drinnen wartet er an der nächsten Biegung (`bendAhead`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Bettkammer, Mond-Knopf und Glitzi drinnen (#234 P10)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { innenSight, type Sight } from '../../mitwachsen-sight';
import type { World } from '../../mitwachsen-world';
import { PYRAMIDE_PLANS } from './mitwachsen-pyramide';
import { planToMap } from './mitwachsen-pyramide-wegweiser';
import { sonneOf, storyOf } from './mitwachsen-pyramide-sonne';
import { wesenOf, type WesenArt } from './mitwachsen-pyramide-wesen';

/**
 * Reihenfolge und Farbe ihres Zeichens auf der Karte, sobald gefunden (gedämpft, kein Rot, kein Gold): der Skarabäus
 * (in der Halle der erste), der Krug, die Mumie, der Pharao
 */
export const GLITZI_ZIELE: Readonly<Record<WesenArt, string>> = {
  skarabaeus: '#4f9a8a',
  krug: '#b5794a',
  mumie: '#d9ccb0',
  pharao: '#5f6fc8',
};

const FLOORS = new WeakMap<World, Map<string, string>>();
/** Etage je Feld der gebauten Pyramide (je Welt einmal), aus den Plänen; außerhalb keine */
export function floorOf(world: World, [x, y]: Point): string | undefined {
  let map = FLOORS.get(world);
  if (!map) {
    map = new Map();
    const way = world.insides?.get('pyramide');
    const at = way && planToMap(way);
    if (at)
      for (const plan of PYRAMIDE_PLANS)
        plan.rows.forEach((row, r) =>
          [...row].forEach((ch, c) => {
            if (ch === '#') return;
            const [px, py] = at(plan.id, c, r);
            map!.set(`${px},${py}`, plan.id);
          }),
        );
    FLOORS.set(world, map);
  }
  return map.get(`${x},${y}`);
}

/** Felder der Wesen einer Art (ganze Bahn eines Skarabäus), auf `floor` oder überall */
function cellsOfKind(world: World, kind: WesenArt, floor?: string): Point[] {
  return wesenOf(world)
    .filter((b) => b.kind === kind)
    .flatMap((b) => [...(b.lane ?? b.cells)])
    .filter((p) => floor === undefined || floorOf(world, p) === floor);
}

/** Farbe des Spiegels auf der Karte, sobald gefunden (helles Metall, gedämpft) */
export const SPIEGEL_ZIEL = '#9fb7c9';

/**
 * Der Spiegel als Sehenswürdigkeit (#234 P11): Trägt Jonas eine Sonnenkugel, führt Glitzi zum dunklen Spiegel seiner
 * Etage (Konzeptseite: „bringt sie in einen Spiegelraum“); gefunden, sobald ein Spiegel antwortet
 */
export const SPIEGEL_SIGHT: Sight = {
  id: innenSight('spiegel'),
  ready: (s) => s.lamp === 'pyramide',
  cells: (world, s) => {
    const floor = floorOf(world, [s.player.x, s.player.y]);
    const hell = sonneOf(s.packs).hell;
    return storyOf(world)
      .spiegel.filter((m) => m.floor === floor && !hell.includes(m.floor))
      .flatMap((m) => [...m.from]);
  },
  call: (_world, [x, y]) => ({ type: 'innenwesen', x, y, who: 'spiegel', act: 'antwort' }),
  color: SPIEGEL_ZIEL,
  marks: (world, s) => (s.found.includes(innenSight('spiegel')) ? storyOf(world).spiegel.map((m) => m.from[0]!) : []),
};

/**
 * Die Sehenswürdigkeiten drinnen, je Art eines Wesens eine, seit P11 dazu der Spiegel; sie locken nur auf der Etage der
 * Figur
 */
export const PYRAMIDE_SIGHTS: readonly Sight[] = [
  ...(Object.keys(GLITZI_ZIELE) as WesenArt[]).map((kind): Sight => ({
    id: innenSight(kind),
    cells: (world, s) => {
      const floor = floorOf(world, [s.player.x, s.player.y]);
      return floor ? cellsOfKind(world, kind, floor) : [];
    },
    call: (_world, [x, y]) => ({ type: 'innenwesen', x, y, who: kind, act: 'antwort' }),
    color: GLITZI_ZIELE[kind],
    marks: (world, s) =>
      s.found.includes(innenSight(kind))
        ? wesenOf(world)
            .filter((b) => b.kind === kind)
            .map((b) => b.cells[0]!)
        : [],
  })),
  SPIEGEL_SIGHT,
];
