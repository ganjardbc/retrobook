#!/usr/bin/env bash
set -Eeuo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR"

ENV_FILE="${ENV_FILE:-.env.production}"
COMPOSE_FILE="docker-compose.prod.yml"

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; CYAN='\033[0;36m'; NC='\033[0m'
info() { printf '%b[INFO]%b  %s\n' "$CYAN" "$NC" "$*"; }
ok() { printf '%b[OK]%b    %s\n' "$GREEN" "$NC" "$*"; }
warn() { printf '%b[WARN]%b  %s\n' "$YELLOW" "$NC" "$*"; }
err() { printf '%b[ERR]%b   %s\n' "$RED" "$NC" "$*" >&2; }
trap 'err "Deployment failed at line $LINENO. Existing containers were not intentionally stopped before this failure."' ERR

usage() {
  printf 'Usage: %s [all|api|web|admin] [--no-cache]\n' "$0"
  printf '\nDeploy one application or all applications. Default: all\n'
  printf '  api         Build and deploy api (also ensures mysql is running)\n'
  printf '  web         Build and deploy web\n'
  printf '  admin       Build and deploy admin\n'
  printf '  all         Build and deploy all three applications\n'
  printf '  --no-cache  Build without Docker cache\n'
  printf '  -h, --help  Show this help\n'
}

TARGET=all
NO_CACHE=()
for arg in "$@"; do
  case "$arg" in
    all|api|web|admin) TARGET="$arg" ;;
    --no-cache) NO_CACHE+=(--no-cache) ;;
    -h|--help) usage; exit 0 ;;
    *) err "Unknown argument: $arg"; usage; exit 2 ;;
  esac
done

command -v docker >/dev/null || { err 'Docker is not installed'; exit 1; }
docker compose version >/dev/null || { err 'Docker Compose v2 is required'; exit 1; }
[[ -f "$ENV_FILE" ]] || { err "$ENV_FILE not found. Copy .env.production.example to $ENV_FILE and fill in required values."; exit 1; }

COMPOSE=(docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE")
"${COMPOSE[@]}" config -q || { err "$COMPOSE_FILE is invalid"; exit 1; }

case "$TARGET" in
  api) SERVICES=(api); DEPENDS=(mysql) ;;
  web) SERVICES=(web); DEPENDS=() ;;
  admin) SERVICES=(admin); DEPENDS=() ;;
  all) SERVICES=(api web admin); DEPENDS=(mysql) ;;
esac

info "Target: $TARGET (env: $ENV_FILE)"
info 'Building image(s) before changing running containers...'
"${COMPOSE[@]}" build "${NO_CACHE[@]}" "${SERVICES[@]}"
ok 'Image build completed'

if ((${#DEPENDS[@]})); then
  "${COMPOSE[@]}" up -d --no-build "${DEPENDS[@]}"
  ok 'Database dependency is running'
fi

info 'Deploying application container(s)...'
"${COMPOSE[@]}" up -d --no-build "${SERVICES[@]}"

for svc in "${SERVICES[@]}"; do
  cid=""
  state=""
  for _ in {1..15}; do
    cid=$("${COMPOSE[@]}" ps -q "$svc" 2>/dev/null || true)
    if [[ -n "$cid" ]]; then
      state=$(docker inspect -f '{{.State.Status}}' "$cid" 2>/dev/null || true)
      [[ "$state" == running ]] && break
    fi
    sleep 2
  done
  if [[ "$state" != running ]]; then
    err "$svc is not running (state: ${state:-missing})"
    "${COMPOSE[@]}" logs "$svc" --tail 40 2>&1 || true
    exit 1
  fi
  ok "$svc is running"
done

if [[ "$TARGET" == api || "$TARGET" == all ]]; then
  api_cid=$("${COMPOSE[@]}" ps -q api 2>/dev/null || true)
  health=""
  for _ in {1..20}; do
    health=$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$api_cid" 2>/dev/null || true)
    [[ "$health" == healthy ]] && break
    sleep 3
  done
  if [[ "$health" != healthy ]]; then
    err "API healthcheck failed (status: ${health:-unknown})"
    "${COMPOSE[@]}" logs api --tail 40 2>&1 || true
    exit 1
  fi
  ok 'API container is healthy (/api/health)'
fi

if [[ "$TARGET" == all ]] && command -v curl >/dev/null; then
  web_port=$(grep -E '^WEB_PORT=' "$ENV_FILE" | tail -n1 | cut -d= -f2- || true)
  web_port=${web_port:-8080}
  if curl -fsS --max-time 3 "http://127.0.0.1:${web_port}/api/health" >/dev/null 2>&1; then
    ok "Web proxy responded at http://127.0.0.1:${web_port}/api/health"
  else
    warn "Web proxy check on port ${web_port} did not succeed (may be behind external reverse proxy)"
  fi
fi

printf '\n%bDeployment successful%b\n' "$GREEN" "$NC"
"${COMPOSE[@]}" ps --format '  {{.Name}} | {{.Status}}'
