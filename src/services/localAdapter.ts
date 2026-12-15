import {
  DELIVERY_ZONES,
  NEXT_GROUPING_DATE,
  ORANGE_MONEY_NUMBER,
  PAYMENT_METHODS,
  WAVE_NUMBER,
  WHATSAPP_GROUP_SUBTITLE,
  WHATSAPP_LINK,
  WHATSAPP_NUMBER,
} from '@/src/config/site';
import {
  DEFAULT_ALERT_THRESHOLDS,
  DEFAULT_PRICING,
  DEFAULT_PROMOTIONS,
} from '@/src/config/pricing';
import { normalizeSettings } from './settingsShape';
import { SEED_IMAGES, SEED_PRODUCTS } from '@/src/data/seed';
import { computeQuote } from '@/src/lib/pricing';
import { findPromotion } from '@/src/lib/pricing/promotions';
import { nextNumber, uid } from '@/src/lib/orderNumber';
import { STORAGE_KEYS, readJson, removeKey, writeJson } from '@/src/lib/storage';
import { aggregateVisits, type VisitEntry } from './visitStats';
import { normalizePhone } from '@/src/lib/format';
import { remiseDuPack } from '@/src/lib/pricing/packVoiles';
import { fraisBoutique, nombreArticlesFactures } from '@/src/lib/pricing/storeFee';
import { prixUnitaire } from '@/src/lib/optionPrice';
import { fromStoredImages, toStoredImages } from '@/src/lib/image';
import type { Grouping, Order, Product, SheinRequest, StoreSettings } from '@/src/types';
import type { AlertSettings, DataSource, OrderDraft, SheinDraft } from './types';

/**
 * Source de données locale (localStorage).
 * Elle rend le site immédiatement fonctionnel — commandes, suivi, admin —
 * sans aucun backend. Les données vivent dans le navigateur : c'est parfait
 * pour démarrer, et l'adaptateur Supabase prend le relais dès qu'il est
 * configuré, sans toucher au reste du code.
 */

export function defaultSettings(): StoreSettings {
  return {
    whatsappNumber: WHATSAPP_NUMBER,
    whatsappLink: WHATSAPP_LINK,
    nextGroupingOpening: '',
    nextGroupingDate: NEXT_GROUPING_DATE,
    waveNumber: WAVE_NUMBER,
    orangeMoneyNumber: ORANGE_MONEY_NUMBER,
    // Les liens de paiement viennent de la boutique : aucun repli possible.
    waveLink: '',
    orangeMoneyLink: '',
    deliveryFees: Object.fromEntries(DELIVERY_ZONES.map((z) => [z.id, z.fee])),
    announcement: '',
    pricing: DEFAULT_PRICING,
    alertThresholds: DEFAULT_ALERT_THRESHOLDS,
    promotions: DEFAULT_PROMOTIONS,
    // Aucun avis livré avec le site : ils viennent des vraies clientes.
    reviews: [],
    // Vide = la page FAQ affiche les questions livrées avec le site
    // (config/faq). La boutique n'a rien à enregistrer pour qu'elles
    // s'affichent.
    faq: [],
    // Aucun lien livré avec le site : il vient de la boutique, ou il
    // n'y a pas de carte. Voir config/site.
    whatsappGroupLink: '',
    whatsappGroupTitle: 'Communauté Privée WhatsApp AFAURA',
    whatsappGroupSubtitle:
      WHATSAPP_GROUP_SUBTITLE,
    whatsappGroupBadge: 'Groupe VIP & Grossistes',
    whatsappGroupActive: true,
    sheinUsdRate: 650,
  };
}

function loadGroupings(): Grouping[] {
  return readJson<Grouping[]>(STORAGE_KEYS.groupings, []);
}

/** Groupage qui accueille les nouvelles demandes : ouvert, non plein, clôture la plus proche. */
export function pickOpenGrouping(groupings: Grouping[]): Grouping | null {
  return (
    groupings
      .filter((g) => g.status === 'open' && g.reservedCount + g.manualOrderCount < g.maxOrders)
      .sort((a, b) => {
        if (!a.closingDate) return 1;
        if (!b.closingDate) return -1;
        return new Date(a.closingDate).getTime() - new Date(b.closingDate).getTime();
      })[0] ?? null
  );
}

function loadProducts(): Product[] {
  const stored = readJson<Product[] | null>(STORAGE_KEYS.products, null);
  if (stored && Array.isArray(stored) && stored.length > 0) return stored;
  writeJson(STORAGE_KEYS.products, SEED_PRODUCTS);
  return SEED_PRODUCTS;
}

const delay = <T,>(value: T): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(value), 120));

export const localAdapter: DataSource = {
  mode: 'local',

  async listProducts() {
    // Même règle qu'en base : les repères sont retraduits et les adresses
    // d'anciennes publications écartées. Voir lib/image.
    return delay(
      loadProducts().map((p) => ({
        ...p,
        images: fromStoredImages(p.images, p.id, SEED_IMAGES[p.id]),
      })),
    );
  },

  /*
   * En local, tout est déjà dans le navigateur : la grande photo n'a
   * jamais à traverser le réseau. On la rend telle quelle.
   */
  async getProductImages(productId) {
    const p = loadProducts().find((item) => item.id === productId);
    return p ? fromStoredImages(p.images, p.id, SEED_IMAGES[p.id]) : [];
  },

  async saveProduct(product) {
    const products = loadProducts();
    // L'adresse d'une photo livrée avec le site change à chaque publication :
    // on garde un repère à la place.
    const aEnregistrer: Product = {
      ...product,
      images: toStoredImages(product.images, product.id, SEED_IMAGES[product.id]),
    };
    const index = products.findIndex((p) => p.id === product.id);
    if (index >= 0) products[index] = aEnregistrer;
    else products.unshift(aEnregistrer);
    // Libérer les éventuels caches redondants avant d'écrire la vraie base locale.
    removeKey('lumea.catalogue.cache.v3');
    removeKey(STORAGE_KEYS.catalogueEnCache);
    try {
      localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
    } catch {
      throw new Error(
        "Mémoire du navigateur pleine : retirez quelques photos ou réduisez le nombre de photos sur vos fiches avant d'enregistrer.",
      );
    }
    return delay(product);
  },

  async deleteProduct(id) {
    writeJson(
      STORAGE_KEYS.products,
      loadProducts().filter((p) => p.id !== id),
    );
    await delay(null);
  },

  async createOrder(draft: OrderDraft) {
    // Les prix ne viennent JAMAIS du navigateur : ils sont relus dans le catalogue.
    const products = loadProducts();
    const settings = await this.getSettings();

    const items = draft.items.map((line) => {
      const product = products.find((p) => p.id === line.productId);
      if (!product) throw new Error(`Produit introuvable : ${line.productId}`);
      if (product.status !== 'active') throw new Error(`« ${product.name} » n'est plus disponible.`);
      // Une option retirée de la vente ne doit pas passer, même si le
      // navigateur l'envoie : la vérification se fait ici, pas dans l'écran.
      product.variants.forEach((group) => {
        const chosen = line.options[group.name];
        if (chosen && (group.soldOutOptions ?? []).includes(chosen)) {
          throw new Error(`« ${chosen} » vient d'être vendu. Choisissez un autre modèle.`);
        }
      });

      const quantity = Math.max(1, Math.min(99, Math.trunc(line.quantity)));
      if (product.stock !== null && quantity > product.stock) {
        throw new Error(`Stock insuffisant pour « ${product.name} ».`);
      }
      return {
        productId: product.id,
        name: product.name,
        quantity,
        unitPrice: prixUnitaire(product, line.options, quantity),
        options: line.options,
      };
    });

    if (items.length === 0) throw new Error('Votre panier est vide.');

    const zone = DELIVERY_ZONES.find((z) => z.id === draft.deliveryZoneId) ?? DELIVERY_ZONES[0];
    const method = PAYMENT_METHODS.find((m) => m.id === draft.paymentMethod) ?? PAYMENT_METHODS[0];
    const rawDeliveryFee = settings.deliveryFees[zone.id] ?? zone.fee;
    const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    /*
     * Frais de traitement : relus dans la grille des réglages, jamais reçus du
     * navigateur. Les articles déjà en boutique n'en portent pas — ils ne sont
     * pas commandés —, ni ceux des rayons dispensés par les réglages.
     * Voir lib/pricing/storeFee.
     */
    const serviceFee = fraisBoutique(
      nombreArticlesFactures(
        items,
        loadProducts(),
        settings.pricing?.feeExemptCategories ?? [],
      ),
      settings.pricing?.tiers ?? [],
    );

    // Les offres sont appliquées ici, à partir des règles enregistrées : le
    // navigateur ne transmet qu'un code et une déclaration, jamais un montant.
    const promotion = findPromotion(settings.promotions, {
      kind: 'store',
      isStudent: draft.isStudent,
      groupingId: null,
      deliveryOptionId: zone.id,
      code: draft.promoCode,
      // Sous-total relu ici, à partir des prix de la base : le navigateur
      // n'a pas voix au chapitre sur ce qui déclenche une remise.
      subtotal,
    });
    let deliveryFee = rawDeliveryFee;
    let deliveryFeeBeforePromotion: number | null = null;
    let discount = 0;
    if (promotion) {
      if (promotion.effect.type === 'free_delivery' && rawDeliveryFee !== null && rawDeliveryFee > 0) {
        deliveryFee = 0;
        deliveryFeeBeforePromotion = rawDeliveryFee;
      } else if (promotion.effect.type === 'discount_amount') {
        // Plafonnée au montant connu : une remise ne rend jamais d'argent.
        discount = Math.min(
          Math.max(0, promotion.effect.amount),
          subtotal + serviceFee + (rawDeliveryFee ?? 0),
        );
      } else if (promotion.effect.type === 'percent_by_quantity') {
        /*
         * Remise par quantité. Le palier ET le montant se calculent sur les
         * seuls rayons de l'offre, d'après le CATALOGUE relu ici : le panier
         * envoyé par le navigateur ne dit pas à quel rayon appartient un
         * article, et ne pourrait donc pas s'en réclamer.
         */
        discount = Math.min(
          remiseDuPack(promotion, items, loadProducts()),
          subtotal + serviceFee + (rawDeliveryFee ?? 0),
        );
      }
      // « Frais de traitement offerts » ne concerne que le service SHEIN :
      // une commande de la boutique n'en a pas.
    }
    const applied = promotion && (deliveryFeeBeforePromotion !== null || discount > 0);

    const now = new Date().toISOString();
    const order: Order = {
      id: uid(),
      orderNumber: nextNumber('CMD'),
      customerName: draft.customerName.trim(),
      phone: normalizePhone(draft.phone),
      address: draft.address.trim(),
      city: draft.city.trim(),
      note: draft.note?.trim() || undefined,
      deliveryZoneId: zone.id,
      deliveryLabel: zone.label,
      deliveryFee,
      deliveryFeeBeforePromotion,
      subtotal,
      serviceFee,
      discount,
      promotionLabel: applied ? promotion.label : null,
      promoCode: draft.promoCode.trim(),
      total: subtotal + serviceFee + (deliveryFee ?? 0) - discount,
      paymentMethod: method.id,
      paymentMethodLabel: method.label,
      paymentStatus: 'pending',
      orderStatus: 'received',
      items,
      createdAt: now,
      updatedAt: now,
    };

    const orders = readJson<Order[]>(STORAGE_KEYS.orders, []);
    orders.unshift(order);
    writeJson(STORAGE_KEYS.orders, orders);

    // Décrémente le stock suivi.
    const updated = products.map((p) => {
      if (p.stock === null) return p;
      const line = items.find((i) => i.productId === p.id);
      return line ? { ...p, stock: Math.max(0, p.stock - line.quantity) } : p;
    });
    writeJson(STORAGE_KEYS.products, updated);

    return delay(order);
  },

  async listOrders() {
    return delay(readJson<Order[]>(STORAGE_KEYS.orders, []));
  },

  async findOrder(orderNumber, phone) {
    const wanted = orderNumber.trim().toUpperCase();
    const wantedPhone = normalizePhone(phone);
    const found = readJson<Order[]>(STORAGE_KEYS.orders, []).find(
      // Une commande à la corbeille n'est plus suivie ; la restaurer la rend.
      (o) => o.orderNumber.toUpperCase() === wanted && o.phone === wantedPhone && !o.deletedAt,
    );
    return delay(found ?? null);
  },

  async updateOrder(id, patch) {
    const orders = readJson<Order[]>(STORAGE_KEYS.orders, []);
    const index = orders.findIndex((o) => o.id === id);
    if (index < 0) throw new Error('Commande introuvable.');
    const next: Order = { ...orders[index], ...patch, updatedAt: new Date().toISOString() };
    // Numéro normalisé comme à la création : la page Suivi doit retrouver la
    // commande avec le numéro corrigé.
    if (patch.phone !== undefined) next.phone = normalizePhone(patch.phone);
    // La remise déjà accordée fait partie du total : la recalculer sans elle
    // la ferait disparaître au premier changement de statut.
    next.total = next.subtotal + (next.serviceFee ?? 0) + (next.deliveryFee ?? 0) - (next.discount ?? 0);
    orders[index] = next;
    writeJson(STORAGE_KEYS.orders, orders);
    return delay(next);
  },

  async updateOrdersTrash(ids, trashed) {
    const orders = readJson<Order[]>(STORAGE_KEYS.orders, []);
    const cible = new Set(ids);
    const quand = trashed ? new Date().toISOString() : null;
    writeJson(
      STORAGE_KEYS.orders,
      orders.map((o) => (cible.has(o.id) ? { ...o, deletedAt: quand } : o)),
    );
    await delay(undefined);
  },

  async deleteOrders(ids) {
    const cible = new Set(ids);
    const orders = readJson<Order[]>(STORAGE_KEYS.orders, []);
    writeJson(STORAGE_KEYS.orders, orders.filter((o) => !cible.has(o.id)));
    await delay(undefined);
  },

  async createSheinRequest(draft: SheinDraft) {
    const cleanItems = draft.items
      .filter((item) => item.productUrl.trim() || item.reference.trim())
      .map((item) => ({
        ...item,
        quantity: Math.max(1, Math.min(99, Math.trunc(item.quantity))),
      }));
    if (cleanItems.length === 0) throw new Error('Ajoutez au moins un article (lien ou référence).');

    // Le devis est recalculé ici, à partir des tarifs enregistrés :
    // le navigateur n'envoie que des prix déclarés et des quantités.
    const settings = await this.getSettings();

    const groupings = loadGroupings();
    const target = pickOpenGrouping(groupings);

    // Le groupage est choisi avant le devis : une promotion peut être réservée
    // à un groupage précis, et la cliente n'a pas son mot à dire là-dessus.
    const effectivePricing =
      draft.platform === 'amazon'
        ? {
            ...settings.pricing,
            conversionRates: { ...settings.pricing.conversionRates, EUR: 700 },
          }
        : settings.pricing;

    const rawQuote = computeQuote(cleanItems, draft.deliveryOptionId, effectivePricing, settings.promotions, {
      kind: 'shein',
      isStudent: draft.isStudent,
      groupingId: target?.id ?? null,
      deliveryOptionId: draft.deliveryOptionId,
      code: draft.promoCode,
    });

    const fixedFee =
      draft.platform === 'temu' || draft.platform === 'amazon'
        ? 1500
        : draft.platform === 'alibaba' || draft.platform === '1688'
          ? 1000
          : null;

    const quote =
      fixedFee === null
        ? rawQuote
        : {
            ...rawQuote,
            serviceFee: fixedFee,
            total: Math.max(
              0,
              (rawQuote.itemsSubtotal ?? 0) +
                fixedFee +
                (rawQuote.deliveryFee ?? 0) -
                (rawQuote.discount ?? 0),
            ),
            isPartial:
              draft.platform === 'amazon' ||
              rawQuote.itemsSubtotal === null ||
              rawQuote.deliveryFee === null,
          };

    const now = new Date().toISOString();
    const request: SheinRequest = {
      id: uid(),
      requestNumber: nextNumber('SHEIN'),
      customerName: draft.customerName.trim(),
      phone: normalizePhone(draft.phone),
      note: draft.note?.trim() || undefined,
      items: cleanItems,
      status: 'received',
      quotedTotal: null,
      groupingId: target?.id ?? null,
      quote,
      deliveryOptionId: quote.deliveryOptionId,
      isStudent: draft.isStudent,
      promoCode: draft.promoCode.trim().toUpperCase(),
      platform: draft.platform ?? 'shein',
      alibabaTransitMode: draft.alibabaTransitMode,
      currencyAmount: draft.currencyAmount,
      usdRateApplied: draft.usdRateApplied,
      city: draft.city?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };

    const all = readJson<SheinRequest[]>(STORAGE_KEYS.sheinRequests, []);
    all.unshift(request);
    writeJson(STORAGE_KEYS.sheinRequests, all);

    if (target) {
      const reserved = target.reservedCount + 1;
      const full = reserved + target.manualOrderCount >= target.maxOrders;
      writeJson(
        STORAGE_KEYS.groupings,
        groupings.map((g) =>
          g.id === target.id
            ? { ...g, reservedCount: reserved, status: full ? 'full' : g.status, updatedAt: now }
            : g,
        ),
      );
    }

    return delay(request);
  },

  async listGroupings() {
    return delay(
      [...loadGroupings()].sort((a, b) => b.reference.localeCompare(a.reference)),
    );
  },

  async saveGrouping(grouping) {
    const groupings = loadGroupings();
    const index = groupings.findIndex((g) => g.id === grouping.id);
    const next = { ...grouping, updatedAt: new Date().toISOString() };
    if (index >= 0) groupings[index] = next;
    else groupings.unshift(next);
    writeJson(STORAGE_KEYS.groupings, groupings);
    return delay(next);
  },

  async deleteGrouping(id) {
    writeJson(STORAGE_KEYS.groupings, loadGroupings().filter((g) => g.id !== id));
    // Les demandes rattachées ne sont jamais supprimées : elles redeviennent sans groupage.
    const requests = readJson<SheinRequest[]>(STORAGE_KEYS.sheinRequests, []);
    writeJson(
      STORAGE_KEYS.sheinRequests,
      requests.map((r) => (r.groupingId === id ? { ...r, groupingId: null } : r)),
    );
    await delay(null);
  },

  async transferRequests(fromGroupingId, toGroupingId) {
    const now = new Date().toISOString();
    const requests = readJson<SheinRequest[]>(STORAGE_KEYS.sheinRequests, []);
    const moved = requests.filter(
      (r) => r.groupingId === fromGroupingId && r.status !== 'cancelled' && r.status !== 'delivered',
    );
    writeJson(
      STORAGE_KEYS.sheinRequests,
      requests.map((r) =>
        moved.some((m) => m.id === r.id) ? { ...r, groupingId: toGroupingId, updatedAt: now } : r,
      ),
    );

    const groupings = loadGroupings().map((g) => {
      if (g.id === fromGroupingId) {
        return { ...g, reservedCount: Math.max(0, g.reservedCount - moved.length), updatedAt: now };
      }
      if (toGroupingId && g.id === toGroupingId) {
        const reserved = g.reservedCount + moved.length;
        const full = reserved + g.manualOrderCount >= g.maxOrders;
        return { ...g, reservedCount: reserved, status: full ? ('full' as const) : g.status, updatedAt: now };
      }
      return g;
    });
    writeJson(STORAGE_KEYS.groupings, groupings);

    return delay(moved.length);
  },

  async listSheinRequests() {
    return delay(readJson<SheinRequest[]>(STORAGE_KEYS.sheinRequests, []));
  },

  async findSheinRequest(requestNumber, phone) {
    const wanted = requestNumber.trim().toUpperCase();
    const wantedPhone = normalizePhone(phone);
    const found = readJson<SheinRequest[]>(STORAGE_KEYS.sheinRequests, []).find(
      (r) => r.requestNumber.toUpperCase() === wanted && r.phone === wantedPhone && !r.deletedAt,
    );
    return delay(found ?? null);
  },

  async updateSheinRequest(id, patch) {
    const all = readJson<SheinRequest[]>(STORAGE_KEYS.sheinRequests, []);
    const index = all.findIndex((r) => r.id === id);
    if (index < 0) throw new Error('Demande introuvable.');
    const next = { ...all[index], ...patch, updatedAt: new Date().toISOString() };
    if (patch.phone !== undefined) next.phone = normalizePhone(patch.phone);
    all[index] = next;
    writeJson(STORAGE_KEYS.sheinRequests, all);
    return delay(next);
  },

  async updateSheinTrash(ids, trashed) {
    const all = readJson<SheinRequest[]>(STORAGE_KEYS.sheinRequests, []);
    const cible = new Set(ids);
    const quand = trashed ? new Date().toISOString() : null;
    writeJson(
      STORAGE_KEYS.sheinRequests,
      all.map((r) => (cible.has(r.id) ? { ...r, deletedAt: quand } : r)),
    );
    await delay(undefined);
  },

  async deleteSheinRequests(ids) {
    const cible = new Set(ids);
    const all = readJson<SheinRequest[]>(STORAGE_KEYS.sheinRequests, []);
    writeJson(STORAGE_KEYS.sheinRequests, all.filter((r) => !cible.has(r.id)));
    await delay(undefined);
  },

  async getSettings() {
    const stored = readJson<Partial<StoreSettings>>(STORAGE_KEYS.settings, {});
    // Un navigateur peut garder des réglages enregistrés avant l'ajout d'un
    // champ : on les complète au lieu de les prendre tels quels.
    return delay(normalizeSettings(stored, defaultSettings()));
  },

  async saveSettings(settings) {
    writeJson(STORAGE_KEYS.settings, settings);
    return delay(settings);
  },

  /*
   * Fréquentation. En mode local, elle ne compte que ce navigateur-ci : la
   * boutique verra ses propres passages, pas ceux de ses clientes. Le compte
   * qui a du sens est celui du mode connecté (Supabase).
   */
  async recordVisit(path, visitor) {
    const entries = readJson<VisitEntry[]>(STORAGE_KEYS.visits, []);
    entries.push({ visitor, path, at: new Date().toISOString() });
    // Plafond : un an de fréquentation tient largement là-dedans, et le
    // stockage du navigateur ne se remplit pas indéfiniment.
    writeJson(STORAGE_KEYS.visits, entries.slice(-4000));
  },

  async getVisitStats() {
    return delay(aggregateVisits(readJson<VisitEntry[]>(STORAGE_KEYS.visits, [])));
  },

  /*
   * Alerte « nouvelle commande ». En mode local il n'y a pas de serveur pour
   * l'envoyer : le réglage se saisit et se garde, mais rien ne part. On le
   * dit franchement au moment du test plutôt que d'afficher un succès qui
   * n'aurait rien envoyé.
   */
  async updateProductVariants(id: string, variants: Product['variants']) {
    const products = loadProducts().map((p) => (p.id === id ? { ...p, variants } : p));
    writeJson(STORAGE_KEYS.products, products);
    await delay(undefined);
  },

  async updateProductColorChart(id: string, colorChartId: string | null) {
    const products = loadProducts().map((p) => (p.id === id ? { ...p, colorChartId } : p));
    writeJson(STORAGE_KEYS.products, products);
    await delay(undefined);
  },

  /*
   * Sans serveur, les images de décor restent dans ce navigateur. C'est
   * la même règle que pour le reste du mode local : rien n'est partagé
   * entre deux appareils, et l'administration le dit clairement.
   */
  async getSiteImage(cle: string) {
    return delay(readJson<string | null>(`lumea.image.${cle}`, null));
  },

  async saveSiteImage(cle: string, image: string) {
    writeJson(`lumea.image.${cle}`, image);
    await delay(undefined);
  },

  async deleteSiteImage(cle: string) {
    writeJson(`lumea.image.${cle}`, null);
    await delay(undefined);
  },

  async getSiteSon(cle: string) {
    return delay(readJson<string | null>(`lumea.son.${cle}`, null));
  },

  async saveSiteSon(cle: string, son: string) {
    writeJson(`lumea.son.${cle}`, son);
    await delay(undefined);
  },

  async deleteSiteSon(cle: string) {
    writeJson(`lumea.son.${cle}`, null);
    await delay(undefined);
  },

  async getAlertSettings() {
    return delay(
      readJson<AlertSettings>(STORAGE_KEYS.alerts, {
        ntfyTopic: '',
        enabled: false,
        includeCustomer: false,
      }),
    );
  },

  async saveAlertSettings(settings) {
    writeJson(STORAGE_KEYS.alerts, settings);
    return delay(settings);
  },

  async testAlert() {
    return delay({
      ok: false,
      enAttente: false,
      detail:
        "Le site fonctionne en mode local : aucun message ne peut partir. L'alerte marche " +
        'une fois la boutique connectée à Supabase.',
    });
  },
};
