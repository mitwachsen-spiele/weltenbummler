// Tropfsteine der Kristallgrotte in Bild und Ton, gleich für 2D und 3D. Ton und Bild haben je ihren eigenen Takt (#122:
// kein „plink“ im Takt, das Fernsignal bleibt so häufig wie vorher):
// - Tropfen mit „plink“: höchstens einer je Zeitfenster von 6,5 s, mal nach 4, mal nach 9 s (fest aus der Zeit,
//   `dropAt`). Ist die Tropfquelle in der Nähe der Figur, fällt er von ihrer Lippe ins Felsbecken, mit einem leisen,
//   tiefen „plink“; sonst auf die Spitze eines Stalagmiten in der Nähe (noch leiser), gewählt je Zeitfenster und
//   Seed-frei aus der Lage.
// - Fernsignal ohne Ton: Liegt die Tropfquelle weiter weg (bis `DRIP.far` Felder), glitzert ihr Tropfen wie vor #122 in
//   jedem zweiten Fenster von 2 s (`DRIP.glint`; ohne Stalagmit in der Nähe in jedem) hell über der Maske: „hier gibt es
//   Wasser“ (Schritt 9 der Rückmeldung). Ohne Ton gibt es keinen hörbaren Takt.
// Aus dem Nebel kommt nichts: weder Tropfen noch „plink“ an Feldern, die die Figur noch nicht kennt.
// Bei reduzierter Bewegung fällt kein Tropfen (keine Teilchen), das „plink“ bleibt. Nur in der Grotte und nur, wenn
// das Spiel läuft (der Kern ruft `View2D.ambient` je Bild, nicht im Menü und nicht im Schlaf). Rein bis auf die
// Zeitfenster, die `Drips` sich merkt. Teil des Welt-Pakets der Höhlenwelt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Schmuck der Grotte“)

import { hash } from '../../../../lib/games/rng';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';

/**
 * Ein Zeitfenster des „plink“ dauert `every` ms, sein Tropfen beginnt darin bis `spread` ms später (fest aus der Zeit,
 * `dropAt`): Zwischen zwei „plink“ liegen so 4 bis 9 s, nie ein Takt (#122). Das stille Glitzern der fernen Quelle hat
 * Fenster von `glint` ms. So lange (ms) fällt ein Tropfen, so weit (Felder, ringsum) von der Figur gilt „im Bild“
 * (`near`, mit „plink“); bis `far` Felder glitzert der Tropfen der Quelle noch, ohne Ton
 */
export const DRIP = { every: 6500, spread: 2500, glint: 2000, fall: 450, near: 7, far: 16 } as const;

/** Wann (ms) der Tropfen des Zeitfensters `slot` zu fallen beginnt: fest aus der Zeit, ohne `Math.random` */
export const dropAt = (slot: number) => slot * DRIP.every + (hash(slot, 122, 7) % DRIP.spread);

/**
 * Ein Tropfen: Feld, Höhe, aus der er fällt, und Höhe, auf der er ankommt; `spring`: von der Tropfquelle; `far`: die
 * Quelle liegt weiter als `DRIP.near` Felder, der Tropfen glitzert ohne Ton
 */
export type Drop = { x: number; y: number; from: number; to: number; spring: boolean; far?: true };

/** Spitze eines Stalagmiten über seinem Boden (wie `caveBoxes`: drei Stücke, `note` 0 … 2) */
const tip = (note: number) => 1.15 * (1 + note * 0.5);

/**
 * Der Tropfen im Zeitfenster `slot` für die Figur auf (px, py): an der Tropfquelle, wenn sie bis `DRIP.near` Felder
 * entfernt ist, sonst auf einen Stalagmiten der Grotte in diesem Umkreis (je Fenster ein anderer); liegt die Quelle bis
 * `DRIP.far` Felder weit, glitzert in jedem zweiten Fenster (ohne Stalagmit in jedem) ihr Tropfen (`far`); nur an
 * Erkundetem (`explored`); nichts davon: null
 */
export function dropOf(
  world: Pick<World, 'cell'>,
  px: number,
  py: number,
  slot: number,
  explored: (x: number, y: number) => boolean = () => true,
): Drop | null {
  const tips: Drop[] = [];
  let far: Drop | null = null;
  for (let dy = -DRIP.far; dy <= DRIP.far; dy++)
    for (let dx = -DRIP.far; dx <= DRIP.far; dx++) {
      const [x, y] = [px + dx, py + dy];
      const c = world.cell(x, y);
      if ((c.deco !== 'dripspring' && c.deco !== 'stalagmite') || c.region !== 'hoehle' || !explored(x, y)) continue;
      const near = Math.abs(dx) <= DRIP.near && Math.abs(dy) <= DRIP.near;
      const spring: Drop = { x, y, from: c.h + 0.7, to: c.h - 0.9, spring: true }; // ins Becken (Wasser 0)
      if (c.deco === 'dripspring' && near) return spring;
      if (c.deco === 'dripspring') far = { ...spring, far: true };
      else if (near) tips.push({ x, y, from: c.h + tip(c.note ?? 0) + 2, to: c.h + tip(c.note ?? 0), spring: false });
    }
  if (far && (slot % 2 === 1 || !tips.length)) return far;
  return tips[hash(slot, px, py, 79) % Math.max(1, tips.length)] ?? null;
}

/**
 * Leises „plink“, wenn der Tropfen ankommt (C6, eine Quinte unter dem früheren G6, gleitet ein wenig hinauf), an
 * Stalagmiten noch leiser
 */
export function plinkScore(spring: boolean): Scored[] {
  return [[1046.5, 0.09, 'sine', spring ? 0.03 : 0.018, 1.12, DRIP.fall / 1000]];
}

/** Höhe des Tropfens `ms` nach dem Beginn seines Fensters (er fällt schneller werdend); angekommen: null */
export function dropZ(drop: Drop, ms: number): number | null {
  if (ms < 0 || ms >= DRIP.fall) return null;
  const p = ms / DRIP.fall;
  return drop.from - (drop.from - drop.to) * p * p;
}

/** Was die Tropfsteine sich merken: das laufende Fenster des „plink“ und des Glitzerns, den Tropfen und seinen Beginn */
export class Drips {
  private slot = -1;
  private glint = -1;
  private drop: Drop | null = null;
  private start = 0;

  /**
   * Je Bild: Ist im laufenden Fenster des „plink“ sein Takt (`dropAt`) erreicht, fällt (höchstens) ein Tropfen an der
   * Quelle oder einem Stalagmiten in der Nähe der Figur, dazu sein „plink“. Beginnt ein Fenster des Glitzerns und fällt
   * gerade keiner, glitzert der Tropfen der fernen Quelle, still. Außerhalb der Grotte und im Nebel keiner
   */
  tick(
    world: World,
    state: { player: { x: number; y: number } },
    now: number,
    explored: (x: number, y: number) => boolean,
  ): Scored[] {
    const { x, y } = state.player;
    const cave = world.realm(x, y) === 'hoehle';
    let out: Scored[] = [];
    const slot = Math.floor(now / DRIP.every);
    if (slot !== this.slot && now >= dropAt(slot)) {
      this.slot = slot;
      // gerades Fenster für `dropOf`: die Quelle in der Nähe oder ein Stalagmit, nie das ferne Glitzern
      const near = cave ? dropOf(world, x, y, 2 * slot, explored) : null;
      if (near && !near.far) [this.drop, this.start, out] = [near, dropAt(slot), plinkScore(near.spring)];
    }
    const glint = Math.floor(now / DRIP.glint);
    if (glint !== this.glint) {
      this.glint = glint;
      const far = cave ? dropOf(world, x, y, glint, explored) : null;
      if (far?.far && !this.falling(now)) [this.drop, this.start] = [far, glint * DRIP.glint];
    }
    return out;
  }

  /** Der Tropfen, der gerade fällt, mit seiner Höhe (null: keiner) */
  falling(now: number) {
    const z = this.drop ? dropZ(this.drop, now - this.start) : null;
    return this.drop && z !== null ? { ...this.drop, z } : null;
  }
}
