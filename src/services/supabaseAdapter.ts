import {
  DELIVERY_ZONES,
  ORANGE_MONEY_NUMBER,
  PAYMENT_METHODS,
  WAVE_NUMBER,
  WHATSAPP_LINK,
  WHATSAPP_NUMBER,
} from '@/src/config/site';
import { DEFAULT_PROMOTIONS } from '@/src/config/pricing';
import { SEED_IMAGES } from '@/src/data/seed';
import { normalizePhone } from '@/src/lib/format';
import { fromStoredImages, fromStoredThumbnails, toStoredImages } from '@/src/lib/image';
import type { Grouping, Order, Product, SheinRequest, StoreSettings } from '@/src/types';
import { normalizeAlertThresholds, normalizePricing, normalizePromotions } from './settingsShape';
import type {
  AlertSettings,
  DataSource,
  OrderDraft,
  SheinDraft,
  VisitStats,
} from './types';

/**
 * Adaptateur Supabase (PostgREST + Auth) — sans SDK, uniquement `fetch`,
 * pour ne rien ajouter au poids du bundle.
 *
 * Activation : renseigner VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY,
 * puis exécuter supabase/schema.sql dans le SQL editor du projet.
 *
 * Points de sécurité (détaillés dans supabase/schema.sql) :
 *  - la clé « anon » est publique par nature, la sécurité repose sur les RLS ;
 *  - lecture publique des produits actifs uniquement ;
 *  - insertion de commandes autorisée, mais les MONTANTS sont recalculés
 *    côté serveur par la fonction `create_order` (SECURITY DEFINER) :
 *    le navigateur n'envoie que des identifiants produits et des quantités ;
 *  - lecture/écriture de l'espace admin réservée aux utilisateurs authentifiés.
 */

/*
 * `?? ''` ne suffit pas : une variable d'environnement DÉFINIE mais vide —
 * ce qui arrive vite dans un tableau de bord d'hébergement — passerait comme
 * une valeur. On coupe les espaces et on traite le vide comme une absence.
 */
const lireEnv = (valeur: unknown): string =>
  typeof valeur === 'string' ? valeur.trim() : '';

const URL_BASE = lireEnv(import.meta.env.VITE_SUPABASE_URL);
const ANON_KEY = lireEnv(import.meta.env.VITE_SUPABASE_ANON_KEY);
const TOKEN_KEY = 'lumea.sb.token';

export function isSupabaseConfigured(): boolean {
  return Boolean(URL_BASE && ANON_KEY);
}

/**
 * Un en-tête HTTP n'accepte que des caractères imprimables ASCII. Un jeton
 * abîmé (retour à la ligne, accent, valeur tronquée) fait échouer la
 * construction de la requête AVANT tout appel réseau, avec un message
 * technique du navigateur — sur Safari « The string did not match the
 * expected pattern. » — qui ne dit rien à personne. On préfère détecter le
 * jeton illisible ici, l'effacer, et repartir sur une session propre.
 */
const HEADER_SAFE = /^[\x21-\x7e]+$/;

function accessToken(): string | null {
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    const token = raw.trim();
    if (!token || token === 'undefined' || token === 'null' || !HEADER_SAFE.test(token)) {
      localStorage.removeItem(TOKEN_KEY);
      return null;
    }
    return token;
  } catch {
    return null;
  }
}

/** Une session Supabase est-elle réellement ouverte ? */
export function hasSupabaseSession(): boolean {
  return accessToken() !== null;
}

/**
 * ─────────────────────────────────────────────────────────────
 *  POURQUOI LA CONNEXION EST REFUSÉE
 * ─────────────────────────────────────────────────────────────
 *  « Identifiants refusés » était la seule réponse possible, quelle que
 *  soit la cause. Or trois choses très différentes produisent le même
 *  refus, et elles ne se réparent pas au même endroit :
 *
 *    · le mot de passe est faux            → se corrige ici ;
 *    · la clé publique n'est plus acceptée → se corrige chez l'hébergeur ;
 *    · le projet est en pause ou muet      → se corrige chez Supabase.
 *
 *  Les deux dernières n'ont rien à voir avec ce qu'on tape dans le
 *  formulaire : laisser croire à un mauvais mot de passe fait ressaisir
 *  dix fois le bon. On nomme donc la vraie cause.
 */
function diagnostic(statut: number, corps: string): string {
  const texte = corps.toLowerCase();

  if (statut === 402 || /quota|egress|fair use/i.test(texte)) {
    return (
      'Le quota mensuel de votre organisation Supabase est dépassé : le projet ' +
      'refuse toutes les requêtes jusqu\'au renouvellement de la période de ' +
      'facturation (la date est indiquée dans Supabase → Usage). Deux issues : ' +
      'attendre ce renouvellement, ou passer à un plan supérieur pour rouvrir ' +
      'le service tout de suite.'
    );
  }

  if (/invalid api key|no api key|api key found|legacy api keys|jwt/i.test(texte)) {
    return (
      "La clé publique du site n'est plus acceptée par le projet Supabase. " +
      'Reprenez la clé « publishable » (Settings → API), remettez-la dans les ' +
      "variables de l'hébergeur, puis republiez. Jamais la clé « service_role »."
    );
  }
  if (/paused|project is (not )?(active|paused)|inactive/i.test(texte) || statut === 503 || statut === 502) {
    return (
      'Le projet Supabase ne répond pas : il est probablement en pause. ' +
      'Ouvrez supabase.com → votre projet, et relancez-le (« Restore » ou ' +
      '« Resume »). Un projet mis en pause coupe la boutique ET cette connexion.'
    );
  }
  if (statut === 404) {
    return (
      "L'adresse du projet Supabase ne mène à rien. Vérifiez VITE_SUPABASE_URL " +
      "chez l'hébergeur : elle doit désigner le projet de la boutique."
    );
  }
  if (/email not confirmed/i.test(texte)) {
    return "Ce compte n'a pas confirmé son e-mail. Confirmez-le depuis Supabase → Authentication → Users.";
  }
  if (statut === 429) {
    return 'Trop de tentatives de suite. Patientez une minute, puis réessayez.';
  }
  if (/invalid login credentials|invalid_grant|invalid_credentials/i.test(texte)) {
    return 'E-mail ou mot de passe incorrect.';
  }
  return `La base a refusé la connexion (erreur ${statut}). ${corps.slice(0, 160)}`;
}

export async function supabaseSignIn(email: string, password: string): Promise<void> {
  let res: Response;
  try {
    res = await fetch(`${URL_BASE}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
  } catch (cause) {
    throw new Error(
      "Le site n'arrive pas à joindre le projet Supabase. Vérifiez votre " +
        'connexion, et que le projet est bien actif (il peut avoir été mis en pause). ' +
        `(${cause instanceof Error ? cause.message : String(cause)})`,
    );
  }
  if (!res.ok) {
    const corps = await res.text().catch(() => '');
    throw new Error(diagnostic(res.status, corps));
  }
  const data = (await res.json()) as { access_token?: string };
  // Sans jeton exploitable, se déclarer connectée ne servirait qu'à faire
  // échouer le premier enregistrement.
  const token = (data.access_token ?? '').trim();
  if (!token || !HEADER_SAFE.test(token)) {
    throw new Error("La base n'a pas renvoyé de session utilisable. Réessayez.");
  }
  localStorage.setItem(TOKEN_KEY, token);
}

/**
 * L'état du projet, vu depuis l'écran de connexion.
 *
 * Une lecture minuscule — une ligne de réglages, une colonne — qui répond à
 * la seule question utile avant de taper un mot de passe : la base est-elle
 * joignable, et accepte-t-elle encore la clé du site ? Rend `null` quand
 * tout va bien, sinon la phrase à afficher.
 */
export async function verifierBase(): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;
  let res: Response;
  try {
    res = await fetch(`${URL_BASE}/rest/v1/settings?select=id&limit=1`, {
      headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` },
    });
  } catch (cause) {
    return (
      "Le site n'arrive pas à joindre le projet Supabase. Vérifiez votre connexion, " +
      'et que le projet est bien actif — un projet mis en pause ne répond plus. ' +
      `(${cause instanceof Error ? cause.message : String(cause)})`
    );
  }
  if (res.ok) return null;
  return diagnostic(res.status, await res.text().catch(() => ''));
}

export function supabaseSignOut(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* no-op */
  }
}

/**
 * L'étape 7 de mise-a-jour.sql n'est pas passée : la table et les fonctions
 * de l'alerte n'existent pas encore. On le dit en clair, plutôt que de
 * laisser remonter un code d'erreur PostgREST.
 */
function alerteNonInstallee(error: unknown): Error {
  const message = error instanceof Error ? error.message : '';
  if (/alert_settings|ntfy_topic|tester_alerte|resultat_alerte|PGRST(202|204|205)|404/i.test(message)) {
    return new Error(
      "L'alerte n'est pas encore installée dans votre base. Ouvrez Supabase → SQL Editor, " +
        'exécutez supabase/mise-a-jour.sql, puis revenez ici.',
    );
  }
  return error instanceof Error ? error : new Error(String(error));
}

/**
 * Au-delà de ce délai, la requête est abandonnée.
 *
 * Sans lui, une requête qui se fige ne se termine JAMAIS : `fetch` n'a aucune
 * limite de temps propre. Sur un téléphone qui passe du wifi à la 4G au
 * mauvais moment, la connexion reste ouverte dans le vide, la boutique garde
 * ses squelettes à l'écran, et rien ne se débloque à part une actualisation à
 * la main. C'est le défaut le plus visible qu'ait connu ce site : « ça charge
 * et ça ne vient jamais ».
 *
 * Douze secondes : assez pour une connexion lente honnête, trop peu pour
 * laisser croire que ça va finir par arriver.
 */
const DELAI_MAX = 12_000;

/** Une lecture figée mérite une seconde chance ; une écriture, jamais. */
const LECTURE = /^(GET|HEAD)$/i;

/** Réseau coupé, requête abandonnée : un message que la boutique peut lire. */
function erreurReseau(cause: unknown): Error {
  const abandon = cause instanceof Error && cause.name === 'AbortError';
  const detail = cause instanceof Error ? `${cause.name} : ${cause.message}` : String(cause);
  return new Error(
    abandon
      ? 'La base met trop de temps à répondre. Vérifiez votre connexion, puis réessayez.'
      : `La base n'a pas pu être jointe. Vérifiez votre connexion, puis réessayez. (${detail})`,
  );
}

async function rest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = accessToken();
  const lecture = LECTURE.test(init.method ?? 'GET');
  let res: Response;

  const tenter = async (): Promise<Response> => {
    const arret = new AbortController();
    const minuterie = setTimeout(() => arret.abort(), DELAI_MAX);
    try {
      return await fetch(`${URL_BASE}/rest/v1/${path}`, {
        ...init,
        signal: arret.signal,
        headers: {
          apikey: ANON_KEY,
          Authorization: `Bearer ${token ?? ANON_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
          ...(init.headers ?? {}),
        },
      });
    } finally {
      clearTimeout(minuterie);
    }
  };

  try {
    res = await tenter();
  } catch (cause) {
    /*
     * Une lecture repart une fois. Un réseau mobile qui hoquette n'a pas à
     * coûter une page vide, et relire deux fois le catalogue ne change rien à
     * la base. Une écriture, elle, ne se rejoue pas : on ne sait pas si la
     * première est passée, et une commande enregistrée deux fois se voit.
     */
    if (lecture) {
      try {
        res = await tenter();
      } catch (secondCause) {
        throw erreurReseau(secondCause);
      }
    } else {
      throw erreurReseau(cause);
    }
  }
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    if (res.status === 401 || res.status === 403) {
      throw new Error(
        "Enregistrement refusé par la base : votre session d'administration a expiré. " +
          'Quittez puis reconnectez-vous, votre saisie est conservée.',
      );
    }
    throw new Error(`Supabase : ${res.status} ${body}`);
  }
  if (res.status === 204) return undefined as T;
  // « return=minimal » répond 201 sans contenu : demander du JSON à un corps
  // vide lèverait une erreur alors que l'écriture a réussi.
  const texte = await res.text();
  if (!texte) return undefined as T;
  return JSON.parse(texte) as T;
}

/* ── Correspondance colonnes Postgres ⇄ types TypeScript ─────────────── */

type Row = Record<string, any>;

/*
 * ─────────────────────────────────────────────────────────────
 *  LES CONVERTISSEURS SONT EXPORTÉS
 * ─────────────────────────────────────────────────────────────
 *  Ils traduisent une ligne de base vers ce que les écrans attendent, et
 *  retour. L'adaptateur Cloudflare s'en sert AUSSI : le Worker rend des
 *  lignes de la même forme, et deux jeux de convertisseurs finiraient par
 *  se contredire — un champ ajouté ici, oublié là, et une fiche perdrait
 *  sa mesure ou son nuancier selon le fournisseur de base. Un seul jeu,
 *  deux transports.
 */
export const toProduct = (r: Row): Product => ({
  id: r.id,
  slug: r.slug,
  name: r.name,
  description: r.description ?? '',
  price: r.price,
  compareAtPrice: r.compare_at_price,
  category: r.category,
  // Les repères « seed:… » sont retraduits, les photos de la boutique gardées,
  // et les adresses d'anciennes publications écartées. Voir lib/image.
  images: fromStoredImages(r.images, r.id, SEED_IMAGES[r.id]),
  /*
   * Aperçus légers : ce que la boutique affiche dans sa grille. Ils suivent
   * exactement les photos, place pour place, et passent par les mêmes
   * repères — une pièce livrée avec le site garde ainsi son propre aperçu
   * (voir lib/apercu) au lieu d'en stocker un second en base.
   *
   * Colonne absente avant la mise à jour SQL : la vignette retombe alors
   * sur la grande photo, comme avant.
   */
  thumbnails: fromStoredThumbnails(r.thumbnails, r.id, SEED_IMAGES[r.id]),
  // Compté par la base : voir Product.imagesCount.
  imagesCount: typeof r.images_count === 'number' ? r.images_count : undefined,
  variants: r.variants ?? [],
  stock: r.stock,
  status: r.status,
  isNew: r.is_new ?? false,
  isPopular: r.is_popular ?? false,
  otherColorsAvailable: r.other_colors_available ?? false,
  // Colonne absente avant la mise à jour SQL : l'article reste « sur
  // commande », ce qui était le cas de tout le catalogue jusque-là.
  readyToShip: r.ready_to_ship === true,
  colorChartId: r.color_chart_id ?? null,
  // Colonne absente tant que la mise à jour SQL n'est pas passée : l'article
  // garde alors simplement son prix unique.
  optionPrices:
    r.option_prices && typeof r.option_prices === 'object' ? r.option_prices : undefined,
  wholesaleLot:
    r.wholesale_lot && typeof r.wholesale_lot === 'object' ? r.wholesale_lot : null,
  priceDizaine: typeof r.price_dizaine === 'number' ? r.price_dizaine : null,
  measurements: Array.isArray(r.measurements) ? r.measurements : [],
  createdAt: r.created_at,
});

export const fromProduct = (p: Product): Row => ({
  id: p.id,
  slug: p.slug,
  name: p.name,
  description: p.description,
  price: p.price,
  compare_at_price: p.compareAtPrice ?? null,
  category: p.category,
  // On n'enregistre jamais l'adresse d'une photo livrée avec le site : elle
  // change à chaque publication, et les fiches se retrouveraient sans photo.
  images: toStoredImages(p.images, p.id, SEED_IMAGES[p.id]),
  // Mêmes repères que les photos : voir toStoredImages.
  thumbnails: toStoredImages(p.thumbnails ?? [], p.id, SEED_IMAGES[p.id]),
  variants: p.variants,
  stock: p.stock,
  status: p.status,
  is_new: p.isNew ?? false,
  is_popular: p.isPopular ?? false,
  other_colors_available: p.otherColorsAvailable ?? false,
  ready_to_ship: p.readyToShip ?? false,
  color_chart_id: p.colorChartId ?? null,
  option_prices: p.optionPrices ?? {},
  price_dizaine: p.priceDizaine ?? null,
  wholesale_lot: p.wholesaleLot ?? null,
  measurements: p.measurements ?? [],
});

/**
 * Intitulés lisibles de la zone de livraison et du moyen de paiement.
 *
 * La fonction serveur n'a que les identifiants (« city », « orange_money ») :
 * les libellés vivent dans la configuration du site, et le navigateur ne les
 * envoie pas — on ne fait confiance qu'aux identifiants. On les résout donc à
 * la lecture, ce qui répare aussi les commandes déjà enregistrées.
 */
const zoneLabel = (id: string, stocke?: string): string =>
  DELIVERY_ZONES.find((z) => z.id === id)?.label ?? stocke ?? id;

const paiementLabel = (id: string, stocke?: string): string =>
  PAYMENT_METHODS.find((m) => m.id === id)?.label ?? stocke ?? id;

/*
 * Colonnes arrivées APRÈS la première mise en place de la base.
 *
 * Tant que supabase/mise-a-jour.sql n'a pas été passé, elles n'existent pas et
 * PostgREST refuse l'enregistrement entier. On réessaie donc sans elles, pour
 * que le reste passe — mais JAMAIS en silence : si la boutique avait saisi
 * quelque chose dedans, sa saisie n'est pas enregistrée, et le lui cacher
 * derrière un « c'est enregistré » lui ferait retaper la même chose sans
 * jamais comprendre pourquoi elle disparaît.
 */
interface ColonneRecente {
  colonne: string;
  etiquette: string;
}

/**
 * La base a-t-elle refusé la requête parce qu'une de ces colonnes n'existe
 * pas encore ? PostgREST répond alors « 400 … column products.x does not
 * exist ». Tout le reste — réseau coupé, base muette — n'est pas de cet
 * ordre et doit remonter tel quel.
 */
function colonneAbsente(erreur: unknown, ...colonnes: string[]): boolean {
  const message = (erreur instanceof Error ? erreur.message : String(erreur)).toLowerCase();
  if (!message.includes('does not exist') && !message.includes('42703')) return false;
  return colonnes.some((c) => message.includes(c));
}

const aDuContenu = (valeur: unknown): boolean =>
  Array.isArray(valeur) ? valeur.length > 0 : valeur !== null && valeur !== undefined && valeur !== '';

/**
 * Enregistre `colonnes`, en retirant une à une les colonnes récentes que la
 * base ne connaît pas encore. Lève si une colonne retirée portait une valeur.
 */
async function enregistrerSansColonnesAbsentes<T>(
  envoyer: (corps: Row) => Promise<T>,
  colonnes: Row,
  recentes: readonly ColonneRecente[],
): Promise<T> {
  let corps: Row = { ...colonnes };
  const retirees: ColonneRecente[] = [];
  let resultat: T | undefined;

  // PostgREST ne signale qu'une colonne manquante à la fois : on boucle.
  for (let essai = 0; essai <= recentes.length; essai += 1) {
    try {
      resultat = await envoyer(corps);
      break;
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      const manquante = recentes.find(
        (c) => !retirees.includes(c) && message.toLowerCase().includes(c.colonne),
      );
      if (!manquante) throw error;
      retirees.push(manquante);
      const { [manquante.colonne]: _absente, ...reste } = corps;
      corps = reste;
    }
  }

  const perdues = retirees.filter((c) => aDuContenu(colonnes[c.colonne]));
  if (perdues.length) {
    /*
     * Formulation volontairement neutre : le panneau qui affiche ce message
     * est titré « Enregistrement impossible », et écrire « le reste a bien
     * été enregistré » juste en dessous se contredirait. On nomme ce qui
     * n'est pas passé, puis on rassure sur le reste.
     */
    throw new Error(
      `Non enregistré : ${perdues.map((c) => c.etiquette).join(', ')}. ` +
        "Votre base n'a pas encore reçu la mise à jour — le reste, lui, est bien passé. " +
        'Ouvrez Supabase → SQL Editor, exécutez supabase/mise-a-jour.sql, puis réessayez.',
    );
  }
  return resultat as T;
}

/**
 * Mise à la corbeille ou restauration, en une seule requête.
 *
 * La colonne `deleted_at` est arrivée après la première mise en place de la
 * base : si elle manque, on le dit clairement plutôt que de laisser croire
 * que la commande a été rangée quelque part.
 */
async function corbeille(table: string, ids: string[], trashed: boolean): Promise<void> {
  if (!ids.length) return;
  try {
    await rest(`${table}?id=in.(${ids.join(',')})`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ deleted_at: trashed ? new Date().toISOString() : null }),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (!/deleted_at/i.test(message)) throw error;
    throw new Error(
      "La corbeille n'est pas encore installée dans la base. Passez supabase/mise-a-jour.sql dans le SQL editor de Supabase, puis réessayez.",
    );
  }
}

export const toOrder = (r: Row): Order => ({
  id: r.id,
  orderNumber: r.order_number,
  customerName: r.customer_name,
  phone: r.phone,
  address: r.address ?? '',
  city: r.city ?? '',
  note: r.note ?? undefined,
  // Colonne absente tant que la mise à jour SQL n'est pas passée : la
  // boutique fonctionne sans, simplement sans frais de traitement.
  serviceFee: Number(r.service_fee ?? 0) || 0,
  deliveryZoneId: r.delivery_zone_id,
  deliveryLabel: zoneLabel(r.delivery_zone_id, r.delivery_label),
  deliveryFee: r.delivery_fee,
  deliveryFeeBeforePromotion: r.delivery_fee_before_promotion ?? null,
  subtotal: r.subtotal,
  discount: r.discount ?? 0,
  promotionLabel: r.promotion_label ?? null,
  promoCode: r.promo_code ?? '',
  total: r.total,
  paymentMethod: r.payment_method,
  paymentMethodLabel: paiementLabel(r.payment_method, r.payment_method_label),
  paymentStatus: r.payment_status,
  orderStatus: r.order_status,
  items: (r.order_items ?? []).map((i: Row) => ({
    productId: i.product_id,
    name: i.name,
    quantity: i.quantity,
    unitPrice: i.unit_price,
    options: i.options ?? {},
  })),
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  deletedAt: r.deleted_at ?? null,
});

export const toShein = (r: Row): SheinRequest => ({
  id: r.id,
  requestNumber: r.request_number,
  customerName: r.customer_name,
  phone: r.phone,
  note: r.note ?? undefined,
  items: (r.shein_items ?? []).map((i: Row) => ({
    productUrl: i.product_url ?? '',
    reference: i.reference ?? '',
    size: i.size ?? '',
    color: i.color ?? '',
    quantity: i.quantity,
    displayedPrice: i.displayed_price ?? '',
    priceAmount: i.price_amount ?? null,
    priceCurrency: i.price_currency ?? 'XOF',
    screenshotName: i.image ?? undefined,
  })),
  status: r.status,
  quotedTotal: r.quoted_total,
  groupingId: r.grouping_id ?? null,
  quote: r.quote ?? null,
  deliveryOptionId: r.delivery_option_id ?? '',
  isStudent: r.is_student ?? false,
  promoCode: r.promo_code ?? '',
  platform:
    r.platform === 'shein' ||
    r.platform === 'alibaba' ||
    r.platform === 'temu' ||
    r.platform === '1688' ||
    r.platform === 'amazon' ||
    r.platform === 'mixed'
      ? r.platform
      : undefined,
  alibabaTransitMode:
    r.alibaba_transit_mode === 'express_avion' ||
    r.alibaba_transit_mode === 'alibaba_express' ||
    r.alibaba_transit_mode === 'fret_maritime' ||
    r.alibaba_transit_mode === 'temu_express'
      ? r.alibaba_transit_mode
      : undefined,
  currencyAmount: typeof r.currency_amount === 'number' ? r.currency_amount : null,
  usdRateApplied: typeof r.usd_rate_applied === 'number' ? r.usd_rate_applied : undefined,
  city: r.city ?? undefined,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  deletedAt: r.deleted_at ?? null,
});

export const toGrouping = (r: Row): Grouping => ({
  id: r.id,
  reference: r.reference,
  destination: r.destination ?? '',
  // Colonne absente tant que la mise à jour SQL n'est pas passée : le
  // groupage vit sans, simplement sans date d'ouverture affichée.
  openingDate: r.opening_date ?? '',
  closingDate: r.closing_date ?? '',
  maxOrders: r.max_orders,
  minOrders: r.min_orders,
  reservedCount: r.reserved_count ?? 0,
  manualOrderCount: r.manual_order_count ?? 0,
  logisticsCost: r.logistics_cost,
  status: r.status,
  note: r.note ?? undefined,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export const fromGrouping = (g: Grouping): Row => ({
  id: g.id,
  reference: g.reference,
  destination: g.destination,
  opening_date: g.openingDate || null,
  closing_date: g.closingDate || null,
  max_orders: g.maxOrders,
  min_orders: g.minOrders,
  reserved_count: g.reservedCount,
  manual_order_count: g.manualOrderCount,
  logistics_cost: g.logisticsCost,
  status: g.status,
  note: g.note ?? null,
  updated_at: new Date().toISOString(),
});

const ORDER_SELECT = '*,order_items(*)';
const SHEIN_SELECT = '*,shein_items(*)';

/**
 * Une ligne `settings` de la base vers ce que les écrans attendent.
 *
 * SORTIE DE getSettings POUR ÊTRE PARTAGÉE. Elle y était enfermée, et
 * l'adaptateur Cloudflare passait donc la ligne brute à normalizeSettings —
 * qui attend des noms en deliveryFees, pas en delivery_fees. Résultat : TOUS
 * les réglages retombaient sur leurs valeurs par défaut. La boutique
 * affichait « à confirmer » là où la base disait 1 500 F, et les paliers
 * SHEIN disparaissaient.
 *
 * Le défaut n'a pas pu se voir pendant deux mois : le site ne tournait pas
 * encore sur Cloudflare. C'est la règle du jeu unique de convertisseurs,
 * déjà appliquée aux fiches et aux commandes, qui manquait ici.
 */
export const toSettings = (r: Row): StoreSettings => {
  /** La ligne a-t-elle déjà été enregistrée depuis l'admin ? */
  const configured = Boolean(r.pricing && Object.keys(r.pricing).length);
  return {
      /*
       * Un champ vide en base signifie « pas encore renseigné », pas « aucun
       * contact ». Sans ce repli, la ligne créée par schema.sql effaçait le
       * numéro WhatsApp : le site retombait sur « copier puis ouvrir
       * WhatsApp », et le message ne partait plus tout seul.
       */
      whatsappNumber: r.whatsapp_number?.trim() || WHATSAPP_NUMBER,
      whatsappLink: r.whatsapp_link?.trim() || WHATSAPP_LINK,
      nextGroupingOpening: r.next_grouping_opening ?? '',
      nextGroupingDate: r.next_grouping_date ?? '',
      waveNumber: r.wave_number?.trim() || WAVE_NUMBER,
      orangeMoneyNumber: r.orange_money_number?.trim() || ORANGE_MONEY_NUMBER,
      // Aucun repli : un lien de paiement ne s'invente pas. Colonne absente
      // ou champ vide = le site affiche le numéro à recopier, comme avant.
      waveLink: r.wave_link?.trim() ?? '',
      orangeMoneyLink: r.orange_money_link?.trim() ?? '',
      // Pas de repli ici : le montant de la livraison est appliqué par la
      // fonction serveur à partir de cette même colonne. Inventer une valeur
      // côté navigateur ferait afficher des frais que la commande ne compte
      // pas. Une zone sans tarif reste « à confirmer ».
      deliveryFees: r.delivery_fees ?? {},
      announcement: r.announcement ?? '',
      // Colonne absente = aucune tranche, donc aucun frais. On n'installe pas
      // de grille par défaut sur une boutique déjà en service : des frais qui
      // apparaissent tout seuls sur une commande, cela ne se fait pas.
      // La ligne créée par schema.sql arrive avec `{}` dans ces colonnes :
      // on les complète champ par champ, sinon l'admin plante à l'affichage.
      pricing: normalizePricing(r.pricing),
      alertThresholds: normalizeAlertThresholds(r.alert_thresholds),
      // Tableau vide : sur une ligne jamais enregistrée depuis l'admin, cela
      // veut dire « pas encore configuré » → on installe les offres livrées
      // avec le site. Une fois un enregistrement fait, un tableau vide
      // signifie vraiment « aucune offre » et on le respecte.
      promotions:
        Array.isArray(r.promotions) && (r.promotions.length || configured)
          ? normalizePromotions(r.promotions)
          : DEFAULT_PROMOTIONS,
      // Colonne absente tant que la mise à jour SQL n'est pas passée : la
      // boutique fonctionne sans, simplement sans avis publiés.
      reviews: Array.isArray(r.reviews) ? (r.reviews as StoreSettings['reviews']) : [],
      // Même raison : tant que la colonne n'existe pas, la page FAQ
      // affiche les questions livrées avec le site.
      faq: Array.isArray(r.faq) ? (r.faq as StoreSettings['faq']) : [],
      /*
       * Le groupe WhatsApp.
       *
       * Ces champs existaient dans le type mais n'étaient NI lus NI
       * écrits : la boutique affichait donc toujours le lien écrit dans
       * le code, sans pouvoir le changer. Ils font maintenant l'aller
       * comme le retour.
       */
      ...(() => {
        const g = (r.whatsapp_group ?? {}) as Record<string, unknown>;
        return {
          whatsappGroupLink: typeof g.link === 'string' ? g.link : '',
          whatsappGroupTitle: typeof g.title === 'string' ? g.title : '',
          whatsappGroupSubtitle: typeof g.subtitle === 'string' ? g.subtitle : '',
          whatsappGroupBadge: typeof g.badge === 'string' ? g.badge : '',
          whatsappGroupActive: g.active !== false,
        };
      })(),
  } satisfies StoreSettings;
};

export const supabaseAdapter: DataSource = {
  mode: 'supabase',

  async listProducts() {
    /*
     * ─────────────────────────────────────────────────────────────
     *  LA BOUTIQUE NE TÉLÉCHARGE PLUS LES GRANDES PHOTOS
     * ─────────────────────────────────────────────────────────────
     *  Les photos téléversées depuis l'administration sont enregistrées
     *  dans la ligne du produit, en clair. Une seule pèse entre 170 et
     *  300 Ko : trente articles, et la grille de la boutique attendait
     *  plusieurs mégaoctets avant d'afficher sa première vignette.
     *
     *  On demande donc les aperçus (26 à 47 Ko) et pas les photos. La
     *  grande arrive plus tard, à l'ouverture d'une fiche seulement —
     *  voir getProductImages.
     *
     *  La liste ci-dessous est exactement ce que `toProduct` consomme. Une
     *  colonne ajoutée plus tard devra être ajoutée ici aussi — sinon elle
     *  arrivera vide, et la fiche le montrera tout de suite.
     */
    const communes = [
      'id',
      'slug',
      'name',
      'description',
      'price',
      'compare_at_price',
      'category',
      'variants',
      'option_prices',
      'stock',
      'status',
      'is_new',
      'is_popular',
      'other_colors_available',
      'ready_to_ship',
      'color_chart_id',
      'measurements',
      'created_at',
    ];
    const demander = (colonnes: string[]) =>
      rest<Row[]>(
        'products?select=' + colonnes.join(',') + '&order=created_at.desc',
      );
    const supplementaires = ['price_dizaine', 'wholesale_lot'];
    const demanderAvecOptions = async (colonnes: string[]): Promise<Row[]> => {
      try {
        return await demander([...colonnes, ...supplementaires]);
      } catch (erreur) {
        if (!colonneAbsente(erreur, ...supplementaires)) throw erreur;
        return demander(colonnes);
      }
    };

    let rows: Row[];
    try {
      /*
       * `thumbnail` — au singulier — est le PREMIER aperçu, calculé par la
       * base. C'est le seul que la grille affiche : demander les autres
       * ferait voyager quatre images pour une fiche qui en montre une.
       */
      rows = await demanderAvecOptions([...communes, 'thumbnail', 'images_count']);
    } catch (erreur) {
      /*
       * Colonnes absentes tant que la mise à jour SQL n'est pas passée :
       * PostgREST refuse alors la requête entière. On retombe sur
       * l'ancienne façon de faire — plus lourde, mais la boutique
       * s'affiche, ce qui compte davantage.
       *
       * Une panne de réseau, en revanche, se propage telle quelle : la
       * réessayer avec d'autres colonnes ne la réparerait pas et ne ferait
       * que doubler l'attente avant que la cliente soit prévenue.
       */
      if (!colonneAbsente(erreur, 'thumbnail', 'thumbnails', 'images_count')) throw erreur;
      // Mise à jour 30 pas encore passée : on retente avec la 29, puis sans rien.
      try {
        rows = await demanderAvecOptions([...communes, 'thumbnails', 'images_count']);
      } catch (secondeErreur) {
        if (!colonneAbsente(secondeErreur, 'thumbnails', 'images_count')) throw secondeErreur;
        return (await demanderAvecOptions([...communes, 'images'])).map(toProduct);
      }
    }

    /*
     * Une fiche qui n'a pas encore d'aperçu (photo téléversée avant cette
     * mise à jour) n'aurait aucune image à montrer. On va chercher les
     * siennes, et elles seules. Le bouton « Générer les aperçus » de
     * l'administration fait disparaître ce rattrapage pour de bon.
     */
    // Une ligne porte soit `thumbnail` (le premier aperçu, mise à jour 30),
    // soit `thumbnails` (la liste complète, mise à jour 29).
    const apercus = (r: Row): string[] => {
      if (typeof r.thumbnail === 'string' && r.thumbnail.trim()) return [r.thumbnail];
      return Array.isArray(r.thumbnails)
        ? (r.thumbnails as unknown[]).filter(
            (s): s is string => typeof s === 'string' && Boolean(s.trim()),
          )
        : [];
    };
    for (const r of rows) r.thumbnails = apercus(r);

    const aCompleter = rows.filter(
      (r) => (r.images_count ?? 0) > 0 && (r.thumbnails as string[]).length === 0,
    );
    if (aCompleter.length > 0) {
      const ids = aCompleter.map((r) => encodeURIComponent(String(r.id))).join(',');
      try {
        const photos = await rest<Row[]>(`products?select=id,images&id=in.(${ids})`);
        const parId = new Map(photos.map((p) => [p.id, p.images]));
        for (const r of aCompleter) r.images = parId.get(r.id) ?? [];
      } catch {
        /*
         * Ce rattrapage est un SUPPLÉMENT : il va chercher les photos des
         * fiches qui n'ont pas encore d'aperçu. Son échec ne doit pas
         * emporter le catalogue entier — c'est pourtant ce qui se passait,
         * et la boutique se retrouvait vide alors que les articles étaient
         * arrivés. On garde ce qu'on a : les pièces livrées avec le site
         * gardent leur photo, les autres s'afficheront sous leur nom.
         */
        for (const r of aCompleter) r.images = [];
      }
    }

    return rows.map((r) => {
      const produit = toProduct(r);
      /*
       * Cette fiche a des photos, mais on ne les a pas demandées : elle a
       * déjà ses aperçus. Il ne faut surtout PAS lui prêter les photos
       * livrées avec le site — ce serait montrer une autre pièce que celle
       * que la boutique vend. On laisse la liste vide : la fiche ira
       * chercher les vraies à son ouverture.
       *
       * Le jour où la base refuse ce supplément, le rattrapage ci-dessus
       * pose une liste vide plutôt que de laisser la colonne absente : la
       * fiche retombe alors sur la photo livrée avec le site, et la
       * boutique garde ses vignettes.
       */
      const allegee = r.images === undefined && (r.images_count ?? 0) > 0;
      return allegee ? { ...produit, images: [] } : produit;
    });
  },

  /*
   * Les grandes photos d'une fiche, demandées quand la cliente l'ouvre.
   *
   * C'est le seul moment où ces centaines de kilo-octets ont une raison de
   * traverser le réseau : on regarde vraiment un tissu.
   */
  async getProductImages(productId) {
    const rows = await rest<Row[]>(
      `products?select=id,images&id=eq.${encodeURIComponent(productId)}&limit=1`,
    );
    const row = rows[0];
    return row ? fromStoredImages(row.images, String(row.id), SEED_IMAGES[String(row.id)]) : [];
  },

  async saveProduct(product) {
    const corps = fromProduct(product);
    const envoyer = (r: Row) =>
      rest<Row[]>('products?on_conflict=id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify(r),
      });
    /*
     * Deux colonnes sont arrivées après la première mise en place de la base.
     * Sans la mise à jour SQL, PostgREST refuse TOUTE la fiche à cause d'une
     * seule d'entre elles. On réessaie donc sans, et si le contenu écarté
     * n'était pas vide, on le dit clairement — plutôt que d'annoncer un
     * enregistrement réussi qui a perdu quelque chose en route.
     */
    const rows = await enregistrerSansColonnesAbsentes(envoyer, corps, [
      { colonne: 'measurements', etiquette: 'les mesures de la pièce' },
      { colonne: 'option_prices', etiquette: 'les prix par option' },
      { colonne: 'price_dizaine', etiquette: 'le prix gros dizaine' },
      { colonne: 'wholesale_lot', etiquette: 'le prix gros douzaine' },
      { colonne: 'ready_to_ship', etiquette: 'la disponibilité immédiate' },
      { colonne: 'thumbnails', etiquette: 'les aperçus des photos' },
    ]);
    return toProduct(rows[0]);
  },

  async deleteProduct(id) {
    await rest(`products?id=eq.${id}`, { method: 'DELETE' });
  },

  async createOrder(draft: OrderDraft) {
    // Le serveur recalcule les prix : le navigateur n'envoie aucun montant.
    const row = await rest<Row>('rpc/create_order', {
      method: 'POST',
      body: JSON.stringify({
        p_customer_name: draft.customerName,
        // Le numéro part normalisé (221…), comme il est enregistré côté
        // navigateur pour retrouver la commande. Sans ça, « 78 107 16 04 »
        // et « 221781071604 » désignent la même cliente sans jamais se
        // correspondre, et le récapitulatif devient introuvable.
        p_phone: normalizePhone(draft.phone),
        p_address: draft.address,
        p_city: draft.city,
        p_note: draft.note ?? null,
        p_delivery_zone_id: draft.deliveryZoneId,
        p_payment_method: draft.paymentMethod,
        p_promo_code: draft.promoCode,
        p_is_student: draft.isStudent,
        p_items: draft.items.map((i) => ({
          product_id: i.productId,
          quantity: i.quantity,
          options: i.options,
        })),
      }),
    });
    return toOrder(row);
  },

  async listOrders() {
    const rows = await rest<Row[]>(`orders?select=${ORDER_SELECT}&order=created_at.desc`);
    return rows.map(toOrder);
  },

  async findOrder(orderNumber, phone) {
    const row = await rest<Row>('rpc/find_order', {
      method: 'POST',
      body: JSON.stringify({ p_order_number: orderNumber.trim(), p_phone: phone }),
    });
    return row ? toOrder(row) : null;
  },

  async updateOrder(id, patch) {
    const body: Row = { updated_at: new Date().toISOString() };
    if (patch.orderStatus) body.order_status = patch.orderStatus;
    if (patch.paymentStatus) body.payment_status = patch.paymentStatus;
    if (patch.deliveryFee !== undefined) body.delivery_fee = patch.deliveryFee;
    if (patch.note !== undefined) body.note = patch.note;
    // Coordonnées. Le numéro est normalisé comme à la création, sans quoi la
    // page Suivi ne retrouverait plus la commande avec le numéro corrigé.
    if (patch.customerName !== undefined) body.customer_name = patch.customerName;
    if (patch.phone !== undefined) body.phone = normalizePhone(patch.phone);
    if (patch.address !== undefined) body.address = patch.address;
    if (patch.city !== undefined) body.city = patch.city;
    const rows = await rest<Row[]>(`orders?id=eq.${id}&select=${ORDER_SELECT}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
    return toOrder(rows[0]);
  },

  async updateOrdersTrash(ids, trashed) {
    await corbeille('orders', ids, trashed);
  },

  async deleteOrders(ids) {
    if (!ids.length) return;
    await rest(`orders?id=in.(${ids.join(',')})`, { method: 'DELETE' });
  },

  async createSheinRequest(draft: SheinDraft) {
    const row = await rest<Row>('rpc/create_shein_request', {
      method: 'POST',
      body: JSON.stringify({
        p_customer_name: draft.customerName,
        p_phone: normalizePhone(draft.phone),
        p_note: draft.note ?? null,
        p_delivery_option_id: draft.deliveryOptionId,
        p_is_student: draft.isStudent,
        p_promo_code: draft.promoCode,
        p_items: draft.items.map((i) => ({
          product_url: i.productUrl,
          reference: i.reference,
          size: i.size,
          color: i.color,
          quantity: i.quantity,
          displayed_price: i.displayedPrice,
          price_amount: i.priceAmount,
          price_currency: i.priceCurrency,
          image: i.screenshotName ?? null,
        })),
      }),
    });
    return toShein(row);
  },

  async listSheinRequests() {
    const rows = await rest<Row[]>(`shein_requests?select=${SHEIN_SELECT}&order=created_at.desc`);
    return rows.map(toShein);
  },

  async findSheinRequest(requestNumber, phone) {
    const row = await rest<Row>('rpc/find_shein_request', {
      method: 'POST',
      body: JSON.stringify({ p_request_number: requestNumber.trim(), p_phone: phone }),
    });
    return row ? toShein(row) : null;
  },

  async updateSheinRequest(id, patch) {
    const body: Row = { updated_at: new Date().toISOString() };
    if (patch.status) body.status = patch.status;
    if (patch.quotedTotal !== undefined) body.quoted_total = patch.quotedTotal;
    if (patch.note !== undefined) body.note = patch.note;
    if (patch.customerName !== undefined) body.customer_name = patch.customerName;
    if (patch.phone !== undefined) body.phone = normalizePhone(patch.phone);
    if (patch.city !== undefined) body.city = patch.city;
    const envoyer = (corps: Row) =>
      rest<Row[]>(`shein_requests?id=eq.${id}&select=${SHEIN_SELECT}`, {
        method: 'PATCH',
        body: JSON.stringify(corps),
      });
    const rows = await enregistrerSansColonnesAbsentes(envoyer, body, [
      { colonne: 'city', etiquette: 'la ville de livraison' },
    ]);
    return toShein(rows[0]);
  },

  async listGroupings() {
    const rows = await rest<Row[]>('groupings?select=*&order=reference.desc');
    return rows.map(toGrouping);
  },

  async saveGrouping(grouping) {
    const envoyer = (corps: Row) =>
      rest<Row[]>('groupings?on_conflict=id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify(corps),
      });

    const rows = await enregistrerSansColonnesAbsentes(envoyer, fromGrouping(grouping), [
      { colonne: 'opening_date', etiquette: "la date d'ouverture des inscriptions" },
    ]);
    return toGrouping(rows[0]);
  },

  async deleteGrouping(id) {
    await rest(`groupings?id=eq.${id}`, { method: 'DELETE' });
  },

  async transferRequests(fromGroupingId, toGroupingId) {
    const row = await rest<number>('rpc/transfer_shein_requests', {
      method: 'POST',
      body: JSON.stringify({ p_from: fromGroupingId, p_to: toGroupingId }),
    });
    return Number(row ?? 0);
  },

  async updateSheinTrash(ids, trashed) {
    await corbeille('shein_requests', ids, trashed);
  },

  async deleteSheinRequests(ids) {
    if (!ids.length) return;
    await rest(`shein_requests?id=in.(${ids.join(',')})`, { method: 'DELETE' });
  },

  async getSettings() {
    const rows = await rest<Row[]>('settings?select=*&id=eq.1');
    return toSettings(rows[0] ?? {});
  },
  async saveSettings(settings) {
    const colonnes: Row = {
      id: 1,
      whatsapp_number: settings.whatsappNumber,
      whatsapp_link: settings.whatsappLink,
      next_grouping_opening: settings.nextGroupingOpening || null,
      next_grouping_date: settings.nextGroupingDate || null,
      wave_number: settings.waveNumber,
      orange_money_number: settings.orangeMoneyNumber,
      wave_link: settings.waveLink,
      orange_money_link: settings.orangeMoneyLink,
      delivery_fees: settings.deliveryFees,
      announcement: settings.announcement,
      pricing: settings.pricing,
      promotions: settings.promotions,
      alert_thresholds: settings.alertThresholds,
      reviews: settings.reviews,
      faq: settings.faq,
      whatsapp_group: {
        link: settings.whatsappGroupLink ?? '',
        title: settings.whatsappGroupTitle ?? '',
        subtitle: settings.whatsappGroupSubtitle ?? '',
        badge: settings.whatsappGroupBadge ?? '',
        active: settings.whatsappGroupActive !== false,
      },
    };

    const envoyer = (corps: Row) =>
      rest('settings?on_conflict=id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(corps),
      });

    await enregistrerSansColonnesAbsentes(envoyer, colonnes, [
      { colonne: 'reviews', etiquette: 'les avis clientes' },
      { colonne: 'faq', etiquette: 'les questions fréquentes' },
      { colonne: 'next_grouping_opening', etiquette: "la date d'ouverture des inscriptions" },
      { colonne: 'wave_link', etiquette: 'le lien de paiement Wave' },
      { colonne: 'orange_money_link', etiquette: 'le lien de paiement Orange Money' },
    ]);
    return settings;
  },

  /*
   * Fréquentation. La table `visits` n'accepte que l'insertion côté public :
   * personne ne peut lire les visites depuis le site, et la ligne écrite ne
   * contient ni adresse IP, ni nom, ni cookie de pistage — un identifiant de
   * navigateur tiré au hasard, la page, l'heure.
   */
  async recordVisit(path, visitor) {
    try {
      await rest('visits', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ visitor, path: path.slice(0, 120) }),
      });
    } catch {
      // Une visite non comptée n'est pas un incident : la cliente ne doit
      // rien en voir, et surtout pas un message d'erreur.
    }
  },

  /*
   * Alerte « nouvelle commande ».
   *
   * Tout se passe côté base : le déclencheur installé par mise-a-jour.sql
   * envoie le message. Ici on ne fait que lire et écrire le réglage, et
   * demander un test. Le jeton du robot n'est jamais exposé au site public
   * — la table n'accorde aucun droit au rôle anonyme.
   */
  async updateProductVariants(id: string, variants: Product['variants']) {
    await rest(`products?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ variants, updated_at: new Date().toISOString() }),
    });
  },

  async updateProductColorChart(id: string, colorChartId: string | null) {
    await rest(`products?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ color_chart_id: colorChartId }),
    });
  },

  /*
   * Supabase n'est plus la source en service : la boutique est passée sur
   * Cloudflare. Ces trois méthodes existent pour que l'ancien chemin
   * reste compilable et honnête — elles disent qu'elles ne savent pas
   * faire, plutôt que de renvoyer un silence qu'on prendrait pour « pas
   * d'image ».
   */
  async getSiteImage() {
    return null;
  },

  async saveSiteImage() {
    throw new Error("Les images de décor ne sont pas gérées par l'ancien hébergement.");
  },

  async deleteSiteImage() {
    throw new Error("Les images de décor ne sont pas gérées par l'ancien hébergement.");
  },

  async getSiteSon() {
    return null;
  },

  async saveSiteSon() {
    throw new Error("Les sons du site ne sont pas gérés par l'ancien hébergement.");
  },

  async deleteSiteSon() {
    throw new Error("Les sons du site ne sont pas gérés par l'ancien hébergement.");
  },

  async getAlertSettings() {
    try {
      const rows = await rest<Row[]>('alert_settings?select=*&id=eq.1');
      const r = rows[0] ?? {};
      return {
        ntfyTopic: r.ntfy_topic ?? '',
        enabled: Boolean(r.enabled),
        includeCustomer: Boolean(r.include_customer),
      } satisfies AlertSettings;
    } catch (error) {
      throw alerteNonInstallee(error);
    }
  },

  async saveAlertSettings(settings) {
    try {
      await rest('alert_settings?on_conflict=id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({
          id: 1,
          ntfy_topic: settings.ntfyTopic.trim(),
          enabled: settings.enabled,
          include_customer: settings.includeCustomer,
          updated_at: new Date().toISOString(),
        }),
      });
    } catch (error) {
      throw alerteNonInstallee(error);
    }
    return settings;
  },

  async testAlert() {
    let requete: number;
    try {
      requete = await rest<number>('rpc/tester_alerte', {
        method: 'POST',
        body: JSON.stringify({}),
      });
    } catch (error) {
      throw alerteNonInstallee(error);
    }

    /*
     * L'envoi est asynchrone : la base met le message en file, un ouvrier
     * l'expédie, la réponse arrive ensuite. On interroge plutôt que
     * d'annoncer un succès qu'on n'a pas constaté.
     *
     * 25 s d'attente, et non 7 : la base laisse désormais 20 s à Telegram
     * pour répondre (constaté en vrai, la seule poignée de main TLS avait
     * pris 4,9 s). Abandonner au bout de 7 s ferait dire « pas de réponse »
     * alors que le message est encore en route.
     */
    for (let essai = 0; essai < 31; essai += 1) {
      await new Promise((r) => setTimeout(r, 800));
      const reponse = await rest<{ ok: boolean; detail: string } | null>('rpc/resultat_alerte', {
        method: 'POST',
        body: JSON.stringify({ requete }),
      });
      if (reponse) {
        return { ok: Boolean(reponse.ok), enAttente: false, detail: reponse.detail ?? '' };
      }
    }
    return {
      ok: false,
      enAttente: true,
      detail:
        "Telegram n'a pas répondu dans les 25 secondes. Regardez votre téléphone : le message " +
        'est peut-être arrivé quand même. Sinon, réessayez — la connexion est parfois lente.',
    };
  },

  async getVisitStats() {
    try {
      const stats = await rest<VisitStats>('rpc/stats_visites', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      return stats;
    } catch (error) {
      // Tant que la mise à jour SQL n'est pas passée, la fonction n'existe
      // pas encore : on le dit en clair plutôt que d'afficher des zéros qui
      // laisseraient croire que personne n'est venu.
      const message = error instanceof Error ? error.message : '';
      if (/stats_visites|PGRST202|404/i.test(message)) {
        throw new Error(
          "La fréquentation n'est pas encore installée dans votre base. " +
            'Exécutez supabase/mise-a-jour.sql dans Supabase, puis revenez ici.',
        );
      }
      throw error;
    }
  },
};
