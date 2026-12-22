#!/usr/bin/env bash
set -euo pipefail
if [[ $# != 2 || ! -s $1 || ! $2 =~ ^[a-z][a-z0-9_]{0,62}$ ]]; then
  echo 'Usage: bash scripts/restore.sh backup.dump empty_database' >&2
  exit 2
fi
archive=$(realpath -- "$1")
cd "$(dirname "$0")/.."
db=(docker compose --env-file .env.prod -f docker-compose.prod.yml exec -T db)
count=$("${db[@]}" psql -XAt -U icourses -d "$2" -c "SELECT count(*) FROM pg_tables WHERE schemaname NOT IN ('pg_catalog','information_schema')")
if [[ $count != 0 ]]; then
  echo 'Refusing to overwrite a non-empty database.' >&2
  exit 1
fi
"${db[@]}" pg_restore -U icourses -d "$2" --no-owner --no-acl --single-transaction --exit-on-error < "$archive"
echo "Restored $2"
