#!/usr/bin/env bash
#
# Met la base de la boutique au niveau du code qui va être publié.
#
# Deux choses manquent après coup, et pas pour la même raison :
#
#   • les TABLES nouvelles. `create table if not exists` les crée sans
#     toucher aux anciennes : rejouer schema.sql suffit, et ne coûte rien
#     quand tout est déjà là ;
#
#   • les COLONNES ajoutées à une table qui existe déjà. Celles-là,
#     schema.sql ne les posera jamais — il ne touche pas une table
#     existante. Et SQLite n'a pas de « add column if not exists » : on
#     demande donc à la base ce qu'elle a, et on n'ajoute que ce qui
#     manque.
#
# Ce script se rejoue sans risque, et il doit tourner AVANT de publier un
# Worker qui lit ou écrit du nouveau : dans l'autre ordre, la boutique
# perdrait l'enregistrement de ses réglages le temps que la base rattrape.
#
# Usage : cloudflare/base-au-niveau.sh [--local|--remote]
set -euo pipefail

PORTEE="${1:---remote}"
WRANGLER=(npx --yes wrangler@latest d1 execute afaura-lumea "$PORTEE")

echo "── Tables ──"
"${WRANGLER[@]}" --file schema.sql > /dev/null
echo "schema.sql appliqué (les tables déjà là ne sont pas touchées)."

echo "── Colonnes ──"
# table | colonne | définition
AJOUTS=(
  "settings|faq|text not null default '[]' check (json_valid(faq))"
  "settings|whatsapp_group|text not null default '{}' check (json_valid(whatsapp_group))"
  "products|price_dizaine|integer check (price_dizaine >= 0)"
  "products|wholesale_lot|text check (wholesale_lot is null or json_valid(wholesale_lot))"
  "shein_requests|platform|text not null default 'shein'"
  "shein_requests|alibaba_transit_mode|text"
  "shein_requests|currency_amount|real"
  "shein_requests|usd_rate_applied|real"
  "shein_requests|city|text not null default ''"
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
