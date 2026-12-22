#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
dir=${BACKUP_DIR:-backups}
mkdir -p -- "$dir"
file="$dir/icourses-$(date -u +%Y%m%dT%H%M%SZ).dump"
tmp=$(mktemp "$dir/.dump.XXXXXXXX")
trap 'rm -f -- "$tmp"' EXIT
docker compose --env-file .env.prod -f docker-compose.prod.yml exec -T db \
  pg_dump -U icourses -d icourses -Fc --no-owner --no-acl > "$tmp"
test -s "$tmp"
mv -- "$tmp" "$file"
shopt -s nullglob
archives=("$dir"/icourses-????????T??????Z.dump)
for ((index=0; index<${#archives[@]}-7; index++)); do
  rm -- "${archives[index]}"
done
printf '%s\n' "$file"
