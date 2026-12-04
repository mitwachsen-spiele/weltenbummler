// Was die Figur trägt, als Teile ihres Modells, gleich für 2D und 3D: Korb mit Beeren (in der Lava-Welt mit Kürbissen)
// oder mit Leuchtpilzen auf dem Rücken, Eimer (in der Grotte eine Kanne aus Stein) in der rechten Hand, Netz mit Fischen in der linken, davor die
// Kristall-Laterne der Grotte.
// Spezifikation: docs/specs/mitwachsen.md (Regeln 3a und 3b, Abschnitte „Sammeln in der Grotte“ und „Licht der Grotte“)

import type { Part } from '../../lib/games/front';
import { BASKET_PARTS, BUCKET_PARTS, PUMPKIN_BASKET_PARTS, type RegionId } from '../../data/games/mitwachsen';
import { FISH_PARTS } from '../../data/games/mitwachsen-eis';
import { JUG_PARTS, LANTERN_PARTS, SHROOM_BASKET_PARTS } from '../../data/games/mitwachsen-hoehle';
import type { Hands } from './mitwachsen-chores';

export type Carry = Pick<Hands, 'basket' | 'shrooms' | 'bucket' | 'fish'> & { lamp?: unknown };

/**
 * Teile für das, was die Figur trägt, in der Gegend `realm`: In der Grotte trägt sie das Wasser in einer Kanne, in der
 * Lava-Welt liegen Kürbisse im Korb (dasselbe Tragen wie Beeren, `basket`). Die Kristall-Laterne (`lamp`) hält sie
 * links vor dem Netz
 */
export const carried = (s: Carry, realm: RegionId): Part[] => [
  ...(s.basket ? (realm === 'lava' ? PUMPKIN_BASKET_PARTS : BASKET_PARTS) : s.shrooms ? SHROOM_BASKET_PARTS : []),
  ...(s.bucket ? (realm === 'hoehle' ? JUG_PARTS : BUCKET_PARTS) : []),
  ...(s.fish ? FISH_PARTS : []),
  ...(s.lamp ? LANTERN_PARTS : []),
];

/** Schlüssel des Modells dazu (die 3D-Ansicht baut je Schlüssel ein Modell) */
export const carryKey = (s: Carry, realm: RegionId) =>
  `${s.basket ? (realm === 'lava' ? '-pumpkins' : '-basket') : s.shrooms ? '-shrooms' : ''}${s.bucket ? (realm === 'hoehle' ? '-jug' : '-bucket') : ''}${s.fish ? '-fish' : ''}${s.lamp ? '-lamp' : ''}`;

/**
 * Sind die Hände frei zum Wärmen am Rand der Lava? Eimer oder Kanne (rechts), Netz (links) und Laterne hält die Figur in
 * den hängenden Händen; damit wärmt sie nicht, sonst schwebte das Getragene neben den Armen vorn (`warmFigure`). Der
 * Korb auf dem Rücken stört nicht
 */
export const handsFree = (s: Partial<Carry>): boolean => !s.bucket && !s.fish && !s.lamp;
