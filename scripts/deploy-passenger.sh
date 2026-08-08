#!/usr/bin/env bash

set -Eeuo pipefail

home_path=${1:?"Racine du compte manquante."}
app_root=${2:?"Racine applicative manquante."}
public_root=${3:?"Racine publique manquante."}
release_id=${4:?"Identifiant de release manquant."}
archive_path=${5:?"Archive de release manquante."}
checksum_path=${6:?"Somme de contrôle manquante."}
node_bin_dir=${7:?"Répertoire Node.js manquant."}
site_origin=${8:?"Origine HTTPS manquante."}
project_path=${9:?"Chemin de projet manquant."}
home_prefix=${DEPLOY_HOME_PREFIX:-/home}
health_retries=${DEPLOY_HEALTH_RETRIES:-6}
health_delay_seconds=${DEPLOY_HEALTH_DELAY_SECONDS:-5}

incoming_directory=""
release_directory=""
public_backup_directory=""
previous_target=""
activated=false
healthy=false
archive_owned=false
public_sync_started=false

fail() {
  echo "$1" >&2
  exit 1
}

restart_passenger() {
  mkdir -p "$app_root/tmp"
  touch "$app_root/tmp/restart.txt"
}

switch_current() {
  local target=$1
  local temporary_link="$app_root/.current.$$.tmp"
  ln -s "$target" "$temporary_link"
  mv -Tf "$temporary_link" "$app_root/current"
}

rollback() {
  if [[ "$activated" != true || "$healthy" == true || -z "$previous_target" ]]; then
    return
  fi

  echo "Contrôle en échec : restauration de la release précédente." >&2
  if [[ "$public_sync_started" == true && -d "$public_backup_directory" ]]; then
    rsync --archive --delete \
      --exclude='.htaccess' \
      --exclude='.well-known/' \
      "$public_backup_directory/" "$public_root/"
  fi
  switch_current "$previous_target"
  restart_passenger

  local verify_script="$app_root/current/scripts/verify-production.sh"
  if [[ -x "$verify_script" ]]; then
    "$verify_script" "$site_origin" "$project_path" || \
      echo "La restauration est active, mais son contrôle de santé a échoué." >&2
  fi
}

cleanup() {
  rollback
  if [[ -n "$incoming_directory" && -d "$incoming_directory" ]]; then
    rm -rf -- "$incoming_directory"
  fi
  if [[ -n "$public_backup_directory" && -d "$public_backup_directory" ]]; then
    rm -rf -- "$public_backup_directory"
  fi
  if [[ "$archive_owned" == true ]]; then
    rm -f -- "$archive_path" "$checksum_path"
  fi
}

trap cleanup EXIT
trap 'exit 1' HUP INT TERM

[[ "$home_prefix" == /* && "$home_prefix" != "/" && "$home_prefix" != *".."* ]] || \
  fail "Préfixe des comptes invalide."
[[ "$home_path" == "$home_prefix/"* && "${home_path#"$home_prefix/"}" != */* ]] || \
  fail "Racine du compte SSH invalide."
[[ "$app_root" == "$home_path/"* ]] || fail "La racine applicative sort du compte isolé."
[[ "$public_root" == "$home_path/"* ]] || fail "La racine publique sort du compte isolé."
[[ "$app_root" != "$home_path" && "$app_root" != "$home_path/" ]] || \
  fail "La racine applicative est trop large."
[[ "$public_root" != "$home_path" && "$public_root" != "$home_path/" ]] || \
  fail "La racine publique est trop large."
[[ "$app_root" != "$public_root" && "$app_root" != "$public_root/"* ]] || \
  fail "Les sources applicatives ne doivent pas être placées dans la racine publique."
[[ "$public_root" != "$app_root/"* ]] || \
  fail "La racine publique ne doit pas être placée dans les sources applicatives."
[[ "$app_root" != *".."* && "$public_root" != *".."* ]] || fail "Chemin ambigu refusé."
[[ "$release_id" =~ ^v[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?-[0-9a-f]{12}$ ]] || \
  fail "Identifiant de release invalide."
[[ "$archive_path" == "$app_root/incoming/"* ]] || fail "Archive hors du répertoire entrant."
[[ "$checksum_path" == "$archive_path.sha256" ]] || fail "Somme de contrôle inattendue."
archive_owned=true
[[ -x "$node_bin_dir/node" && -x "$node_bin_dir/npm" ]] || fail "Runtime Node.js 22 introuvable."
command -v rsync >/dev/null 2>&1 || fail "rsync est requis pour synchroniser le client public."
[[ "$health_retries" =~ ^[1-9][0-9]*$ && "$health_delay_seconds" =~ ^[0-9]+$ ]] || \
  fail "Configuration des contrôles de santé invalide."

node_version=$($node_bin_dir/node --version)
if [[ ! "$node_version" =~ ^v22\.([0-9]+)\.([0-9]+)$ ]] || (( BASH_REMATCH[1] < 18 )); then
  fail "Node.js 22.18 ou supérieur est requis sur le serveur."
fi

mkdir -p \
  "$app_root/incoming" \
  "$app_root/releases" \
  "$app_root/shared/cache" \
  "$app_root/shared/logs" \
  "$app_root/tmp"
chmod 750 "$app_root" "$app_root/incoming" "$app_root/releases" "$app_root/shared"
chmod 700 "$app_root/shared/cache" "$app_root/shared/logs"

(
  cd "$(dirname "$archive_path")"
  sha256sum --check "$(basename "$checksum_path")"
)

while IFS= read -r entry; do
  [[ "$entry" != /* && "$entry" != *"../"* && "$entry" != ".." ]] || \
    fail "L’archive contient un chemin interdit."
done < <(tar --warning=no-timestamp -tzf "$archive_path")

release_directory="$app_root/releases/$release_id"
[[ ! -e "$release_directory" ]] || fail "Cette release existe déjà sur le serveur."
incoming_directory="$app_root/incoming/.extract-$release_id-$$"
mkdir -m 750 "$incoming_directory"
tar --warning=no-timestamp -xzf "$archive_path" -C "$incoming_directory"

for required_path in \
  dist/index.html \
  server-dist/index.js \
  package.json \
  package-lock.json \
  scripts/verify-production.sh
do
  [[ -f "$incoming_directory/$required_path" ]] || fail "Fichier de release absent : $required_path"
done
chmod 750 "$incoming_directory/scripts/verify-production.sh"

(
  cd "$incoming_directory"
  PATH="$node_bin_dir:$PATH" "$node_bin_dir/npm" ci --omit=dev --no-audit --no-fund
  PATH="$node_bin_dir:$PATH" "$node_bin_dir/npm" ls --omit=dev --depth=0 >/dev/null
)

mv "$incoming_directory" "$release_directory"
incoming_directory=""

[[ -L "$app_root/current" ]] || fail \
  "Aucune release précédente : exécutez la répétition documentée avant la bascule."
previous_target=$(readlink "$app_root/current")
[[ "$previous_target" == releases/* && -d "$app_root/$previous_target" ]] || \
  fail "Le lien current ne désigne pas une release restaurable."

public_backup_directory="$app_root/incoming/.public-backup-$release_id-$$"
mkdir -m 750 "$public_backup_directory"
rsync --archive \
  --exclude='.htaccess' \
  --exclude='.well-known/' \
  "$public_root/" "$public_backup_directory/"

switch_current "releases/$release_id"
activated=true
restart_passenger

public_sync_started=true
rsync --archive --delete \
  --exclude='.htaccess' \
  --exclude='.well-known/' \
  "$release_directory/dist/" "$public_root/"
cmp "$release_directory/dist/index.html" "$public_root/index.html" >/dev/null || \
  fail "Le document root ne sert pas le client de la release active."

verify_script="$release_directory/scripts/verify-production.sh"
for (( attempt = 1; attempt <= health_retries; attempt += 1 )); do
  if "$verify_script" "$site_origin" "$project_path"; then
    healthy=true
    break
  fi
  if (( attempt < health_retries )); then sleep "$health_delay_seconds"; fi
done

[[ "$healthy" == true ]] || fail "La nouvelle release n’a pas passé les contrôles de santé."
echo "Release $release_id activée et validée."
