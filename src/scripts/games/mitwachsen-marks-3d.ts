// Was flach obenauf auf einem Feld des Geländes liegt, in 3D (aus mitwachsen-3d.ts ausgelagert, #336 R2): der flache
// Stein `Ground.inlay` (Krustensaum der Lava-Welt) und die flachen Zeichen `Ground.marks` (Windrippeln, Risse der
// Tonpfanne, Kiesel der Wüste): je Zeichen ein Viereck ohne Dicke knapp über dem Boden (`MARK_LIFT`, unter den
// Fußspuren), in seiner Farbe und im Licht der Ecken wie der Boden. Beides liefert ein Welt-Paket am Haken
// `View3D.ground`.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Boden und Gruppen)

import { Color } from 'three';
import type { Geo, Tile } from './mitwachsen-geo';
import { MARK_LIFT, type Ground } from './mitwachsen-view-3d';

/** Die flachen Zeichen eines Felds (x, y) auf der Höhe `h` ins Gelände legen */
export function groundMarks(g: Geo, own: Ground | null, x: number, y: number, h: number) {
  const z = h + MARK_LIFT;
  for (const [mx, my, w, d, color] of own?.marks ?? []) {
    const [x0, y0] = [x + mx, y + my];
    g.quad([x0, z, y0 + d], [x0 + w, z, y0 + d], [x0 + w, z, y0], [x0, z, y0], [0, 1, 0], 'white', new Color(color));
  }
}

/**
 * Flache Zeichen (`groundMarks`) und flacher Stein obenauf an der Stelle `Ground.inlay.rect` (Anteil eines Felds;
 * Krustensaum der Lava-Welt: eine Glutfuge); ohne beides nichts
 */
export function inlay(g: Geo, own: Ground | null, x: number, y: number, h: number, top: Color, tile: Tile) {
  groundMarks(g, own, x, y, h);
  if (!own?.inlay) return;
  const [ix, iy, w, d] = own.inlay.rect;
  g.box(x + ix, h, y + iy, w, 0.02, d, top, own.inlay.color, 'white', tile);
}
