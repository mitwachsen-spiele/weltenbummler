// Stand des Builds für Eltern (#309): Zeit des Builds in deutscher Zeit und der kurze Commit, etwa
// „Stand: 27.12.2026, 18:04 · 5fc64cb“. Rein und getestet; woher Zeit und Commit kommen, entscheidet der Aufrufer
// (src/data/build.ts). Spec: docs/specs/mitwachsen.md („Hinweis für Eltern“).

/** Länge des kurzen Commits, wie `git rev-parse --short` und GitHub ihn zeigen */
export const SHORT = 7;
/** Steht da, wenn es keinen Commit gibt (lokaler Build ohne git) */
export const NO_COMMIT = 'lokal';

const WHEN = new Intl.DateTimeFormat('de-DE', {
  timeZone: 'Europe/Berlin',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Der kurze Commit aus einer Angabe wie `GITHUB_SHA` oder `git rev-parse HEAD`; alles andere ergibt nichts */
export function shortCommit(raw: string | undefined): string | undefined {
  const sha = raw?.trim().toLowerCase() ?? '';
  return /^[0-9a-f]{7,40}$/.test(sha) ? sha.slice(0, SHORT) : undefined;
}

/** Der Commit des Builds: zuerst aus der Pipeline (`GITHUB_SHA`), sonst aus git, sonst keiner */
export function buildCommit(
  env: Record<string, string | undefined>,
  git: () => string | undefined,
): string | undefined {
  const fromCi = shortCommit(env.GITHUB_SHA);
  if (fromCi) return fromCi;
  try {
    return shortCommit(git());
  } catch {
    return undefined;
  }
}

/** Tag und Uhrzeit in Europe/Berlin, „27.12.2026, 18:04“ */
export function berlinTime(at: Date): string {
  const part = Object.fromEntries(WHEN.formatToParts(at).map((p) => [p.type, p.value]));
  return `${part.day}.${part.month}.${part.year}, ${part.hour}:${part.minute}`;
}

/** Die Zeile für Eltern: „Stand: 27.12.2026, 18:04 · 5fc64cb“, ohne Commit „… · lokal“ */
export function buildStamp(at: Date, commit: string | undefined): string {
  return `Stand: ${berlinTime(at)} · ${commit ?? NO_COMMIT}`;
}
