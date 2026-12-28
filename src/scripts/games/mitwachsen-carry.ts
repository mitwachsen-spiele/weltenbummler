// Was die Figur trägt, als Teile ihres Modells, gleich für 2D und 3D: Korb mit Beeren (in der Lava-Welt mit Kürbissen,
// von der Krone des Riesenbaums mit Äpfeln, #161 Aufgabe B4) oder mit Leuchtpilzen auf dem Rücken, Eimer (in der Grotte
// eine Kanne aus Stein) in der rechten Hand, Netz mit Fischen in der linken, davor die Kristall-Laterne der Grotte; seit
// #255 X4d links daneben ein Ding eines Geheimorts (`thing`, eingetragen vom Paket des Orts, `thingOf`).
// Spezifikation: docs/specs/mitwachsen.md (Regeln 3a und 3b, Abschnitte „Sammeln in der Grotte“ und „Licht der Grotte“)

import type { Part } from '../../lib/games/front';
import { BASKET_PARTS, BUCKET_PARTS, PUMPKIN_BASKET_PARTS, type RegionId } from '../../data/games/mitwachsen';
import { FISH_PARTS } from '../../data/games/mitwachsen-eis';
import { APPLE_BASKET_PARTS } from '../../data/games/mitwachsen-apfel';
import { JUG_PARTS, LANTERN_PARTS, SHROOM_BASKET_PARTS } from '../../data/games/mitwachsen-hoehle';
import { CLAY_JUG_PARTS, DATE_BASKET_PARTS, FIG_BASKET_PARTS } from '../../data/games/mitwachsen-oase';
import { ERDBEER_BASKET_PARTS } from '../../data/games/mitwachsen-erdbeere';
import { KOKOS_BASKET_PARTS, SEEGRAS_BASKET_PARTS } from '../../data/games/mitwachsen-strand';
import { SUNBALL_PARTS } from '../../data/games/mitwachsen-sonnenkugel';
import { thingOf } from '../../data/games/mitwachsen-dinge';
import type { Hands } from './mitwachsen-chores';

export type Carry = Pick<Hands, 'basket' | 'shrooms' | 'bucket' | 'fish' | 'apples' | 'fruit'> & {
  lamp?: unknown;
  thing?: string;
};

/**
 * Was im Korb liegt: Äpfel (`apples`, gleich in welcher Gegend), Datteln oder Feigen aus der Oase (`fruit`, #217
 * Aufgabe 3), Kokosnüsse oder Seegras aus der Wasserwelt (`fruit`, #235 W4), Walderdbeeren aus dem Pilzwald (`fruit`, #298
 * PZ3), in der Lava-Welt Kürbisse, sonst Beeren
 */
const fruitOf = (s: Carry, realm: RegionId) =>
  s.apples ? 'apples' : (s.fruit ?? (realm === 'lava' ? 'pumpkins' : 'basket'));
const FRUIT = {
  apples: APPLE_BASKET_PARTS,
  pumpkins: PUMPKIN_BASKET_PARTS,
  basket: BASKET_PARTS,
  datteln: DATE_BASKET_PARTS,
  feigen: FIG_BASKET_PARTS,
  kokos: KOKOS_BASKET_PARTS,
  seegras: SEEGRAS_BASKET_PARTS,
  walderdbeeren: ERDBEER_BASKET_PARTS,
} as const;
/**
 * Worin die Figur Wasser trägt: in der Grotte (und seit #255 X1d im Garten oben, ihrem Geheimort) eine Kanne aus Stein,
 * in der Wüste eine aus hellem Ton, sonst der Eimer
 */
const jugOf = (realm: RegionId) =>
  realm === 'hoehle' || realm === 'garten' ? 'jug' : realm === 'sand' ? 'clay' : 'bucket';
const WATER = { jug: JUG_PARTS, clay: CLAY_JUG_PARTS, bucket: BUCKET_PARTS } as const;

/**
 * Das Licht in der Hand (`lamp`) je Gegend, Schlüssel fürs Modell und Teile: in der Grotte die Kristall-Laterne, in der
 * Pyramide seit #234 P11 eine Sonnenkugel (die Regel, wann die Figur sie trägt, bringt das Paket der Gegend)
 */
const LAMPS: Partial<Record<RegionId, readonly [string, readonly Part[]]>> = { pyramide: ['-sonne', SUNBALL_PARTS] };
const lampOf = (realm: RegionId) => LAMPS[realm] ?? (['-lamp', LANTERN_PARTS] as const);

/**
 * Teile für das, was die Figur trägt, in der Gegend `realm`: In der Grotte trägt sie das Wasser in einer Kanne, in der
 * Wüste in einer Kanne aus Ton, in der Lava-Welt liegen Kürbisse im Korb (dasselbe Tragen wie Beeren, `basket`), nach der Krone des Riesenbaums Äpfel
 * (`apples`). Die Kristall-Laterne (`lamp`) hält sie links vor dem Netz, in der Pyramide dort die Sonnenkugel
 */
export const carried = (s: Carry, realm: RegionId): Part[] => [
  ...(s.basket ? FRUIT[fruitOf(s, realm)] : s.shrooms ? SHROOM_BASKET_PARTS : []),
  ...(s.bucket ? WATER[jugOf(realm)] : []),
  ...(s.fish ? FISH_PARTS : []),
  ...(s.lamp ? lampOf(realm)[1] : []),
  ...(s.thing ? (thingOf(s.thing)?.parts ?? []) : []),
];

/** Schlüssel des Modells dazu (die 3D-Ansicht baut je Schlüssel ein Modell) */
export const carryKey = (s: Carry, realm: RegionId) =>
  `${s.basket ? `-${fruitOf(s, realm)}` : s.shrooms ? '-shrooms' : ''}${s.bucket ? `-${jugOf(realm)}` : ''}${s.fish ? '-fish' : ''}${s.lamp ? lampOf(realm)[0] : ''}${s.thing ? `-${s.thing}` : ''}`;

/**
 * Sind die Hände frei zum Wärmen am Rand der Lava? Eimer oder Kanne (rechts), Netz (links), Laterne und ein Ding eines
 * Geheimorts (`thing`) hält die Figur in den hängenden Händen; damit wärmt sie nicht, sonst schwebte das Getragene neben den Armen vorn (`warmFigure`). Der
 * Korb auf dem Rücken stört nicht
 */
export const handsFree = (s: Partial<Carry>): boolean => !s.bucket && !s.fish && !s.lamp && !s.thing;
