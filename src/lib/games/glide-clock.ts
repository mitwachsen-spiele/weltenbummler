// Glatte Uhr der Fahrzeuge zwischen den Takten (#96, Aufgabe 17 „Kran ohne Ruckeln“) – rein, generisch, läuft im
// Browser. Die Regeln laufen im Takt (`setInterval`, 0,1 s), das Bild in jedem Bild der Seite dazwischen weiter. Bisher
// galt als Bruchteil des Takts die Zeit seit dem letzten Takt: Muss der Takt auf ein langes Bild warten (Software-WebGL,
// ein schwaches Tablet), kommt er bis zu einem Bild zu spät und der nächste zu früh (gemessen in Chromium bei 35 ms je
// Bild: Abstände 70 bis 141 ms statt 100). Das Fahrzeug stand dann kurz still und sprang hinterher (ein Drittel eines
// Takts je Bild). Diese Uhr läuft im Bild gleichmäßig mit der echten Zeit, ein halbes Takt hinter dem letzten Takt
// (`BEHIND`, Luft für einen späten Takt), und wird sacht zu ihm gezogen (`PULL_MS`); nie rückwärts, nie über den letzten
// Takt hinaus (das Bild weiß nicht, was danach kommt), höchstens `LAG` Takte dahinter, weit daneben springt sie (`SNAP`).

/** So viele Takte läuft die Uhr hinter dem Stand des letzten Takts (Luft für einen Takt, der ein Bild zu spät kommt) */
export const BEHIND = 0.5;
/** Höchstens so viele Takte darf sie hinter dem vorletzten Takt liegen (der Bruchteil reicht bis −`LAG`) */
export const LAG = 1;
/** Zeitkonstante, mit der sie zum Ziel gezogen wird (ms) */
export const PULL_MS = 250;
/** Liegt sie weiter als so viele Takte daneben (Pause, Menü, neue Welt), springt sie aufs Ziel */
export const SNAP = 1;

/** Stand der Uhr: `c` Takte (fortlaufend, wie `count`), `t` Zeit ihres letzten Bilds (ms) */
export type Glide = { readonly c: number; readonly t: number };

/**
 * Die Uhr im Bild zur Zeit `now`, nachdem `count` Takte liefen, der letzte zur Zeit `tickAt`, je Takt `tickMs`. `prev`:
 * ihr Stand im vorigen Bild (ohne: genau aufs Ziel). Der Bruchteil für die Fahrzeuge ist `glideFrac`
 */
export function glide(prev: Glide | undefined, now: number, count: number, tickAt: number, tickMs: number): Glide {
  const raw = count - 1 + Math.min(1, Math.max(0, (now - tickAt) / tickMs)); // wie bisher: Zeit seit dem letzten Takt
  const goal = raw - BEHIND;
  let c = goal;
  if (prev) {
    const dt = Math.max(0, now - prev.t);
    const run = prev.c + dt / tickMs; // gleichmäßig weiter
    if (Math.abs(goal - run) <= SNAP) c = Math.max(prev.c, run + (goal - run) * (1 - Math.exp(-dt / PULL_MS)));
  }
  return { c: Math.min(raw, Math.max(count - 1 - LAG, c)), t: now };
}

/** Bruchteil des laufenden Takts für die Fahrzeuge (−`LAG` … 1): 0 beim vorletzten Takt, 1 beim letzten */
export const glideFrac = (g: Glide, count: number) => g.c - (count - 1);

/**
 * Fortschritt eines fahrenden Fahrzeugs im Bild: vom Stand des letzten Takts (`pos`, je Takt `speed` weiter) um den
 * Bruchteil zurück, nach der glatten Uhr (`glide`, sonst wie bisher `frac`), nie unter `from`
 */
export const shownPos = (
  ride: { readonly pos: number; readonly speed: number },
  at: { readonly frac: number; readonly glide?: number },
  from = 0,
) => Math.max(from, ride.pos - ride.speed * (1 - (at.glide ?? at.frac)));
