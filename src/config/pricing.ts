import type { AlertThresholds, PricingConfig, Promotion } from '@/src/types';

/**
 * ─────────────────────────────────────────────────────────────
 *  TARIFICATION DU SERVICE SHEIN — valeurs de départ
 * ─────────────────────────────────────────────────────────────
 *  Ce fichier ne sert qu'à initialiser la boutique la première fois.
 *  Ensuite, TOUT se modifie depuis /admin → Tarification, sans toucher
 *  au code : tranches, montants, livraison, taux de change, seuils.
 *
 *  Aucun de ces montants n'est un tarif officiel : ce sont des frais de
 *  service (traitement, regroupement, organisation logistique, suivi),
 *  distincts du prix des articles facturés par SHEIN.
 */

export const DEFAULT_PRICING: PricingConfig = {
  strategy: 'item_tiers',

  /**
   * Frais de traitement par tranche de nombre d'articles. UNE SEULE grille,
   * pour les demandes SHEIN comme pour les commandes de la boutique : c'est
   * le même travail de préparation.
   */
  tiers: [
    { id: 't1', minItems: 1, maxItems: 10, fee: 1000 },
    { id: 't2', minItems: 11, maxItems: 20, fee: 2000 },
    { id: 't3', minItems: 21, maxItems: null, fee: 3000 },
  ],

  /** Stratégie alternative : pourcentage de la valeur déclarée des articles. */
  valuePercent: { percent: 12, minFee: 1000, maxFee: null },

  /** Livraison propre au service SHEIN (destination du groupage). */
  deliveryOptions: [
    {
      id: 'pickup',
      label: 'Retrait sur place (Saint-Louis)',
      hint: 'Gratuit uniquement si vous passez récupérer votre colis chez nous à Saint-Louis.',
      fee: 0,
      type: 'pickup',
    },
    {
      id: 'local',
      label: 'Livraison locale à Saint-Louis',
      hint: 'Livraison à domicile dans la ville de Saint-Louis.',
      fee: 2000,
      type: 'delivery',
    },
    {
      id: 'home',
      label: 'Livraison hors ville (Louga, Thiès, Dakar…)',
      hint: 'Tarif appliqué automatiquement selon la localité configurée.',
      fee: null,
      type: 'delivery',
    },
  ],

  /**
   * Conversion vers le FCFA.
   */
  conversionRates: {
    XOF: 1,
    EUR: 655.957,
    USD: 575,
  },

  defaultCurrency: 'EUR',

  serviceRubrics: [
    {
      id: 'shein-express',
      service: 'SHEIN',
      label: 'SHEIN Standard',
      delay: '15 jours max (2 semaines)',
      perKilo: null,
      flatFee: null,
      note: 'Frais de traitement par nombre d’articles : 1 000 F (1–10), 2 000 F (11–20), 3 000 F (21+).',
      active: true,
    },
    {
      id: 'alibaba-avion',
      service: 'ALIBABA',
      label: 'Alibaba Fret Aérien',
      delay: '15 à 20 jours ouvrés',
      perKilo: 8500,
      flatFee: 1000,
      note: '8 500 FCFA / kg + 1 000 FCFA de frais de service (quel que soit le poids).',
      active: true,
    },
    {
      id: 'alibaba-express',
      service: 'ALIBABA',
      label: 'Alibaba Express',
      delay: '7 à 12 jours ouvrés',
      perKilo: 13000,
      flatFee: 1000,
      note: '13 000 FCFA / kg + 1 000 FCFA de frais de service pour les commandes urgentes.',
      active: true,
    },
    {
      id: 'temu-avion',
      service: 'TEMU',
      label: 'TEMU · Voie aérienne',
      delay: 'Communiqué après validation de votre commande',
      perKilo: 10000,
      flatFee: 1500,
      note: '10 000 FCFA / kg + 1 500 FCFA de frais de validation.',
      active: true,
    },
    {
      id: 'temu-maritime',
      service: 'TEMU',
      label: 'TEMU · Voie maritime',
      delay: 'Communiqué après validation de votre commande',
      perKilo: 10500,
      flatFee: 1500,
      note: '10 500 FCFA / kg + 1 500 FCFA de frais de validation.',
      active: true,
    },
    {
      id: 'temu-express',
      service: 'TEMU',
      label: 'TEMU Express',
      delay: 'Communiqué après validation de votre commande',
      perKilo: 12500,
      flatFee: 1500,
      note: '12 500 FCFA / kg + 1 500 FCFA de frais de validation.',
      active: true,
    },
    {
      id: '1688-avion',
      service: '1688',
      label: '1688.com Fret Aérien',
      delay: '15 à 20 jours ouvrés',
      perKilo: 8500,
      flatFee: 1000,
      note: '8 500 FCFA / kg + 1 000 FCFA de frais de service.',
      active: true,
    },
    {
      id: 'amazon-standard',
      service: 'AMAZON',
      label: 'Amazon · Validation panier',
      delay: 'Communiqué après validation de votre commande',
      perKilo: null,
      flatFee: 1500,
      note: '1 € = 700 FCFA · Frais de validation 1 500 FCFA (import & livraison selon panier).',
      active: true,
    },
  ],

  /**
   * Rayons dispensés de frais de traitement en boutique.
   *
   * Les voiles et les glosses sont achetés par lots, pour la boutique, et
   * gardés sur place : choisir un voile ne déclenche aucune commande, donc
   * aucun travail à facturer. Les autres rayons — et TOUTES les demandes
   * SHEIN — restent soumis à la grille.
   *
   * Cette liste se modifie depuis Administration → Tarification. Elle est
   * donnée par rayon et non par famille : une famille est un regroupement
   * d'affichage, elle peut être remaniée sans qu'on y pense, et les frais
   * suivraient alors en silence.
   */
  feeExemptCategories: [
    // Voiles
    'voile_viscose',
    'voile_mj',
    'modal_imprime',
    'modal_simple',
    'satin_imprime',
    'dentelle',
    'jersey',
    'jersey_frise',
    'hijab_tape',
    'voile_rayures',
    'modal_fulani',
    'modal_nayra',
    'silk_imprime',
    'organza_degrade',
    'voile_imprime',
    // Glosses et huiles à lèvres
    'lips',
  ],
};

/** Valeurs de départ d'un nouveau groupage, modifiables à la création. */
export const DEFAULT_GROUPING = {
  destination: 'Saint-Louis',
  maxOrders: 15,
  minOrders: 10,
  logisticsCost: 17000 as number | null,
};

export const DEFAULT_ALERT_THRESHOLDS: AlertThresholds = {
  warning: 50,
  almostFull: 80,
};

/**
 * Offres livrées avec le site : AUCUNE.
 *
 * Le « Pack Afaura » et l'« Offre rentrée » ont été retirés en septembre 2026,
 * la boutique les ayant déclarés terminés. Rien ne les remplace d'office : une
 * remise qui s'appliquerait toute seule sans que la boutique l'ait voulue
 * ferait perdre de l'argent à chaque commande.
 *
 * Une nouvelle offre se crée depuis /admin → Tarification. Les dates y restent
 * vides tant que la boutique n'en fixe pas : aucune période n'est inventée
 * ici, et « vide » pour les groupages signifie « tous les groupages ».
 */
export const DEFAULT_PROMOTIONS: Promotion[] = [];
