#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
domain=${1:?Usage: bash scripts/deploy.sh exam.example.org admin@example.org}
email=${2:?Missing ACME contact email}
[[ $domain =~ ^[a-z0-9][a-z0-9.-]+\.[a-z]{2,}$ ]] || { echo 'Invalid DNS name' >&2; exit 2; }
dc=(docker compose --env-file .env.prod -f docker-compose.prod.yml)
"${dc[@]}" config --format json | python3 -c '
import json, sys
services = json.load(sys.stdin)["services"]
host = sys.argv[1]
if services["proxy"]["environment"]["DOMAIN"] != host or services["api"]["environment"]["CORS_ORIGIN"] != "https://" + host:
    sys.exit("Set DOMAIN and CORS_ORIGIN to match the deployment hostname")
' "$domain"
"${dc[@]}" build
"${dc[@]}" up -d --wait db api web
sudo install -d -m 755 /var/www/certbot
if ! sudo test -s "/etc/letsencrypt/live/$domain/fullchain.pem"; then
  container=$("${dc[@]}" run --rm -d --no-deps --service-ports \
    -v "$PWD/infrastructure/nginx/bootstrap.conf:/etc/nginx/conf.d/default.conf:ro" \
    --entrypoint nginx proxy -g 'daemon off;')
  trap 'docker stop "$container" >/dev/null' EXIT
  sudo certbot certonly --webroot -w /var/www/certbot --non-interactive --agree-tos \
    -m "$email" --cert-name "$domain" -d "$domain"
  docker stop "$container" >/dev/null
  trap - EXIT
fi
"${dc[@]}" up -d --wait
"${dc[@]}" exec -T proxy nginx -t
sudo install -D -m 755 scripts/reload-cert.sh /etc/letsencrypt/renewal-hooks/deploy/icourses-reload
sudo systemctl enable --now certbot.timer
curl --retry 5 --retry-connrefused -fsS "https://$domain/health"
