// Das Wolkenschloss von innen – Bau (#255 X5, Schritte b „Tür und Zone 1“, c „Zonen 2 und 3“ und d „Zone 4“; Plan
// docs/games/wolkenschloss.md): die Zonen aus den Text-Plänen (mitwachsen-wolkenschloss.ts) in den Platz des
// Wolkenschlosses an der Stelle weit weg (`FAR_SLOTS.wolkenschloss`), mit dem neutralen Baukasten (`buildInside` aus
// mitwachsen-inside.ts) wie die Zonen der Glutküche. Gebaut wird nur, was schon fertig ist (`WOLKENSCHLOSS_BUILT`): seit
// Schritt b die Wolkenwege, seit Schritt c dazu der Schlosshof und die zwei Türme, seit Schritt d der Glockensaal. Alle
// Übergänge sind offen (kurzes Abblenden; eine Treppe zu einer Zone, die noch nicht gebaut ist, bliebe zu,
// `stairsClosed`). Am Balkon des Glockensaals ist die Mauer nur eine Brüstung (`BRUESTUNG`, Hub-Seite: „Balkon (E): Von
// dort sieht man tief unten winzig die eigene Kuschelwolke mit Bett“), sonst sähe man über die Mauer nicht hinunter.
// Seit Schritt c steht das Himmelbett im Gästezimmer des Hofs (`bed: 'drinnen'`): Mond-Knopf, Schlaf
// und Neustart führen dorthin, gleich hinter dem Tor (Hub-Seite: „So muss er nie über die Hüpfkanten zurück“).
// Felder: Boden aus Wolke (Gelände `cloud`), Höhen aus dem Plan. In den Wolkenwegen der weiche Wulst am Rand (`#`) eine
// halbe Stufe über dem Boden neben ihm (Hub-Seite: „Der Wulst am Rand hält ihn“), so sieht man über ihn hinweg in den
// Himmel; der offene Himmel (`~`) ist fest und liegt tief unten (`SKY_H`): Dort zeichnet die Ansicht drinnen den Dunst
// (Hub-Seite: „unten Dunst statt Abgrund“), er gehört zur Gegend, damit die Kamera ihn wie Boden sieht und über ihn
// hinwegschaut. Im Schloss (ab dem Hof) ist `#` Mauer aus Wolkenstein, `MAUER_UP` über dem Boden, ohne Decke (Hub-Seite:
// „Im Schloss gibt es keine Decke“). Was man sieht, zeichnet die Ansicht drinnen (mitwachsen-wolkenschloss-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Wolkenschloss: Tür und Zone 1 (#255 X5b)“ und „Wolkenschloss:
// Zonen 2 und 3 (#255 X5c)“)

import type { Cell } from '../../mitwachsen-cell';
import { BED, buildInside, type InsideFloor } from '../../mitwachsen-inside';
import { planToMap, stairsBuilt, stairsClosed } from '../../mitwachsen-inside-zonen';
import type { InsideBuilt, InsideSlot } from '../../mitwachsen-pack-types';
import {
  HIMMEL,
  WALK,
  WOLKENSCHLOSS_DOOR,
  WOLKENSCHLOSS_PLACE,
  WOLKENSCHLOSS_STAIRS,
  ZONE_GAP,
} from './mitwachsen-wolkenschloss';
import { GLOCKENSAAL, SCHLOSSHOF, TUERME, WOLKENWEGE } from './mitwachsen-wolkenschloss-zonen';

/**
 * Die Zonen, die schon gebaut werden, in der Reihe des Hauptwegs: seit Schritt b die Wolkenwege, seit Schritt c der
 * Schlosshof und die zwei Türme, seit Schritt d der Glockensaal (alle vier)
 */
export const WOLKENSCHLOSS_BUILT: readonly InsideFloor[] = [WOLKENWEGE, SCHLOSSHOF, TUERME, GLOCKENSAAL];

/** Höhe des Bodens auf Höhe 0 des Plans; der Dunst des offenen Himmels liegt so tief (`SKY_H`) */
export const BASE_H = 2;
/** Höhe des offenen Himmels: zwei Stufen unter den Wolkenwegen, dort liegt der Dunst */
export const SKY_H = 0;

/** Boden der Zonen: Wolke, begehbar, Gegend `wolkenschloss` */
const FLOOR: Cell = { h: BASE_H, ground: 'cloud', deco: null, region: 'wolkenschloss', solid: false, biome: 'wolken' };
/** So hoch steht der weiche Wulst über dem Boden daneben: niedrig, ein weicher Rand, kein Mauerwerk */
export const WULST_UP = 0.5;
/** Der weiche Wulst am Rand: Wolke, eine halbe Stufe über dem Boden daneben, fest (Rand) */
export const WULST: Cell = {
  h: BASE_H + WULST_UP,
  ground: 'cloud',
  deco: null,
  region: 'border',
  solid: true,
  biome: 'wolken',
};
/** Offener Himmel: fest, tief unten (der Dunst), gehört zur Gegend (die Ansicht drinnen zeichnet ihn) */
export const SKY: Cell = {
  h: SKY_H,
  ground: 'cloud',
  deco: null,
  region: 'wolkenschloss',
  solid: true,
  biome: 'wolken',
};
/** Was zwischen den Zonen liegt: Himmel unter den Zonen, auf der Höhe des Dunstes, fest (Rand) */
export const FUELLE: Cell = { h: SKY_H, ground: 'cloud', deco: null, region: 'border', solid: true, biome: 'wolken' };

/** So hoch steht eine Mauer des Schlosses über dem Boden daneben (wie die Wände der anderen Orte, ohne Decke) */
export const MAUER_UP = 2;
/** Die Zone mit dem weichen Wulst statt Mauern: die Wolkenwege, offen unter dem Himmel */
export const OFFEN = WOLKENWEGE.id;

/** So hoch steht die Brüstung am Balkon über seinem Boden: man sieht über sie hinweg hinunter */
export const BRUESTUNG = 0.4;
/** Der Balkon im Plan des Glockensaals: alles ab dieser Spalte (dort endet der Saal, der Balkon ragt hinaus) */
export const BALKON_AB = 48;

/**
 * Die Felder der Brüstung im Plan des Glockensaals: jede Mauer ab `BALKON_AB` in den Reihen des Balkons und je einer
 * darüber und darunter, bis zum Rand des Plans (Review X5d: Blieb die äußere Reihe Mauer, lag hinter der Brüstung eine
 * hohe, breite Mauerfläche, und der Blick hinunter zur Kuschelwolke war zu)
 */
export function bruestung(floor: InsideFloor = GLOCKENSAAL): [number, number][] {
  const rows = floor.rows.flatMap((row, r) => ([...row].some((ch, c) => c >= BALKON_AB && WALK.has(ch)) ? [r] : []));
  if (!rows.length) return [];
  const [top, bottom] = [Math.min(...rows) - 1, Math.max(...rows) + 1];
  const out: [number, number][] = [];
  floor.rows.forEach((row, r) =>
    [...row].forEach((ch, c) => {
      if (r >= top && r <= bottom && c >= BALKON_AB && !WALK.has(ch)) out.push([c, r]);
    }),
  );
  return out;
}

/**
 * Ein Feld des Wolkenschlosses aus seinem Zeichen im Plan, seiner Höhe (`level`, Boden 0) und seiner Zone (`floor`): Der
 * Boden liegt so viel höher; in den Wolkenwegen der Wulst eine halbe Stufe über dem höchsten Boden neben ihm, der Himmel
 * tief unten; im Schloss die Mauer `MAUER_UP` hoch (auch was in ihr steckt: Simse, Windharfe, die Halte der Wölkchen);
 * das Himmelbett fest auf der Höhe des Bodens; jede Treppe, die noch zu ist (`closed`), liegt fest in der Gegend auf der
 * Höhe des Bodens
 */
export function cellOf(ch: string, level = 0, closed: ReadonlySet<string> = new Set(), floor: string = OFFEN): Cell {
  const h = BASE_H + level;
  if (ch === HIMMEL) return SKY;
  if (ch === BED) return { ...FLOOR, h, deco: 'bed', solid: true };
  if (closed.has(ch)) return { ...FLOOR, h, solid: true };
  if (WALK.has(ch)) return level ? { ...FLOOR, h } : FLOOR;
  if (floor !== OFFEN) return { ...WULST, h: h + MAUER_UP };
  return level ? { ...WULST, h: h + WULST_UP } : WULST;
}

/**
 * Das Wolkenschloss in seinen Platz an der Stelle weit weg bauen (`WorldPack.inside`, aus `buildWithin` in
 * mitwachsen-ferne.ts): Himmel überall, darin die gebauten Zonen, mit dem Weg durch die Tür `T` (dort setzt das
 * Aufzug-Wölkchen ab) und den Treppen zwischen gebauten Zonen (`InsideBuilt.way`); seit Schritt c mit dem Himmelbett im Hof
 */
export function buildWolkenschloss(
  _seed: number,
  slot: InsideSlot,
  map: Map<string, Cell>,
  floors: readonly InsideFloor[] = WOLKENSCHLOSS_BUILT,
): InsideBuilt {
  const closed = stairsClosed(WOLKENSCHLOSS_STAIRS, floors);
  const built = buildInside(slot, floors, map, {
    fill: FUELLE,
    cellOf: (ch, level, floor) => cellOf(ch, level, closed, floor),
    walk: (ch) => WALK.has(ch) && !closed.has(ch),
    gap: ZONE_GAP,
    door: WOLKENSCHLOSS_DOOR.ch,
    stairs: stairsBuilt(WOLKENSCHLOSS_STAIRS, floors),
    bed: floors.some((f) => f.rows.some((r) => r.includes(BED))) ? 'drinnen' : 'draussen',
  });
  // die Brüstung am Balkon: die Mauer dort nur `BRUESTUNG` über dem Boden des Saals (fest, Rand wie jede Mauer)
  const saal = floors.find((f) => f.id === GLOCKENSAAL.id);
  const at = saal && built.way ? planToMap(built.way, WOLKENSCHLOSS_PLACE) : null;
  if (saal && at)
    for (const [c, r] of bruestung(saal)) {
      const k = at(saal.id, c, r).join(',');
      const cell = map.get(k);
      if (cell) map.set(k, { ...cell, h: BASE_H + 1 + BRUESTUNG });
    }
  return built;
}
