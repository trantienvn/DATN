#!/bin/sh
set -eu
proxy=$(docker ps -q --filter label=com.docker.compose.project=icourses-prod --filter label=com.docker.compose.service=proxy)
if [ -n "$proxy" ]; then
  docker exec "$proxy" nginx -t
  docker exec "$proxy" nginx -s reload
fi
