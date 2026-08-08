#!/usr/bin/env bash

set -Eeuo pipefail

repository_root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
test_root=$(mktemp -d)
trap 'rm -rf -- "$test_root"' EXIT

home_path="$test_root/home/tester"
app_root="$home_path/apps/site"
public_root="$home_path/public_html"
node_bin="$test_root/node-bin"
fixture="$test_root/fixture"
mkdir -p "$app_root/releases/v0.1.0-aaaaaaaaaaaa" "$public_root" "$node_bin" \
  "$fixture/dist" "$fixture/server-dist" "$fixture/scripts"
ln -s "releases/v0.1.0-aaaaaaaaaaaa" "$app_root/current"

mkdir -p "$public_root/.well-known"
printf 'PassengerEnabled on\n' > "$public_root/.htaccess"
printf 'challenge\n' > "$public_root/.well-known/acme-token"
printf 'ancien client\n' > "$public_root/index.html"
printf 'à supprimer\n' > "$public_root/obsolete.html"

printf '<!doctype html>\n' > "$fixture/dist/index.html"
printf 'export {};\n' > "$fixture/server-dist/index.js"
printf '{"name":"fixture","version":"1.0.0"}\n' > "$fixture/package.json"
printf '{"name":"fixture","version":"1.0.0","lockfileVersion":3,"packages":{"":{"name":"fixture","version":"1.0.0"}}}\n' > "$fixture/package-lock.json"
cp "$repository_root/scripts/verify-production.sh" "$fixture/scripts/verify-production.sh"
chmod 750 "$fixture/scripts/verify-production.sh"

cat > "$node_bin/node" <<'NODE'
#!/usr/bin/env bash
printf 'v22.18.0\n'
NODE
cat > "$node_bin/npm" <<'NPM'
#!/usr/bin/env bash
exit 0
NPM
chmod 750 "$node_bin/node" "$node_bin/npm"

create_archive() {
  local release_id=$1
  local archive="$app_root/incoming/$release_id.tgz"
  mkdir -p "$app_root/incoming"
  tar -czf "$archive" -C "$fixture" .
  (cd "$(dirname "$archive")" && sha256sum "$(basename "$archive")" > "$(basename "$archive").sha256")
  printf '%s\n' "$archive"
}

fake_curl="$test_root/curl-success"
cat > "$fake_curl" <<'CURL'
#!/usr/bin/env bash
arguments="$*"
if [[ "$arguments" == *"%{http_code}"* ]]; then printf '308'; exit 0; fi
if [[ "$arguments" == *"%{redirect_url}"* ]]; then
  url=${!#}
  printf '%s' "${url/http:\/\//https://}"
  exit 0
fi
if [[ "$arguments" == *"%{url_effective}"* ]]; then
  url=${!#}
  printf '%s' "${url/https:\/\/www./https://}"
  exit 0
fi
if [[ "${!#}" == */api/health ]]; then printf '{"status":"ok"}'; fi
CURL
chmod 750 "$fake_curl"

if DEPLOY_HOME_PREFIX="$test_root/home" CURL_COMMAND="$fake_curl" \
  bash "$repository_root/scripts/deploy-passenger.sh" \
  "$home_path" "$public_root" "$public_root" "v0.2.0-bbbbbbbbbbbb" \
  "$public_root/incoming/refused.tgz" "$public_root/incoming/refused.tgz.sha256" \
  "$node_bin" "https://example.test" "/projets/site" 2>/dev/null
then
  echo "La séparation entre sources et document root aurait dû être imposée." >&2
  exit 1
fi

archive=$(create_archive "v0.2.0-bbbbbbbbbbbb")
DEPLOY_HOME_PREFIX="$test_root/home" CURL_COMMAND="$fake_curl" \
  bash "$repository_root/scripts/deploy-passenger.sh" \
  "$home_path" "$app_root" "$public_root" "v0.2.0-bbbbbbbbbbbb" \
  "$archive" "$archive.sha256" "$node_bin" "https://example.test" "/projets/site"

[[ $(readlink "$app_root/current") == "releases/v0.2.0-bbbbbbbbbbbb" ]]
[[ -f "$app_root/tmp/restart.txt" ]]
[[ -d "$app_root/shared/cache" && -d "$app_root/shared/logs" ]]
cmp "$fixture/dist/index.html" "$public_root/index.html"
[[ ! -e "$public_root/obsolete.html" ]]
grep -Fxq 'PassengerEnabled on' "$public_root/.htaccess"
grep -Fxq 'challenge' "$public_root/.well-known/acme-token"
successful_public_index=$(cat "$public_root/index.html")

fake_failure="$test_root/curl-failure"
cat > "$fake_failure" <<'CURL'
#!/usr/bin/env bash
if [[ $(readlink "$CURRENT_LINK") == "releases/v0.3.0-cccccccccccc" ]]; then
  exit 22
fi
exec "$(dirname "$0")/curl-success" "$@"
CURL
chmod 750 "$fake_failure"

printf '<!doctype html><title>release en panne</title>\n' > "$fixture/dist/index.html"
archive=$(create_archive "v0.3.0-cccccccccccc")
if DEPLOY_HOME_PREFIX="$test_root/home" DEPLOY_HEALTH_RETRIES=1 \
  DEPLOY_HEALTH_DELAY_SECONDS=0 CURRENT_LINK="$app_root/current" \
  CURL_COMMAND="$fake_failure" \
  bash "$repository_root/scripts/deploy-passenger.sh" \
  "$home_path" "$app_root" "$public_root" "v0.3.0-cccccccccccc" \
  "$archive" "$archive.sha256" "$node_bin" "https://example.test" "/projets/site"
then
  echo "Le scénario de panne aurait dû échouer." >&2
  exit 1
fi

[[ $(readlink "$app_root/current") == "releases/v0.2.0-bbbbbbbbbbbb" ]]
[[ $(cat "$public_root/index.html") == "$successful_public_index" ]]
grep -Fxq 'PassengerEnabled on' "$public_root/.htaccess"
grep -Fxq 'challenge' "$public_root/.well-known/acme-token"
echo "Activation atomique et retour arrière Passenger validés."
