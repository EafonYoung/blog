#!/bin/bash
# ============================================
# 首次部署初始化脚本
# ============================================
# 功能：
# 1. 检查 .env 文件
# 2. 创建必要的数据目录
# 3. 启动所有服务
# 4. 运行数据库迁移

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# 颜色输出
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

info()  { echo -e "${GREEN}[INFO]${NC} $1"; }
warn()  { echo -e "${YELLOW}[WARN]${NC} $1"; }
error() { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }

# ---- 1. 检查 .env ----
if [ ! -f .env ]; then
    error ".env 文件不存在，请先执行：cp .env.example .env 并填写配置"
fi
source .env

CADDY_MODE="${CADDY_MODE:-domain}"
[ -z "$SITE_URL" ] && error "SITE_URL 未配置"
[ -z "$DATABASE_URL" ] && error "DATABASE_URL 未配置"
[ -z "$SESSION_SECRET" ] || [ "${#SESSION_SECRET}" -lt 32 ] && error "SESSION_SECRET 未配置或长度不足 32 字符"
if [ -z "$POSTGRES_DOCKER_NETWORK" ] || [ "$POSTGRES_DOCKER_NETWORK" = "your_postgres_network" ]; then
    error "POSTGRES_DOCKER_NETWORK 未配置。在服务器上执行以下命令查找 Postgres 容器网络名：
  docker ps --format '{{.Names}}' | grep -i postgres
  docker inspect <postgres容器名> --format '{{range \$k,\$v := .NetworkSettings.Networks}}{{\$k}} {{end}}'
然后编辑 deploy/.env，例如：POSTGRES_DOCKER_NETWORK=bridge"
fi
if [[ "$DATABASE_URL" == *"your-postgres-container"* ]] || [[ "$DATABASE_URL" == *"your_password"* ]] || [[ "$DATABASE_URL" == *"你的密码"* ]]; then
    error "DATABASE_URL 仍为模板值，请填写真实的 Postgres 连接串"
fi

case "$CADDY_MODE" in
    ip)
        info "访问模式: IP（HTTP）"
        info "访问地址: $SITE_URL"
        ;;
    domain)
        [ -z "$DOMAIN" ] && error "DOMAIN 未配置（domain 模式必填）"
        [ -z "$ACME_EMAIL" ] && error "ACME_EMAIL 未配置（domain 模式必填）"
        info "访问模式: 域名（自动 HTTPS）"
        info "域名: $DOMAIN"
        info "邮箱: $ACME_EMAIL"
        ;;
    *)
        error "CADDY_MODE 无效，请设为 ip 或 domain"
        ;;
esac

# ---- 2. 创建数据目录 ----
info "创建数据目录..."
sudo mkdir -p /data/project/blog/{uploads,caddy/data,caddy/config}

# ---- 3. 启动所有服务 ----
if [ "$CADDY_MODE" = "domain" ]; then
    info "启动服务（Caddy 将自动通过 HTTP-01 申请证书）..."
else
    warn "当前为 IP 模式，仅开放 HTTP :80，443 端口暂无证书"
    info "启动服务..."
fi
docker compose up -d

# ---- 4. 运行数据库迁移 ----
info "执行数据库迁移..."
docker compose --profile tools run --rm migrate

info "============================================"
info "部署完成！"
info "访问地址: $SITE_URL"
if [ "$CADDY_MODE" = "domain" ]; then
    info "证书由 Caddy 自动签发与续签，无需额外操作"
else
    info "域名就绪后：改 CADDY_MODE=domain，填写 DOMAIN / ACME_EMAIL，"
    info "更新 SITE_URL 为 https://你的域名，然后 docker compose up -d"
fi
info "============================================"
