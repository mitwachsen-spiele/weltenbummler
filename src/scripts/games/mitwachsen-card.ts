// Postkarte der Torfront oben im Bild (Canvas `mw-card` in MitwachsenGame.astro, nur Bild): Ist die Figur eine Sekunde
// auf einer Torplatte (`postcard` in mitwachsen-plate.ts, im Kern), blendet sie ein, beim Verlassen aus (250 ms im
// CSS). Nachgeladen mit der ersten Postkarte. In 3D rendert die 3D-Ansicht die Front als Standbild
// (`World3D.postcard`): beim Betreten und noch einmal, wenn das Tor ganz offen ist. In 2D zeichnet sie
// mitwachsen-postcard.ts, nur wenn sich etwas ändert (Tor öffnet, Pinguin führt). Gleich bei reduzierter Bewegung. Dreht
// die 3D-Ansicht zur Torfront (mit Bewegung und Elternschalter „Kamera bewegen: an“, `World3D.turns`), zeigt sie die
// Front selbst: dann keine Postkarte. Ebenso vor der Front einer Blickplatte aus einem Welt-Paket (mitwachsen-front.ts,
// die Pyramide der Wüste, #217 Aufgabe 11c): in 3D mit deren Kamera, in 2D zeichnet das Paket sie (`View2D.frontCard`);
// ohne Postkarte aus einem Paket (das Vorfeld einer verschlossenen Tür, #327, mitwachsen-vorfeld.ts) in 2D keine.
// Spezifikation: docs/specs/mitwachsen.md („Was angezeigt wird“: Postkarte der Torfront)

import type { GateId } from '../../data/games/mitwachsen';
import type { World3D } from './mitwachsen-3d';
import type { Front } from './mitwachsen-front';
import { drawPostcard, sharpCard } from './mitwachsen-postcard';
import type { FrontCard } from './mitwachsen-view';
import type { State } from './mitwachsen-state';
import type { Guest } from './mitwachsen-guest-look';
import type { World } from './mitwachsen-world';

/**
 * Was die Postkarte zeigt: nichts, wenn die 3D-Ansicht selbst zur Front dreht; in 2D die Front einer Blickplatte nur mit
 * einer Postkarte aus ihrem Paket (die Pyramide), vor einer verschlossenen Tür (#327) keine: Ein Bild der Tür für die
 * 2D-Postkarte gibt es nicht (in 3D zeichnet die Szene selbst sie); offen für den Vater
 */
export function shownOf(
  id: GateId | Front | null,
  r3d: Pick<World3D, 'turns'> | null,
  own: (front: Front) => FrontCard | undefined,
): GateId | Front | null {
  if (r3d?.turns()) return null; // die Kamera dreht selbst zur Front
  if (!r3d && id && typeof id !== 'string' && !own(id)) return null;
  return id;
}

/**
 * Postkarte auf `canvas`: liefert eine Funktion für jedes Bild, vor dem Bild der 3D-Ansicht (`r3d`, sonst 2D): `id`
 * das Tor, dessen Front sie zeigt (oder die Front einer Blickplatte, oder null; dreht die 3D-Ansicht, zeigt sie nichts),
 * `open` wie weit jedes Tor offen ist, `guestAt` der Gast am Tor aus den Zeichenteilen der Welten (der Pinguin: in 2D
 * sein Umriss auf der Tür; in 3D steht er schon im Bild), `own` die Postkarte einer Front aus ihrem Paket
 */
export function postcardView(canvas: HTMLCanvasElement) {
  let shown: string | null = null; // Tor (oder Front einer Blickplatte), dessen Front sie gerade zeigt
  let drawn: unknown[] = []; // womit sie zuletzt gezeichnet wurde; leer: neu zeichnen
  let last = 0; // wie weit das Tor im letzten Bild offen war (so steht es in der 3D-Szene)
  /** Neu zeichnen nur, wenn sich `now` geändert hat */
  const changed = (now: unknown[]) => {
    if (now.length === drawn.length && now.every((v, i) => v === drawn[i])) return false;
    drawn = now;
    return true;
  };
  return (
    id: GateId | Front | null,
    world: World,
    state: State,
    r3d: Pick<World3D, 'postcard' | 'turns'> | null,
    open: ReadonlyMap<string, number>,
    guestAt: (world: World, state: State) => Guest | null,
    own: (front: Front) => FrontCard | undefined = () => undefined,
  ) => {
    id = shownOf(id, r3d, own);
    const key = id === null || typeof id === 'string' ? id : id.id;
    const o = (typeof id === 'string' && open.get(id)) || 0;
    if (key !== shown) {
      shown = key;
      canvas.classList.toggle('on', !!key);
      [drawn, last] = [[], o];
    }
    if (!id) return;
    if (typeof id !== 'string') {
      // die Front einer Blickplatte: neu, wenn ihr Paket es sagt (`key`), in 3D mit der Kamera der Front
      const card = own(id);
      if (!changed([card?.key])) return;
      if (r3d) r3d.postcard(world, id, canvas);
      else if (card) sharpCard(canvas, (ctx, w, h) => card.draw(ctx, w, h));
      return;
    }
    const guest = r3d ? null : guestAt(world, state);
    // 3D: beim Betreten, dann erst wieder, wenn das Tor in der Szene ganz offen steht (kein Dauer-Rendern)
    const now = r3d ? [last >= 1] : [o, guest];
    last = o;
    if (!changed(now)) return;
    if (r3d) r3d.postcard(world, id, canvas);
    else drawPostcard(canvas, id, o, guest);
  };
}
