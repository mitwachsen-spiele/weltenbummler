// Die Eisgrotte von innen – Licht je Zone (#255 X3e, Feinschliff): Hub-Seite „Die Eiswände leuchten von selbst, jede
// Zone in einem eigenen Blau“. Über der Schulter lag bis Schritt d in den großen Hallen ein dunkelblauer Dunst über der
// fernen Wand, die große Flocke stand als dunkler Schatten darin. Jetzt leuchtet jede Zone in ihrem Blau: Hintergrund und
// Dunst gleiten mit der Helligkeit der Zone (neutral `InsideLook3D.lift` und `open`, wie im Garten oben) vom tiefen Blau
// des Eisgangs zum hellen Eis des Flockensaals, und der Dunst beginnt weiter weg (neutral `InsideLook3D.fog`). Von oben
// (2D) ändert sich nichts: Die Eisgrotte hat kein Dunkel (`top` fehlt).
import { zoneOf } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { EISGROTTE_PLACE } from './mitwachsen-eisgrotte';
import { EISGROTTE_COLORS } from './mitwachsen-eisgrotte-farben';

/** Wie hell jede Zone leuchtet (0 … 1): der Eisgang etwas gedämpft, die Halle hell, der See ruhiger, der Saal am hellsten */
export const EISGROTTE_LIFT = { eisgang: 0.4, klanghalle: 0.6, eissee: 0.5, flockensaal: 0.9 } as const;

/**
 * Hintergrund und Dunst: bei Helligkeit 0 ein tiefes, klares Eisblau (`dark`, statt des Nachtblaus bis Schritt d), ganz
 * hell das leuchtende Eis (`open`). Kein Grau, kein Lila, kein Gold
 */
export const EISGROTTE_SKY = { dark: EISGROTTE_COLORS.dark, open: '#d2ecf8' } as const;

/** Licht von unten, wo es hell ist (`InsideLook3D.light.bounce`): das helle Eis wirft es zurück */
export const EISGROTTE_BOUNCE = '#c4e4f6';

/** Dunst: beginnt 8 Felder hinter der Figur und deckt erst nach 24 (sonst 5 bis 13): Die Hallen sind über 30 Felder weit */
export const EISGROTTE_FOG = { from: 8, far: 24 } as const;

/** Wie hell es an einem Feld der Eisgrotte ist (`InsideLook3D.lift`); außerhalb der Zonen 0 */
export function eisgrotteLift(world: World, x: number, y: number): number {
  const zone = zoneOf(world, 'eisgrotte', EISGROTTE_PLACE, [x, y]);
  return zone && zone in EISGROTTE_LIFT ? EISGROTTE_LIFT[zone as keyof typeof EISGROTTE_LIFT] : 0;
}
