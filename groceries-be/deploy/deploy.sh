#!/usr/bin/env bash
# Deploy dari laptop: dashboard dibuild lokal, API dibuild di VPS dari commit HEAD (folder groceries-be).
# Pakai dari root repo: bash groceries-be/deploy/deploy.sh   (perlu: ssh finna-vps, pnpm, /opt/grocery/app/.env di VPS)
set -euo pipefail
cd "$(dirname "$0")/../.."

pnpm -C groceries-web build
git -c core.autocrlf=false archive --format=tar HEAD:groceries-be | ssh finna-vps 'rm -rf /opt/grocery/app/src && mkdir -p /opt/grocery/app/src && tar -x -C /opt/grocery/app/src'
scp groceries-be/deploy/docker-compose.yml finna-vps:/opt/grocery/app/docker-compose.yml
tar -c -C groceries-web/dist . | ssh finna-vps 'rm -rf /opt/grocery/admin.new && mkdir -p /opt/grocery/admin.new && tar -x -C /opt/grocery/admin.new && rm -rf /opt/grocery/admin && mv /opt/grocery/admin.new /opt/grocery/admin'
ssh finna-vps 'cd /opt/grocery/app && docker compose up -d --build && docker image prune -f >/dev/null'
echo "Selesai: https://grocery.finna-hub.com"
