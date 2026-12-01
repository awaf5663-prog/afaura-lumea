#!/usr/bin/env bash
#
# Ajoute à la base de la boutique les colonnes arrivées après sa mise en
# service.
#
# `create table if not exists` ne touche pas une table déjà créée : une
# colonne ajoutée à schema.sql n'arriverait jamais dans la base. Et SQLite
# n'a pas de « add column if not exists » — on demande donc à la base les
# colonnes qu'elle a, et on n'ajoute que ce qui manque.
#
# Ce script se rejoue sans risque, et il doit tourner AVANT de publier un
# Worker qui lit ou écrit une colonne nouvelle : dans l'autre ordre, la
# boutique perdrait l'enregistrement de ses réglages le temps que la
# colonne arrive.
#
# Usage : cloudflare/colonnes-manquantes.sh [--local]
set -euo pipefail

PORTEE="${1:---remote}"
WRANGLER=(npx --yes wrangler@latest d1 execute afaura-lumea "$PORTEE")

# table | colonne | définition
AJOUTS=(
  "settings|faq|text not null default '[]' check (json_valid(faq))"
)

for ligne in "${AJOUTS[@]}"; do
  IFS='|' read -r table colonne definition <<<"$ligne"
  existantes=$("${WRANGLER[@]}" --json --command "select name from pragma_table_info('${table}')")
  if echo "$existantes" | grep -q "\"${colonne}\""; then
    echo "${table}.${colonne} : déjà là, rien à faire."
  else
    echo "${table}.${colonne} : absente, on l'ajoute."
    "${WRANGLER[@]}" --command "alter table ${table} add column ${colonne} ${definition}"
  fi
done
