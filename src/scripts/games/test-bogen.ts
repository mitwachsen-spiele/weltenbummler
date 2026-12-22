// Nur für Tests: die Grenzen des Bogen-Guards für das Bild einer Fahrt (mitwachsen-bogen-guard.test.ts), an einer
// Stelle, damit jede Prüfung im Bild dieselben nimmt (auch die Schleife mit Halten, mitwachsen-ride-halts.test.ts, #217
// Aufgabe 7): Wird der Guard enger, wird es jede Prüfung mit ihm.

/**
 * So weit (Bogenmaß) dreht sich ein Fahrzeug von einem Bild (50 ms) zum nächsten höchstens: wie der Traktor (`TURN`
 * 0,085 im Bogen-Modul, gemessen beim Pendel 0,094) mit Rand
 */
export const MAX_TURN = 0.12;
/** So weit (Felder) springt es von einem Bild zum nächsten höchstens (8 Felder je Sekunde wären 0,4) */
export const MAX_JUMP = 0.6;
/**
 * Einfahrt (#187 E1, Wunsch des Vaters vom 14.12.2026): So lange (Bilder zu 50 ms, also 3 s) kriecht es am Ende einer
 * Fahrt nach der letzten Kurve höchstens in den Halt, langsamer als halb so schnell wie gewöhnlich (`Motion.arrive`):
 * Es rollt kurz und sanft ein wie der Traktor am Ziel, „höchstens wenige Sekunden“. Gemessen über alle Fahrten in Seeds
 * 1–20 und den Regressions-Seeds: vor #187 E1 bis 106 Bilder beim Zug (5,3 s), 98 beim Traktor, 294 bei der Festfahrt
 * des Glutballons; seit E1 höchstens 52 (der Glutballon landet über `EASE` 10 Felder), der Zug höchstens 20
 */
export const MAX_ARRIVE = 60;
/**
 * So viel (Felder je Bild, je Bild) darf sich der Weg im Bild von einem Bild zum nächsten höchstens ändern (`Picture.jerk`):
 * kein Ruck. Vor #210 J1 hielt der Zug vor einem Tier aus vollem Tempo (0,108 im Bild), und geradlinig von Takt zu Takt
 * änderte sich das Tempo im Bild je Takt mit einem Sprung (beim sanften Ankommen bis 0,066 je Bild, Glitzi; Schlitten
 * 0,049, Zug 0,023); seit J1 (B-Spline in `shownPos`) gemessen höchstens 0,0200 über alle Fahrten in Seeds 1–20 und den
 * Regressions-Seeds, mit Tieren und späten Takten, + 10 %
 */
export const MAX_JERK = 0.022;
