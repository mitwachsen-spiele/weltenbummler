// Kleine Tricks beim ersten Treffen (Lava-Welt, #96 Aufgabe 3, Entwurf Teil C) – rein, ohne DOM: Haltung eines Tiers
// je Zeit seit dem ersten Treffen, je Art (`Species.greet`). Die Ansicht legt sie auf das gleitende Wesen (Versatz,
// Höhe, Hüpfer, Größe), in 2D und 3D gleich. Kurz (`GREET_MS`), weich, endet in der Ruhehaltung; bei reduzierter
// Bewegung keiner (dann bleibt nur der Ton). Nie auf das Kind zu: Nichts kommt ihm näher als `BOW` Felder (eine
// Handbreit Abstand), die Glutqualle sinkt sanft, nie im Sturzflug. Seit #137 Aufgabe 5 die Tricks der Feuerwesen:
// Phönix (Flügel), Feuersalamander (strecken), Flämmchen (auflodern), Glutqualle (schweben), Glutraupe (aufrollen) und
// Glutdino (hinsetzen); die Lavaschwimmer zeichnet ihr Paket. Seit #147 Aufgabe 4 die Tricks der Wald-Welt: Rehkitz
// (hochspringen), Specht (klopfen), Frischling (wühlen), Biber (klatschen), Eichelhäher (zeigen), Waldkauz-Küken
// (blinzeln), Waschbär (waschen), Zapfling (kugeln). Seit #217 Aufgabe 4 die Tricks der Wüste: Kamel (trinken), Fennek
// (lauschen), Springmaus (hopsen), Strauß (plustern), Sandflughuhn (tränken), Oryx (verneigen), Klippschliefer (sonnen),
// Chamäleon (wiegen), ohne Funken. Seit #235 W5 die Tricks der Wasserwelt: Reiher (Bein wechseln), Pelikan (Tasche),
// Krabbe (seitwärts), Seestern (Arm drehen), Zwergflusspferd (blubbern), Möwe (Schleife), ohne Funken; die Schwimmer
// zeichnet ihr Paket. Seit #298 PZ6 die Tricks des Pilzwalds: Kristallschnecke (Fühler), Spitzmaus (schnuppern),
// Marienkäfer (brummen), Rotkehlchen (Kopf schief), Kröte (Backen), Hirschkäfer (Geweih), Hütchen (Hut), Pustling
// (pusten, dazu ein Wölkchen, `PUFFY`). Jeder Trick beginnt und endet in der Haltung davor.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Tiere)

import type { Greet } from '../../data/games/mitwachsen-species';
import { DIRS, type Dir } from '../../lib/games/front';

/** So lange dauert ein Trick (ms) */
export const GREET_MS = 1800;
/** So weit kommt ein Trick höchstens auf die Figur zu (Felder; sie steht ein Feld weit weg) */
export const BOW = 0.3;
/** Haltung obenauf: Versatz zur Figur hin bzw. quer (`dx`, `dy`), Höhe (`dz`), Hüpfer, Größe (`puff`, 1: wie immer) */
export type GreetPose = { dx: number; dy: number; dz: number; hop: number; puff: number };
/**
 * Tricks der Feuerwesen der Lava-Welt, bei denen Funken stieben (#137 Aufgabe 5); die Tiere der Wald-Welt (#147
 * Aufgabe 4) zeigen nur ihren Trick, ohne Funken
 */
export const FIERY: ReadonlySet<Greet> = new Set<Greet>(['wings', 'blaze', 'unroll', 'sit']);
/** Tricks, bei denen ein kleines weißes Wölkchen aufsteigt (der Pustling, #298 PZ6); nicht bei reduzierter Bewegung */
export const PUFFY: ReadonlySet<Greet> = new Set<Greet>(['pust']);
/** Ruhehaltung: kein Trick */
export const STILL: GreetPose = { dx: 0, dy: 0, dz: 0, hop: 0, puff: 1 };

/** ein Bogen 0 → 1 → 0 zwischen `a` und `b` */
const arc = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));

/**
 * Haltung je Trick zur Zeit t (0 … 1); `f`: Richtung zur Figur, `q`: quer dazu. Jeder beginnt und endet in der
 * Ruhehaltung, damit nichts springt
 */
const POSES: Record<Greet, (t: number) => { f?: number; q?: number; dz?: number; hop?: number; puff?: number }> = {
  // der Phönix breitet die Flügel aus (er wird breiter), hebt ein Stückchen ab und setzt sich wieder
  wings: (t) => ({
    puff: 1 + arc(t, 0, 0.8) * 0.12,
    dz: arc(t, 0.15, 0.85) * 0.22,
    q: Math.sin(t * Math.PI * 16) * 0.01,
  }),
  // der Feuersalamander wacht auf und streckt sich (wird kurz ein wenig größer), dann ein kleiner Hüpfer
  stretch: (t) => ({ puff: 1 + arc(t, 0, 0.55) * 0.1, hop: arc(t, 0.6, 0.85) * 0.08 }),
  // das Flämmchen duckt sich flach, springt hoch und wird kurz groß wie ein Lagerfeuer, das lacht, dann wieder klein
  blaze: (t) => ({
    puff: 1 - 0.2 * arc(t, 0, 0.25) + 0.2 * arc(t, 0.3, 0.85),
    hop: arc(t, 0.25, 0.6) * 0.28,
  }),
  // die Glutqualle zieht den Schirm zusammen und steigt ein Stück wie beim Schwimmen, wiegt sich und sinkt sanft zurück
  drift: (t) => ({
    dz: arc(t, 0, 1) * 0.3,
    q: Math.sin(t * Math.PI * 4) * 0.05 * arc(t, 0.1, 0.9),
    puff: 1 - arc(t, 0, 0.3) * 0.1 + arc(t, 0.3, 1) * 0.1,
  }),
  // die Glutraupe rollt sich zum glühenden Ring (klein, rund), rollt sich wieder auf und streckt sich (ein Hüpfer)
  unroll: (t) => ({ puff: 1 - 0.25 * arc(t, 0, 0.5), hop: arc(t, 0.5, 0.8) * 0.12 }),
  // der Glutdino setzt sich auf den Po (er sinkt ein wenig und wird breiter), freut sich und steht wieder auf
  sit: (t) => ({ dz: -arc(t, 0, 0.8) * 0.05, puff: 1 + arc(t, 0.1, 0.8) * 0.06, hop: arc(t, 0.8, 0.98) * 0.06 }),
  // Wald-Welt (#147 Aufgabe 4): das Rehkitz hüpft mit allen vier Beinen hoch und duckt sich danach ins Farn
  leap: (t) => ({ hop: arc(t, 0.05, 0.45) * 0.3, dz: -arc(t, 0.5, 0.98) * 0.06, puff: 1 - arc(t, 0.5, 0.98) * 0.08 }),
  // der Specht klopft einmal: ein kurzes Nicken nach vorn und zurück
  knock: (t) => ({ f: arc(t, 0.3, 0.5) * 0.08, dz: -arc(t, 0.3, 0.5) * 0.02 }),
  // der Frischling wühlt sich aus dem Laub: erst tief geduckt und klein, dann taucht er auf und hüpft
  root: (t) => ({ dz: -arc(t, 0, 0.5) * 0.08, puff: 1 - arc(t, 0, 0.5) * 0.15, hop: arc(t, 0.5, 0.75) * 0.12 }),
  // der Biber klatscht einmal mit dem Schwanz: hebt sich hinten ein wenig und setzt kräftig auf
  slap: (t) => ({ hop: arc(t, 0.2, 0.45) * 0.1, puff: 1 + arc(t, 0.45, 0.6) * 0.06 }),
  // der Eichelhäher hüpft und breitet die Flügel ein wenig (sein blaues Flügelfeld)
  flash: (t) => ({ hop: arc(t, 0.05, 0.35) * 0.15, puff: 1 + arc(t, 0.3, 0.9) * 0.12 }),
  // das Waldkauz-Küken öffnet langsam die Augen: es plustert sich ganz langsam ein wenig auf, sonst still
  blink: (t) => ({ puff: 1 + arc(t, 0, 1) * 0.07 }),
  // der Waschbär wäscht sich die Pfoten: ein kleines Hin und Her quer zur Figur
  wash: (t) => ({ q: Math.sin(t * Math.PI * 6) * 0.06 * arc(t, 0.05, 0.95), dz: -arc(t, 0, 1) * 0.04 }),
  // der Zapfling kugelt sich ein (klein und rund), rollt ein Stück zur Seite, rollt zurück und steht wieder auf
  roll: (t) => ({ puff: 1 - 0.25 * arc(t, 0, 1), q: arc(t, 0.1, 0.9) * 0.22, hop: arc(t, 0.85, 1) * 0.06 }),
  // Wüste (#217 Aufgabe 4): das Kamel senkt den Kopf zum Trinken (es sinkt vorn ein wenig), hebt ihn wieder und klimpert
  // mit den Wimpern (ein ganz kleines Wippen)
  drink: (t) => ({
    f: arc(t, 0.05, 0.55) * 0.05,
    dz: -arc(t, 0.05, 0.55) * 0.05,
    hop: arc(t, 0.6, 0.75) * 0.03 + arc(t, 0.78, 0.92) * 0.03,
  }),
  // der Fennek dreht die Ohren zum Kind (er wird kurz ein wenig größer) und hopst seinen Spuren zweimal nach
  perk: (t) => ({
    puff: 1 + arc(t, 0, 0.35) * 0.08,
    f: arc(t, 0.35, 0.95) * 0.12,
    hop: arc(t, 0.4, 0.62) * 0.14 + arc(t, 0.66, 0.88) * 0.14,
  }),
  // die Springmaus macht drei Hopser zum Mitzählen, auf der Stelle
  hops: (t) => ({ hop: (arc(t, 0.04, 0.3) + arc(t, 0.36, 0.62) + arc(t, 0.68, 0.94)) * 0.2 }),
  // der Strauß plustert sich auf und tippelt einmal im Kreis (ein kleiner Kreis neben sich, nie auf das Kind zu)
  fluff: (t) => ({
    puff: 1 + arc(t, 0, 1) * 0.12,
    q: Math.sin(t * Math.PI * 2) * 0.1 * arc(t, 0, 1),
    f: -(1 - Math.cos(t * Math.PI * 2)) * 0.05 * arc(t, 0, 1),
  }),
  // das Sandflughuhn tunkt die Brust zweimal ein (es duckt sich vorn) und schüttelt die Tropfen ab
  soak: (t) => ({
    dz: -(arc(t, 0.05, 0.3) + arc(t, 0.35, 0.6)) * 0.05,
    q: Math.sin(t * Math.PI * 10) * 0.03 * arc(t, 0.65, 0.95),
  }),
  // der Oryx senkt grüßend den Kopf: langsam ein kleines Stück vor und hinunter, dann wieder auf
  bow: (t) => ({ f: arc(t, 0.15, 0.85) * 0.05, dz: -arc(t, 0.15, 0.85) * 0.06 }),
  // der Klippschliefer legt sich bäuchlings flach in die Sonne (flacher und breiter), blinzelt und rollt sich zur Seite
  bask: (t) => ({
    dz: -arc(t, 0, 0.7) * 0.06,
    puff: 1 + arc(t, 0, 0.7) * 0.06,
    q: arc(t, 0.6, 1) * 0.16,
  }),
  // das Chamäleon wiegt sich langsam vor und zurück wie ein Blatt im Wind (nie auf das Kind zu)
  sway: (t) => ({ f: -Math.abs(Math.sin(t * Math.PI * 3)) * 0.05 * arc(t, 0, 1), dz: -arc(t, 0, 1) * 0.02 }),
  // Wasserwelt (#235 W5): der Reiher steht auf einem Bein und wechselt langsam das Bein (er neigt sich zur einen Seite,
  // hebt sich ein wenig, neigt sich zur anderen)
  stilt: (t) => ({ q: Math.sin(t * Math.PI * 2) * 0.07 * arc(t, 0, 1), dz: arc(t, 0.35, 0.65) * 0.05 }),
  // der Pelikan öffnet den Schnabel wie eine Tasche (er wird vorn kurz größer) und nickt einmal, nie auf das Kind zu
  pouch: (t) => ({ puff: 1 + arc(t, 0.1, 0.75) * 0.1, dz: -arc(t, 0.75, 0.95) * 0.03 }),
  // die Krabbe läuft ein Stück seitwärts, winkt mit der Schere (kleine Hüpfer) und läuft zurück; sie zwickt nie
  sidle: (t) => ({ q: arc(t, 0, 1) * 0.2, hop: (arc(t, 0.35, 0.47) + arc(t, 0.53, 0.65)) * 0.05 }),
  // der Seestern dreht langsam einen Arm: Er streckt sich ganz sacht und liegt wieder still
  twirl: (t) => ({ puff: 1 + arc(t, 0, 1) * 0.08, q: Math.sin(t * Math.PI * 2) * 0.02 * arc(t, 0, 1) }),
  // das Zwergflusspferd taucht ein wenig ab, bläst Blasen durch die Nase und taucht wieder auf (nie ein offenes Maul)
  bubble: (t) => ({ dz: -arc(t, 0, 0.6) * 0.05, puff: 1 + arc(t, 0.55, 0.9) * 0.05, hop: arc(t, 0.75, 0.95) * 0.04 }),
  // die Möwe fliegt eine kurze Schleife: hinauf, ein kleiner Kreis neben sich (nie auf das Kind zu) und wieder hinab
  loop: (t) => ({
    dz: arc(t, 0, 1) * 0.28,
    q: Math.sin(t * Math.PI * 2) * 0.14 * arc(t, 0, 1),
    f: -(1 - Math.cos(t * Math.PI * 2)) * 0.08 * arc(t, 0, 1),
  }),
  // Pilzwald (#298 PZ6): die Kristallschnecke zieht die Fühler ein (sie wird kurz kleiner und duckt sich ins Haus) und
  // streckt sie wieder aus (ein wenig größer, dann wie vorher)
  feel: (t) => ({ puff: 1 - arc(t, 0, 0.45) * 0.08 + arc(t, 0.45, 0.95) * 0.06, dz: -arc(t, 0, 0.45) * 0.02 }),
  // die Spitzmaus schnuppert in die Luft: Sie reckt sich zweimal kurz hoch und wackelt ein wenig mit der Nase
  sniff: (t) => ({
    dz: (arc(t, 0.05, 0.4) + arc(t, 0.5, 0.85)) * 0.05,
    q: Math.sin(t * Math.PI * 10) * 0.012 * arc(t, 0, 1),
  }),
  // der Marienkäfer hebt die Flügeldecken (er wird breiter), brummt kurz und hebt sich ein Stückchen, dann landet er
  buzz: (t) => ({
    puff: 1 + arc(t, 0.05, 0.85) * 0.1,
    dz: arc(t, 0.2, 0.8) * 0.12,
    q: Math.sin(t * Math.PI * 14) * 0.008 * arc(t, 0.2, 0.8),
  }),
  // das Rotkehlchen legt den Kopf schief: Es neigt sich zur Seite, hält still und richtet sich wieder auf
  tilt: (t) => ({ q: arc(t, 0, 1) * 0.06, dz: arc(t, 0.2, 0.8) * 0.015 }),
  // die Kröte bläst die Backen auf (sie wird rund und ein wenig größer) und lässt die Luft wieder heraus
  cheeks: (t) => ({ puff: 1 + arc(t, 0.1, 0.8) * 0.12, hop: arc(t, 0.8, 0.95) * 0.03 }),
  // der Hirschkäfer hebt das Geweih wie zum Winken: Er richtet sich vorn auf (lehnt sich zurück, nie auf das Kind zu)
  // und wiegt sich zweimal hin und her
  antlers: (t) => ({
    f: -arc(t, 0, 1) * 0.05,
    dz: arc(t, 0, 1) * 0.05,
    q: Math.sin(t * Math.PI * 4) * 0.03 * arc(t, 0.15, 0.85),
  }),
  // das Hütchen verbeugt sich (sein Hut senkt sich zum Kind, höchstens eine Handbreit) und richtet sich wieder auf; der
  // Hut wippt dabei zweimal nach
  doff: (t) => ({
    f: arc(t, 0, 0.6) * 0.06,
    dz: -arc(t, 0, 0.6) * 0.04,
    hop: arc(t, 0.6, 0.75) * 0.03 + arc(t, 0.78, 0.92) * 0.02,
  }),
  // der Pustling pustet ein Wölkchen: Er holt Luft (wird kurz größer), pustet (kleiner) und kichert mit zwei kleinen Hüpfern
  pust: (t) => ({
    puff: 1 + arc(t, 0, 0.35) * 0.1 - arc(t, 0.35, 0.6) * 0.06,
    hop: (arc(t, 0.62, 0.76) + arc(t, 0.8, 0.94)) * 0.04,
  }),
};

/**
 * Haltung eines Tiers `ms` nach seinem ersten Treffen: null ohne Trick, außerhalb der Zeit oder bei reduzierter
 * Bewegung. `dir`: wohin es schaut (beim Treffen zur Figur)
 */
export function greetPose(greet: Greet | undefined, ms: number, dir: Dir, reduced: boolean): GreetPose | null {
  if (!greet || reduced || !(ms >= 0 && ms < GREET_MS)) return null;
  const p = POSES[greet](ms / GREET_MS);
  const [fx, fy] = DIRS[dir];
  const [f, q] = [p.f ?? 0, p.q ?? 0];
  return { dx: fx * f - fy * q, dy: fy * f + fx * q, dz: p.dz ?? 0, hop: p.hop ?? 0, puff: p.puff ?? 1 };
}
