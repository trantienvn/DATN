#!/bin/sh
set -eu
node dist/config/env.js
/srv/node_modules/.bin/prisma migrate deploy --schema /srv/database/schema.prisma
exec "$@"
