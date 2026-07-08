#!/bin/bash
# ============================================
# 同步到正式环境
# ============================================
#
# 服务器项目根目录：/data/project/blog/（代码 + 数据）
#
#   /data/project/blog/
#   ├── deploy/          ← docker compose、Caddy 配置
#   ├── src/ …           ← 项目源码
#   ├── uploads/         ← 笔记图片（持久化）
#   └── caddy/data|config← Caddy 证书（自动生成，勿上传）
#
# 用法：
#   ./rsync.sh              # 同步代码 + 上传图片
#   ./rsync.sh --code-only  # 仅同步代码
#   ./rsync.sh --data-only  # 仅同步 uploads 图片
#
# 首次部署前请在服务器配置 deploy/.env：
#   ssh -p 22322 ubuntu@ssh.91vst.com
#   cd /data/project/blog/deploy && cp .env.example .env && vim .env

set -euo pipefail

# ---- 服务器连接（可通过环境变量覆盖）----
REMOTE_USER="${REMOTE_USER:-ubuntu}"
REMOTE_HOST="${REMOTE_HOST:-ssh.91vst.com}"
REMOTE_PORT="${REMOTE_PORT:-22322}"
REMOTE_IDENTITY="${REMOTE_IDENTITY:-$HOME/.ssh/id_ed25519}"
REMOTE_ROOT="${REMOTE_ROOT:-/data/project/blog}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

SSH_CMD=(ssh -p "$REMOTE_PORT" -i "$REMOTE_IDENTITY" -o BatchMode=yes)
RSYNC_SSH="ssh -p ${REMOTE_PORT} -i ${REMOTE_IDENTITY} -o BatchMode=yes"

REMOTE="${REMOTE_USER}@${REMOTE_HOST}"

SYNC_CODE=true
SYNC_DATA=true

for arg in "$@"; do
    case "$arg" in
        --code-only) SYNC_DATA=false ;;
        --data-only) SYNC_CODE=false ;;
        -h|--help)
            sed -n '2,22p' "$0"
            exit 0
            ;;
        *)
            echo "未知参数: $arg（支持 --code-only / --data-only）" >&2
            exit 1
            ;;
    esac
done

RSYNC_OPTS=(-avz --delete --progress --human-readable -e "$RSYNC_SSH")

# 排除开发/构建产物；uploads 与 Caddy 运行时目录单独处理
RSYNC_EXCLUDES=(
    --exclude '.git/'
    --exclude 'node_modules/'
    --exclude '.next/'
    --exclude 'out/'
    --exclude 'coverage/'
    --exclude '.vercel/'
    --exclude '.DS_Store'
    --exclude '*.log'
    --exclude '.env'
    --exclude '.env.local'
    --exclude '.env.*.local'
    --exclude 'deploy/.env'
    --exclude 'uploads/'
    --exclude '/caddy/'   # 仅排除项目根目录的运行时证书目录，不影响 deploy/caddy/
    --exclude 'src/generated/prisma/'
)

echo "目标服务器: ${REMOTE}:${REMOTE_PORT}"
echo "项目根目录: ${REMOTE_ROOT}"
echo

# 确保远端根目录存在且当前用户可写
"${SSH_CMD[@]}" "${REMOTE}" \
    "sudo mkdir -p ${REMOTE_ROOT}/{uploads,caddy/data,caddy/config} && sudo chown -R \$(id -u):\$(id -g) ${REMOTE_ROOT}"

if $SYNC_CODE; then
    echo ">>> [1/2] 同步项目代码到 ${REMOTE_ROOT}"
    rsync "${RSYNC_OPTS[@]}" "${RSYNC_EXCLUDES[@]}" \
        "${PROJECT_ROOT}/" "${REMOTE}:${REMOTE_ROOT}/"
    echo
fi

if $SYNC_DATA; then
    echo ">>> [2/2] 同步上传图片到 ${REMOTE_ROOT}/uploads"
    if [ -d "${PROJECT_ROOT}/uploads" ] && [ "$(ls -A "${PROJECT_ROOT}/uploads" 2>/dev/null)" ]; then
        rsync "${RSYNC_OPTS[@]}" \
            "${PROJECT_ROOT}/uploads/" "${REMOTE}:${REMOTE_ROOT}/uploads/"
    else
        echo "    本地 uploads/ 为空，跳过"
    fi
    echo
fi

cat <<EOF
同步完成。

在服务器上构建并启动：
  ssh -p ${REMOTE_PORT} -i ${REMOTE_IDENTITY} ${REMOTE}
  cd ${REMOTE_ROOT}/deploy
  # 首次：cp .env.example .env && vim .env
  docker compose up -d --build
  docker compose --profile tools run --rm migrate
EOF
