import logo1688 from '@/src/assets/marques/1688.webp';
import logoAlibaba from '@/src/assets/marques/alibaba.webp';
import logoShein from '@/src/assets/marques/shein.webp';
import logoTemu from '@/src/assets/marques/temu.webp';
/**
 * ─────────────────────────────────────────────────────────────
 *  CONFIGURATION UNIQUE DU SITE
 * ─────────────────────────────────────────────────────────────
 *  Tout ce qui change d'une boutique à l'autre est ici.
 *  Rien de tout cela n'est codé en dur ailleurs dans le projet.
 *
 *  Les valeurs peuvent être surchargées :
 *    1. par les variables d'environnement (fichier .env.local)
 *    2. puis par l'espace admin (/admin → Réglages), qui écrit
 *       dans la couche `settings` de la base de données.
 */

const env = import.meta.env;

/**
 * Lecture d'une variable d'environnement.
 *
 * `env.X ?? defaut` a un défaut discret et coûteux : il ne retient le
 * repli que si la variable est ABSENTE. Une variable définie mais vide —
 * ce qui arrive en deux clics dans le tableau de bord d'un hébergeur, ou
 * en copiant un groupe de variables d'un autre projet — passait alors
 * comme une vraie valeur, et le lien Instagram, le TikTok ou le numéro
 * WhatsApp disparaissaient du site sans que rien ne l'explique.
 *
 * Ici, une valeur vide ou faite d'espaces vaut « non renseignée ».
 */
function reglage(valeur: unknown, defaut: string): string {
  const texte = typeof valeur === "string" ? valeur.trim() : "";
  return texte === "" ? defaut : texte;
}

/**
 * Numéro WhatsApp au format international SANS "+" ni espaces. Ex : 221771234567
 *
 * C'est LA valeur qui permet de pré-remplir automatiquement les messages
 * (récapitulatif de commande, demande SHEIN). Sans elle, le site bascule sur
 * WHATSAPP_LINK ci-dessous et propose à la cliente de copier le message.
 */
export const WHATSAPP_NUMBER: string = reglage(
  env.VITE_WHATSAPP_NUMBER,
  "221781071604",
);

/**
 * Lien court WhatsApp Business (wa.me/message/XXXX) — solution de repli.
 * Il ouvre bien la conversation, mais ne peut PAS transporter de message
 * pré-rempli : ce format ne le prévoit pas. Le site copie alors le message
 * dans le presse-papier avant d'ouvrir WhatsApp.
 */
export const WHATSAPP_LINK: string = reglage(
  env.VITE_WHATSAPP_LINK,
  "https://wa.me/message/A4C6VTCHWW4QH1",
);

/** Date/heure de clôture du prochain groupage (ISO 8601). Vide = aucun groupage annoncé. */
export const NEXT_GROUPING_DATE: string = reglage(
  env.VITE_NEXT_GROUPING_DATE,
  "",
);

/** Numéros marchands pour le paiement mobile. Vides = instructions envoyées sur WhatsApp. */
export const WAVE_NUMBER: string = reglage(
  env.VITE_WAVE_NUMBER,
  "221765614578",
);
export const ORANGE_MONEY_NUMBER: string = reglage(
  env.VITE_ORANGE_MONEY_NUMBER,
  "221781071604",
);

/** Adresse e-mail de contact (facultative). */
export const CONTACT_EMAIL: string = reglage(env.VITE_CONTACT_EMAIL, "");

/** Compte Instagram (sans @). Vide = le lien n'est pas affiché. */
export const INSTAGRAM_HANDLE: string = reglage(
  env.VITE_INSTAGRAM_HANDLE,
  "afau.ra",
);

/**
 * Compte TikTok (sans @). Vide tant que la boutique ne l'a pas communiqué :
 * le lien n'apparaît pas, plutôt que de pointer vers un compte inventé.
 */
export const TIKTOK_HANDLE: string = reglage(
  env.VITE_TIKTOK_HANDLE,
  "mrs_shiinee",
);

/**
 * Tableau Pinterest de la boutique. Adresse complète : Pinterest ne se déduit
 * pas d'un identifiant comme Instagram ou TikTok.
 */
export const PINTEREST_URL: string = reglage(
  env.VITE_PINTEREST_URL,
  "https://pin.it/1PkUIqPuv",
);

/** URL publique du site, utilisée pour les balises SEO / Open Graph. */
export const SITE_URL: string = reglage(
  env.VITE_SITE_URL,
  typeof window !== "undefined" ? window.location.origin : "",
);

/**
 * ─────────────────────────────────────────────────────────────
 *  LES BOUTIQUES QUE NOUS COMMANDONS POUR VOUS
 * ─────────────────────────────────────────────────────────────
 *  Écrites ICI, une seule fois.
 *
 *  Le couple « SHEIN & ALIBABA » était recopié à la main dans une
 *  vingtaine d'endroits. Le jour où un troisième service est arrivé, il
 *  a fallu les retrouver tous — et celui qu'on oublie annonce encore
 *  deux services là où la boutique en rend trois.
 *
 *  L'ordre est celui de l'ancienneté dans la boutique : il décide de
 *  l'affichage partout.
 */
export const SERVICES: readonly string[] = ['SHEIN', 'ALIBABA', 'TEMU', '1688'];

/**
 * Les boutiques d'origine, telles qu'on les montre.
 *
 * Deux choses distinctes, volontairement séparées : `SERVICES` donne
 * les NOMS, écrits une seule fois et repris dans toutes les phrases du
 * site ; cette liste-ci donne ce qu'il faut pour les AFFICHER — le nom
 * tel qu'il s'écrit vraiment (1688 n'est pas « 1688 » en capitales, et
 * SHEIN l'est) et, le jour où Awa les fournit, le fichier du logo.
 *
 * Tant qu'un logo manque, le nom s'affiche en toutes lettres. Ce n'est
 * pas un pis-aller : un nom posé dans la typographie de la maison vaut
 * mieux qu'un logo criard dans une autre couleur, et surtout mieux
 * qu'un carré vide.
 */
export interface Marque {
  /** Doit correspondre à une valeur de SERVICES. */
  id: string;
  /** Le nom tel qu'il s'écrit, pour l'affichage. */
  nom: string;
  /** Le fichier du logo, quand il existe. */
  logo?: string;
}

export const MARQUES: readonly Marque[] = [
  { id: 'SHEIN', nom: 'SHEIN', logo: logoShein },
  { id: 'ALIBABA', nom: 'Alibaba', logo: logoAlibaba },
  { id: 'TEMU', nom: 'Temu', logo: logoTemu },
  { id: '1688', nom: '1688', logo: logo1688 },
];

/** « SHEIN, ALIBABA & TEMU » — pour un titre ou une phrase. */
export const SERVICES_ET: string =
  SERVICES.length < 2
    ? (SERVICES[0] ?? '')
    : `${SERVICES.slice(0, -1).join(', ')} & ${SERVICES[SERVICES.length - 1]}`;

/** « SHEIN, ALIBABA ou TEMU » — quand la cliente n'en choisit qu'un. */
export const SERVICES_OU: string =
  SERVICES.length < 2
    ? (SERVICES[0] ?? '')
    : `${SERVICES.slice(0, -1).join(', ')} ou ${SERVICES[SERVICES.length - 1]}`;

/**
 * Lien d'invitation au groupe privé WhatsApp (VIP & Grossistes).
 *
 * AUCUN lien de repli. Il y en avait un, écrit en dur, et il n'était pas
 * celui de la boutique : le bouton « Rejoindre le groupe » menait donc
 * nulle part pour toutes les clientes qui le touchaient. Un lien inventé
 * est pire que pas de lien — l'un se voit, l'autre pas.
 *
 * Vide, la carte de la communauté ne s'affiche simplement pas. Le lien
 * se dépose depuis l'administration.
 */
export const WHATSAPP_GROUP_LINK: string = reglage(env.VITE_WHATSAPP_GROUP_LINK, "");
export const WHATSAPP_GROUP_TITLE: string =
  "Communauté Privée WhatsApp AFAURA";
export const WHATSAPP_GROUP_SUBTITLE: string =
  `Rejoignez notre groupe pour découvrir les arrivages en avant-première, profiter des achats groupés ${SERVICES_ET} au tarif grossiste et échanger en direct avec notre équipe.`;
export const WHATSAPP_GROUP_BADGE: string = "Groupe VIP & Grossistes";

/** Taux de conversion USD -> FCFA par défaut pour les estimations de paniers. */
export const SHEIN_USD_RATE: number = 650;

export const BRAND = {
  name: "Afaura Luméa",
  shortName: "Espace AFAURA",
  tagline: "Tes envies, notre organisation.",
  /**
   * Une phrase = tout le concept. Affichée dans le hero.
   */
  pitch:
    `Voiles d'exception, soies de Médine, jerseys frisés, abayas, soins et beauté — et service officiel de validation & groupage ${SERVICES_ET}. Commandé pour vous, sans chercher de transitaire, et livré sur Saint-Louis, Dakar, Thiès et Louga.`,
  city: "Saint-Louis, Sénégal",
  currency: "FCFA",
} as const;

/** Frais de service SHEIN. `null` = calculé au cas par cas et confirmé avant paiement. */
export const SHEIN_SERVICE_FEE: number | null = null;

/**
 * Zones de livraison.
 * `fee: null` ⇒ le montant n'est pas encore paramétré : le site affiche
 * honnêtement « frais confirmés sur WhatsApp » au lieu d'inventer un prix.
 * Modifiable dans /admin → Réglages.
 */
export interface DeliveryZone {
  id: string;
  label: string;
  hint?: string;
  fee: number | null;
  type: "delivery" | "pickup";
}

export const DELIVERY_ZONES: DeliveryZone[] = [
  {
    id: "pickup",
    label: "Point de retrait",
    hint: "Adresse et horaires communiqués sur WhatsApp après confirmation.",
    fee: 0,
    type: "pickup",
  },
  {
    // Les identifiants restent neutres : changer de ville ne modifie que le libellé,
    // et les commandes déjà enregistrées gardent une zone valide.
    id: "city",
    label: "Livraison Saint-Louis",
    hint: "Île, Sor et quartiers de la ville.",
    fee: null,
    type: "delivery",
  },
  {
    id: "around",
    label: "Environs de Saint-Louis",
    hint: "Communes voisines et périphérie.",
    fee: null,
    type: "delivery",
  },
  {
    /*
     * L'identifiant reste `regions` : les commandes déjà enregistrées le
     * portent, et les frais configurés dans l'administration sont rangés
     * sous cette clé. Seul le libellé change quand la boutique dessert de
     * nouvelles villes — on ne nomme que celles où elle livre vraiment.
     */
    id: "regions",
    label: "Louga, Thiès, Dakar",
    hint: "Expédition par transporteur. Frais selon la ville, confirmés sur WhatsApp.",
    fee: null,
    type: "delivery",
  },
];

export interface PaymentMethod {
  id: string;
  label: string;
  description: string;
  /** true = la cliente paie avant l'expédition et transmet une preuve */
  requiresProof: boolean;
}

export const PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: "wave",
    label: "Wave",
    description:
      "Transfert Wave, puis envoi de la capture de confirmation sur WhatsApp.",
    requiresProof: true,
  },
  {
    id: "orange_money",
    label: "Orange Money",
    description:
      "Transfert Orange Money, puis envoi de la capture sur WhatsApp.",
    requiresProof: true,
  },
  {
    id: "cash",
    label: "Paiement à la livraison",
    description:
      "Vous réglez en espèces au moment de la remise, à Saint-Louis et ses environs.",
    requiresProof: false,
  },
];

/** Passe d'accès à l'espace admin en mode local (voir README : sécurité réelle = Supabase Auth). */
export const ADMIN_PASSCODE: string = reglage(
  env.VITE_ADMIN_PASSCODE,
  "lumea-admin",
);

/**
 * ─────────────────────────────────────────────────────────────
 *  BOUTIQUE EN PAUSE
 * ─────────────────────────────────────────────────────────────
 *  Quand ce réglage est vrai, une visiteuse ne voit plus la boutique mais
 *  un écran qui dit qu'elle revient, avec le bouton WhatsApp. Elle peut
 *  donc toujours commander — par message, comme avant le site.
 *
 *  POURQUOI DANS LE CODE, ET NON DANS LA BASE. On met le site en pause
 *  précisément les jours où la base ne répond plus. Un réglage rangé
 *  là-bas ne serait pas lisible ces jours-là, c'est-à-dire exactement
 *  quand il sert. Celui-ci part avec la publication et ne dépend de rien.
 *
 *  L'espace d'administration, lui, reste accessible : la boutique doit
 *  pouvoir y entrer dès que la base répond de nouveau.
 */
export const BOUTIQUE_EN_PAUSE: boolean =
  reglage(env.VITE_BOUTIQUE_EN_PAUSE, "non").toLowerCase() === "oui";
