import type { FaqQuestion } from '@/src/types';

/**
 * Les questions livrées avec le site.
 *
 * Elles s'affichent tant que la boutique n'a pas enregistré sa propre
 * liste depuis l'administration. Ce ne sont pas des exemples : chaque
 * réponse décrit le fonctionnement réel d'Afaura Luméa, et aucune
 * n'invente un tarif, un délai ni un partenariat.
 *
 * Dès qu'une liste est enregistrée, celle-ci n'est plus consultée — y
 * compris si la liste enregistrée est vide, ce qui veut alors dire
 * « aucune question affichée », et non « reprendre les questions
 * d'origine ».
 */
export const FAQ_PAR_DEFAUT: FaqQuestion[] = [
  {
    id: 'faq-01',
    question: 'Les pièces de la boutique sont-elles en stock ?',
    answer: 'La plupart du temps non : vous choisissez sur le site, nous commandons la pièce pour vous, et elle arrive avec le prochain groupage. C\'est ce qui nous permet de proposer ces prix. Le délai vous est confirmé sur WhatsApp avant tout paiement — nous préférons vous le dire d\'avance plutôt que de vous faire attendre sans explication. Certains articles font exception : les glosses et huiles à lèvres sont gardés sur place, et leur fiche indique « disponible tout de suite ».',
    active: true,
    category: 'Disponibilités & Couleurs',
  },
  {
    id: 'faq-02',
    question: 'Êtes-vous SHEIN ?',
    answer: 'Non. Nous sommes un service indépendant de commande groupée basé à Saint-Louis. Nous achetons pour vous les articles que vous nous indiquez et organisons leur acheminement. Nous n\'avons aucun lien officiel avec la marque.',
    active: true,
    category: 'La boutique',
  },
  {
    id: 'faq-03',
    question: 'Gérez-vous aussi les commandes groupées ALIBABA ?',
    answer: 'Oui ! Nous validons, commandons et acheminons vos articles et lots ALIBABA et 1688.com. Vous n\'avez pas besoin de chercher un transitaire : Espace AFAURA prend tout en charge de A à Z (contact fournisseur, Fret Aérien 8 500 FCFA/kg ou Alibaba Express 13 000 FCFA/kg + 1 000 FCFA de frais, dédouanement et livraison à Saint-Louis, Dakar, Thiès et Louga).',
    active: true,
    category: 'Groupage & Grossiste',
  },
  {
    id: 'faq-04',
    question: 'Proposez-vous des tarifs pour les revendeuses et grossistes ?',
    answer: 'Absolument. Nos voiles et pièces d\'exception sont disponibles à tarif de gros par lot de 10 pièces (dizaine) ou par lot de 12 pièces (douzaine). Consultez l\'encadré « Tarif Grossiste & Revendeurs » directement sur les fiches produits pour commander vos lots à tarif remisé.',
    active: true,
    category: 'Groupage & Grossiste',
  },
  {
    id: 'faq-05',
    question: 'Comment rejoindre la Communauté Privée WhatsApp AFAURA ?',
    answer: 'Il vous suffit de cliquer sur « Rejoindre le Groupe VIP » sur notre site ! Vous intégrerez directement notre groupe privé pour découvrir les arrivages en exclusivité, les photos des lots et participer aux achats groupés.',
    active: true,
    category: 'Communauté WhatsApp',
  },
  {
    id: 'faq-06',
    question: 'Comment se passe une commande SHEIN ?',
    answer: 'Vous repérez vos articles sur SHEIN, vous nous transmettez les liens (taille, couleur, quantité) via le formulaire, nous vérifions la disponibilité, nous vous confirmons le montant total en FCFA, vous payez, et votre commande part avec le prochain groupage.',
    active: true,
    category: 'SHEIN & ALIBABA',
  },
  {
    id: 'faq-07',
    question: 'Puis-je vous envoyer directement mon panier SHEIN ou ALIBABA ?',
    answer: 'Il n\'existe pas de connexion automatique entre SHEIN/Alibaba et notre site. Le formulaire est prévu pour aller vite — un lien copié depuis l\'application suffit pour chaque article, ou vous pouvez ajouter des captures d\'écran de votre panier.',
    active: true,
    category: 'SHEIN & ALIBABA',
  },
  {
    id: 'faq-08',
    question: 'Quand dois-je payer ?',
    answer: 'Pour les pièces de la boutique, au moment de la commande ou à la livraison selon le mode choisi. Pour SHEIN et ALIBABA, uniquement après que nous vous avons confirmé le montant total : rien n\'est demandé avant.',
    active: true,
    category: 'Paiement & Commandes',
  },
  {
    id: 'faq-09',
    question: 'Quels moyens de paiement acceptez-vous ?',
    answer: 'Nous acceptons Wave, Orange Money (menu #144# ou transfert), et le paiement en espèces à la livraison à Saint-Louis et dans ses environs. Important : à chaque fois que vous envoyez de l’argent (Wave ou Orange Money), faites une capture d’écran de la confirmation et envoyez-la directement sur notre WhatsApp pour valider votre commande.',
    active: true,
    category: 'Paiement & Commandes',
  },
  {
    id: 'faq-10',
    question: 'Où livrez-vous ?',
    answer: 'À Saint-Louis et dans ses environs, et par transporteur jusqu\'à Louga, Thiès et Dakar. Vous pouvez aussi récupérer votre commande en main propre au point de retrait.',
    active: true,
    category: 'Livraison & Délais',
  },
  {
    id: 'faq-11',
    question: 'Combien coûte la livraison ?',
    answer: 'Cela dépend de la zone. Les frais fixés sont affichés au moment de la commande ; lorsqu\'une zone n\'a pas encore de tarif défini, nous vous confirmons le montant sur WhatsApp avant paiement plutôt que d\'afficher un prix approximatif.',
    active: true,
    category: 'Livraison & Délais',
  },
  {
    id: 'faq-12',
    question: 'Combien de temps prend le groupage ?',
    answer: 'Pour SHEIN, comptez environ 15 jours (2 semaines). Pour ALIBABA et 1688.com, le Fret Aérien standard (8 500 FCFA/kg) prend 15 à 20 jours ouvrés, et Alibaba Express (13 000 FCFA/kg) prend 7 à 12 jours ouvrés. Pour TEMU (Voie aérienne 10 000 F/kg, Voie maritime 10 500 F/kg ou Express 12 500 F/kg) et Amazon (1 € = 700 F, frais de validation 1 500 F), le délai ou la date d’arrivée vous est communiqué dès la validation de votre commande.',
    active: true,
    category: 'Livraison & Délais',
  },
  {
    id: 'faq-13',
    question: 'Comment suivre ma commande ?',
    answer: 'Chaque commande reçoit un numéro (CMD-… ou SHEIN-…). Depuis la page Suivi, entrez ce numéro et votre numéro WhatsApp pour voir l\'étape en cours.',
    active: true,
    category: 'Paiement & Commandes',
  },
  {
    id: 'faq-14',
    question: 'Et si un article ne me va pas ?',
    answer: 'Écrivez-nous sur WhatsApp en précisant votre numéro de commande. Nous regardons ensemble ce qui est possible selon l\'article et le moment où vous nous contactez.',
    active: true,
    category: 'La boutique',
  },
  {
    id: 'faq-15',
    question: 'De quelles informations avez-vous besoin pour valider mon panier ?',
    answer: 'Cinq informations simples par article : 1) le lien de l’article (ou le bouton « Partager » depuis SHEIN, Alibaba, TEMU, 1688 ou Amazon), 2) la taille, variante et couleur exactes, 3) la quantité souhaitée (à l’unité ou en gros), 4) le prix affiché sur l’application (FCFA, USD $ ou EUR €), et 5) une capture d’écran de votre panier si c’est plus simple pour vous.',
    active: true,
    category: 'SHEIN & ALIBABA',
  },
];
