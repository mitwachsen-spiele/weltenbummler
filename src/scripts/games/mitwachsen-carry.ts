// Was die Figur trägt, als Teile ihres Modells, gleich für 2D und 3D: Korb mit Beeren (in der Lava-Welt mit Kürbissen,
// von der Krone des Riesenbaums mit Äpfeln, #161 Aufgabe B4) oder mit Leuchtpilzen auf dem Rücken, Eimer (in der Grotte
// eine Kanne aus Stein) in der rechten Hand, Netz mit Fischen in der linken, davor die Kristall-Laterne der Grotte.
// Spezifikation: docs/specs/mitwachsen.md (Regeln 3a und 3b, Abschnitte „Sammeln in der Grotte“ und „Licht der Grotte“)

import type { Part } from '../../lib/games/front';
import { BASKET_PARTS, BUCKET_PARTS, PUMPKIN_BASKET_PARTS, type RegionId } from '../../data/games/mitwachsen';
import { FISH_PARTS } from '../../data/games/mitwachsen-eis';
import { APPLE_BASKET_PARTS } from '../../data/games/mitwachsen-apfel';
import { JUG_PARTS, LANTERN_PARTS, SHROOM_BASKET_PARTS } from '../../data/games/mitwachsen-hoehle';
import type { Hands } from './mitwachsen-chores';

export type Carry = Pick<Hands, 'basket' | 'shrooms' | 'bucket' | 'fish' | 'apples'> & { lamp?: unknown };

/** Was im Korb liegt: Äpfel (`apples`, gleich in welcher Gegend), in der Lava-Welt Kürbisse, sonst Beeren */
const fruitOf = (s: Carry, realm: RegionId) => (s.apples ? 'apples' : realm === 'lava' ? 'pumpkins' : 'basket');
const FRUIT = { apples: APPLE_BASKET_PARTS, pumpkins: PUMPKIN_BASKET_PARTS, basket: BASKET_PARTS } as const;

/**
 * Teile für das, was die Figur trägt, in der Gegend `realm`: In der Grotte trägt sie das Wasser in einer Kanne, in der
 * Lava-Welt liegen Kürbisse im Korb (dasselbe Tragen wie Beeren, `basket`), nach der Krone des Riesenbaums Äpfel
 * (`apples`). Die Kristall-Laterne (`lamp`) hält sie links vor dem Netz
 */
export const carried = (s: Carry, realm: RegionId): Part[] => [
  ...(s.basket ? FRUIT[fruitOf(s, realm)] : s.shrooms ? SHROOM_BASKET_PARTS : []),
  ...(s.bucket ? (realm === 'hoehle' ? JUG_PARTS : BUCKET_PARTS) : []),
  ...(s.fish ? FISH_PARTS : []),
  ...(s.lamp ? LANTERN_PARTS : []),
];

/** Schlüssel des Modells dazu (die 3D-Ansicht baut je Schlüssel ein Modell) */
export const carryKey = (s: Carry, realm: RegionId) =>
  `${s.basket ? `-${fruitOf(s, realm)}` : s.shrooms ? '-shrooms' : ''}${s.bucket ? (realm === 'hoehle' ? '-jug' : '-bucket') : ''}${s.fish ? '-fish' : ''}${s.lamp ? '-lamp' : ''}`;

/**
 * Sind die Hände frei zum Wärmen am Rand der Lava? Eimer oder Kanne (rechts), Netz (links) und Laterne hält die Figur in
 * den hängenden Händen; damit wärmt sie nicht, sonst schwebte das Getragene neben den Armen vorn (`warmFigure`). Der
 * Korb auf dem Rücken stört nicht
 */
export const handsFree = (s: Partial<Carry>): boolean => !s.bucket && !s.fish && !s.lamp;
