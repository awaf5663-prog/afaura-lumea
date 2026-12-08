import type { PricingConfig, Quote } from '@/src/types';
import { computeQuoteFromInput, convertToFcfa } from '@/src/lib/pricing/quote';

/**
 * ─────────────────────────────────────────────────────────────
 *  DEVIS ET FACTURES
 * ─────────────────────────────────────────────────────────────
 *  De quoi établir un document chiffré à partir de liens et de prix
 *  relevés à la main, puis l'imprimer ou l'enregistrer en PDF.
 *
 *  AUCUN MONTANT N'EST INVENTÉ ICI. La conversion passe par le taux
 *  enregistré dans la Tarification, les frais de traitement par la
 *  grille en vigueur, la livraison par l'option choisie. Une devise sans
 *  taux enregistré ne donne pas un chiffre approché : elle laisse la
 *  ligne « à confirmer », et le total le dit.
 */

export type TypeDocument = 'devis' | 'facture';

export interface LigneDocument {
  id: string;
  /** Le lien SHEIN, ALIBABA ou TEMU. Facultatif. */
  lien: string;
  designation: string;
  quantite: number;
  /**
   * LE PRIX HABITUEL, PAS LE PRIX PROMOTIONNEL.
   *
   * La boutique relève le prix barré ou noir, jamais celui en orange :
   * une promotion SHEIN peut avoir disparu au moment de l'achat, et un
   * devis établi dessus ne tiendrait pas.
   */
  prixUnitaire: number | null;
  devise: string;
}

export interface Document {
  type: TypeDocument;
  numero: string;
  date: string;
  clientNom: string;
  clientTelephone: string;
  lignes: LigneDocument[];
  deliveryOptionId: string;
  note: string;
}

/**
 * Le numéro du document.
 *
 * Daté et horodaté plutôt que suivi par un compteur : un compteur vit
 * dans la base et se réserve au moment d'enregistrer. Tant que les
 * documents ne sont pas enregistrés, deux devis ouverts en même temps
 * porteraient le même numéro. La minute les sépare, et l'ordre
 * chronologique se lit directement dans le numéro.
 */
export function numeroDocument(type: TypeDocument, maintenant = new Date()): string {
  const d = maintenant;
  const p = (n: number) => String(n).padStart(2, '0');
  return [
    type === 'devis' ? 'DEV' : 'FAC',
    `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`,
    `${p(d.getHours())}${p(d.getMinutes())}`,
  ].join('-');
}

export interface LigneChiffree extends LigneDocument {
  /** Le prix unitaire en FCFA. null = devise sans taux enregistré. */
  prixFcfa: number | null;
  /** Prix unitaire × quantité, en FCFA. null si le prix l'est. */
  totalFcfa: number | null;
}

export interface Chiffrage {
  lignes: LigneChiffree[];
  /** Somme des lignes connues. */
  sousTotal: number;
  /** Devises rencontrées sans taux enregistré : le total reste partiel. */
  devisesSansTaux: string[];
  /** Nombre d'articles, quantités comprises. */
  nombreArticles: number;
  quote: Quote;
  /** Vrai dès qu'un montant manque : le document doit le dire. */
  partiel: boolean;
}

/**
 * Chiffre un document.
 *
 * Même chaîne de calcul que les demandes SHEIN : les frais de
 * traitement et la livraison viennent de `computeQuoteFromInput`, donc
 * un devis établi ici et une demande reçue par le site donnent le même
 * montant pour le même panier. Deux calculs séparés auraient fini par
 * diverger, et la boutique aurait annoncé deux prix.
 */
export function chiffrer(doc: Document, config: PricingConfig): Chiffrage {
  const sansTaux = new Set<string>();
  let sousTotal = 0;
  let nombreArticles = 0;

  const lignes: LigneChiffree[] = doc.lignes.map((l) => {
    const quantite = Math.max(1, Math.round(l.quantite || 1));
    nombreArticles += quantite;

    if (l.prixUnitaire === null || !Number.isFinite(l.prixUnitaire)) {
      return { ...l, prixFcfa: null, totalFcfa: null };
    }
    const prixFcfa = convertToFcfa(l.prixUnitaire, l.devise, config);
    if (prixFcfa === null) {
      sansTaux.add(l.devise);
      return { ...l, prixFcfa: null, totalFcfa: null };
    }
    const totalFcfa = prixFcfa * quantite;
    sousTotal += totalFcfa;
    return { ...l, prixFcfa, totalFcfa };
  });

  const manqueUnPrix = lignes.some((l) => l.totalFcfa === null);

  const quote = computeQuoteFromInput(
    {
      itemCount: nombreArticles,
      /* Un sous-total incomplet ne doit pas servir de base à une
         stratégie « pourcentage de la valeur » : on ne déclare la
         valeur que si toutes les lignes sont connues. */
      declaredValue: manqueUnPrix ? null : sousTotal,
      deliveryOptionId: doc.deliveryOptionId,
    },
    config,
  );

  return {
    lignes,
    sousTotal,
    devisesSansTaux: [...sansTaux],
    nombreArticles,
    quote,
    partiel: manqueUnPrix || quote.serviceFee === null || quote.deliveryFee === null,
  };
}

/** Le total à payer, ou null tant qu'un morceau manque. */
export function totalDocument(c: Chiffrage): number | null {
  if (c.partiel) return null;
  return c.sousTotal + (c.quote.serviceFee ?? 0) + (c.quote.deliveryFee ?? 0) - (c.quote.discount ?? 0);
}
