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
 * So weit um die Mitte eines Takts (Bruchteil der glatten Uhr, −`SMOOTH` … `SMOOTH`) rollt das Bild auf einem glatten
 * Bogen durch die Stände der letzten drei Takte (`shownPos`, #210 J1); weiter weg (ein später oder ein ausgefallener
 * Takt) geradlinig
 */
export const SMOOTH = 0.5;

/**
 * Fortschritt eines fahrenden Fahrzeugs im Bild, nach dem Bruchteil der glatten Uhr (`glide`, sonst wie bisher `frac`):
 * zwischen dem Stand vor dem letzten Takt (`was`) und dem nach ihm (`pos`); unter 0 (die Uhr liegt hinter dem vorletzten
 * Takt) zwischen dem Stand vor dem vorletzten Takt (`before`) und `was`. So gleitet das Bild genau so weit, wie die Regeln
 * fuhren, auch mit sanftem Anfahren und Tempo je Feld (`ramp`, `gait` in ramp.ts). Fehlt ein Stand (vor den ersten Takten
 * der Fahrt) oder liegt er vorn (eine neue Runde fing an), geht es um denselben Schritt zurück (`was` ohne Stand: ein
 * ganzer Schritt `speed`); nie unter `from`.
 * Nach der glatten Uhr um die Mitte eines Takts (#210 J1): Geradlinig von Stand zu Stand hätte das Bild je Takt ein
 * festes Tempo, das sich von Takt zu Takt mit einem Ruck ändert (beim sanften Ankommen bis fast auf die Hälfte, Stück
 * für Stück). Dort liegt es auf dem quadratischen B-Spline durch `before`, `was`, `pos` (er läuft durch die Mitten
 * zwischen den Ständen, genau dort, wo die Uhr einen halben Takt hinterher steht, `BEHIND`): Das Tempo im Bild ändert
 * sich gleichmäßig, nie rückwärts, und bei gleichem Tempo ist es dieselbe Linie wie geradlinig
 */
export function shownPos(
  ride: { readonly pos: number; readonly speed: number; readonly was?: number; readonly before?: number },
  at: { readonly frac: number; readonly glide?: number },
  from = 0,
): number {
  const f = at.glide ?? at.frac;
  const was = ride.was === undefined ? ride.pos - ride.speed : Math.min(ride.pos, ride.was);
  const before = ride.before !== undefined && ride.before <= was ? ride.before : 2 * was - ride.pos;
  return Math.max(from, spline(before, was, ride.pos, f, at.glide !== undefined));
}

/**
 * Ein Wert im Bild aus den Ständen der letzten drei Takte (`before`, `was`, `now`) nach dem Bruchteil `f` (−`LAG` … 1):
 * mit `smooth` (glatte Uhr) um die Mitte eines Takts auf dem quadratischen B-Spline, sonst geradlinig zwischen `was` und
 * `now` (ab 0) oder `before` und `was` (unter 0). Ohne Grenzen; `shownPos` klemmt, das Tretboot (#336 R3a) glättet so
 * Lage und Kurs mit derselben Formel
 */
export function spline(before: number, was: number, now: number, f: number, smooth: boolean): number {
  if (smooth && Math.abs(f) <= SMOOTH) {
    const u = f + SMOOTH;
    return ((1 - u) ** 2 / 2) * before + ((1 + 2 * u - 2 * u * u) / 2) * was + ((u * u) / 2) * now;
  }
  if (f >= 0) return was + (now - was) * f;
  return was + (was - before) * f;
}

/**
 * Fortschritt im Bild in jeder Phase einer Fahrt: vor dem Losfahren (`seated`) der Stand der Regeln, sonst nach der
 * glatten Uhr (`shownPos`), auch beim Halten vor einem Tier (`stop`) und beim Ankommen (`arrive`): Die Fahr-Engine rückt
 * die Stände dann je Takt ohne Fahrt nach, das Bild holt den halben Takt ohne Sprung auf und steht dann still. Fehlen
 * die Stände außerhalb der Fahrt (`was`, nur in nachgestellten Zuständen), der Stand der Regeln
 */
export function ridePos(
  ride: Parameters<typeof shownPos>[0] & { readonly phase: string },
  at: Parameters<typeof shownPos>[1],
  from = 0,
): number {
  if (ride.phase === 'seated' || (ride.phase !== 'go' && ride.was === undefined)) return ride.pos;
  return shownPos(ride, at, from);
}
