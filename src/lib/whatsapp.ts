import { DEFAULT_PRICING } from '@/src/config/pricing';
import type { Order, SheinRequest } from '@/src/types';
import { formatFcfa, prettyPhone } from './format';

/**
 * Construction des liens WhatsApp.
 * Le numéro n'est JAMAIS écrit en dur ici : il vient toujours de la configuration
 * (src/config/site.ts → WHATSAPP_NUMBER, surchargeable dans /admin → Réglages).
 */
export function whatsappLink(number: string, message: string): string {
  const clean = number.replace(/[^\d]/g, '');
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

export function isWhatsappConfigured(number: string): boolean {
  return /^\d{8,15}$/.test(number.replace(/[^\d]/g, ''));
}

export interface WhatsappTarget {
  /** Numéro international sans "+", seul format capable de pré-remplir un message. */
  number: string;
  /** Lien court WhatsApp Business (wa.me/message/…), qui ouvre la conversation sans message. */
  link: string;
}

/** true si le message peut être pré-rempli automatiquement (numéro renseigné). */
export function canPrefill(target: WhatsappTarget): boolean {
  return isWhatsappConfigured(target.number);
}

/**
 * URL d'ouverture de la conversation.
 * Avec un numéro : le message part pré-rempli.
 * Avec le seul lien court : la conversation s'ouvre vide — l'appelant se charge
 * alors de copier le message dans le presse-papier (voir useWhatsapp).
 */
export function buildChatUrl(target: WhatsappTarget, message?: string): string | null {
  if (canPrefill(target)) return whatsappLink(target.number, message ?? '');
  return target.link.trim() || null;
}

export function buildOrderMessage(order: Order): string {
  const lines: string[] = [];
  lines.push(`Bonjour, je souhaite confirmer la commande ${order.orderNumber}.`);
  lines.push('');
  lines.push(`Nom : ${order.customerName}`);
  lines.push(`Téléphone : ${prettyPhone(order.phone)}`);
  lines.push('');
  lines.push('Produits :');
  order.items.forEach((item) => {
    const opts = Object.entries(item.options)
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ');
    lines.push(
      `• ${item.name}${opts ? ` (${opts})` : ''} × ${item.quantity} — ${formatFcfa(
        item.unitPrice * item.quantity,
      )}`,
    );
  });
  lines.push('');
  lines.push(`Sous-total : ${formatFcfa(order.subtotal)}`);
  if (order.serviceFee > 0) {
    lines.push(`Frais de traitement : ${formatFcfa(order.serviceFee)}`);
  }
  lines.push(
    `Livraison : ${order.deliveryLabel}${
      order.deliveryFeeBeforePromotion
        ? ` — offerte (${formatFcfa(order.deliveryFeeBeforePromotion)})`
        : order.deliveryFee === null
          ? ' (frais à confirmer)'
          : ` — ${formatFcfa(order.deliveryFee)}`
    }`,
  );
  if (order.promotionLabel) {
    lines.push(
      `Offre : ${order.promotionLabel}${
        order.discount > 0 ? ` — remise ${formatFcfa(order.discount)}` : ''
      }${order.promoCode ? ` (code ${order.promoCode})` : ''}`,
    );
  }
  if (order.address) lines.push(`Adresse : ${order.address}, ${order.city}`);
  lines.push(
    `Total : ${formatFcfa(order.total)}${order.deliveryFee === null ? ' + livraison' : ''}`,
  );
  lines.push(`Paiement : ${order.paymentMethodLabel}`);
  if (order.note) {
    lines.push('');
    lines.push(`Commentaire : ${order.note}`);
  }
  lines.push('');
  lines.push('Merci.');
  return lines.join('\n');
}

export function buildSheinMessage(request: SheinRequest): string {
  const isAlibaba = request.platform === 'alibaba' || request.platform === '1688';
  const isMixed = request.platform === 'mixed';
  const platformLabel = isMixed
    ? 'Plusieurs boutiques'
    : (request.platform ?? 'shein').toUpperCase();

  const lines: string[] = [];
  lines.push(`Bonjour Espace AFAURA, voici ma demande de commande groupée ${platformLabel} (${request.requestNumber}).`);
  lines.push('');
  lines.push(`Nom : ${request.customerName}`);
  lines.push(`Téléphone : ${prettyPhone(request.phone)}`);
  if (request.city) lines.push(`Ville : ${request.city}`);
  lines.push(`Plateforme : ${platformLabel}`);

  if (isAlibaba || isMixed) {
    const transit =
      request.platform === '1688'
        ? 'Fret Aérien (8 500 FCFA/kg + 1 000 FCFA de frais)'
        : request.alibabaTransitMode === 'alibaba_express'
          ? 'Alibaba Express (13 000 FCFA/kg + 1 000 FCFA de frais)'
          : request.alibabaTransitMode === 'fret_maritime'
            ? 'Fret Maritime'
            : 'Fret Aérien (8 500 FCFA/kg + 1 000 FCFA de frais)';
    lines.push(`Acheminement ${request.platform === '1688' ? '1688' : 'Alibaba'} : ${transit}`);
    lines.push(`Transit : Prise en charge intégrale par AFAURA (sans transitaire externe)`);
  }

  if (request.currencyAmount && request.currencyAmount > 0) {
    const rate = request.usdRateApplied || DEFAULT_PRICING.conversionRates.USD || 550;
    lines.push(
      `Montant panier estimé : ${request.currencyAmount} $ USD (taux indicatif 1$ = ${rate} FCFA)`,
    );
  }

  lines.push('');
  lines.push(`Articles (${request.items.length}) :`);
  request.items.forEach((item, index) => {
    lines.push('');
    lines.push(`${index + 1}. ${item.reference || 'Article'}`);
    if (item.productUrl) lines.push(`   Lien : ${item.productUrl}`);
    const details = [
      item.size && `Taille ${item.size}`,
      item.color && `Couleur ${item.color}`,
      `Qté ${item.quantity}`,
    ]
      .filter(Boolean)
      .join(' · ');
    lines.push(`   ${details}`);
    if (item.displayedPrice) lines.push(`   Prix affiché : ${item.displayedPrice}`);
    if (item.screenshotName) lines.push(`   Capture : ${item.screenshotName} (je l'envoie ici)`);
  });
  if (request.note) {
    lines.push('');
    lines.push(`Commentaire : ${request.note}`);
  }
  lines.push('');
  lines.push('Merci de me confirmer le montant exact en FCFA.');
  return lines.join('\n');
}

export function buildProductMessage(productName: string, price: string, url: string): string {
  return `Bonjour, je suis intéressée par « ${productName} » (${price}).\n${url}\nEst-il disponible ?`;
}

export function buildTrackingMessage(orderNumber: string): string {
  return `Bonjour, je souhaite avoir des nouvelles de ma commande ${orderNumber}.`;
}

/**
 * Message envoyé à la cliente quand la commande change d'étape.
 *
 * Le site ne prévient personne tout seul : c'est ce message, envoyé depuis
 * l'espace admin, qui fait le lien entre l'étape enregistrée et la cliente.
 * Il rappelle le numéro et le lien de suivi pour qu'elle puisse vérifier
 * elle-même par la suite.
 */
export function buildStatusMessage(options: {
  reference: string;
  customerName: string;
  stepLabel: string;
  stepHint: string;
  amount?: string | null;
  trackingUrl: string;
}): string {
  const { reference, customerName, stepLabel, stepHint, amount, trackingUrl } = options;
  const firstName = customerName.trim().split(/\s+/)[0] || '';
  const lines = [
    `Bonjour ${firstName}`.trim() + ',',
    '',
    `Votre commande ${reference} : ${stepLabel.toUpperCase()}.`,
    stepHint,
  ];
  if (amount) {
    lines.push('', `Montant à régler : ${amount}.`);
  }
  lines.push('', `Suivi : ${trackingUrl}`);
  return lines.join('\n');
}
