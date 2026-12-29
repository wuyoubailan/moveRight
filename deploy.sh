#!/usr/bin/env bash
set -euo pipefail

# 纯静态前端服务器拉取并构建脚本（配合 Nginx / Caddy 直接托管 dist/ 目录）
git pull --ff-only origin main
pnpm install --frozen-lockfile
pnpm build
echo "MoveRight 静态站点构建完成，dist/ 已就绪。"
