// Neue Version der App an sicheren Stellen übernehmen – rein, ohne DOM und ohne Uhr, damit testbar.
// Installierte Apps (iPad, Android) werden meist nur angehalten, nicht beendet: Ein Tipp aufs Symbol setzt sie fort,
// ohne neu zu laden. Der Browser prüft dann weder auf eine neue Version, noch wird eine wartende aktiv. Darum übernimmt
// das Spiel eine wartende Version selbst, aber nur an drei sicheren Stellen:
// 1. Gute Nacht: Die Figur ist ins Bett gegangen, das Schlaflied ist verklungen, der Spielstand gespeichert.
// 2. Zurück nach langer Pause (Seite lange verborgen), wenn das Spiel dann schläft oder noch nicht begonnen hat
//    (Hinweis für Eltern beim allerersten Öffnen).
// 3. Neu geladen (Cmd+R, Strg+R, F5): Eltern wollen die neue Fassung; ein normales Neuladen hält die alte, solange die
//    Seite offen ist. Nach dem Laden schläft das Spiel ohnehin, der Moment ist sicher.
// Nach einem Auslöser bleibt ein kurzes Fenster offen, damit eine Version, die erst jetzt geladen wird, noch zählt.
// Von sich aus wird mitten im Spiel nie neu geladen. Einzige Ausnahme ist der Knopf „Nach neuer Fassung suchen“ im
// Hinweis für Eltern (#317, Wunsch des Vaters): Tippen Eltern dort, ist das ihre Bitte, und die neue Fassung kommt
// sofort (`lookStep`, `manualMoment`). Spezifikation: docs/specs/mitwachsen.md („App“).

const MIN = 60_000;
export const LONG_PAUSE = 30 * MIN; // so lange verborgen, und beim Zurückkommen wird nach einer neuen Version gefragt
export const RITUAL_MS = 4_000; // Nacht blendet ein (1,5 s), Schlaflied klingt (gut 2,5 s): danach ist Ruhe
export const ARM_MS = 60_000; // so lange nach einem Auslöser darf eine (gerade erst geladene) Version übernommen werden
export const APPLY_GAP = 10 * MIN; // höchstens einmal in dieser Zeit neu laden – keine Schleife, falls etwas klemmt
export const SLEEP_EVENT = 'mitwachsen-sleep'; // so meldet das Spiel, dass die Figur eingeschlafen ist (steigt auf)

/** Was das Spiel gerade tut, soweit es fürs Neuladen zählt */
export type Moment = {
  sleeping: boolean; // die Figur liegt im Bett
  sleepingFor: number; // ms seit dem Einschlafen (Infinity, wenn sie seit dem Öffnen der Welt schläft)
  menuOpen: boolean; // Eltern sind im Menü
  infoOpen: boolean; // Hinweis für Eltern ist offen
  firstInfo: boolean; // … und zwar beim allerersten Öffnen, vor dem ersten Spiel (kommt nach dem Laden wieder)
  persistent: boolean; // der Spielstand liegt im localStorage und übersteht das Neuladen
  fullscreen: boolean; // Neuladen beendete das Vollbild
  visible: boolean;
};

/** Was das Spiel selbst beiträgt (larmic-mitwachsen.ts); den Rest weiß die Seite */
export type GameMoment = Pick<Moment, 'sleeping' | 'sleepingFor' | 'menuOpen' | 'infoOpen' | 'firstInfo'>;

/** Ist jetzt ein sicherer Moment? Nach dem Neuladen sieht das Kind dasselbe wie vorher */
export function safeMoment(m: Moment): boolean {
  if (!m.persistent || !m.visible || m.fullscreen || m.menuOpen) return false;
  if (m.infoOpen) return m.firstInfo;
  return m.sleeping && m.sleepingFor >= RITUAL_MS;
}

/** Wurde die Seite neu geladen? (Art der Navigation, `PerformanceNavigationTiming.type`) */
export const reloaded = (navigation: string | undefined): boolean => navigation === 'reload';

/** War die Seite lange genug verborgen? (`hiddenAt` 0: war sie nicht) */
export const longPause = (hiddenAt: number, now: number): boolean => hiddenAt > 0 && now - hiddenAt >= LONG_PAUSE;

/**
 * Sicher genug, wenn Eltern selbst darum bitten (Knopf im Hinweis, #317)? Mitten im Spiel, mit offenem Hinweis und im
 * Vollbild auch – das Tippen ist ihre Entscheidung. Nur der Spielstand muss das Neuladen überstehen (gespeichert wird
 * beim Gehen der Seite, wie an den sicheren Stellen), und die Seite muss zu sehen sein.
 */
export const manualMoment = (m: Moment): boolean => m.persistent && m.visible;

/**
 * Gilt das Tippen der Eltern noch (`manualAt`: Zeitpunkt des Tippens, 0: keins)? Nur im Fenster `ARM_MS` danach. Kam die
 * Übernahme in dieser Zeit nicht zum Neuladen (etwa weil die Seite gerade verborgen war), gilt wieder die Regel der
 * sicheren Stellen: Ein späterer Auslöser (Rückkehr nach langer Pause) lädt nie mitten im Spiel neu, ohne neues Tippen.
 * Ebenso lange wartet der Knopf; danach sagt er „Das hat nicht geklappt …“ und nimmt ein neues Tippen an.
 */
export const manualWindow = (manualAt: number, now: number): boolean =>
  manualAt > 0 && now >= manualAt && now - manualAt <= ARM_MS;

/**
 * Die neue Version, auf die der Knopf wartet, hat ihren Zustand gewechselt: `decide` – fertig geladen (oder verworfen,
 * aber eine andere wartet schon: dann diese), neu entscheiden; `failed` – verworfen, nichts wartet; `null` – weiter warten
 */
export const loadingEnds = (state: string, waiting: boolean): 'decide' | 'failed' | null => {
  if (state === 'installed') return 'decide';
  if (state === 'redundant') return waiting ? 'decide' : 'failed';
  return null;
};

export type Chance = {
  waiting: boolean; // eine neue Version wartet
  armedAt: number; // Zeitpunkt des letzten Auslösers (Gute Nacht, Rückkehr nach langer Pause, Knopf), 0: keiner
  lastApplied: number; // wann zuletzt eine Version übernommen wurde (über das Neuladen hinweg), 0: nie
  now: number;
  safe: boolean; // safeMoment(…), beim Knopf manualMoment(…)
  manual?: boolean; // Eltern haben auf den Knopf getippt: Jedes Tippen ist eine eigene Bitte, keine Schleife
};

/**
 * Jetzt übernehmen und neu laden? `APPLY_GAP` schützt vor einer Schleife der Auslöser (das eigene Neuladen ist selbst
 * einer). Ein Tippen auf den Knopf zählt immer: Es kommt nie von selbst wieder; gemerkt wird es trotzdem (`lastApplied`),
 * damit der Auslöser „neu geladen“ danach nicht gleich noch einmal übernimmt.
 */
export function shouldApply(c: Chance): boolean {
  if (!c.waiting || !c.safe || c.armedAt <= 0) return false;
  if (c.now - c.armedAt > ARM_MS || c.now < c.armedAt) return false;
  if (c.manual) return true;
  return c.lastApplied <= 0 || c.now - c.lastApplied >= APPLY_GAP || c.now < c.lastApplied;
}

export type Takeover = {
  taken: boolean; // die neue Version steuert die Seite, auf Bitte der Seite (controllerchange nach skipWaiting)
  safe: boolean; // safeMoment(…), jetzt erneut geprüft
  armedAt: number; // Zeitpunkt des letzten Auslösers, 0: keiner
  now: number;
};

/**
 * Jetzt neu laden? Zwischen der Bitte um skipWaiting und der Übernahme vergeht Zeit (ein ruhender Service Worker
 * startet auf dem Tablet erst), und das Kind kann die Figur genau dann wecken. Darum gilt der sichere Moment noch
 * einmal: Ist er vorbei, lädt die Seite erst beim nächsten Auslöser in einem sicheren Moment neu. Bis dahin spielt
 * sie weiter, die neue Version liefert ihr die alten Dateien aus dem alten Cache (Aufräumen wartet auf offene Seiten).
 */
export function shouldReload(t: Takeover): boolean {
  if (!t.taken || !t.safe || t.armedAt <= 0) return false;
  return t.now >= t.armedAt && t.now - t.armedAt <= ARM_MS;
}

/** Was die Seite nach dem Tippen auf „Nach neuer Fassung suchen“ über die Anmeldung weiß (#317) */
export type Look = {
  supported: boolean; // ein Service Worker ist angemeldet (fertiger Build, Browser kann es)
  controlled: boolean; // er hat die Seite geliefert; sonst kam sie aus dem Netz und ist ohnehin die neueste
  reached: boolean; // die Frage nach einer neuen Version (`update()`) kam an; sonst kein Netz
  found: 'waiting' | 'installing' | 'failed' | 'none'; // neue Version: wartet, lädt, ging beim Laden verloren, keine
  stale: boolean; // eine neuere Version steuert die Seite schon, die Seite läuft aber noch mit der alten
  persistent: boolean; // der Spielstand übersteht das Neuladen
};

/** Was der Knopf tut und sagt */
export type LookStep = 'no-app' | 'offline' | 'newest' | 'loading' | 'apply' | 'reload' | 'keep' | 'failed';

/**
 * Nächster Schritt nach dem Tippen. Eine neue Version, die schon da ist, zählt auch ohne Netz. Ohne dauerhaften
 * Speicher wird nie neu geladen (der Spielstand ginge verloren), die neue Fassung kommt dann beim nächsten Start.
 */
export function lookStep(l: Look): LookStep {
  if (!l.supported) return 'no-app';
  if (l.stale) return l.persistent ? 'reload' : 'keep';
  if (!l.controlled) return l.reached ? 'newest' : 'offline';
  if (l.found === 'waiting') return l.persistent ? 'apply' : 'keep';
  if (l.found === 'installing') return 'loading';
  if (l.found === 'failed') return 'failed';
  return l.reached ? 'newest' : 'offline';
}

/** Was unter dem Knopf steht: ruhig und kurz, nie ein Fehlerdialog */
export const LOOK_SAY: Record<LookStep | 'asking' | 'done', string> = {
  asking: 'Suche nach neuer Fassung …',
  'no-app': 'Hier läuft das Spiel ohne App-Speicher. Neu laden genügt.',
  offline: 'Gerade kein Netz. Später noch einmal versuchen.',
  newest: 'Du hast die neueste Fassung.',
  loading: 'Neue Fassung wird geladen …',
  apply: 'Neue Fassung wird geladen …',
  reload: 'Neue Fassung wird geladen …',
  keep: 'Die neue Fassung ist da und kommt beim nächsten Start.',
  failed: 'Das hat nicht geklappt. Später noch einmal versuchen.',
  done: 'Neue Fassung geladen.',
};

/**
 * Optionen der Anmeldung. `updateViaCache: 'none'`: Die Frage nach einer neuen Version geht immer am HTTP-Cache vorbei
 * ins Netz, für sw.js und alles, was er einmal importieren sollte. Nie 'all' – dann hielte der HTTP-Cache eine neue
 * Version zurück, und alle Mühe an den sicheren Stellen ginge ins Leere.
 */
export const registrationOptions = (scope: string): RegistrationOptions => ({ scope, updateViaCache: 'none' });
