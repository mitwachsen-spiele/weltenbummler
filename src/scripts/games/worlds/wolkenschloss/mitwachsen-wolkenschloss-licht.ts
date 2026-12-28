// Das Wolkenschloss von innen – Himmel je Zone (#255 X5e, Feinschliff): Hub-Seite „Der hellste Ort im Spiel:
// Morgenlicht, unten Dunst statt Abgrund … Wolkenweiß, Himmelblau, Regenbogen in Pastell. … Töne steigen mit der Höhe“
// und „Jede Zone liegt höher als die vorige“. Bis Schritt d stand über allen vier Zonen derselbe hellblaue Himmel, und
// der Dunst deckte im weiten Hof und im Glockensaal schon nach 12 bis 30 Feldern die ferne Mauer. Jetzt hat jede Zone
// ihren Himmel, der mit der Höhe klarer wird: unten auf den Wolkenwegen das Rosa eines Morgens, im Hof ein helles
// Flieder, um die Türme ein zartes Lila, oben im Glockensaal klares Himmelblau (neutral `InsideLook3D.openAt`, je Zone
// über das neue neutrale `zoneOpen`; Hintergrund und Dunst nehmen die Farbe an). Zwischen den Zonen liegt eine Treppe
// mit Abblenden, darum wechselt der Himmel dort ohne Gleiten. Der Dunst beginnt weiter weg (neutral `fog`), damit Hof
// und Saal (40 und 54 Felder breit) ihre ferne Mauer zeigen. Von oben (2D) ändert sich nichts: Der Grund bleibt `dark`.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Wolkenschloss: Feinschliff (#255 X5e)“)
import { zoneOpen } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { WOLKENSCHLOSS_PLACE } from './mitwachsen-wolkenschloss';

/**
 * Himmel je Zone, von unten nach oben klarer: Morgenrosa über den Wolkenwegen, helles Flieder über dem Hof, zartes Lila
 * um die Türme, klares Himmelblau über dem Glockensaal. Alle hell (Pastell), kein Gold, kein Grau. Schlüssel: die Kennungen
 * der Zonen (`WOLKENWEGE.id` …, Test)
 */
export const WOLKENSCHLOSS_HIMMEL = {
  wolkenwege: '#f8dce8',
  schlosshof: '#dfe2fa',
  tuerme: '#dcd6f6',
  glockensaal: '#b9dcfa',
} as const;

/** Dunst: beginnt 16 Felder hinter der Figur und deckt erst nach 42 (bis Schritt d 12 bis 30); der Saal ist 54 breit */
export const WOLKENSCHLOSS_FOG = { from: 16, far: 42 } as const;

/** Der Himmel an einem Feld des Wolkenschlosses (`InsideLook3D.openAt`); außerhalb der Zonen undefined */
export const wolkenschlossHimmel: (world: World, x: number, y: number) => string | undefined = zoneOpen(
  'wolkenschloss',
  WOLKENSCHLOSS_PLACE,
  WOLKENSCHLOSS_HIMMEL,
);
