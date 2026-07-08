#!/bin/bash
# ============================================
# 开发环境 → 正式环境 数据迁移
# ============================================
#
# 迁移内容：
#   1. PostgreSQL 数据（笔记、书签等）
#   2. uploads/ 图片文件
#
# 用法：
#   ./migrate-data.sh
#
# 可通过环境变量覆盖默认值：
#   DEV_DATABASE_URL   开发库连接串
#   REMOTE_USER/HOST/PORT/IDENTITY  同 rsync.sh
#   REMOTE_ROOT        服务器项目根目录

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

REMOTE_USER="${REMOTE_USER:-ubuntu}"
REMOTE_HOST="${REMOTE_HOST:-ssh.91vst.com}"
REMOTE_PORT="${REMOTE_PORT:-22322}"
REMOTE_IDENTITY="${REMOTE_IDENTITY:-$HOME/.ssh/id_ed25519}"
REMOTE_ROOT="${REMOTE_ROOT:-/data/project/blog}"

# 开发库（默认读项目根目录 .env.local）
DEV_DATABASE_URL="${DEV_DATABASE_URL:-}"

if [ -z "$DEV_DATABASE_URL" ] && [ -f "$PROJECT_ROOT/.env.local" ]; then
    DEV_DATABASE_URL="$(grep '^DATABASE_URL=' "$PROJECT_ROOT/.env.local" | cut -d= -f2- | tr -d '"')"
fi

SSH_CMD=(ssh -p "$REMOTE_PORT" -i "$REMOTE_IDENTITY" -o BatchMode=yes)
SCP_CMD=(scp -P "$REMOTE_PORT" -i "$REMOTE_IDENTITY")
REMOTE="${REMOTE_USER}@${REMOTE_HOST}"

DUMP_FILE="$(mktemp /tmp/blog_data_XXXXXX.sql)"
trap 'rm -f "$DUMP_FILE"' EXIT

if [ -z "$DEV_DATABASE_URL" ]; then
    echo "错误：未设置 DEV_DATABASE_URL，且未找到 .env.local" >&2
    exit 1
fi

echo ">>> [1/4] 从开发库导出数据"
echo "    来源: ${DEV_DATABASE_URL%%@*}@***"
pg_dump "$DEV_DATABASE_URL" \
    --data-only \
    --no-owner \
    --no-privileges \
    --disable-triggers \
    -f "$DUMP_FILE"
echo "    导出完成: $(wc -l < "$DUMP_FILE") 行"

echo
echo ">>> [2/4] 上传 SQL 到服务器"
"${SCP_CMD[@]}" "$DUMP_FILE" "${REMOTE}:/tmp/blog_data.sql"

echo
echo ">>> [3/4] 导入到正式 PostgreSQL（postgres 容器）"
"${SSH_CMD[@]}" "${REMOTE}" bash -s <<'EOF'
set -euo pipefail

if ! docker ps --format '{{.Names}}' | grep -qx postgres; then
    echo "错误：未找到 postgres 容器" >&2
    exit 1
fi

echo "    清空现有业务数据..."
docker exec -i postgres psql -U blog -d blog <<'SQL'
TRUNCATE TABLE
  note_tags,
  images,
  notes,
  tags,
  folders,
  bookmarks,
  bookmark_categories,
  ai_settings
RESTART IDENTITY CASCADE;
SQL

echo "    导入数据..."
docker exec -i postgres psql -U blog -d blog -v ON_ERROR_STOP=1 < /tmp/blog_data.sql
rm -f /tmp/blog_data.sql
echo "    数据库导入完成"
EOF

echo
echo ">>> [4/4] 同步 uploads 图片"
if [ -d "$PROJECT_ROOT/uploads" ] && [ "$(ls -A "$PROJECT_ROOT/uploads" 2>/dev/null)" ]; then
    RSYNC_SSH="ssh -p ${REMOTE_PORT} -i ${REMOTE_IDENTITY} -o BatchMode=yes"
    rsync -avz --progress -e "$RSYNC_SSH" \
        "$PROJECT_ROOT/uploads/" "${REMOTE}:${REMOTE_ROOT}/uploads/"
else
    echo "    本地 uploads/ 为空，跳过"
fi

echo
echo "迁移完成！访问: https://blog.eafon.net"
