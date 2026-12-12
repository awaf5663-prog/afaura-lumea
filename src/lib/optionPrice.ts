import { CATEGORIES } from '@/src/data/seed';
import type { Product } from '@/src/types';

/**
 * Prix unitaire d'un article une fois ses options choisies.
 *
 * Un article peut se vendre en plusieurs conditionnements — un lot de 4 et un
 * lot de 12 n'ont pas le même prix. L'option choisie porte alors son montant,
 * et `price` sert de valeur par défaut.
 *
 * Ce calcul est un CONFORT D'AFFICHAGE. Le montant qui fait foi est celui que
 * la base recalcule au moment de la commande, à partir des mêmes colonnes
 * (voir create_order). Le navigateur n'envoie jamais de prix.
 *
 * Si plusieurs groupes portaient un prix, le résultat dépendrait de l'ordre
 * des clés : on parcourt donc les groupes triés et on retient le premier qui
 * correspond, exactement comme le fait le serveur.
 */
export function isWholesaleScarfCategory(category: string): boolean {
  return (
    category.includes('modal') ||
    category.includes('jersey') ||
    category.includes('voile') ||
    category.includes('soie') ||
    category.includes('dentelle') ||
    category.includes('organza')
  );
}

/**
 * Calcule le prix unitaire effectif d'un lot grossiste si l'option
 * `Conditionnement` correspond à un lot (10 ou douzaine) et que la
 * quantité commandée atteint bien le seuil du lot.
 */
export function prixUnitaireGrossiste(
  product: Pick<Product, 'price' | 'category' | 'priceDizaine' | 'wholesaleLot'>,
  options: Record<string, string>,
  quantity = 1,
): number | null {
  const cond = options?.['Conditionnement'];
  if (!cond) return null;

  const isScarf = isWholesaleScarfCategory(product.category);

  if (cond === 'Lot de 10 pièces (Grossiste)') {
    const hasExplicit = Boolean(product.priceDizaine && product.priceDizaine > 0);
    if (!hasExplicit && !isScarf) return null;
    if (quantity < 10) return null;
    const lotPrice = hasExplicit
      ? (product.priceDizaine as number)
      : Math.round((product.price * 10 * 0.9) / 500) * 500;
    return Math.round(lotPrice / 10);
  }

  const match = /^Lot de (\d+) pièces \(Douzaine\)$/.exec(cond);
  if (match) {
    const douzaineQty = product.wholesaleLot?.quantity && product.wholesaleLot.quantity > 0
      ? product.wholesaleLot.quantity
      : 12;
    const requestedLotQty = Number(match[1]);
    if (requestedLotQty !== douzaineQty) return null;
    const hasExplicit = Boolean(product.wholesaleLot && product.wholesaleLot.price > 0);
    if (!hasExplicit && !isScarf) return null;
    if (quantity < douzaineQty) return null;
    const lotPrice = hasExplicit
      ? (product.wholesaleLot!.price as number)
      : Math.round((product.price * douzaineQty * 0.85) / 500) * 500;
    return Math.round(lotPrice / douzaineQty);
  }

  return null;
}

export function prixUnitaire(
  product: Product,
  options: Record<string, string>,
  quantity = 1,
): number {
  const gros = prixUnitaireGrossiste(product, options, quantity);
  if (gros !== null) return gros;

  const grilles = product.optionPrices;
  if (!grilles) return product.price;
  for (const groupe of Object.keys(grilles).sort()) {
    const choix = options[groupe];
    const prix = choix === undefined ? undefined : grilles[groupe]?.[choix];
    if (typeof prix === 'number' && Number.isFinite(prix) && prix >= 0) return prix;
  }
  return product.price;
}

/** Le plus bas des prix possibles : ce qu'on annonce sur la vignette. */
export function prixLePlusBas(product: Product): number {
  const tous = Object.values(product.optionPrices ?? {}).flatMap((g) => Object.values(g));
  const valides = tous.filter((p) => typeof p === 'number' && Number.isFinite(p) && p >= 0);
  return valides.length ? Math.min(product.price, ...valides) : product.price;
}

/** L'article se vend-il à plusieurs prix selon l'option ? */
export function plusieursPrix(product: Product): boolean {
  const tous = Object.values(product.optionPrices ?? {}).flatMap((g) => Object.values(g));
  return new Set([...tous, product.price]).size > 1;
}

/** Comment cadrer les photos de cet article : voir Category.photo. */
export function cadragePhoto(product: Pick<Product, 'category'>): 'portrait' | 'carre' {
  return CATEGORIES.find((c) => c.id === product.category)?.photo ?? 'portrait';
}
