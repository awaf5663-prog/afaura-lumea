export type PlateformeId = 'shein' | 'alibaba' | 'temu' | '1688';

export type TransitOptionId = 'express_avion' | 'fret_maritime';

export interface PlateformeMode {
  id: TransitOptionId;
  rubricId: string;
  label: string;
  badge: string;
  icon: 'plane' | 'ship';
  delaiDefaut: string;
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
  /** Modes d'acheminement sélectionnables (ex. Fret Avion vs Fret Maritime sur Alibaba / 1688). */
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
      'La quantité et le prix affiché dans l’application',
    ],
  },
  {
    id: 'alibaba',
    serviceKey: 'ALIBABA',
    nom: 'Alibaba',
    sousTitre: 'Lots & gros',
    couleursTexte: 'text-[#E85B00]',
    appUrl: 'https://www.alibaba.com',
    appButtonLabel: 'Ouvrir l’application Alibaba',
    logo: `${BASE}assets/aistudio/1132373900038676064_b6cc997e.jpg`,
    recadre: 'scale-[1.26]',
    resume:
      'Commandes en gros, lots pour revendeuses ou pièces uniques chez les fournisseurs Alibaba — sans chercher de transitaire.',
    delaiDefaut: '15 à 20 jours (avion) · 2 à 3 mois max (bateau)',
    modes: [
      {
        id: 'express_avion',
        rubricId: 'alibaba-avion',
        label: 'Fret Express Avion',
        badge: 'Rapide · 15 à 20 jours',
        icon: 'plane',
        delaiDefaut: '15 à 20 jours ouvrés',
        idealPour: 'Commandes urgentes, échantillons et lots légers à moyens.',
        details: [
          'Acheminement aérien rapide jusqu’au Sénégal (15 à 20 jours ouvrés).',
          'Négociation fournisseur, vérification et dédouanement gérés à 100 % par AFAURA.',
          'Montant complet (articles + fret au poids) confirmé en FCFA avant tout paiement.',
        ],
      },
      {
        id: 'fret_maritime',
        rubricId: 'alibaba-maritime',
        label: 'Fret Maritime (Bateau)',
        badge: 'Économique · 2 à 3 mois max',
        icon: 'ship',
        delaiDefaut: '2 à 3 mois maximum',
        idealPour: 'Gros cartons, stocks de boutique et volumes importants.',
        details: [
          'Solution la plus économique pour les gros volumes et cartons lourds.',
          'Aucun transitaire à chercher : prise en charge du fournisseur jusqu’au retrait/livraison.',
          'Tarif et frais confirmés sur WhatsApp selon le volume (CBM) ou le poids avant paiement.',
        ],
      },
    ],
    etapes: [
      {
        titre: 'Repérez vos lots sur Alibaba',
        texte: 'Ouvrez Alibaba, choisissez vos produits et notez la quantité minimale ou les variantes souhaitées.',
      },
      {
        titre: 'Choisissez Avion ou Bateau',
        texte: 'Sélectionnez le Fret Express Avion (rapide) ou le Fret Maritime (économique pour gros cartons).',
      },
      {
        titre: 'Envoyez votre demande sans transitaire',
        texte: 'Transmettez vos liens ou captures : Espace AFAURA s’occupe du fournisseur et du transit.',
      },
      {
        titre: 'Validation du devis en FCFA',
        texte: 'Nous chiffrons l’achat, le fret et la livraison en FCFA sur WhatsApp avant toute validation.',
      },
    ],
    infosRequises: [
      'Le lien du produit Alibaba (ou capture d’écran avec nom du fournisseur / référence)',
      'Le mode souhaité : Fret Express Avion ou Fret Maritime (Bateau)',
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
      'Accessoires tendance, rangements, gadgets du quotidien et déco TEMU regroupés et expédiés au Sénégal en toute simplicité.',
    delaiDefaut: 'Confirmé sur WhatsApp',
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
        texte: 'Nous confirmons les frais, le tarif au kilo et le délai sur WhatsApp avant tout paiement.',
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
      'Achats directs usine en Chine sur 1688.com aux meilleurs prix grossiste : nous gérons la langue, le paiement fournisseur et le fret.',
    delaiDefaut: '15 à 20 jours (avion) · 2 à 3 mois max (bateau)',
    modes: [
      {
        id: 'express_avion',
        rubricId: '1688-avion',
        label: 'Fret Express Avion',
        badge: 'Rapide · 15 à 20 jours',
        icon: 'plane',
        delaiDefaut: '15 à 20 jours ouvrés',
        idealPour: 'Réassorts rapides de boutique et lots légers.',
        details: [
          'Achat direct chez le fournisseur chinois en RMB/Yuans convertis pour vous en FCFA.',
          'Expédition aérienne rapide en 15 à 20 jours ouvrés avec suivi complet.',
          'Aucune barrière de langue ni besoin de carte chinoise Alipay : AFAURA gère tout.',
        ],
      },
      {
        id: 'fret_maritime',
        rubricId: '1688-maritime',
        label: 'Fret Maritime (Bateau)',
        badge: 'Économique · 2 à 3 mois max',
        icon: 'ship',
        delaiDefaut: '2 à 3 mois maximum',
        idealPour: 'Grosses quantités usine, cartons lourds et lancement de stock.',
        details: [
          'Idéal pour réduire au maximum le coût d’acheminement sur les gros lots.',
          'Regroupement en entrepôt Chine, dédouanement et livraison au Sénégal pris en charge.',
          'Devis complet validé ensemble sur WhatsApp avant tout règlement.',
        ],
      },
    ],
    etapes: [
      {
        titre: 'Repérez vos produits sur 1688.com',
        texte: 'Ouvrez 1688.com ou envoyez-nous les captures / liens des articles repérés chez le fournisseur.',
      },
      {
        titre: 'Choisissez Avion ou Bateau',
        texte: 'Sélectionnez le fret aérien pour aller vite ou le fret maritime pour les gros volumes.',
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
      'Le choix entre Fret Express Avion ou Fret Maritime (Bateau)',
      'Les quantités, coloris et tailles souhaités pour le lot',
    ],
  },
] as const;

export function getPlateforme(id: string | null | undefined): PlateformeInfo {
  return PLATEFORMES.find((p) => p.id === id) ?? PLATEFORMES[0];
}
