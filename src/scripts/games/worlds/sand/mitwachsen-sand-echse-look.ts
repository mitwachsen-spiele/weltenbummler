// Bild der Echsen im Sand der Wüstenwelt (#217 Review der Wüste, Vorschlag 8), gleich für 2D und 3D (Haken
// `View2D.bodies`) – rein, ohne DOM und Three.js. Wo sie liegen und was sie tun, steht in mitwachsen-sand-echse.ts; hier
// merkt sich das Bild je Welt, was jede Echse gerade tut (nur im Bild, nie gespeichert), und baut daraus Körper: die
// Echse (in der Sonne flach, ab und zu mit gehobenem Kopf), beim Eingraben zappelnd und Stück für Stück unter dem Sand
// (was unter dem Boden läge, schneidet das Bild ab), darüber der wachsende Sandbuckel, dazu ein paar Sandkörner, die
// nach hinten stieben; beim Auftauchen umgekehrt, langsamer. Stumm. Gezeichnet nur, solange die Figur nah genug ist,
// um sie zu sehen (`SEE`). Bei reduzierter Bewegung und „Kamera bewegen: aus“ ohne Zappeln, Körner und Kopfheben: Sie
// ist da oder im Sand.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Echse)

import type { Part } from '../../../../lib/games/front';
import {
  ECHSE,
  ECHSE_COLORS,
  ECHSE_HIGH,
  ECHSE_KOPF,
  echseHuegel,
} from '../../../../data/games/worlds/sand/mitwachsen-echse-model';
import { dirTo } from '../../mitwachsen-free';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { DUSK, echseDepth, echseFirst, echseNext, echsenOf, headUp, type EchseMem } from './mitwachsen-sand-echse';

/** Kennung der Körper (nicht `ride:`: Antippen trifft sie nicht) */
export const ECHSE_ID = 'sand:echse';
/** Nur so weit (Schachbrett, Felder) um die Figur zeichnet das Bild die Echsen und merkt sich, was sie tun */
export const SEE = 16;
/** So viele Stufen hat das Eingraben im Bild (je Stufe ein Modell, die 3D-Ansicht baut jede Form einmal) */
export const DEPTH_STEPS = 6;
/** So viele Sandkörner stieben beim Eingraben */
const GRAINS = 4;

const minds = new WeakMap<World, Map<number, EchseMem>>();

/** Teile, die unter dem Boden lägen, abgeschnitten (`sink` Blöcke tiefer gesetzt): Was im Sand ist, sieht man nicht */
const sunk = (parts: readonly Part[], sink: number): Part[] =>
  parts.flatMap((p): Part[] => {
    const [f, r, z, l, w, h, ...rest] = p;
    const bottom = z - sink;
    const top = bottom + h;
    if (top <= 0.004) return [];
    return bottom >= 0 ? [[f, r, bottom, l, w, h, ...rest]] : [[f, r, 0, l, w, top, ...rest]];
  });

const memo = new Map<string, readonly Part[]>();
/** Modell je Stufe und Kopf (wenige, feste: `DEPTH_STEPS` + 1 Stufen, Kopf flach oder gehoben) */
function model(step: number, up: boolean): { key: string; parts: readonly Part[] } {
  const key = `${ECHSE_ID}:${step}:${+up}`;
  let parts = memo.get(key);
  if (!parts) {
    const g = step / DEPTH_STEPS;
    parts = [...sunk(up ? ECHSE_KOPF : ECHSE, g * ECHSE_HIGH * 1.05), ...echseHuegel(g)];
    memo.set(key, parts);
  }
  return { key, parts };
}

const GRAIN: readonly Part[] = [[-0.03, -0.03, 0, 0.06, 0.06, 0.06, ...ECHSE_COLORS.mound]];

/**
 * Körper der Echsen je Bild: je Echse nah genug an der Figur die Echse samt Sandbuckel (eine Stufe des Eingrabens) und
 * beim Eingraben die stiebenden Körner; was jede tut, merkt sich das Bild je Welt (`echseNext`). Leer ohne Wüste
 */
export function echseBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const all = echsenOf(world);
  if (!all.length) return [];
  let mind = minds.get(world);
  if (!mind) minds.set(world, (mind = new Map<number, EchseMem>()));
  const { x: px, y: py } = state.player;
  const dark = (at.night ?? 0) >= DUSK;
  const still = at.reduced || !!at.calm;
  const out: RideBody[] = [];
  for (const e of all) {
    const [x, y] = e.at;
    if (Math.max(Math.abs(x - px), Math.abs(y - py)) > SEE) {
      mind.delete(e.i); // weit weg: Beim Wiederkommen liegt sie wieder in der Sonne (oder ist nachts im Sand)
      continue;
    }
    const d = Math.hypot(x + e.dx - px, y + e.dy - py);
    const was = mind.get(e.i);
    const mem = was ? echseNext(e.i, was, d, dark, at.now) : echseFirst(d, dark, at.now);
    mind.set(e.i, mem);
    const { depth, wiggle } = echseDepth(mem, at.now, still);
    const step = Math.round(depth * DEPTH_STEPS);
    const up = !still && mem.phase === 'sonnt' && headUp(e.i, at.now);
    const yaw = e.yaw + (wiggle ? 0.35 * wiggle * Math.sin(at.now / 45) : 0);
    const z = world.cell(x, y).h;
    const spot = { x: x + e.dx, y: y + e.dy, z, dir: dirTo(Math.cos(yaw), Math.sin(yaw)), yaw };
    out.push({ id: `${ECHSE_ID}:${e.i}`, ...model(step, up), ...spot, foot: step === DEPTH_STEPS ? 0 : 0.22 });
    if (still || mem.phase !== 'graebt') continue;
    // Sandkörner stieben nach hinten und zur Seite, reihum versetzt
    for (let k = 0; k < GRAINS; k++) {
      const q = (at.now / 260 + k / GRAINS) % 1;
      const back = -0.2 - 0.45 * q;
      const side = (k - (GRAINS - 1) / 2) * 0.18 * q;
      const [c, s] = [Math.cos(e.yaw), Math.sin(e.yaw)];
      out.push({
        id: `${ECHSE_ID}:${e.i}:korn:${k}`,
        key: `${ECHSE_ID}:korn`,
        x: spot.x + c * back - s * side,
        y: spot.y + s * back + c * side,
        z: z + 0.3 * Math.sin(Math.PI * q),
        dir: 'e',
        parts: GRAIN,
        foot: 0,
      });
    }
  }
  return out;
}
