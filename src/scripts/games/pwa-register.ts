// Das Spiel als App: meldet den Service Worker an (nur hier, auf der Spielseite – die Startseite lädt kein JavaScript).
// Er speichert das Spiel, damit es auch ohne Netz startet. Fehler bleiben still, das Spiel läuft auch ohne.
// Als installierte App bittet die Seite still um dauerhaften Speicher (schützt die Spielstände); im Browser-Tab nicht,
// weil manche Browser dort nachfragen würden.
//
// Neue Versionen: Eine installierte App wird meist nur angehalten und beim Tipp aufs Symbol fortgesetzt, ohne neu zu
// laden – eine wartende Version käme so wochenlang nicht an. Darum übernimmt die Seite sie selbst, aber nur an drei
// sicheren Stellen (Entscheidungen rein und getestet in pwa-update.ts): nach dem Gute-Nacht-Ritual im Bett, beim
// Zurückkommen nach langer Pause und nach einem Neuladen von Hand, wenn das Spiel dann schläft oder noch nicht begonnen
// hat. Dann fragt sie nach einer
// neuen Version, bittet eine wartende um skipWaiting und lädt einmal neu, sobald diese die Seite übernimmt – aber nur,
// wenn der Moment dann noch sicher ist (das Kind kann die Figur dazwischen wecken); sonst erst beim nächsten Auslöser
// in einem sicheren Moment. Das Spiel kommt danach im selben Zustand zurück (Nacht, Figur im Bett). Von sich aus wird
// mitten im Spiel nie neu geladen, das Kind sieht keinen Hinweis.
//
// Eltern müssen dafür nichts tun – können aber (#317, Wunsch des Vaters vom 28.12.2026, er geht der alten Regel vor):
// Im Hinweis für Eltern steht neben der Zeile „Stand: …“ der Knopf „Nach neuer Fassung suchen“. Er fragt nach einer
// neuen Version, wartet, bis sie geladen ist, und übernimmt sie auf demselben Weg wie an den sicheren Stellen, nur
// sofort, auch mitten im Spiel: Das Tippen ist die Bitte der Eltern – aber nur im Fenster ARM_MS danach; kommt das
// Neuladen bis dahin nicht, gilt wieder die Regel der sicheren Stellen, und der Knopf nimmt ein neues Tippen an.
// Gespeichert wird beim Gehen der Seite wie sonst, gegen eine Schleife zählt derselbe Merker (`APPLIED_KEY`). Nichts
// Neues, kein Netz, kein Service Worker: ein kurzer Satz.
import { SERVICE_WORKER } from '../../data/pwa';
import { browserStore } from './browser-store';
import {
  ARM_MS,
  LOOK_SAY,
  RITUAL_MS,
  SLEEP_EVENT,
  longPause,
  lookStep,
  loadingEnds,
  manualMoment,
  manualWindow,
  registrationOptions,
  reloaded,
  safeMoment,
  shouldApply,
  shouldReload,
  type GameMoment,
  type LookStep,
} from './pwa-update';

/** Zuletzt übernommen (sessionStorage, übersteht das Neuladen): gegen eine Schleife von Neuladen */
const APPLIED_KEY = 'larmic.games.mitwachsen.updated';
/** Neu geladen auf das Tippen der Eltern (sessionStorage): Danach steht im Hinweis „Neue Fassung geladen.“ */
const LOOKED_KEY = 'larmic.games.mitwachsen.looked';

/** Knopf „Nach neuer Fassung suchen“ und die Zeile darunter (MitwachsenGame.astro, im Hinweis für Eltern) */
const LOOK_ACT = '[data-act="fassung"]';
const say = (what: LookStep | 'asking' | 'done') => {
  const out = document.querySelector('.mw-fassung-say');
  if (out) out.textContent = LOOK_SAY[what];
};
type Seek = () => void;

/** Was das Spiel dafür anbietet (larmic-mitwachsen.ts) */
type Game = Element & { updateMoment(): GameMoment };
const game = (): Game | null => {
  const el = document.querySelector('larmic-mitwachsen');
  return el && 'updateMoment' in el ? (el as Game) : null;
};

const lastApplied = () => {
  try {
    return Number(sessionStorage.getItem(APPLIED_KEY)) || 0;
  } catch {
    return 0;
  }
};
const remember = (key: string, value: string) => {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* dann schützt nur der Merker der Seite */
  }
};
/** Einmal lesen und vergessen */
const recall = (key: string) => {
  try {
    const value = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    return value;
  } catch {
    return null;
  }
};

/** Was der Knopf der Eltern von der Übernahme braucht */
type Updates = { ask(step: 'apply' | 'reload'): boolean; taken(): boolean };
/** Ohne localStorage ginge der Spielstand mit dem Neuladen verloren */
const persistent = () => browserStore().persistent;

/** Übernimmt wartende Versionen an sicheren Stellen; auf Bitte der Eltern sofort (`ask`) */
function watchUpdates(reg: ServiceWorkerRegistration): Updates {
  let armedAt = 0; // letzter Auslöser
  let hiddenAt = 0; // seit wann die Seite verborgen ist
  let applying = false; // um skipWaiting gebeten, die Übernahme steht aus
  let taken = false; // die neue Version steuert die Seite, neu geladen wird im nächsten sicheren Moment
  let manualAt = 0; // wann Eltern auf den Knopf getippt haben: gilt nur im Fenster danach (`manualWindow`)
  const manual = () => manualWindow(manualAt, Date.now());

  const safeNow = () => {
    const inGame = game()?.updateMoment();
    if (!inGame) return false;
    const moment = {
      ...inGame,
      persistent: persistent(),
      fullscreen: !!document.fullscreenElement, // Neuladen beendete das Vollbild
      visible: document.visibilityState === 'visible',
    };
    return manual() ? manualMoment(moment) : safeMoment(moment);
  };
  /** Neu laden, wenn es jetzt passt; `true`: die Seite geht */
  const tryReload = () => {
    if (!shouldReload({ taken, safe: safeNow(), armedAt, now: Date.now() })) return false;
    taken = false;
    if (manual()) remember(LOOKED_KEY, '1');
    location.reload();
    return true;
  };
  /** Eine wartende Version um skipWaiting bitten, wenn es jetzt passt; `true`: gebeten (oder schon unterwegs) */
  const tryApply = () => {
    const waiting = reg.waiting;
    if (applying) return true;
    if (taken || !waiting || !navigator.serviceWorker.controller) return false;
    const now = Date.now();
    if (!shouldApply({ waiting: true, armedAt, lastApplied: lastApplied(), now, safe: safeNow(), manual: manual() }))
      return false;
    applying = true;
    remember(APPLIED_KEY, String(now));
    // Wird sie verworfen statt aktiv (eine neuere kam dazwischen), steht nichts mehr aus: ein neuer Versuch darf bitten
    waiting.addEventListener('statechange', () => {
      if (waiting.state === 'redundant') applying = false;
    });
    waiting.postMessage({ type: 'skip-waiting' });
    return true;
  };
  const trigger = () => {
    armedAt = Date.now();
    tryReload();
    tryApply();
    // Nach einer neuen Version fragen; ist eine da, lädt sie im Hintergrund und meldet sich über updatefound
    reg.update().then(tryApply, () => {});
  };

  /** Ist die Version, die gerade lädt, fertig, zählt sie noch, solange das Fenster nach einem Auslöser offen ist */
  const watch = (next: ServiceWorker | null) =>
    next?.addEventListener('statechange', () => {
      if (next.state === 'installed') tryApply();
    });
  // Lädt beim Anmelden schon eine (der Browser fragt beim Aufruf der Seite selbst nach), kam ihr updatefound vor uns
  watch(reg.installing);
  reg.addEventListener('updatefound', () => watch(reg.installing));
  // Nur wenn die Seite selbst darum gebeten hat: Beim allerersten Besuch übernimmt clients.claim() die Seite auch
  // Zwischen Bitte und Übernahme kann das Kind die Figur geweckt haben: dann noch nicht, erst beim nächsten Auslöser
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!applying) return;
    applying = false;
    taken = true;
    tryReload();
  });

  /** Auf Bitte der Eltern: übernehmen oder (steuert die neue Version schon) nur neu laden; `false`: kam nicht durch */
  const ask = (step: 'apply' | 'reload') => {
    armedAt = manualAt = Date.now(); // ab jetzt zählt das Fenster ARM_MS (eine Version kann lange geladen haben)
    if (step === 'reload') taken = true;
    if (step === 'apply' ? tryApply() : tryReload()) return true;
    manualAt = 0; // etwa Seite verborgen: nichts weiter, ein neues Tippen versucht es wieder
    return false;
  };
  // 1. Gute Nacht: wenn das Schlaflied verklungen ist
  document.addEventListener(SLEEP_EVENT, () => setTimeout(trigger, RITUAL_MS + 250));
  // 2. Zurück nach langer Pause
  document.addEventListener('visibilitychange', () => {
    const now = Date.now();
    if (document.visibilityState === 'hidden') hiddenAt = now;
    else {
      if (longPause(hiddenAt, now)) trigger();
      hiddenAt = 0;
    }
  });
  // 3. Neu geladen (Cmd+R, Strg+R, F5): sonst behielte die offene Seite die alte Version
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (reloaded(navigation?.type)) trigger();
  return { ask, taken: () => taken };
}

/**
 * Der Knopf der Eltern (#317): fragt nach einer neuen Version und entscheidet mit `lookStep`, was er sagt und tut.
 * Übernommen wird über `Updates.ask`, denselben Weg wie an den sicheren Stellen. Ein zweites Tippen, solange er noch
 * sucht oder wartet, fragt nicht noch einmal; beim Übernehmen bleibt das so bis zum Neuladen, höchstens bis das Fenster
 * des Tippens (`manualWindow`) vorbei ist
 */
function parentButton(reg: ServiceWorkerRegistration, updates: Updates, stale: () => boolean): Seek {
  const decide = (reached: boolean): LookStep =>
    lookStep({
      supported: true,
      controlled: !!navigator.serviceWorker.controller,
      reached,
      found: reg.waiting ? 'waiting' : reg.installing ? 'installing' : 'none',
      stale: updates.taken() || stale(),
      persistent: persistent(),
    });
  let seeking = false;
  let attempt = 0; // jedes Tippen ist ein eigener Versuch; was ein alter Versuch spät meldet, zählt nicht mehr
  const act = (step: LookStep, id: number) => {
    if (id !== attempt) return;
    say(step);
    if (step === 'loading') {
      const next = reg.installing;
      if (!next) return act(decide(true), id); // inzwischen fertig geladen
      next.addEventListener('statechange', () => {
        const end = loadingEnds(next.state, !!reg.waiting);
        if (end) act(end === 'failed' ? 'failed' : decide(true), id);
      });
    } else if (step === 'apply' || step === 'reload') {
      if (!updates.ask(step)) act('failed', id);
    } else seeking = false;
  };
  return () => {
    if (seeking) return;
    seeking = true;
    const id = ++attempt;
    say('asking');
    // Kommt in der Zeit, die ein Tippen gilt (`manualWindow`), kein Neuladen (Seite war verborgen, die neue Version wurde
    // verworfen, Laden hängt), gibt der Knopf auf: ein ruhiger Satz, und ein neues Tippen versucht es wieder
    setTimeout(() => {
      if (id === attempt && seeking) act('failed', id);
    }, ARM_MS + 1_000);
    void reg
      .update()
      .then(
        () => navigator.onLine, // ohne Netz kann die Antwort auch aus dem Speicher des Browsers kommen
        () => false, // ohne Netz; was schon geladen ist, zählt trotzdem
      )
      .then((reached) => act(decide(reached), id));
  };
}

/** Knopf der Eltern: Klicks über das Dokument (der Hinweis ist ein Dialog im Spiel); `seek` kommt nach der Anmeldung */
function listenLook(seek: () => Promise<Seek | null>) {
  document.addEventListener('click', (e) => {
    if (!(e.target as Element | null)?.closest?.(LOOK_ACT)) return;
    void seek().then((go) => (go ? go() : say('no-app')));
  });
}

export function registerServiceWorker() {
  if (recall(LOOKED_KEY)) say('done');
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return listenLook(() => Promise.resolve(null));
  // Hat ein Service Worker die Seite geliefert und wechselt er danach (ein anderer Tab hat übernommen, oder das Kind hat
  // die Figur zwischen Bitte und Übernahme geweckt), läuft die Seite noch mit der alten Fassung
  const startedWith = navigator.serviceWorker.controller;
  let stale = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (startedWith) stale = true;
  });
  let ready: (seek: Seek | null) => void = () => {};
  const seek = new Promise<Seek | null>((resolve) => (ready = resolve));
  listenLook(() => seek);
  const start = () => {
    navigator.serviceWorker
      .register(SERVICE_WORKER.url, registrationOptions(SERVICE_WORKER.scope))
      .then((reg) => {
        ready(parentButton(reg, watchUpdates(reg), () => stale));
        // Die Seite meldet sich: Ist sie die einzige Spielseite, räumt der Service Worker alte Caches weg
        navigator.serviceWorker.controller?.postMessage({ type: 'tidy' });
      })
      .catch(() => ready(null));
    const installed =
      matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (installed) navigator.storage?.persist?.().catch(() => {});
  };
  // Erst nach dem Laden: Das Spiel startet zuerst
  if (document.readyState === 'complete') start();
  else addEventListener('load', start, { once: true });
}
