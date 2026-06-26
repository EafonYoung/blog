#!/bin/bash
# ============================================
# 首次部署初始化脚本
# ============================================
# 功能：
# 1. 检查 .env 文件
# 2. 创建必要的数据目录
# 3. 先启动 Nginx（仅 HTTP）用于 Certbot 验证
# 4. 申请 Let's Encrypt 证书
# 5. 启动完整服务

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

[ -z "$DOMAIN" ] && error "DOMAIN 未配置"
[ -z "$CERTBOT_EMAIL" ] && error "CERTBOT_EMAIL 未配置"
[ -z "$POSTGRES_PASSWORD" ] || [ "$POSTGRES_PASSWORD" = "your_strong_password_here" ] && error "请设置有效的 POSTGRES_PASSWORD"

info "域名: $DOMAIN"
info "邮箱: $CERTBOT_EMAIL"

# ---- 2. 创建数据目录 ----
info "创建数据目录..."
sudo mkdir -p /data/project/blog/{postgres,uploads,certbot/conf,certbot/www}

# ---- 3. 临时启动 Nginx（仅 HTTP，用于证书验证）----
info "启动临时 Nginx 用于证书验证..."
docker compose up -d nginx

# 等待 Nginx 就绪
sleep 3

# ---- 4. 申请证书 ----
info "申请 Let's Encrypt 证书..."
docker compose run --rm certbot certonly \
    --webroot \
    --webroot-path=/var/www/certbot \
    --email "$CERTBOT_EMAIL" \
    --agree-tos \
    --no-eff-email \
    -d "$DOMAIN"

# ---- 5. 重启所有服务 ----
info "证书申请完成，启动完整服务..."
docker compose up -d

# ---- 6. 运行数据库迁移 ----
info "执行数据库迁移..."
docker compose exec app npx prisma migrate deploy

info "============================================"
info "部署完成！"
info "访问地址: https://$DOMAIN"
info "============================================"
