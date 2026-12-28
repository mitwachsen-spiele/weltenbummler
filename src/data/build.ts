// Stand dieses Builds (#309), einmal beim Build bestimmt: Zeit jetzt, Commit aus der Pipeline (GITHUB_SHA) oder aus git,
// sonst „lokal“. Nur für den Build (Node), nie im Browser. Steht im Hinweis für Eltern (MitwachsenParentInfo.astro).
import { execFileSync } from 'node:child_process';
import { buildCommit, buildStamp } from '../lib/build-stamp';

function gitHead(): string {
  return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
}

export const BUILD_STAMP = buildStamp(new Date(), buildCommit(process.env, gitHead));
