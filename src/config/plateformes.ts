export type PlateformeId = 'shein' | 'alibaba' | 'temu' | '1688';

export type TransitOptionId = 'express_avion' | 'alibaba_express';

export interface PlateformeMode {
  id: TransitOptionId;
  rubricId: string;
  label: string;
  badge: string;
  icon: 'plane' | 'zap';
  delaiDefaut: string;
  perKiloDefaut: number;
  flatFeeDefaut: number;
  idealPour: string;
  details: string[];
}

export interface PlateformeInfo {
  id: PlateformeId;
  serviceKey: 'SHEIN' | 'ALIBABA' | 'TEMU' | '1688';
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
  /** Modes d'acheminement sélectionnables (Fret Aérien vs Alibaba Express sur Alibaba). */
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
    sousTitre: 'Tendances & maison',
    couleursTexte: 'text-[#FB7701]',
    appUrl: 'https://www.temu.com',
    appButtonLabel: 'Ouvrir l’application TEMU',
    logo: `${BASE}assets/aistudio/9781324182824597_baaf7370.jpg`,
    recadre: 'scale-[1.06]',
    resume:
      'Accessoires tendance, rangements, gadgets du quotidien et déco TEMU regroupés et expédiés au Sénégal à 9 000 FCFA / kg + 1 000 FCFA de frais.',
    delaiDefaut: 'Confirmé sur WhatsApp',
    perKiloDefaut: 9000,
    flatFeeDefaut: 1000,
    etapes: [
      {
        titre: 'Choisissez vos articles sur TEMU',
        texte: 'Ouvrez TEMU directement depuis le bouton ci-dessus et remplissez votre repérage.',
      },
      {
        titre: 'Copiez vos liens ou captures',
        texte: 'Partagez chaque lien produit ou prenez une capture claire de vos articles choisis.',
      },
      {
        titre: 'Envoyez votre sélection à AFAURA',
        texte: 'Précisez les couleurs, tailles et quantités dans notre formulaire dédié.',
      },
      {
        titre: 'Chiffrage transparent en FCFA',
        texte: 'Tarif à 9 000 F/kg + 1 000 F de frais confirmé sur WhatsApp avant tout paiement.',
      },
    ],
    infosRequises: [
      'Le lien partagé depuis TEMU (ou capture d’écran claire de l’article)',
      'La couleur, la taille ou le modèle exact',
      'La quantité et le prix affiché sur l’application',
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
] as const;

export function getPlateforme(id: string | null | undefined): PlateformeInfo {
  return PLATEFORMES.find((p) => p.id === id) ?? PLATEFORMES[0];
}
