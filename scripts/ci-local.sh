#!/usr/bin/env bash
# CI-naher Lauf aller Guard-Gates (npm run gates:ci): dieselben Schritte und Playwright-Projekte wie die Pipeline
# (.github/workflows/deploy.yml), geschnitten in dieselben Teile wie ihre Jobs. Jeder Teil läuft in einem eigenen
# Docker-Container mit so wenig Rechenkraft wie ein Runner-Job: 2 feste Kerne (CPUS=4 wie der 4-vCPU-Runner), eigenes
# Speicherlimit. Das echte Spiel rendert dort per Software-WebGL; feste Wartezeiten, die auf 18 Kernen reichen, reißen
# erst hier. Strenger als die Pipeline: kein Wiederholen fehlgeschlagener Browser-Tests.
# Teile wie die Jobs der Pipeline: static (Format, Lint, Architektur, Typen), build (Build, verify; einmal, sein dist/
# bekommen die Browser-Teile), test:deep:1 bis :32 (deep), test:cov:1 bis :21 (coverage), test:cov:merge (coverage-merge,
# mit den Blobs aller Teile), e2e-site, e2e-game-1 bis -3 und e2e-3d-1 bis -4 (Browser-Jobs). Vorher wird geprüft, dass
# die Pipeline und dieses Skript jedes Projekt aus playwright.config.ts aufrufen und dieselben Teile haben (Matrix der
# Jobs in deploy.yml, Skripte test:deep:N und test:cov:N in package.json).
# Parallel seit 30.11.2026 (#69): GATES_PARALLEL Teile laufen gleichzeitig, jeder auf eigenen, nicht überlappenden
# Kernen (--cpuset-cpus: wie eine Maschine mit 2 vCPUs, nproc und Node sehen 2 Kerne; --cpus würde die Teile per Quote
# über alle Kerne des Daemons verteilen und in Schüben drosseln). Standard: so viele, wie der freie Speicher des Docker-
# Daemons (MemAvailable abzüglich Reserve) je PART_MEM_BUDGET_MB erlaubt, höchstens PARALLEL_MAX und so viele, wie
# Kerne da sind; GATES_PARALLEL=1 = nacheinander wie bis 30.11.2026, Ausgabe live. Die Fristen gelten je Teil, gemessen
# in seinem Container: Was parallel knapp wird, mit GATES_PARALLEL=1 gegenmessen, nie die Frist anheben. Gleichzeitige
# Teile bremsen einander trotz eigener Kerne (geteilte Hardware des Wirts; 01.12.2026, #90, test:deep:4 allein 152 s,
# drei gleichzeitig je 173 s, fünf je 196 s: etwa 7 % je weiterem Teil): Die Teile sind so fein geschnitten, dass jeder
# auch mit PARALLEL_MAX gleichzeitigen Teilen und im langsamsten gemessenen Lauf unter 85 % seiner Frist bleibt.
# Geprüft wird der Arbeitsstand samt nicht committeter Änderungen (ohne node_modules und Ignoriertes). Nach einem
# vollen grünen Lauf steht in .ci-local-ok der Tree-Hash des geprüften Stands – gleich `git rev-parse HEAD^{tree}`,
# sobald genau dieser Stand committet ist. Der Hook .githooks/pre-push verlangt ihn nur vor einem Push auf main;
# Feature-Branches prüft die Pipeline des Pull Requests (seit 05.12.2026, #123), hier werden rote Läufe nachgestellt.
# Log je Teil in .ci-local/<teil>.log; parallel hängt die Ausgabe sie am Ende nacheinander an, darunter die
# Zusammenfassung (Ergebnis, Dauer je Teil, Frist, Anteil an der Frist, Speicher-Spitze, Gesamtzeit).
# Aufruf: npm run gates:ci [-- <Argumente für playwright test>], etwa `npm run gates:ci -- e2e/pwa.spec.ts` zum schnellen
# Prüfen oder `-- --project=3d --project=pwa-update-3d --shard=1/2` für einen Teil wie in der Pipeline (die Browser-Tests
# dann als ein Teil `e2e` mit dieser Auswahl; schreibt kein .ci-local-ok). Abhängigkeiten liegen in einem Image je
# package-lock.json, einmal gebaut. Läuft auch mit der bash 3.2 von macOS (keine assoziativen Arrays, kein wait -n).
set -euo pipefail

CPUS=${CPUS:-2}
# Speicherlimit je Container wie bisher der eine Container: Der tiefe Lauf richtet sich danach (vitest.config.ts: Welten
# behalten ab 2 GB je Kern, Heap-Grenze von Node)
PART_MEM=${GATES_MEM:-7g}
# Speicher, mit dem ein Teil beim Einplanen rechnet: die größte gemessene Spitze eines Teils (memory.peak, Spalte
# Speicher der Zusammenfassung; 30.11.2026: test:deep 1,5–2,2 GB, static 2,2 GB, Browser-Tests 1,2–2,2 GB, test:cov
# 1,0–1,3 GB), so reicht er auch, wenn alle gleichzeitig ihre Spitze haben. Reserve für den Rest des Daemons (andere
# caige-Sitzungen teilen ihn)
PART_MEM_BUDGET_MB=${PART_MEM_BUDGET_MB:-2200}
MEM_RESERVE_MB=1500
# Höchstens so viele gleichzeitig, wie beim Schneiden der Teile angenommen (#90: fünf; mehr bremst jeden Teil weiter)
PARALLEL_MAX=5
# Fristen je Teil in Sekunden (Dauer im Container auf 2 CPUs). Unit-Tests über alle Seeds über 220 s je Teil: ROT. Der
# Job deep hat je Teil 8 min samt Einrichten (gut 50 s); auf dem Runner lief test:deep zuletzt etwa ein Drittel langsamer
# als hier (×1,34). Bis 27.11.2026 lag der Lauf im Job static mit 5 min und durfte hier nur 150 s brauchen (#11); seit
# 28.11.2026 (229 s mit Glitzi, #23) in Teilen (`test:deep:1` bis `test:deep:4`, seit 29.11.2026 drei, #25, seit
# 30.11.2026 vier, #52: die Wolkenwelt lag bei 214 s; seit 01.12.2026 sechs, #90: parallel 235 und 237 s; seit
# 11.12.2026 acht, #147: Lage der Grotte und Weg zum Waldbett über alle 900 Seeds; seit 13.12.2026 zehn: die Strecke
# des Traktors über 100 Seeds in drei Dateien und zwei eigenen Teilen; seit 14.12.2026 vierzehn: das Gleis auf dem
# Bogen über 900 Seeds in drei Dateien und drei eigenen Teilen; seit 19.12.2026 achtzehn: der alte Teil 11 von Eis bis
# zum Begleiter der Wolkenwelt in fünf, an den Ordnern hoehle, lava, wald und vor wald/mitwachsen-wald*; seit
# 23.12.2026 zwanzig: Lava und Wüste (mit der Dattelbahn über 8 min) in drei, am Ordner sand und vor sand-weg; dann
# dreiundzwanzig: Teil 1 (mit dem Sandsegler über 8 min) in vier, vor dem Guard des Seglers (mitwachsen-bogen-guard-segler),
# vor mitwachsen-bogen-guard.test und vor mitwachsen-segler-traktor (drei Dateien); seit 25.12.2026 vierundzwanzig:
# Teil 3 (auf main 415 s Jobdauer, auf langsamen Runnern zweimal über 8 min) in zwei, vor mitwachsen-lava; seit
# 25.12.2026 fünfundzwanzig: mit der Wüste in jeder Welt riss Teil 9 seine 8 min, geschnitten vor mitwachsen-welten;
# seit 27.12.2026 achtundzwanzig (#235 W10b): Guard und Wegsuche von jedem Bett des Muschelboots in eigenen Teilen;
# seit 28.12.2026 neunundzwanzig (#298 PZ0): der Abstands-Test mit dem Pilzwald (462 s am Stück auf dem Runner) in
# zwei Dateien, geschnitten vor mitwachsen-abstand-ferne.test; seit 28.12.2026 dreißig (#298 PZ1): die Welt-Tests
# des Pilzwalds in eigenem Teil ab worlds/pilze; seit 31.12.2026 zweiunddreißig (#298 PZ15): geschnitten vor
# mitwachsen-pyramide-live;
# zusammenhängende Stücke der nach Pfad sortierten Dateien, `ByFolder` in vitest.config.ts), jeder mit dieser Grenze; in
# der Pipeline zweiunddreißig Jobs (Matrix `part` im Job deep). Alle Seeds bleiben
DEEP_MAX=220
# Die anderen Fristen warnen nur: test:cov:N 190 s (deploy.yml, Job coverage: 9 min ≈ 190 s × 2,5 + 1 min), sonst nach
# der Regel in deploy.yml zurückgerechnet aus der Frist des Jobs: (Frist − Einrichten) / 2,5 mit Einrichten 1 min (npm ci)
# bzw. 2,5 min samt Browser. Browser-Tests mit Auswahl in einem Aufruf: 7 min wie bis 27.11.2026
frist_of() {
  case $1 in
    static) echo 96 ;;
    build | test:cov:merge) echo 72 ;;
    test:deep:*) echo "$DEEP_MAX" ;;
    test:cov:*) echo 190 ;;
    e2e-site) echo 108 ;;
    e2e-game-* | e2e-3d-*) echo 132 ;;
    e2e) echo 420 ;;
  esac
}

ROOT=$(git rev-parse --show-toplevel)
cd "$ROOT"

sha256() { if command -v sha256sum >/dev/null; then sha256sum | cut -d' ' -f1; else shasum -a 256 | cut -d' ' -f1; fi; }
now() { date +%s; }
file_of() { echo "$1" | tr ':' '-'; }

# Browser-Teile wie die Browser-Jobs der Pipeline (Projekte und Shards wie in deploy.yml): e2e-game seit 01.12.2026 in
# zwei Teilen, e2e-3d in drei (#90: parallel 194 und 152 s von 132 s), seit 27.12.2026 in vier (#235 W6: Teil 3/3
# riss auf dem Runner seine 8 min); e2e-game seit 31.12.2026 in drei (#354: Teil 2/2 riss auf dem Runner seine 8 min)
E2E_SITE='--project=site'
E2E_GAME='--project=game --project=pwa-update'
E2E_3D='--project=3d --project=pwa-update-3d'
GAME_SHARDS=3
SHARDS_3D=4
# Teile der Unit-Tests: so viele, wie package.json Skripte test:deep:N und test:cov:N hat (Schnitte in vitest.config.ts)
count_of() { node -p "Object.keys(require('./package.json').scripts).filter((k) => /^test:$1:[0-9]+\$/.test(k)).length"; }
DEEP_PARTS=$(count_of deep)
COV_PARTS=$(count_of cov)

# Jedes Playwright-Projekt muss in einem Browser-Job der Pipeline und in einem Browser-Teil hier stehen, sonst liefe es
# nur an einer der beiden Stellen
CONFIGURED=$(node -e "import('./playwright.config.ts').then((m) => console.log(m.default.projects.map((p) => p.name).sort().join(' ')))")
IN_CI=$(grep -o -- '--project=[a-z0-9-]*' .github/workflows/deploy.yml | sed 's/^--project=//' | LC_ALL=C sort -u | tr '\n' ' ')
HERE=$(echo "$E2E_SITE $E2E_GAME $E2E_3D" | tr ' ' '\n' | sed 's/^--project=//' | LC_ALL=C sort -u | tr '\n' ' ')
if [ "$CONFIGURED" != "${IN_CI% }" ] || [ "$CONFIGURED" != "${HERE% }" ]; then
  echo "gates:ci: Playwright-Projekte ($CONFIGURED), Browser-Jobs in deploy.yml (${IN_CI% }) und Browser-Teile in scripts/ci-local.sh (${HERE% }) passen nicht zusammen" >&2
  exit 1
fi

# Dieselben Teile in der Pipeline: Matrix der Jobs deep und coverage (`part: [1, …, n]`), e2e-game und e2e-3d
# (`shard: [1, …, n]`), sonst prüfte gates:ci andere Teile als GitHub und verfehlte deren Fristen. Ist die Liste zu lang
# für eine Zeile, bricht Prettier sie um (deep seit 29 Teilen in die nächste Zeile, seit 30 eine Zahl je Zeile): dann
# zählen die Zeilen bis zur schließenden Klammer
matrix_of() { awk -v job="  $1:" -v key="$2" '$0 == job { on = 1; next } on && /^  [a-z]/ { on = 0 } on && $1 == key":" { line = $0; while (line !~ /\]/ && (getline more) > 0) line = line more; gsub(/[^0-9,]/, "", line); sub(/,$/, "", line); print line; exit }' .github/workflows/deploy.yml; }
seq_of() { seq 1 "$1" | paste -sd, -; }
while read -r job key n; do
  if [ "$(matrix_of "$job" "$key")" != "$(seq_of "$n")" ]; then
    echo "gates:ci: Job $job in deploy.yml hat die Matrix $key: [$(matrix_of "$job" "$key")], hier sind es $n Teile – Teile in deploy.yml, package.json und scripts/ci-local.sh gleich halten" >&2
    exit 1
  fi
done <<EOF
deep part $DEEP_PARTS
coverage part $COV_PARTS
e2e-game shard $GAME_SHARDS
e2e-3d shard $SHARDS_3D
EOF

if ! docker info >/dev/null 2>&1; then
  echo "gates:ci: Docker läuft nicht – bitte starten" >&2
  exit 1
fi

# Playwright-Image genau zur Version aus package-lock.json (Browser und Testbibliothek müssen zusammenpassen)
PW=$(node -p "require('./package-lock.json').packages['node_modules/@playwright/test'].version")
BASE=mcr.microsoft.com/playwright:v$PW-noble

# Stand, der geprüft wird: Arbeitsbaum über einen eigenen Index als Tree, so wie git ihn committen würde
TMP=$(mktemp -d)
RUN=wb-ci-local-$$-$(now)
LOGS=$ROOT/.ci-local
cleanup() {
  # Nur die eigenen Teile und Container (Label dieses Laufs), nie fremde: Der Daemon ist geteilt
  local pids
  pids=$(jobs -p)
  # shellcheck disable=SC2086
  [ -z "$pids" ] || kill $pids 2>/dev/null || true
  docker ps -aq --filter "label=wb-ci-run=$RUN" | while read -r id; do docker rm -f "$id" >/dev/null 2>&1 || true; done
  rm -rf "$TMP"
}
trap cleanup EXIT
trap 'exit 130' INT TERM
cp "$(git rev-parse --git-path index)" "$TMP/index" 2>/dev/null || true
GIT_INDEX_FILE=$TMP/index git add -A
TREE=$(GIT_INDEX_FILE=$TMP/index git write-tree)
git archive --format=tar "$TREE" >"$TMP/tree.tar"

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
# Node im Image, freier Speicher und Last (Mittel über 1 min) des Daemons, also seiner VM, in einem Aufruf
read -r NODE_HAVE AVAIL_KB LOAD < <(docker run --rm "$DEPS" sh -c \
  'echo "$(node -p "process.versions.node.split(\".\")[0]") $(awk "/^MemAvailable:/ {print \$2}" /proc/meminfo) $(cut -d" " -f1 /proc/loadavg)"')
NODE_WANT=$(cat .nvmrc)
if [ "$NODE_HAVE" != "${NODE_WANT%%.*}" ]; then
  echo "gates:ci: Warnung – Node $NODE_HAVE im Image, die Pipeline nutzt $NODE_WANT (.nvmrc)" >&2
fi

# Gleichzeitige Teile: GATES_PARALLEL oder aus dem beim Start freien Speicher und den freien Kernen des Daemons. Der
# Daemon ist geteilt (andere caige-Sitzungen, andere gates:ci-Läufe): Kerne, auf die ein laufender Container fest
# gepinnt ist, sind belegt, eine CPU-Quote ohne feste Kerne zählt als so viele belegte Kerne, und frei sind höchstens so
# viele, wie die Last der VM übrig lässt (auch Prozesse außerhalb von Docker, etwa Vitest in einer caige-Sitzung); jeder
# Lauf meldet seine Kerne und seinen eingeplanten Speicher über einen schlafenden Platzhalter (Label wb-ci-mem), den
# spätere Läufe abziehen
NCPU=$(docker info --format '{{.NCPU}}')
TAKEN=' '
QUOTA=0
CLAIMED_MB=0
expand() { echo "$1" | tr ',' '\n' | while IFS=- read -r a b; do [ -z "$a" ] || seq "$a" "${b:-$a}"; done; }
while IFS='|' read -r set nano mem; do
  if [ -n "$set" ]; then
    for c in $(expand "$set"); do TAKEN="$TAKEN$c "; done
  elif [ "${nano:-0}" -gt 0 ]; then
    QUOTA=$((QUOTA + (nano + 999999999) / 1000000000))
  fi
  CLAIMED_MB=$((CLAIMED_MB + ${mem:-0}))
done < <(docker ps -q | xargs docker inspect \
  --format '{{.HostConfig.CpusetCpus}}|{{.HostConfig.NanoCpus}}|{{or (index .Config.Labels "wb-ci-mem") "0"}}' 2>/dev/null)
FREE=()
for ((c = NCPU - 1; c >= 0; c--)); do
  case $TAKEN in *" $c "*) ;; *) FREE+=("$c") ;; esac
done
IDLE=$((NCPU - ${LOAD%%.*} - 1))
[ $((${#FREE[@]} - QUOTA)) -ge "$IDLE" ] || IDLE=$((${#FREE[@]} - QUOTA))
BY_CPU=$((IDLE / CPUS))
FREE_MB=$((${AVAIL_KB:-0} / 1024 - CLAIMED_MB))
if [ -n "${GATES_PARALLEL:-}" ]; then
  case $GATES_PARALLEL in *[!0-9]* | 0*)
    echo "gates:ci: GATES_PARALLEL muss eine Zahl ab 1 sein" >&2
    exit 1
    ;;
  esac
  PARALLEL=$GATES_PARALLEL
  [ "$PARALLEL" -le $((NCPU / CPUS)) ] || PARALLEL=$((NCPU / CPUS))
  WHY=GATES_PARALLEL
else
  PARALLEL=$(((FREE_MB - MEM_RESERVE_MB) / PART_MEM_BUDGET_MB))
  [ "$PARALLEL" -le "$PARALLEL_MAX" ] || PARALLEL=$PARALLEL_MAX
  [ "$PARALLEL" -le "$BY_CPU" ] || PARALLEL=$BY_CPU
  WHY="Speicher frei $FREE_MB MB (je Teil $PART_MEM_BUDGET_MB MB, Reserve $MEM_RESERVE_MB MB), Kerne frei $IDLE von $NCPU (Last $LOAD), höchstens $PARALLEL_MAX"
fi
[ "$PARALLEL" -ge 1 ] || PARALLEL=1
# Reichen die freien Kerne nicht einmal für einen Teil, nimmt er die obersten (geteilt, die Messung wird unscharf)
if [ "${#FREE[@]}" -lt $((PARALLEL * CPUS)) ]; then
  echo "gates:ci: Warnung – keine $CPUS freien Kerne, der Teil teilt sich Kerne mit einem anderen Lauf" >&2
  FREE=()
  for ((c = NCPU - 1; c >= 0; c--)); do FREE+=("$c"); done
fi
# Kerne je Platz: Platz s bekommt die freien Kerne s × CPUS bis (s + 1) × CPUS − 1, nie überlappend
cores_of() { local k out=; for ((k = $1 * CPUS; k < ($1 + 1) * CPUS; k++)); do out=$out${out:+,}${FREE[k]}; done; echo "$out"; }
ALL=$(for ((s = 0; s < PARALLEL; s++)); do cores_of "$s"; done | paste -sd, -)
docker run -d --name "$RUN-platz" --label "wb-ci-run=$RUN" --label "wb-ci-mem=$((PARALLEL * PART_MEM_BUDGET_MB))" \
  --cpuset-cpus="$ALL" --memory=32m "$DEPS" sleep infinity >/dev/null

# Teile in der Reihenfolge des Startens: build zuerst (die Browser-Teile warten darauf), static früh (schnelles Rot),
# dann die längsten zuerst nach ihrer Dauer im letzten Lauf (.ci-local/, ohne Log zuerst), so endet der Lauf mit kurzen
# Teilen und kein langer Teil startet als letzter; test:cov:merge am Ende
REST=()
for ((k = 1; k <= DEEP_PARTS; k++)); do REST+=("test:deep:$k"); done
for ((k = 1; k <= COV_PARTS; k++)); do REST+=("test:cov:$k"); done
if [ $# -eq 0 ]; then
  for ((k = 1; k <= SHARDS_3D; k++)); do REST+=("e2e-3d-$k"); done
  for ((k = 1; k <= GAME_SHARDS; k++)); do REST+=("e2e-game-$k"); done
  REST+=(e2e-site)
else
  REST+=(e2e)
fi
last_secs() {
  local log=$LOGS/$(file_of "$1").log
  if [ -f "$log" ] && grep -q '^::: peak' "$log"; then
    sed -n 's/^::: [^ ]*  *\([0-9][0-9]*\)s.*/\1/p' "$log" | awk '{ s += $1 } END { print s + 0 }'
  else
    echo 99999
  fi
}
NAMES=(build static)
while read -r _ part; do NAMES+=("$part"); done < <(for part in "${REST[@]}"; do echo "$(last_secs "$part") $part"; done | sort -k1,1nr)
NAMES+=(test:cov:merge)
N=${#NAMES[@]}
needs_of() {
  case $1 in
    e2e*) echo build ;;
    test:cov:merge) seq 1 "$COV_PARTS" | sed 's/^/test:cov:/' | paste -sd' ' - ;;
  esac
}
# Schritte eines Teils im Container (Argumente für playwright test dort als "$@")
steps_of() {
  local pw='env PLAYWRIGHT_HTML_OPEN=never npx playwright test --workers=2 --retries=0 --reporter=list,html'
  case $1 in
    static) printf '%s\n' 'step format:check npm run --silent format:check' 'step lint npm run --silent lint' \
      'step arch npm run --silent arch' 'step check npm run --silent check' ;;
    build) printf '%s\n' 'step build npm run --silent build' 'step verify npm run --silent verify' ;;
    test:*) echo "step $1 npm run --silent $1" ;;
    e2e-site) echo "step $1 $pw $E2E_SITE" ;;
    e2e-game-*) echo "step $1 $pw $E2E_GAME --shard=${1#e2e-game-}/$GAME_SHARDS" ;;
    e2e-3d-*) echo "step $1 $pw $E2E_3D --shard=${1#e2e-3d-}/$SHARDS_3D" ;;
    e2e) echo "step e2e $pw \"\$@\"" ;;
  esac
}
# Im Container: Schritte mit Dauer, am Ende die Speicher-Spitze des Containers
# shellcheck disable=SC2016
PRELUDE='
set -uo pipefail
cd /work
trap '"'"'echo "::: peak $(cat /sys/fs/cgroup/memory.peak 2>/dev/null || echo 0)"'"'"' EXIT
step() {
  local name=$1 t=$SECONDS
  shift
  echo "::: $name"
  "$@"
  local rc=$?
  printf "::: %-14s %4ds%s\n" "$name" $((SECONDS - t)) "$([ $rc -eq 0 ] || echo "  FEHLER")"
  [ $rc -eq 0 ] || exit $rc
}
'

rm -rf "$LOGS"
mkdir -p "$LOGS" "$TMP/out" "$TMP/cov/.vitest/blob"
LIVE=0
[ "$PARALLEL" -gt 1 ] || LIVE=1

# Ein Teil in seinem Container auf den Kernen seines Platzes; Ergebnis in $TMP/out/<i>.rc
run_part() {
  local i=$1 slot=$2 part name cpuset log rc=0 d
  shift 2
  part=${NAMES[i]}
  set +e
  name=$RUN-$(file_of "$part")
  log=$LOGS/$(file_of "$part").log
  cpuset=$(cores_of "$slot")
  echo "gates:ci: $part auf Kernen $cpuset" >"$log"
  {
    docker create --name "$name" --label "wb-ci-run=$RUN" --cpuset-cpus="$cpuset" --memory="$PART_MEM" \
      --shm-size=2g -e CI=1 -e ASTRO_TELEMETRY_DISABLED=1 \
      "$DEPS" bash -c "$PRELUDE$(steps_of "$part")" gates-ci "$@" >/dev/null &&
      docker cp - "$name:/work" <"$TMP/tree.tar" &&
      case $part in
        e2e*) docker cp - "$name:/work" <"$TMP/dist.tar" ;;
        test:cov:merge) tar -C "$TMP/cov" -c .vitest | docker cp - "$name:/work" ;;
      esac
  } >>"$log" 2>&1 || rc=$?
  if [ "$rc" -eq 0 ]; then
    if [ "$LIVE" -eq 1 ]; then
      docker start -a "$name" 2>&1 | tee -a "$log"
    else
      docker start -a "$name" >>"$log" 2>&1
    fi
    rc=$?
  fi
  if [ "$rc" -eq 0 ]; then
    case $part in
      build) docker cp "$name:/work/dist" - >"$TMP/dist.tar" || rc=$? ;;
      test:cov:[0-9]*) docker cp "$name:/work/.vitest/blob" - | tar -C "$TMP/cov/.vitest" -x || rc=$? ;;
    esac
  else
    mkdir -p "$TMP/out/$i"
    for d in test-results playwright-report; do
      docker cp "$name:/work/$d" "$TMP/out/$i/$d" >/dev/null 2>&1 || true
    done
  fi
  docker rm -f "$name" >/dev/null 2>&1 || true
  echo "$rc" >"$TMP/out/$i.rc"
  return "$rc"
}

echo "gates:ci: prüfe Tree $TREE: $N Teile, $PARALLEL gleichzeitig ($WHY), je Teil $CPUS CPUs und $PART_MEM …"
START=$(now)
# Zustand je Teil (Index wie NAMES): wait, run, ok, fail, skip
STATE=() PID=() SLOT=() T0=() BUSY=()
for ((i = 0; i < N; i++)); do STATE[i]=wait; done
for ((s = 0; s < PARALLEL; s++)); do BUSY[s]=0; done
state_of() {
  local j
  for ((j = 0; j < N; j++)); do [ "${NAMES[j]}" != "$1" ] || echo "${STATE[j]}"; done
}
while :; do
  # Fertige Teile einsammeln
  for ((i = 0; i < N; i++)); do
    [ "${STATE[i]}" = run ] && [ -f "$TMP/out/$i.rc" ] || continue
    wait "${PID[i]}" 2>/dev/null || true
    if [ "$(cat "$TMP/out/$i.rc")" -eq 0 ]; then STATE[i]=ok; else STATE[i]=fail; fi
    BUSY[SLOT[i]]=0
    echo "gates:ci: $(printf '%-14s' "${NAMES[i]}") ${STATE[i]} nach $(($(now) - T0[i]))s (bei $(($(now) - START))s)"
  done
  # Bereite Teile starten, solange Plätze frei sind
  open=0
  for ((i = 0; i < N; i++)); do
    case ${STATE[i]} in
      run) open=1 && continue ;;
      wait) open=1 ;;
      *) continue ;;
    esac
    ready=1
    for dep in $(needs_of "${NAMES[i]}"); do
      case $(state_of "$dep") in
        ok) ;;
        fail | skip) ready=skip ;;
        *) [ "$ready" = skip ] || ready=0 ;;
      esac
    done
    if [ "$ready" = skip ]; then
      STATE[i]=skip
      echo "gates:ci: ${NAMES[i]} übersprungen – $(needs_of "${NAMES[i]}") nicht grün" | tee "$LOGS/$(file_of "${NAMES[i]}").log"
      continue
    fi
    [ "$ready" = 1 ] || continue
    free=-1
    for ((s = 0; s < PARALLEL; s++)); do [ "${BUSY[s]}" -eq 1 ] || { free=$s && break; }; done
    [ "$free" -ge 0 ] || break
    BUSY[free]=1
    SLOT[i]=$free
    T0[i]=$(now)
    STATE[i]=run
    echo "gates:ci: $(printf '%-14s' "${NAMES[i]}") startet (bei $(($(now) - START))s)"
    run_part "$i" "$free" "$@" &
    PID[i]=$!
  done
  [ "$open" -eq 1 ] || break
  sleep 1
done
TOTAL=$(($(now) - START))

# Parallel: die Logs der Teile nacheinander anhängen (nacheinander liefen sie schon live mit)
if [ "$LIVE" -eq 0 ]; then
  for ((i = 0; i < N; i++)); do
    echo "===== ${NAMES[i]} ====="
    cat "$LOGS/$(file_of "${NAMES[i]}").log" 2>/dev/null || true
  done
fi

# Zusammenfassung: Dauer je Teil im Container (Summe seiner Schritte), Frist, Anteil, Speicher-Spitze
RC=0
echo "gates:ci: Teil            Ergebnis  Dauer  Frist  Anteil  Speicher"
for ((i = 0; i < N; i++)); do
  part=${NAMES[i]}
  log=$LOGS/$(file_of "$part").log
  secs=$(sed -n 's/^::: [^ ]*  *\([0-9][0-9]*\)s.*/\1/p' "$log" 2>/dev/null | awk '{ s += $1 } END { print s + 0 }')
  peak=$(sed -n 's/^::: peak \([0-9][0-9]*\).*/\1/p' "$log" 2>/dev/null | tail -1)
  frist=$(frist_of "$part")
  [ "${STATE[i]}" = ok ] || RC=1
  printf 'gates:ci: %-14s  %-8s %5ss %5ss  %5s%%  %5s MB\n' "$part" "${STATE[i]}" "$secs" "$frist" \
    "$((secs * 100 / frist))" "$((${peak:-0} / 1048576))"
  if [ "${STATE[i]}" = ok ] && [ "$CPUS" -le 2 ] && [ "$secs" -gt "$frist" ]; then
    case $part in
      test:deep:*)
        echo "gates:ci: $part dauert ${secs}s, erlaubt sind ${frist}s – sonst wird es im Job deep (8 min) eng. Teile anders schneiden oder einen weiteren Teil anlegen, nicht die Frist anheben" >&2
        RC=1
        ;;
      *) echo "gates:ci: Warnung – $part dauert ${secs}s, Frist ${frist}s: Ursache suchen oder anders schneiden, nicht die Frist anheben" >&2 ;;
    esac
  fi
done
echo "gates:ci: gesamt ${TOTAL}s, $N Teile, $PARALLEL gleichzeitig, je Teil $CPUS CPUs"

if [ "$RC" -ne 0 ]; then
  # Fehler-Artefakte zusätzlich je Lauf unter .ci-fails/<Zeit>/ (samt Logs je Teil): Der nächste Lauf überschreibt
  # test-results/ und .ci-local/, ein seltener Fehler soll danach noch auszuwerten sein (#68). Aufräumen von Hand, wenn ausgewertet
  KEEP=$ROOT/.ci-fails/$(date +%Y%m%d-%H%M%S)
  mkdir -p "$KEEP"
  cp -R "$LOGS" "$KEEP/ci-local"
  for d in test-results playwright-report; do
    rm -rf "${ROOT:?}/$d"
    for ((i = 0; i < N; i++)); do
      [ -d "$TMP/out/$i/$d" ] || continue
      mkdir -p "$ROOT/$d" "$KEEP/$d"
      cp -R "$TMP/out/$i/$d" "$ROOT/$d/$(file_of "${NAMES[i]}")"
      cp -R "$TMP/out/$i/$d" "$KEEP/$d/$(file_of "${NAMES[i]}")"
      echo "gates:ci: $d/$(file_of "${NAMES[i]}")/ liegt im Arbeitsbaum"
    done
  done
  echo "gates:ci: Fehler-Artefakte bleiben in ${KEEP#"$ROOT"/}/ (Diagnose der Browser-Tests im Log: DIAGNOSE)"
  echo "gates:ci: ROT – nicht wegerklären: Ursache finden (Log je Teil in .ci-local/, Trace: npx playwright show-trace test-results/…/trace.zip)" >&2
  [ $# -gt 0 ] || rm -f .ci-local-ok
  exit "$RC"
fi

if [ $# -eq 0 ]; then
  echo "$TREE" >.ci-local-ok
  echo "gates:ci: GRÜN – .ci-local-ok = $TREE"
else
  echo "gates:ci: grün mit Auswahl ($*) – .ci-local-ok bleibt unverändert; für einen Push direkt auf main den vollen Lauf"
fi
