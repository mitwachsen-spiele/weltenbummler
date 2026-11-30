#!/usr/bin/env bash
# CI-naher Lauf aller Guard-Gates (npm run gates:ci): dieselben Schritte und Playwright-Projekte wie die Pipeline
# (.github/workflows/deploy.yml), aber nacheinander in einem Docker-Container mit so wenig Rechenkraft wie der Runner
# (2 CPUs, CPUS=4 für den 4-vCPU-Runner). Das echte Spiel rendert dort per Software-WebGL; feste Wartezeiten, die auf
# 18 Kernen reichen, reißen erst hier. Strenger als die Pipeline: kein Wiederholen fehlgeschlagener Browser-Tests.
# Die Pipeline verteilt dieselben Schritte auf Jobs: static (Format, Lint, Architektur, Typen), deep (Unit-Tests über
# alle Seeds), coverage (test:cov:1 bis :3, zusammengeführt wie coverage-merge), build (Build, verify), e2e-site (Projekt site), e2e-game (game, pwa-update), e2e-3d
# (3d, pwa-update-3d, in zwei Teilen per --shard). Hier laufen sie nacheinander, die Browser-Tests in einem Aufruf über
# alle Projekte; vorher wird geprüft, dass die Pipeline jedes Projekt aus playwright.config.ts aufruft.
# Geprüft wird der Arbeitsstand samt nicht committeter Änderungen (ohne node_modules und Ignoriertes). Nach einem
# vollen grünen Lauf steht in .ci-local-ok der Tree-Hash des geprüften Stands – gleich `git rev-parse HEAD^{tree}`,
# sobald genau dieser Stand committet ist. Der Hook .githooks/pre-push verlangt ihn vor jedem Push.
# Aufruf: npm run gates:ci [-- <Argumente für playwright test>], etwa `npm run gates:ci -- e2e/pwa.spec.ts` zum schnellen
# Prüfen oder `-- --project=3d --project=pwa-update-3d --shard=1/2` für einen Teil wie in der Pipeline (schreibt kein .ci-local-ok). Abhängigkeiten liegen in einem Image je package-lock.json, einmal gebaut.
set -euo pipefail

CPUS=${CPUS:-2}
# Browser-Tests über 7 min (alle Projekte in einem Aufruf): Warnung. Die Pipeline verteilt sie auf e2e-site, e2e-game und
# e2e-3d (zwei Teile) mit Fristen von 7–8 min samt Einrichten (2,5 × gemessene Dauer); dann die Teile mit Auswahl messen
# (`-- --project=… --shard=…`). Bis 27.11.2026 4 min, als e2e-game noch alles Spiel in zwei Teilen trug
E2E_WARN=420
# Unit-Tests über alle Seeds über 220 s je Teil: ROT. Der Job deep hat je Teil 8 min samt Einrichten (gut 50 s); auf dem
# Runner lief test:deep zuletzt etwa ein Drittel langsamer als hier (×1,34). Bis 27.11.2026 lag der Lauf im Job static
# mit 5 min und durfte hier nur 150 s brauchen (#11); seit 28.11.2026 (229 s mit Glitzi, #23) in zwei Teilen
# (`test:deep:1` bis `test:deep:4`, seit 29.11.2026 drei, #25, seit 30.11.2026 vier, #52: die Wolkenwelt lag bei 214 s; zusammenhängende Stücke der nach Pfad sortierten Dateien,
# `ByFolder` in vitest.config.ts), jeder mit dieser Grenze; in der Pipeline vier Jobs (Matrix `part` im Job deep). Alle
# Seeds bleiben
DEEP_MAX=220
ROOT=$(git rev-parse --show-toplevel)
cd "$ROOT"

sha256() { if command -v sha256sum >/dev/null; then sha256sum | cut -d' ' -f1; else shasum -a 256 | cut -d' ' -f1; fi; }
now() { date +%s; }

# Jedes Playwright-Projekt muss in einem Browser-Job der Pipeline stehen (--project=…), sonst liefe es nur hier
CONFIGURED=$(node -e "import('./playwright.config.ts').then((m) => console.log(m.default.projects.map((p) => p.name).sort().join(' ')))")
IN_CI=$(grep -o -- '--project=[a-z0-9-]*' .github/workflows/deploy.yml | sed 's/^--project=//' | LC_ALL=C sort -u | tr '\n' ' ')
if [ "$CONFIGURED" != "${IN_CI% }" ]; then
  echo "gates:ci: Playwright-Projekte ($CONFIGURED) und Browser-Jobs in deploy.yml (${IN_CI% }) passen nicht zusammen" >&2
  exit 1
fi

if ! docker info >/dev/null 2>&1; then
  echo "gates:ci: Docker läuft nicht – bitte starten" >&2
  exit 1
fi

# Playwright-Image genau zur Version aus package-lock.json (Browser und Testbibliothek müssen zusammenpassen)
PW=$(node -p "require('./package-lock.json').packages['node_modules/@playwright/test'].version")
BASE=mcr.microsoft.com/playwright:v$PW-noble

# Stand, der geprüft wird: Arbeitsbaum über einen eigenen Index als Tree, so wie git ihn committen würde
TMP=$(mktemp -d)
NAME=wb-ci-local-$$-$(now)
cleanup() {
  docker rm -f "$NAME" >/dev/null 2>&1 || true
  rm -rf "$TMP"
}
trap cleanup EXIT
trap 'exit 130' INT TERM
cp "$(git rev-parse --git-path index)" "$TMP/index" 2>/dev/null || true
GIT_INDEX_FILE=$TMP/index git add -A
TREE=$(GIT_INDEX_FILE=$TMP/index git write-tree)

# Image mit den Abhängigkeiten, benannt nach package-lock.json, .nvmrc und Basis-Image (Skripte in package.json zählen nicht)
DEPS_HASH=$(cat package-lock.json .nvmrc <(echo "$BASE") | sha256 | cut -c1-16)
DEPS=wb-ci-deps:$DEPS_HASH
if ! docker image inspect "$DEPS" >/dev/null 2>&1; then
  echo "gates:ci: baue Abhängigkeiten ($DEPS, einmal je package-lock.json) …"
  mkdir "$TMP/ctx"
  cp package.json package-lock.json "$TMP/ctx/"
  printf '%s\n' "FROM $BASE" 'WORKDIR /work' 'COPY package.json package-lock.json ./' \
    'RUN npm ci --no-audit --no-fund' 'LABEL wb-ci-deps=1' >"$TMP/ctx/Dockerfile"
  tar -C "$TMP/ctx" -c . | docker build -q -t "$DEPS" - >/dev/null
  # Ältere Fassungen aufräumen, sie werden nie wieder gebraucht
  docker images --filter label=wb-ci-deps=1 --format '{{.Repository}}:{{.Tag}}' | grep -vx "$DEPS" |
    while read -r old; do docker rmi "$old" >/dev/null 2>&1 || true; done || true
fi
NODE_WANT=$(cat .nvmrc)
NODE_HAVE=$(docker run --rm "$DEPS" node -p 'process.versions.node.split(".")[0]')
if [ "$NODE_HAVE" != "${NODE_WANT%%.*}" ]; then
  echo "gates:ci: Warnung – Node $NODE_HAVE im Image, die Pipeline nutzt $NODE_WANT (.nvmrc)" >&2
fi

# Im Container: die Schritte der Pipeline-Jobs nacheinander, je mit Dauer (test:deep:1 bis :4 aus deep, test:cov:1 bis :3 aus coverage, test:cov:merge aus coverage-merge)
# shellcheck disable=SC2016
INNER='
set -uo pipefail
cd /work
step() {
  local name=$1 t=$SECONDS
  shift
  echo "::: $name"
  "$@"
  local rc=$?
  printf "::: %-14s %4ds%s\n" "$name" $((SECONDS - t)) "$([ $rc -eq 0 ] || echo "  FEHLER")"
  [ $rc -eq 0 ] || exit $rc
}
step format:check npm run --silent format:check
step lint npm run --silent lint
step arch npm run --silent arch
step check npm run --silent check
step test:deep:1 npm run --silent test:deep:1
step test:deep:2 npm run --silent test:deep:2
step test:deep:3 npm run --silent test:deep:3
step test:deep:4 npm run --silent test:deep:4
step test:cov:1 npm run --silent test:cov:1
step test:cov:2 npm run --silent test:cov:2
step test:cov:3 npm run --silent test:cov:3
step test:cov:merge npm run --silent test:cov:merge
step build npm run --silent build
step verify npm run --silent verify
step e2e env PLAYWRIGHT_HTML_OPEN=never npx playwright test --workers=2 --retries=0 --reporter=list,html "$@"
'

docker create --name "$NAME" --cpus="$CPUS" --memory=7g --shm-size=2g -e CI=1 -e ASTRO_TELEMETRY_DISABLED=1 \
  "$DEPS" bash -c "$INNER" gates-ci "$@" >/dev/null
git archive --format=tar "$TREE" | docker cp - "$NAME:/work"

echo "gates:ci: prüfe Tree $TREE mit $CPUS CPUs …"
START=$(now)
RC=0
docker start -a "$NAME" | tee "$TMP/log" || RC=$?
TOTAL=$(($(now) - START))

E2E=$(sed -n 's/^::: e2e *\([0-9]*\)s.*/\1/p' "$TMP/log")
deep() { sed -n "s/^::: test:deep:$1 *\([0-9]*\)s.*/\1/p" "$TMP/log"; }
echo "gates:ci: gesamt ${TOTAL}s, Unit-Tests über alle Seeds $(deep 1)s + $(deep 2)s + $(deep 3)s + $(deep 4)s, Browser-Tests ${E2E:-–}s ($CPUS CPUs)"
for part in 1 2 3 4; do
  d=$(deep $part)
  if [ "$RC" -eq 0 ] && [ -n "$d" ] && [ "$CPUS" -le 2 ] && [ "$d" -gt "$DEEP_MAX" ]; then
    echo "gates:ci: test:deep:$part dauert ${d}s, erlaubt sind ${DEEP_MAX}s – sonst wird es im Job deep (8 min) eng. Teile anders schneiden oder einen dritten Teil anlegen, nicht die Frist anheben" >&2
    RC=1
  fi
done
if [ -n "$E2E" ] && [ "$E2E" -gt "$E2E_WARN" ]; then
  echo "gates:ci: Warnung – Browser-Tests über $((E2E_WARN / 60)) min, die Jobs der Pipeline haben 7–8 min samt Einrichten: Teile mit Auswahl messen" >&2
fi

if [ "$RC" -ne 0 ]; then
  # Fehler-Artefakte zusätzlich je Lauf unter .ci-fails/<Zeit>/ (samt Log): Der nächste Lauf überschreibt test-results/,
  # ein seltener Fehler soll danach noch auszuwerten sein (#68). Aufräumen von Hand, wenn ausgewertet
  KEEP=$ROOT/.ci-fails/$(date +%Y%m%d-%H%M%S)
  mkdir -p "$KEEP"
  cp "$TMP/log" "$KEEP/gates-ci.log"
  for d in test-results playwright-report; do
    rm -rf "${ROOT:?}/$d"
    docker cp "$NAME:/work/$d" "$ROOT/$d" >/dev/null 2>&1 && echo "gates:ci: $d/ liegt im Arbeitsbaum" &&
      cp -R "$ROOT/$d" "$KEEP/$d"
  done
  echo "gates:ci: Fehler-Artefakte bleiben in ${KEEP#"$ROOT"/}/ (Diagnose der Browser-Tests im Log: DIAGNOSE)"
  echo "gates:ci: ROT – nicht wegerklären: Ursache finden (Trace: npx playwright show-trace test-results/…/trace.zip)" >&2
  [ $# -gt 0 ] || rm -f .ci-local-ok
  exit "$RC"
fi

if [ $# -eq 0 ]; then
  echo "$TREE" >.ci-local-ok
  echo "gates:ci: GRÜN – .ci-local-ok = $TREE"
else
  echo "gates:ci: grün mit Auswahl ($*) – .ci-local-ok bleibt unverändert, für den Push den vollen Lauf"
fi
