import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// Der Hook .githooks/pre-push in einem eigenen kleinen Repo: unabhängig vom Klon der Pipeline (flach, ohne origin/main)
const HOOK = resolve(import.meta.dirname, '../.githooks/pre-push');
const ZERO = '0'.repeat(40);
// Ohne geerbte GIT_*-Variablen: Der Pre-Commit-Hook (npm test) exportiert aus einem Worktree GIT_DIR und
// GIT_INDEX_FILE; sonst würde dieser Test im echten Repo committen und `reset --hard` laufen lassen
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));

describe('Pre-Push-Hook', () => {
  let dir = '';
  let base = '';
  let code = '';
  let doc = '';
  const git = (...args: string[]) =>
    execFileSync(
      'git',
      [
        '-c',
        'user.name=Test',
        '-c',
        'user.email=test@example.org',
        '-c',
        'commit.gpgsign=false',
        '-c',
        'core.hooksPath=/dev/null',
        ...args,
      ],
      { cwd: dir, env, encoding: 'utf8' },
    ).trim();
  const commit = (file: string, text: string) => {
    writeFileSync(join(dir, file), text);
    git('add', file);
    git('commit', '-q', '-m', file);
    return git('rev-parse', 'HEAD');
  };
  /** Läuft den Hook mit einer Zeile wie von git; gibt den Exit-Code zurück */
  const push = (sha: string, remoteRef: string, remoteSha = base) =>
    spawnSync('sh', [HOOK], {
      cwd: dir,
      env,
      input: `refs/heads/x ${sha} ${remoteRef} ${remoteSha}\n`,
      encoding: 'utf8',
    }).status;

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'pre-push-'));
    git('init', '-q');
    base = commit('README.md', 'Start');
    code = commit('index.ts', 'export {};');
    git('reset', '-q', '--hard', base);
    doc = commit('CLAUDE.md', 'Doku');
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('lässt Feature-Branches ohne lokalen Lauf durch (#123: die Pipeline prüft sie)', () => {
    expect(push(code, 'refs/heads/feat/123-hook')).toBe(0);
    expect(push(code, 'refs/heads/feat/123-hook', ZERO)).toBe(0);
  });

  it('verlangt auf main einen grünen gates:ci-Lauf für genau diesen Stand', () => {
    rmSync(join(dir, '.ci-local-ok'), { force: true });
    expect(push(code, 'refs/heads/main')).toBe(1);
    writeFileSync(join(dir, '.ci-local-ok'), git('rev-parse', `${code}^{tree}`));
    expect(push(code, 'refs/heads/main')).toBe(0);
    rmSync(join(dir, '.ci-local-ok'));
  });

  it('lässt reine Doku auch auf main durch, ebenso das Löschen einer Ref', () => {
    expect(push(doc, 'refs/heads/main')).toBe(0);
    expect(push(ZERO, 'refs/heads/main')).toBe(0);
  });
});
