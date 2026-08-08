#!/usr/bin/env bash

set -Eeuo pipefail

site_origin=${1:?"Origine HTTPS manquante."}
project_path=${2:?"Chemin de projet manquant."}
curl_command=${CURL_COMMAND:-curl}

if [[ ! "$site_origin" =~ ^https://[a-z0-9.-]+$ ]]; then
  echo "L’origine de production doit être une origine HTTPS sans chemin." >&2
  exit 1
fi
if [[ ! "$project_path" =~ ^/projets/[a-z0-9][a-z0-9-]*$ ]]; then
  echo "Le chemin de contrôle doit désigner une fiche projet canonique." >&2
  exit 1
fi

request() {
  "$curl_command" --fail --silent --show-error --location --max-time 20 "$1"
}

request "$site_origin/" >/dev/null
request "$site_origin$project_path" >/dev/null
for public_path in robots.txt sitemap.xml og.png; do
  request "$site_origin/$public_path" >/dev/null
done

health=$(request "$site_origin/api/health")
if ! grep -Eq '"status"[[:space:]]*:[[:space:]]*"ok"' <<< "$health"; then
  echo "La réponse de santé ne confirme pas l’état du serveur." >&2
  exit 1
fi

http_origin=${site_origin/https:\/\//http://}
http_status=$(
  "$curl_command" --silent --show-error --max-time 20 \
    --output /dev/null --write-out '%{http_code}' "$http_origin/"
)
http_destination=$(
  "$curl_command" --silent --show-error --max-time 20 \
    --output /dev/null --write-out '%{redirect_url}' "$http_origin/"
)
if [[ "$http_status" != "301" && "$http_status" != "308" ]] || \
  [[ "$http_destination" != "$site_origin/" ]]; then
  echo "La redirection HTTP vers l’origine HTTPS canonique est invalide." >&2
  exit 1
fi

canonical_host=${site_origin#https://}
www_destination=$(
  "$curl_command" --fail --silent --show-error --location --max-time 20 \
    --output /dev/null --write-out '%{url_effective}' "https://www.$canonical_host/"
)
if [[ "$www_destination" != "$site_origin/" ]]; then
  echo "La variante www ne rejoint pas l’origine HTTPS canonique." >&2
  exit 1
fi

echo "Santé, pages, API, fichiers publics et HTTPS validés."
