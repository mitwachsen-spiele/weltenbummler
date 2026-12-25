// Menü für Eltern, nachgeladen: Inhalt (Liste der Welten mit je einem Knopf zum Wechseln mit Welt- und Figurname und
// einem zum Löschen, Namen, Welt-Code, Spielstufe, Ton, Hinweis-Rufe, Kamera bewegen, Höhle dunkel, feine Wände drinnen) und die seltenen Handgriffe: Welt löschen mit Rückfrage im Menü selbst (kein
// Dialog des Browsers), Welt-Code kopieren und die Spielstufe umstellen (#234 P2: hoch nur mit Sperre aus Halten,
// Rechnen und Bestätigen, mitwachsen-stage-lock.ts; herunter frei). Die Klicks fängt die Web Component (larmic-mitwachsen.ts) über
// `data-world` und `data-delete`; sie lädt dieses Modul erst, wenn sie das Menü füllt oder ein Handgriff kommt.
// Spezifikation: docs/specs/mitwachsen.md („Was angezeigt wird“: Menü)

import { INSIDE_IDS, insideOn } from '../../data/games/mitwachsen-live';
import { STAGE_PLACES, wakesOf, type Age } from '../../data/games/mitwachsen-stage';
import { loadIndex, worldCode, type Index, type SavedWorld, type Store } from './mitwachsen-save';
import { placeLive } from './mitwachsen-stage-door';
import {
  answer,
  confirmLock,
  holdProgress,
  holdTick,
  pickStage,
  press,
  release,
  startLock,
  type Lock,
} from './mitwachsen-stage-lock';

const ARMED_MS = 4000; // so lange wartet der Knopf auf den zweiten Klick
/** Elternschalter „Kamera bewegen“: '1' heißt aus (Postkarte statt Drehung); fehlt der Eintrag, ist er an */
export const CALM_KEY = 'larmic.games.calm';

/** Ist der Elternschalter „Kamera bewegen“ aus? */
export const calm = (store: Store) => store.getItem(CALM_KEY) === '1';

/**
 * Elternschalter „Kamera bewegen“ umlegen und merken (geht das nicht, bleibt er, wie er war). Aus: Die 3D-Ansicht dreht
 * auf der Torplatte nicht zur Front, die Postkarte kommt stattdessen (wie in 2D und bei reduzierter Bewegung)
 */
export function toggleCalm(store: Store) {
  try {
    store.setItem(CALM_KEY, calm(store) ? '0' : '1');
  } catch {
    /* Speicher voll oder gesperrt */
  }
}

/** Elternschalter „Höhle dunkel“: '1' heißt aus („Höhle hell“, Maske 0,3); fehlt der Eintrag, ist er an (dunkel) */
export const CAVE_KEY = 'larmic.games.cave';

/** Ist der Elternschalter „Höhle dunkel“ aus, die Grotte also hell? */
export const caveBright = (store: Store) => store.getItem(CAVE_KEY) === '1';

/**
 * Elternschalter „Höhle dunkel“ umlegen und merken (geht das nicht, bleibt er, wie er war). Aus („Höhle hell“, seit #234 P8
 * „Dunkle Orte hell“): Die Dunkelmaske der Grotte deckt abseits der Figur nur mit 0,3 statt mit voller Stärke
 * (worlds/hoehle/mitwachsen-mask.ts), drinnen ebenso das Dunkel von oben (mitwachsen-inside-2d.ts) und es ist über der
 * Schulter heller (mitwachsen-inside-3d.ts)
 */
export function toggleCave(store: Store) {
  try {
    store.setItem(CAVE_KEY, caveBright(store) ? '0' : '1');
  } catch {
    /* Speicher voll oder gesperrt */
  }
}

/**
 * Etikett des Elternschalters „Höhle dunkel“: Er gilt seit #234 P8 auch drinnen. Seit #255 K1 heißt er allgemein „Dunkle
 * Orte hell“ statt einer wachsenden Liste von Orten (Hub-Seite „Geheimorte“: nur die Pyramide braucht die volle
 * Dunkelheit, das Riff und der Garten oben nutzen sie schwach), sobald es einen Innenraum gibt (sein Schalter an, bis
 * dahin nur mit dem Entwickler-Schalter). Dann ist er gedrückt, wenn es hell ist (`cavePressed`). Ohne Innenraum bleibt
 * er „Höhle dunkel“: So bleibt das Menü des Kinds, wie es war
 */
export const caveLabel = (bright: boolean): string =>
  INSIDE_IDS.some(insideOn) ? `Dunkle Orte hell: ${bright ? 'an' : 'aus'}` : `Höhle dunkel: ${bright ? 'aus' : 'an'}`;

/** Ist der Schalter gedrückt? „Höhle dunkel“, wenn es dunkel ist, „Dunkle Orte hell“, wenn es hell ist (`caveLabel`) */
export const cavePressed = (bright: boolean): boolean => (INSIDE_IDS.some(insideOn) ? bright : !bright);

/**
 * Elternschalter „Hinweis-Rufe“ (#122): '0' heißt aus; fehlt der Eintrag, ist er an. Aus: Die Sehenswürdigkeiten rufen
 * nicht, der Funkelfreund fliegt stumm voraus (sein Freuen beim Finden bleibt), alle anderen Töne bleiben (larmic-mitwachsen.ts, `sightScore`)
 */
export const CALLS_KEY = 'larmic.games.calls';

/** Sind die Hinweis-Rufe an? */
export const callsOn = (store: Store) => store.getItem(CALLS_KEY) !== '0';

/** Elternschalter „Hinweis-Rufe“ umlegen und merken (geht das nicht, bleibt er, wie er war) */
export function toggleCalls(store: Store) {
  try {
    store.setItem(CALLS_KEY, callsOn(store) ? '0' : '1');
  } catch {
    /* Speicher voll oder gesperrt */
  }
}

/** Welchen Elternschalter ein Klick vor dem Füllen umlegt */
export type Flip = 'motion' | 'cave' | 'calls' | 'walls';

/**
 * Löschen-Knopf geklickt: Der erste Klick fragt („Wirklich löschen?“, auch im Etikett für Screenreader), der zweite
 * innerhalb von 4 Sekunden bestätigt. Liefert true, wenn gelöscht werden soll.
 */
export function confirmDelete(button: HTMLElement): boolean {
  if (button.dataset.armed === '1') return true;
  button.dataset.armed = '1';
  button.textContent = 'Wirklich löschen?';
  button.setAttribute(
    'aria-label',
    `${button.getAttribute('aria-label')?.replace(/ löschen$/, '') ?? 'Welt'} wirklich löschen?`,
  );
  setTimeout(() => {
    if (!button.isConnected) return;
    button.dataset.armed = '';
    button.textContent = 'Löschen';
    button.setAttribute('aria-label', button.getAttribute('aria-label')!.replace(/ wirklich löschen\?$/, ' löschen'));
  }, ARMED_MS);
  return false;
}

/**
 * Welt-Code in die Zwischenablage: `written` hat die Komponente noch im Klick begonnen (sonst verfällt in Safari die
 * Geste); ging das nicht, wird der Code im Menü markiert. Der Knopf sagt kurz, was geschah
 */
export async function copyCode(button: HTMLElement, written: Promise<void>, menu: HTMLElement) {
  const done = (text: string) => {
    button.textContent = text;
    setTimeout(() => (button.textContent = 'Kopieren'), 1600);
  };
  try {
    await written;
    done('Kopiert');
  } catch {
    const range = document.createRange();
    range.selectNodeContents(menu.querySelector('.mw-code')!);
    getSelection()?.removeAllRanges();
    getSelection()?.addRange(range);
    done('Markiert');
  }
}

/** Elternschalter „Feine Wände drinnen“ (#234 P6): '1' heißt aus (einfache Wände, falls das Tablet zu langsam ist) */
export const WALLS_KEY = 'larmic.games.walls';

/** Ist der Elternschalter „Feine Wände drinnen“ aus (einfache Wände)? Ist der Speicher gesperrt: an (feine Wände) */
export function plainWalls(store: Store): boolean {
  try {
    return store.getItem(WALLS_KEY) === '1';
  } catch {
    return false;
  }
}

/** Zeigt das Menü den Schalter „Feine Wände drinnen“? Nur, wenn es einen Innenraum gibt (sonst bleibt das Menü des Kinds, wie es war) */
export const wallsShown = () => INSIDE_IDS.some(insideOn);

/** Elternschalter „Feine Wände drinnen“ umlegen und merken (geht das nicht, bleibt er, wie er war) */
export function toggleWalls(store: Store) {
  try {
    store.setItem(WALLS_KEY, plainWalls(store) ? '0' : '1');
  } catch {
    /* Speicher voll oder gesperrt */
  }
}

/**
 * Menü füllen: Liste der Welten aus `store` (die gespielte markiert), Namen, Welt-Code, Spielstufe und die Schalter für den Ton,
 * „Hinweis-Rufe“, „Kamera bewegen“ und „Höhle dunkel“; `flip`: diesen Elternschalter vorher umlegen (geklickt);
 * `setStage`: übernimmt eine neue Spielstufe (die Spielseite: Spielstand und Zustand, dann füllt sie neu)
 */
export function renderMenu(
  menu: HTMLElement,
  store: Store,
  saved: SavedWorld,
  muted: boolean,
  flip?: Flip,
  setStage?: SetStage,
) {
  if (flip === 'motion') toggleCalm(store);
  if (flip === 'cave') toggleCave(store);
  if (flip === 'calls') toggleCalls(store);
  if (flip === 'walls') toggleWalls(store);
  const index = loadIndex(store);
  menu.querySelector('.mw-worlds')!.replaceChildren(...index.worlds.map((w) => worldItem(w, w.id === saved.id)));
  (menu.querySelector('#mw-world-name') as HTMLInputElement).value = saved.worldName;
  (menu.querySelector('#mw-figure-name') as HTMLInputElement).value = saved.figureName;
  menu.querySelector('.mw-code')!.textContent = worldCode(saved.seed);
  renderStage(menu, saved.age, setStage);
  toggle(menu, 'sound', !muted, muted ? 'Ton ist aus' : 'Ton ist an');
  const calls = callsOn(store);
  toggle(menu, 'calls', calls, `Hinweis-Rufe: ${calls ? 'an' : 'aus'}`);
  const off = calm(store);
  toggle(menu, 'motion', !off, `Kamera bewegen: ${off ? 'aus' : 'an'}`);
  const bright = caveBright(store);
  toggle(menu, 'cave', cavePressed(bright), caveLabel(bright));
  // an der Spielfläche für die 3D-Ansicht (mitwachsen-turn-3d.ts), die Dunkelmaske der Grotte (mitwachsen-mask.ts) und
  // die Töne des Hinführens (larmic-mitwachsen.ts), auch wenn der Speicher gesperrt ist
  const host = menu.closest<HTMLElement>('.mw');
  host?.setAttribute('data-calls', calls ? '1' : '0');
  host?.setAttribute('data-calm', off ? '1' : '0');
  host?.setAttribute('data-cave', bright ? '1' : '0');
  // „Feine Wände drinnen“ (#234 P6, Rückfall „einfache Wände“ nach P1): nur zu sehen, wenn es einen Innenraum gibt
  const plain = plainWalls(store);
  toggle(menu, 'walls', !plain, `Feine Wände drinnen: ${plain ? 'aus' : 'an'}`);
  menu.querySelector<HTMLElement>('[data-act="walls"]')!.hidden = !wallsShown();
  host?.setAttribute('data-walls', plain ? 'einfach' : 'fein');
}

/** Schalter im Menü (`data-act`): gedrückt heißt an, das Etikett sagt es auch */
function toggle(menu: HTMLElement, act: string, on: boolean, text: string) {
  const b = menu.querySelector(`[data-act="${act}"]`)!;
  b.setAttribute('aria-pressed', String(on));
  b.textContent = text;
}

/** Ein Eintrag der Liste; die gespielte Welt (`current`) ist markiert */
function worldItem(w: Index['worlds'][number], current: boolean): HTMLLIElement {
  const li = document.createElement('li');
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'mw-world';
  b.dataset.world = w.id;
  if (current) b.setAttribute('aria-current', 'true');
  const name = document.createElement('strong');
  name.textContent = w.worldName;
  const fig = document.createElement('span');
  fig.textContent = w.figureName;
  b.append(name, fig);
  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'mw-link mw-delete';
  del.dataset.delete = w.id;
  del.textContent = 'Löschen';
  del.setAttribute('aria-label', `Welt „${w.worldName}“ löschen`);
  li.append(b, del);
  return li;
}

/* ---------- Spielstufe (#234 P2) ---------- */

/** Übernimmt eine neue Spielstufe */
export type SetStage = (age: Age) => void;
/** Je Menü: Stufe der Welt, wohin umstellen, die laufende Sperre und das Bild des Rings */
type StageMenu = { age: Age; set?: SetStage; lock: Lock | null; frame: number };
const stageMenus = new WeakMap<HTMLElement, StageMenu>();

/**
 * Spielstufe zeigen: das gewählte Feld gedrückt, die Sperre zu (jedes Füllen fängt sie neu an), bei jedem Ort „noch im
 * Bau“, solange er nicht freigeschaltet ist. Die Handgriffe hängen beim ersten Füllen am Menü
 */
function renderStage(menu: HTMLElement, age: Age, set?: SetStage) {
  const old = stageMenus.get(menu);
  if (old) cancelAnimationFrame(old.frame);
  else bindStage(menu);
  stageMenus.set(menu, { age, set, lock: null, frame: 0 });
  for (const b of menu.querySelectorAll<HTMLButtonElement>('[data-stage]'))
    b.setAttribute('aria-pressed', String(Number(b.dataset.stage) === age));
  for (const p of STAGE_PLACES) {
    const soon = menu.querySelector<HTMLElement>(`[data-place="${p.id}"] .mw-place-soon`);
    if (soon) soon.hidden = placeLive(p);
  }
  showLock(menu, null);
}

/** Die Sperre zeigen: nur den Schritt, in dem sie ist (ohne Sperre ist sie zu) */
function showLock(menu: HTMLElement, lock: Lock | null, focus = false) {
  const panel = menu.querySelector<HTMLElement>('.mw-lock');
  if (!panel) return;
  panel.hidden = !lock;
  if (!lock) return;
  panel.querySelector('.mw-lock-title')!.textContent = `Stufe ${lock.to} einstellen?`;
  for (const step of panel.querySelectorAll<HTMLElement>('[data-lock-step]'))
    step.hidden = step.dataset.lockStep !== lock.step;
  panel.querySelector('.mw-sum')!.textContent = `${lock.a} + ${lock.b}`;
  const wakes = wakesOf(lock.to);
  if (wakes) panel.querySelector('.mw-lock-wakes')!.textContent = `3. ${wakes}`;
  panel.style.setProperty('--mw-hold', String(holdProgress(lock, performance.now())));
  if (!focus) return;
  const first = { hold: '[data-hold]', sum: '[data-digit]', confirm: '[data-lock-act="set"]' }[lock.step];
  panel.querySelector<HTMLElement>(first)?.focus();
}

/** Die Sperre wechseln; ein neuer Schritt bekommt den Fokus */
function update(menu: HTMLElement, lock: Lock | null) {
  const st = stageMenus.get(menu);
  if (!st) return;
  const moved = !!lock && lock.step !== st.lock?.step;
  st.lock = lock;
  showLock(menu, lock, moved);
}

/** Solange gehalten wird: den Ring füllen, nach 3 s kommt die Rechenaufgabe */
function holding(menu: HTMLElement) {
  const st = stageMenus.get(menu);
  if (!st?.lock || st.lock.step !== 'hold' || st.lock.since === undefined) return;
  update(menu, holdTick(st.lock, performance.now()));
  st.frame = requestAnimationFrame(() => holding(menu));
}

function bindStage(menu: HTMLElement) {
  const st = () => stageMenus.get(menu);
  menu.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-stage], [data-digit], [data-lock-act]');
    const s = st();
    if (!t || !s) return;
    if (t.dataset.stage) {
      const to = Number(t.dataset.stage);
      const pick = pickStage(s.age, to);
      if (pick === 'lower')
        s.set?.(to as Age); // herunter geht frei
      else if (pick === 'raise') update(menu, startLock(to as Age, Math.random));
      else update(menu, null);
    } else if (t.dataset.digit && s.lock) update(menu, answer(s.lock, Number(t.dataset.digit), Math.random));
    else if (t.dataset.lockAct === 'set' && s.lock) {
      const to = confirmLock(s.lock);
      if (to === null) return;
      s.set?.(to);
      // Der Knopf verschwindet mit der Sperre: Fokus auf das neue Feld, wie bei „Abbrechen“ (die Felder bleiben stehen)
      menu.querySelector<HTMLElement>(`[data-stage="${to}"]`)?.focus();
    } else if (t.dataset.lockAct === 'cancel') {
      update(menu, null);
      menu.querySelector<HTMLElement>('[data-stage][aria-pressed="true"]')?.focus();
    }
  });
  // Halten mit Finger, Maus oder Taste (Leertaste, Eingabe); loslassen vor der Zeit fängt von vorn an
  const down = (e: Event) => {
    const s = st();
    if (!s?.lock || !(e.target as HTMLElement).closest('[data-hold]')) return;
    if (e instanceof KeyboardEvent && (e.repeat || (e.key !== ' ' && e.key !== 'Enter'))) return;
    e.preventDefault();
    if (e instanceof PointerEvent) (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    update(menu, press(s.lock, performance.now()));
    holding(menu);
  };
  const up = (e: Event) => {
    const s = st();
    if (!s?.lock || !(e.target as HTMLElement).closest('[data-hold]')) return;
    if (e instanceof KeyboardEvent && e.key !== ' ' && e.key !== 'Enter') return;
    cancelAnimationFrame(s.frame);
    update(menu, release(s.lock, performance.now()));
  };
  menu.addEventListener('pointerdown', down);
  menu.addEventListener('keydown', down);
  for (const type of ['pointerup', 'pointercancel', 'keyup']) menu.addEventListener(type, up);
  // kein Menü des Browsers beim langen Drücken
  menu.addEventListener('contextmenu', (e) => {
    if ((e.target as HTMLElement).closest('[data-hold]')) e.preventDefault();
  });
}
