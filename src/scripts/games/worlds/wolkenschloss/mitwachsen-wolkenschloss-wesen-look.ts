// Das Wolkenschloss von innen – die Wesen im Bild (#255 X5b), gleich für 2D und 3D – rein, ohne DOM und Three.js. Das
// große Aufzug-Wölkchen hinter der Tür: dasselbe Modell wie draußen am Rand der Kuschelwolke (`aufzugParts`,
// src/data/games/mitwachsen-aufzug-model.ts), wach mit goldenem Rand (hier steigt man auf, um hinabzufahren). Kommt
// Jonas nah, lächelt es breit (`lacht`), sonst schaut es freundlich (`wach`). Still (reduzierte Bewegung, „Kamera
// bewegen: aus“): dasselbe Bild ohne Wechsel.
// Töne (Liste „Alle Töne im Wolkenschloss“ in docs/games/wolkenschloss.md): Das Aufzug-Wölkchen ist still (es hat Jonas
// eben mit einem Ton abgesetzt, dem Hineinblenden); nichts klingt von selbst.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Wolkenschloss: Tür und Zone 1 (#255 X5b)“)

import { aufzugParts } from '../../../../data/games/mitwachsen-aufzug-model';
import { STEP } from '../../mitwachsen-inside-look';
import { beingsShown, type BeingShown } from '../../mitwachsen-inside-wesen';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { WOLKENSCHLOSS_ARTEN, WOLKENSCHLOSS_WESEN } from './mitwachsen-wolkenschloss-wesen';

/** So weit (Felder) schaut das Aufzug-Wölkchen über die Kante des Wulsts zur Tür hin vor */
export const AUFZUG_VOR = 0.15;

/** Lächelt das Aufzug-Wölkchen gerade breit (in den Takten nach seinem `nah`)? */
export function lachtNow(b: Pick<BeingShown, 'near'>, tick: number): boolean {
  return b.near !== undefined && b.near <= tick && tick - b.near < WOLKENSCHLOSS_ARTEN.aufzug.answer;
}

/** Das Aufzug-Wölkchen im Bild: zwischen seinen zwei Feldern, auf der Höhe des Bodens an der Tür */
function aufzug(b: BeingShown, world: World, state: State, at: RideAt): RideBody {
  const face = !at.reduced && lachtNow(b, state.tick) ? 'lacht' : 'wach';
  const [a, c] = [b.plan.cells[0]!, b.plan.cells[1] ?? b.plan.cells[0]!];
  const fwd = STEP[b.plan.dir];
  const door = world.cell(a[0] + fwd[0], a[1] + fwd[1]).h;
  return {
    id: `innen:${b.plan.id}`,
    key: `innen:aufzug:${face}`,
    x: (a[0] + c[0]) / 2 + fwd[0] * AUFZUG_VOR,
    y: (a[1] + c[1]) / 2 + fwd[1] * AUFZUG_VOR,
    z: door - 0.25,
    dir: b.plan.dir,
    parts: aufzugParts(1, face, 0, true),
    landmark: true, // drinnen gibt es keinen Nebel: Wesen sind immer zu sehen
    foot: 0,
  };
}

/** Alle Wesen des Wolkenschlosses im Bild, nur wenn die Figur im Wolkenschloss ist */
export function wolkenschlossWesenBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!world.insides?.has('wolkenschloss') || world.realm(state.player.x, state.player.y) !== 'wolkenschloss')
    return [];
  return beingsShown(WOLKENSCHLOSS_WESEN, world, state.packs, state.tick).map((b) => aufzug(b, world, state, at));
}

/** Die Töne der Wesen (`View2D.score`): Das Aufzug-Wölkchen ist still. Ein anderes Ereignis: undefined */
export function wolkenschlossWesenScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'innenwesen' || !(e.who in WOLKENSCHLOSS_ARTEN)) return undefined;
  return [];
}
