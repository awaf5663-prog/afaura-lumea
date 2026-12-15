export type PlateformeId = 'shein' | 'alibaba' | 'temu' | '1688' | 'amazon';

export type TransitOptionId = 'express_avion' | 'alibaba_express' | 'fret_maritime' | 'temu_express';

export interface PlateformeMode {
  id: TransitOptionId;
  rubricId: string;
  label: string;
  badge: string;
  icon: 'plane' | 'zap' | 'ship';
  delaiDefaut: string;
  perKiloDefaut: number;
  flatFeeDefaut: number;
  idealPour: string;
  details: string[];
}

export interface PlateformeInfo {
  id: PlateformeId;
  serviceKey: 'SHEIN' | 'ALIBABA' | 'TEMU' | '1688' | 'AMAZON';
  nom: string;
  sousTitre: string;
  couleursTexte: string;
  appUrl: string;
  appButtonLabel: string;
  logo: string;
  recadre: string;
  resume: string;
  delaiDefaut: string;
  perKiloDefaut?: number;
  flatFeeDefaut?: number;
  /** Taux EUR -> FCFA spécifique si différent du taux général (ex. Amazon = 700 F). */
  eurRate?: number;
  /** Indique que les frais d'import/livraison varient avec le montant (pas de simulation fixe). */
  dynamicFeesNotice?: string;
  /** Modes d'acheminement sélectionnables (Fret Aérien / Maritime / Express). */
  modes?: PlateformeMode[];
  etapes: Array<{ titre: string; texte: string }>;
  infosRequises: string[];
}

const BASE = import.meta.env.BASE_URL;

export const PLATEFORMES: readonly PlateformeInfo[] = [
  {
    id: 'shein',
    serviceKey: 'SHEIN',
    nom: 'SHEIN',
    sousTitre: 'Mode & beauté',
    couleursTexte: 'text-[#111111]',
    appUrl: 'https://www.shein.com',
    appButtonLabel: 'Ouvrir l’application SHEIN',
    logo: `${BASE}assets/aistudio/___SHEIN_Trendy_Fashion___Affordable_Finds___Shop_Now___67234189.jpg`,
    recadre: 'scale-[1.28]',
    resume:
      'Vêtements, voiles, sacs, chaussures et beauté commandés directement depuis votre sélection SHEIN et acheminés par groupage express.',
    delaiDefaut: '15 jours max (2 semaines)',
    etapes: [
      {
        titre: 'Faites votre sélection sur SHEIN',
        texte: 'Ouvrez SHEIN via le bouton ci-dessus, repérez vos articles et vérifiez la taille et la couleur.',
      },
      {
        titre: 'Copiez les liens ou faites une capture',
        texte: 'Utilisez « Partager » pour copier le lien de chaque pièce (ou enregistrez des captures de votre panier).',
      },
      {
        titre: 'Transmettez votre panier ici',
        texte: 'Remplissez le formulaire Espace AFAURA en moins de 2 minutes. Aucun paiement n’est demandé à l’envoi.',
      },
      {
        titre: 'Confirmation en FCFA & livraison',
        texte: 'Nous vérifions la disponibilité, confirmons votre total exact en FCFA sur WhatsApp puis lançons l’expédition.',
      },
    ],
    infosRequises: [
      'Le lien SHEIN de chaque article (ou une capture claire de votre panier)',
      'La taille et le coloris exacts souhaités',
      'La quantité et le prix affiché dans l’application (converti au taux USD du jour)',
    ],
  },
  {
    id: 'alibaba',
    serviceKey: 'ALIBABA',
    nom: 'Alibaba',
    sousTitre: 'Aérien & Express',
    couleursTexte: 'text-[#E85B00]',
    appUrl: 'https://www.alibaba.com',
    appButtonLabel: 'Ouvrir l’application Alibaba',
    logo: `${BASE}assets/aistudio/1132373900038676064_b6cc997e.jpg`,
    recadre: 'scale-[1.26]',
    resume:
      'Commandes en gros, lots pour revendeuses ou pièces uniques chez les fournisseurs Alibaba — par Fret Aérien ou Alibaba Express, sans transitaire.',
    delaiDefaut: '15 à 20 jours (Aérien) · 7 à 12 jours (Express)',
    modes: [
      {
        id: 'express_avion',
        rubricId: 'alibaba-avion',
        label: 'Fret Aérien (Standard)',
        badge: '8 500 FCFA / kg · + 1 000 F frais',
        icon: 'plane',
        delaiDefaut: '15 à 20 jours ouvrés',
        perKiloDefaut: 8500,
        flatFeeDefaut: 1000,
        idealPour: 'Commandes régulières, lots boutique et réassorts économiques.',
        details: [
          'Transport aérien facturé à 8 500 FCFA par kilogramme.',
          'Frais de service fixes : 1 000 FCFA seulement, quel que soit le poids du colis.',
          'Négociation fournisseur, dédouanement et livraison locale pris en charge à 100 % par AFAURA.',
        ],
      },
      {
        id: 'alibaba_express',
        rubricId: 'alibaba-express',
        label: 'Alibaba Express',
        badge: '13 000 FCFA / kg · + 1 000 F frais',
        icon: 'zap',
        delaiDefaut: '7 à 12 jours ouvrés',
        perKiloDefaut: 13000,
        flatFeeDefaut: 1000,
        idealPour: 'Commandes urgentes et livraisons prioritaires rapides.',
        details: [
          'Acheminement prioritaire Express à 13 000 FCFA par kilogramme.',
          'Frais de service fixes : 1 000 FCFA seulement, quel que soit le poids.',
          'Aucun transitaire à chercher : nous gérons l’envoi du fournisseur jusqu’au Sénégal.',
        ],
      },
    ],
    etapes: [
      {
        titre: 'Repérez vos lots sur Alibaba',
        texte: 'Ouvrez Alibaba, choisissez vos produits et notez la quantité ou les variantes souhaitées.',
      },
      {
        titre: 'Choisissez Aérien ou Express',
        texte: 'Sélectionnez le Fret Aérien (8 500 F/kg) ou Alibaba Express (13 000 F/kg) selon votre urgence.',
      },
      {
        titre: 'Envoyez votre demande sans transitaire',
        texte: 'Transmettez vos liens ou captures : Espace AFAURA s’occupe du fournisseur et du transit.',
      },
      {
        titre: 'Validation du devis en FCFA',
        texte: 'Nous confirmons l’achat, les 1 000 F de frais et le transport sur WhatsApp avant tout paiement.',
      },
    ],
    infosRequises: [
      'Le lien du produit Alibaba (ou capture d’écran avec référence / fournisseur)',
      'Le mode souhaité : Fret Aérien (8 500 F/kg) ou Alibaba Express (13 000 F/kg)',
      'La quantité exacte, les variantes/couleurs et le prix affiché en USD ($)',
    ],
  },
  {
    id: 'temu',
    serviceKey: 'TEMU',
    nom: 'TEMU',
    sousTitre: 'Aérien · Maritime · Express',
    couleursTexte: 'text-[#FB7701]',
    appUrl: 'https://www.temu.com',
    appButtonLabel: 'Ouvrir l’application TEMU',
    logo: `${BASE}assets/aistudio/9781324182824597_baaf7370.jpg`,
    recadre: 'scale-[1.06]',
    resume:
      'Accessoires tendance, rangements, gadgets du quotidien et déco TEMU acheminés selon votre choix : Standard Voie aérienne (10 000 F/kg), Voie maritime (10 500 F/kg) ou Express (12 500 F/kg), + 1 500 FCFA de frais de validation.',
    delaiDefaut: 'La date d’arrivée de votre colis sera communiquée après validation de votre commande.',
    flatFeeDefaut: 1500,
    modes: [
      {
        id: 'express_avion',
        rubricId: 'temu-avion',
        label: 'Standard — Voie aérienne',
        badge: '10 000 FCFA / kg · + 1 500 F validation',
        icon: 'plane',
        delaiDefaut: 'Date communiquée après validation',
        perKiloDefaut: 10000,
        flatFeeDefaut: 1500,
        idealPour: 'Commandes classiques par avion au tarif standard.',
        details: [
          'Voie aérienne facturée à 10 000 FCFA par kilogramme.',
          'Frais de validation : 1 500 FCFA fixes par commande.',
          'La date d’arrivée de votre colis vous est communiquée après validation de votre commande.',
        ],
      },
      {
        id: 'fret_maritime',
        rubricId: 'temu-maritime',
        label: 'Standard — Voie maritime',
        badge: '10 500 FCFA / kg · + 1 500 F validation',
        icon: 'ship',
        delaiDefaut: 'Date communiquée après validation',
        perKiloDefaut: 10500,
        flatFeeDefaut: 1500,
        idealPour: 'Articles volumineux ou commandes regroupées par bateau.',
        details: [
          'Voie maritime facturée à 10 500 FCFA par kilogramme.',
          'Frais de validation : 1 500 FCFA fixes par commande.',
          'La date d’arrivée de votre colis vous est communiquée après validation de votre commande.',
        ],
      },
      {
        id: 'temu_express',
        rubricId: 'temu-express',
        label: 'TEMU Express',
        badge: '12 500 FCFA / kg · + 1 500 F validation',
        icon: 'zap',
        delaiDefaut: 'Date communiquée après validation',
        perKiloDefaut: 12500,
        flatFeeDefaut: 1500,
        idealPour: 'Traitement prioritaire et expédition Express.',
        details: [
          'Option Express facturée à 12 500 FCFA par kilogramme.',
          'Frais de validation : 1 500 FCFA fixes par commande.',
          'La date d’arrivée de votre colis vous est communiquée après validation de votre commande.',
        ],
      },
    ],
    etapes: [
      {
        titre: 'Choisissez vos articles sur TEMU',
        texte: 'Ouvrez TEMU directement depuis le bouton ci-dessus et remplissez votre repérage.',
      },
      {
        titre: 'Sélectionnez le mode d’acheminement',
        texte: 'Choisissez Voie aérienne (10 000 F/kg), Voie maritime (10 500 F/kg) ou Express (12 500 F/kg).',
      },
      {
        titre: 'Envoyez votre sélection à AFAURA',
        texte: 'Partagez les liens, couleurs, tailles et quantités dans notre formulaire dédié.',
      },
      {
        titre: 'Validation & date d’arrivée',
        texte: 'Frais de validation à 1 500 F confirmés en FCFA ; la date d’arrivée vous est communiquée juste après validation.',
      },
    ],
    infosRequises: [
      'Le lien partagé depuis TEMU (ou capture d’écran claire de l’article)',
      'Le mode souhaité : Voie aérienne (10 000 F/kg), Voie maritime (10 500 F/kg) ou Express (12 500 F/kg)',
      'La couleur, la taille, la quantité et le prix affiché (+ 1 500 F de frais de validation)',
    ],
  },
  {
    id: '1688',
    serviceKey: '1688',
    nom: '1688.com',
    sousTitre: 'Fournisseurs Chine',
    couleursTexte: 'text-[#EE3D00]',
    appUrl: 'https://www.1688.com',
    appButtonLabel: 'Ouvrir 1688.com',
    logo: `${BASE}assets/aistudio/1010706341374017931_b7122fbd.jpg`,
    recadre: 'scale-[1.06]',
    resume:
      'Achats directs usine en Chine sur 1688.com aux meilleurs prix grossiste : Fret Aérien à 8 500 FCFA / kg + 1 000 FCFA de frais de service.',
    delaiDefaut: '15 à 20 jours ouvrés',
    perKiloDefaut: 8500,
    flatFeeDefaut: 1000,
    etapes: [
      {
        titre: 'Repérez vos produits sur 1688.com',
        texte: 'Ouvrez 1688.com ou envoyez-nous les captures / liens des articles repérés chez le fournisseur.',
      },
      {
        titre: 'Fret Aérien à 8 500 FCFA / kg',
        texte: 'Expédition aérienne directe avec 1 000 FCFA de frais de service fixes (pas d’option Express sur 1688).',
      },
      {
        titre: 'Nous gérons le fournisseur pour vous',
        texte: 'Pas besoin de parler chinois ni d’avoir Alipay : nous vérifions le fournisseur et les stocks.',
      },
      {
        titre: 'Devis détaillé en FCFA',
        texte: 'Vous recevez le montant total en FCFA sur WhatsApp avant de confirmer votre commande.',
      },
    ],
    infosRequises: [
      'Le lien 1688.com ou une capture d’écran du produit (photo + prix en ¥/RMB)',
      'Les quantités, coloris et tailles souhaités pour le lot',
      'Fret Aérien standard à 8 500 FCFA / kg + 1 000 FCFA de frais de service',
    ],
  },
  {
    id: 'amazon',
    serviceKey: 'AMAZON',
    nom: 'Amazon',
    sousTitre: 'Validation panier · 1 € = 700 F',
    couleursTexte: 'text-[#131921]',
    appUrl: 'https://www.amazon.fr',
    appButtonLabel: 'Ouvrir Amazon',
    logo: `${BASE}assets/logo-amazon.svg`,
    recadre: 'scale-[1.02]',
    resume:
      'Service officiel de validation pour vos paniers Amazon (électronique, soins, maison, livres, cadeaux) : taux simplifié 1 € = 700 FCFA et frais de validation fixes de 1 500 FCFA.',
    delaiDefaut: 'Le délai sera communiqué après validation de votre commande.',
    flatFeeDefaut: 1500,
    eurRate: 700,
    dynamicFeesNotice:
      'Les frais d’importation et de livraison Amazon évoluent en fonction du total de votre panier : une simulation automatique fixe n’est pas disponible pour Amazon. Envoyez-nous votre panier pour recevoir le montant exact.',
    etapes: [
      {
        titre: 'Préparez votre panier sur Amazon',
        texte: 'Ouvrez Amazon via le bouton ci-dessus et repérez vos articles (1 € = 700 FCFA pour votre estimation de base).',
      },
      {
        titre: 'Transmettez les liens ou captures',
        texte: 'Envoyez chaque article via notre formulaire avec la quantité et le prix affiché en euros.',
      },
      {
        titre: 'Calcul complet avec frais d’import & livraison',
        texte: 'Parce que les frais d’importation et de livraison augmentent selon la valeur du panier, notre équipe vous établit le devis exact.',
      },
      {
        titre: 'Validation & délai communiqué',
        texte: 'Frais de validation : 1 500 FCFA. Le délai précis vous est communiqué dès la validation de votre commande.',
      },
    ],
    infosRequises: [
      'Le lien Amazon de chaque article (ou une capture d’écran claire du panier)',
      'La quantité, le modèle exact et le prix affiché en € (taux appliqué : 1 € = 700 FCFA)',
      'Frais de validation AFAURA : 1 500 FCFA (délai communiqué après validation de votre commande)',
    ],
  },
] as const;

export function getPlateforme(id: string | null | undefined): PlateformeInfo {
  return PLATEFORMES.find((p) => p.id === id) ?? PLATEFORMES[0];
}
