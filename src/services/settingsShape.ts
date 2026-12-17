import {
  DEFAULT_ALERT_THRESHOLDS,
  DEFAULT_PRICING,
  DEFAULT_PROMOTIONS,
} from '@/src/config/pricing';
import type { AlertThresholds, PricingConfig, Promotion, StoreSettings } from '@/src/types';

/**
 * Remise en forme des réglages lus depuis une source externe.
 *
 * Pourquoi ce fichier existe : la ligne `settings` créée par schema.sql part
 * avec `pricing = '{}'` et `alert_thresholds = '{}'`. Un simple `?? DEFAULT`
 * ne rattrape pas ça — `{}` n'est ni `null` ni `undefined` — et l'admin
 * plantait alors sur `pricing.tiers.map(...)` (page blanche). Même risque
 * côté localStorage, où un navigateur peut garder des réglages enregistrés
 * avant l'ajout d'un champ.
 *
 * La règle est donc : on complète champ par champ, et une valeur vide
 * (objet sans clés, tableau sans élément) compte comme absente.
 */

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Renvoie la valeur si elle est réellement renseignée, sinon la valeur par défaut. */
function filled<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined) return fallback;
  if (Array.isArray(value)) return (value.length ? value : fallback) as T;
  if (isObject(value)) return (Object.keys(value).length ? value : fallback) as T;
  return value as T;
}

function migrateServiceRubrics(
  raw: PricingConfig['serviceRubrics'] | undefined,
): NonNullable<PricingConfig['serviceRubrics']> {
  if (!Array.isArray(raw)) return DEFAULT_PRICING.serviceRubrics ?? [];
  if (raw.length === 0) return [];

  const hasNewTemu = raw.some((r) => r.id === 'temu-avion' || r.id === 'temu-maritime');
  let next = [...raw];

  if (!hasNewTemu) {
    const legacyTemu = raw.find((r) => r.id === 'temu-standard' && r.perKilo === 9000 && r.flatFee === 1000);
    const legacyEmptyExpress = raw.find((r) => r.id === 'temu-express' && !r.active && r.perKilo === null);
    if (legacyTemu || legacyEmptyExpress) {
      next = next.filter((r) => r.id !== 'temu-standard' && r.id !== 'temu-express');
      const temuDefaults = (DEFAULT_PRICING.serviceRubrics ?? []).filter((r) => r.service === 'TEMU');
      next.push(...temuDefaults);
    }
  }

  if (!next.some((r) => r.service === 'AMAZON')) {
    const amazonDefaults = (DEFAULT_PRICING.serviceRubrics ?? []).filter((r) => r.service === 'AMAZON');
    next.push(...amazonDefaults);
  }

  return next.map((r) => {
    const delayLower = (r.delay ?? '').trim().toLowerCase();
    const isLegacyPlaceholder = delayLower.startsWith('communiqué après validation');
    if (!isLegacyPlaceholder) return r;
    if (r.service === 'TEMU') {
      return { ...r, delay: '5 à 9 jours (10 jours max)' };
    }
    if (r.service === 'AMAZON') {
      return { ...r, delay: '1 semaine maximum' };
    }
    return r;
  });
}

export function normalizePricing(raw: unknown): PricingConfig {
  const p = isObject(raw) ? raw : {};
  return {
    strategy: filled(p.strategy, DEFAULT_PRICING.strategy),
    tiers: filled(p.tiers, DEFAULT_PRICING.tiers),
    valuePercent: {
      ...DEFAULT_PRICING.valuePercent,
      ...(isObject(p.valuePercent) ? p.valuePercent : {}),
    },
    deliveryOptions: filled(p.deliveryOptions, DEFAULT_PRICING.deliveryOptions),
    /*
     * Les rubriques de service : comme les rayons sans frais, une liste
     * VIDE est un choix. Une boutique qui les supprime toutes ne veut
     * plus afficher de grille d'acheminement, et lui réinstaller celles
     * du fichier de départ annulerait sa décision en silence. Absente,
     * en revanche, la clé veut bien dire « réglages enregistrés avant
     * l'arrivée de ce champ » : on reprend la liste de départ.
     */
    serviceRubrics: Array.isArray(p.serviceRubrics)
      ? migrateServiceRubrics(p.serviceRubrics as PricingConfig['serviceRubrics'])
      : (DEFAULT_PRICING.serviceRubrics ?? []),
    conversionRates: filled(p.conversionRates, DEFAULT_PRICING.conversionRates),
    defaultCurrency: filled(p.defaultCurrency, DEFAULT_PRICING.defaultCurrency),
    /*
     * Rayons dispensés de frais : la seule liste où le VIDE est un choix.
     *
     * `filled` remplace un tableau vide par la valeur par défaut, ce qui est
     * la bonne règle partout ailleurs — une grille de tranches vide est un
     * accident. Ici non : une boutique qui décoche tous les rayons veut
     * facturer tout le monde, et lui réinstaller les quinze rayons du
     * fichier de départ annulerait sa décision en silence.
     *
     * Absent, en revanche, veut bien dire absent : les réglages enregistrés
     * avant l'arrivée de ce champ reprennent la liste de départ.
     */
    feeExemptCategories: Array.isArray(p.feeExemptCategories)
      ? (p.feeExemptCategories as string[])
      : (DEFAULT_PRICING.feeExemptCategories ?? []),
  };
}

export function normalizeAlertThresholds(raw: unknown): AlertThresholds {
  const t = isObject(raw) ? raw : {};
  return {
    warning: filled(t.warning, DEFAULT_ALERT_THRESHOLDS.warning),
    almostFull: filled(t.almostFull, DEFAULT_ALERT_THRESHOLDS.almostFull),
  };
}

export function normalizePromotions(raw: unknown): Promotion[] {
  if (!Array.isArray(raw)) return DEFAULT_PROMOTIONS;
  // Un tableau vide est un choix légitime : la boutique a pu supprimer
  // toutes ses offres. On ne les réinstalle donc pas.
  //
  // Les offres enregistrées avant l'ajout du montant minimum n'ont pas le
  // champ : absent vaut « aucun minimum », c'est-à-dire ce qu'elles faisaient
  // déjà. Une offre ne change jamais de sens toute seule.
  return raw.map((promotion) => {
    const p = promotion as Promotion;
    return { ...p, minSubtotal: typeof p?.minSubtotal === 'number' ? p.minSubtotal : null };
  });
}

/** Complète des réglages partiels (base ou navigateur) en réglages utilisables. */
export function normalizeSettings(raw: unknown, base: StoreSettings): StoreSettings {
  const r = isObject(raw) ? raw : {};
  return {
    ...base,
    ...r,
    deliveryFees: isObject(r.deliveryFees) ? (r.deliveryFees as StoreSettings['deliveryFees']) : base.deliveryFees,
    pricing: normalizePricing(r.pricing ?? base.pricing),
    alertThresholds: normalizeAlertThresholds(r.alertThresholds ?? base.alertThresholds),
    promotions: 'promotions' in r ? normalizePromotions(r.promotions) : base.promotions,
  };
}
