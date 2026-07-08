#!/bin/bash
# ============================================
# 生产环境连通性诊断（在服务器上运行）
# ============================================
# 用法：
#   cd /data/project/blog/deploy && bash check.sh
#   cd /data/project/www/deploy  && bash check.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

ok()   { echo -e "${GREEN}[OK]${NC} $1"; }
warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
fail() { echo -e "${RED}[FAIL]${NC} $1"; }

PROJECT="${COMPOSE_PROJECT_NAME:-}"
if [ -z "$PROJECT" ] && [ -f .env ]; then
  # shellcheck disable=SC1091
  source .env
  PROJECT="${COMPOSE_PROJECT_NAME:-}"
fi
if [ -z "$PROJECT" ]; then
  if [ -f docker-compose.yml ] && grep -q '^name: www' docker-compose.yml; then
    PROJECT=www
  else
    PROJECT=blog
  fi
fi

APP_CONTAINER="${APP_CONTAINER:-}"
if [ "$PROJECT" = "www" ]; then
  APP_CONTAINER=www-app
else
  APP_CONTAINER=blog-app
fi

echo "========== 1. Caddy 端口（host 网络不会在 docker ps 显示 PORTS）=========="
if docker ps --format '{{.Names}}' | grep -q '^blog-caddy$'; then
  ok "blog-caddy 容器运行中"
  if command -v ss >/dev/null 2>&1; then
    ss -tlnp 2>/dev/null | grep -E ':80 |:443 ' || warn "未检测到 80/443 监听，检查 Caddy 日志"
  else
    warn "请手动确认: curl -I http://127.0.0.1 或 ss -tlnp | grep -E ':80|:443'"
  fi
else
  fail "blog-caddy 未运行 → cd /data/project/blog/deploy && docker compose -p blog up -d caddy"
fi

echo
echo "========== 2. .env 配置 =========="
if [ ! -f .env ]; then
  fail ".env 不存在"
else
  ok ".env 存在"
  # shellcheck disable=SC1091
  source .env
  [ -n "${DATABASE_URL:-}" ] || fail "DATABASE_URL 为空"
  [ -n "${POSTGRES_DOCKER_NETWORK:-}" ] || fail "POSTGRES_DOCKER_NETWORK 为空"
  if [[ "${DATABASE_URL:-}" == *"你的密码"* ]] || [[ "${DATABASE_URL:-}" == *"your_password"* ]]; then
    fail "DATABASE_URL 仍为模板占位符"
  fi
  if [[ "${DATABASE_URL:-}" == *"@localhost:"* ]] || [[ "${DATABASE_URL:-}" == *"@127.0.0.1:"* ]]; then
    fail "DATABASE_URL 使用了 localhost，容器内应使用 Postgres 容器名，如 @postgres:5432"
  fi
  echo "  DATABASE_URL: $(echo "$DATABASE_URL" | sed 's/:\/\/[^:]*:[^@]*@/:\/\/***:***@/')"
  echo "  POSTGRES_DOCKER_NETWORK: $POSTGRES_DOCKER_NETWORK"
fi

echo
echo "========== 3. Docker 网络 =========="
if ! docker network inspect "$POSTGRES_DOCKER_NETWORK" >/dev/null 2>&1; then
  fail "网络 $POSTGRES_DOCKER_NETWORK 不存在"
  echo "  查找 postgres 所在网络:"
  docker inspect postgres --format '  {{range $k,$v := .NetworkSettings.Networks}}{{$k}} {{end}}' 2>/dev/null || true
else
  ok "网络 $POSTGRES_DOCKER_NETWORK 存在"
fi

if docker ps --format '{{.Names}}' | grep -q "^${APP_CONTAINER}$"; then
  APP_NETS=$(docker inspect "$APP_CONTAINER" --format '{{range $k,$v := .NetworkSettings.Networks}}{{$k}} {{end}}')
  echo "  $APP_CONTAINER 网络: $APP_NETS"
  if echo "$APP_NETS" | grep -q "$POSTGRES_DOCKER_NETWORK"; then
    ok "$APP_CONTAINER 已加入 $POSTGRES_DOCKER_NETWORK"
  else
    fail "$APP_CONTAINER 未加入 $POSTGRES_DOCKER_NETWORK → 重建容器: docker compose -p $PROJECT up -d --force-recreate"
  fi
else
  fail "$APP_CONTAINER 未运行"
fi

PG_NETS=$(docker inspect postgres --format '{{range $k,$v := .NetworkSettings.Networks}}{{$k}} {{end}}' 2>/dev/null || echo "")
echo "  postgres 网络: $PG_NETS"
if echo "$PG_NETS" | grep -q "$POSTGRES_DOCKER_NETWORK"; then
  ok "postgres 与 app 在同一配置网络"
else
  fail "postgres 不在 $POSTGRES_DOCKER_NETWORK，请修正 deploy/.env 中的 POSTGRES_DOCKER_NETWORK"
  echo "  或将 postgres 接入该网络:"
  echo "    docker network connect $POSTGRES_DOCKER_NETWORK postgres"
fi

echo
echo "========== 4. 数据库连接测试 =========="
if docker ps --format '{{.Names}}' | grep -q '^postgres$'; then
  docker run --rm --network "$POSTGRES_DOCKER_NETWORK" \
    uhub.service.ucloud.cn/mysql-images/postgres:16-alpine \
    psql "$DATABASE_URL" -c 'SELECT 1 AS ok;' 2>&1 && ok "psql 连接成功" || fail "psql 连接失败（检查用户名/密码/库名）"
else
  warn "未找到名为 postgres 的容器，跳过 psql 测试"
fi

echo
echo "========== 5. 应用 HTTP 探针 =========="
PORT=3000
[ "$PROJECT" = "www" ] && PORT=3001
if docker ps --format '{{.Names}}' | grep -q "^${APP_CONTAINER}$"; then
  CODE=$(docker exec "$APP_CONTAINER" wget -qO- -S "http://127.0.0.1:${PORT}/" 2>&1 | head -1 || true)
  echo "  GET / → $CODE"
  if [ "$PROJECT" = "blog" ]; then
    API=$(docker exec "$APP_CONTAINER" wget -qO- "http://127.0.0.1:3000/api/notes" 2>&1 | head -c 200 || true)
    echo "  GET /api/notes (前 200 字符): $API"
  fi
fi

echo
echo "========== 6. 最近应用日志（查 500 原因）=========="
docker logs "$APP_CONTAINER" --tail 40 2>&1 || true

echo
echo "========== 完成 =========="
