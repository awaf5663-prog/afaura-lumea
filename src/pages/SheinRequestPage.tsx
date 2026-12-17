import {
  AlertCircle,
  Calculator,
  Check,
  ImagePlus,
  Layers,
  MapPin,
  Package,
  Plane,
  Plus,
  Ship,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { RappelMesures } from '@/src/components/guide/GuideMesures';
import { ConfirmerEnvoi, type LigneRecap } from '@/src/components/order/ConfirmerEnvoi';
import { PromoCodeField } from '@/src/components/order/PromoCodeField';
import { DevisDemande, type RequestPlatform } from '@/src/components/shein/DevisDemande';
import { GroupingCapacity } from '@/src/components/shein/GroupingCapacity';
import { PromotionNotice } from '@/src/components/shein/PromotionNotice';
import { Button } from '@/src/components/ui/Button';
import { ErrorText, FormRow, Input, Label, Select, Textarea } from '@/src/components/ui/Field';
import { QuantityStepper } from '@/src/components/ui/QuantityStepper';
import { PLATEFORMES, type TransitOptionId } from '@/src/config/plateformes';
import { DEFAULT_PRICING } from '@/src/config/pricing';
import { AMAZON_EUR_RATE, SERVICES_ET } from '@/src/config/site';
import { useGroupings } from '@/src/hooks/useGroupings';
import { useSettings, useWhatsapp } from '@/src/hooks/useSettings';
import { IMAGE_SERVICES, useSiteImage } from '@/src/hooks/useSiteImage';
import { useToast } from '@/src/hooks/useToast';
import { cn } from '@/src/lib/cn';
import { formatFcfa, isValidSenegalPhone, normalizePhone, prettyPhone } from '@/src/lib/format';
import { MAX_UPLOAD_BYTES, compressImage } from '@/src/lib/image';
import { computeQuote } from '@/src/lib/pricing';
import { visiblePromotions } from '@/src/lib/pricing/promotions';
import { Link, useRouter } from '@/src/lib/router';
import { useSeo } from '@/src/lib/seo';
import { STORAGE_KEYS, readJson, writeJson } from '@/src/lib/storage';
import { buildSheinMessage } from '@/src/lib/whatsapp';
import { openWhatsapp } from '@/src/lib/whatsappHandoff';
import { db } from '@/src/services';
import type { PricingConfig, SheinItem } from '@/src/types';

const emptyItem = (currency: string): SheinItem => ({
  productUrl: '',
  reference: '',
  size: '',
  color: '',
  quantity: 1,
  displayedPrice: '',
  priceAmount: null,
  priceCurrency: currency,
});

const CURRENCY_LABELS: Record<string, string> = {
  XOF: 'FCFA',
  EUR: '€',
  USD: '$',
};

function priceLabel(amount: number | null, currency: string): string {
  if (amount === null) return '';
  const symbol = CURRENCY_LABELS[currency] ?? currency;
  return `${amount.toLocaleString('fr-FR')} ${symbol}`;
}

export function SheinRequestPage() {
  const { navigate, search } = useRouter();
  const { notify } = useToast();
  const { settings } = useSettings();
  const whatsapp = useWhatsapp();
  const { active, displayed } = useGroupings();
  const fondServices = useSiteImage(IMAGE_SERVICES);

  const rawPricing = settings?.pricing ?? DEFAULT_PRICING;
  const currencies = useMemo(() => Object.keys(rawPricing.conversionRates ?? { XOF: 1 }), [rawPricing]);
  const defaultCurrency = rawPricing.defaultCurrency ?? 'EUR';

  const paramPlateforme = search.get('plateforme');
  const paramMode = search.get('mode');
  const paramMontant = search.get('montant');
  const paramDevise = search.get('devise');
  const paramLivraison = search.get('livraison');

  const [platform, setPlatform] = useState<RequestPlatform>(() =>
    paramPlateforme === 'alibaba' ||
    paramPlateforme === 'temu' ||
    paramPlateforme === '1688' ||
    paramPlateforme === 'amazon' ||
    paramPlateforme === 'mixed'
      ? paramPlateforme
      : 'shein',
  );
  const [alibabaTransitMode, setAlibabaTransitMode] = useState<TransitOptionId>(() =>
    paramMode === 'alibaba_express' ||
    paramMode === 'fret_maritime' ||
    paramMode === 'temu_express' ||
    paramMode === 'express_avion'
      ? paramMode
      : 'express_avion',
  );
  const [usdAmount, setUsdAmount] = useState(() => (paramMontant && Number(paramMontant) > 0 ? paramMontant : ''));
  const [basketCurrency, setBasketCurrency] = useState<'USD' | 'EUR' | 'XOF'>(() =>
    paramDevise === 'EUR' || paramDevise === 'XOF' || paramDevise === 'USD'
      ? paramDevise
      : paramPlateforme === 'amazon'
        ? 'EUR'
        : 'USD',
  );
  const [city, setCity] = useState('Saint-Louis');

  useEffect(() => {
    if (
      paramPlateforme === 'shein' ||
      paramPlateforme === 'alibaba' ||
      paramPlateforme === 'temu' ||
      paramPlateforme === '1688' ||
      paramPlateforme === 'amazon' ||
      paramPlateforme === 'mixed'
    ) {
      setPlatform(paramPlateforme);
    }
    if (
      paramMode === 'alibaba_express' ||
      paramMode === 'fret_maritime' ||
      paramMode === 'temu_express' ||
      paramMode === 'express_avion'
    ) {
      setAlibabaTransitMode(paramMode);
    }
    if (paramMontant && Number(paramMontant) > 0) {
      setUsdAmount(paramMontant);
    }
    if (paramDevise === 'EUR' || paramDevise === 'XOF' || paramDevise === 'USD') {
      setBasketCurrency(paramDevise);
    } else if (paramPlateforme === 'amazon') {
      setBasketCurrency('EUR');
    }
  }, [paramPlateforme, paramMode, paramMontant, paramDevise]);

  const usdRate =
    rawPricing.conversionRates?.USD || DEFAULT_PRICING.conversionRates.USD || 575;
  const generalEurRate =
    rawPricing.conversionRates?.EUR || DEFAULT_PRICING.conversionRates.EUR || 655.957;
  const appliedBasketRate =
    basketCurrency === 'XOF'
      ? 1
      : basketCurrency === 'EUR'
        ? platform === 'amazon'
          ? AMAZON_EUR_RATE
          : generalEurRate
        : usdRate;

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [deliveryOptionId, setDeliveryOptionId] = useState(() => paramLivraison || 'pickup');
  const [isStudent, setIsStudent] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [items, setItems] = useState<SheinItem[]>([emptyItem(defaultCurrency)]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [relecture, setRelecture] = useState(false);

  const platformName = platform === 'mixed' ? 'Multi-boutiques' : platform.toUpperCase();

  useSeo({
    title: `Transmettre mon panier ${SERVICES_ET} — Espace AFAURA`,
    description: `Envoyez-nous vos articles ${SERVICES_ET} : lien, taille, couleur, quantité, choix de livraison et devis estimatif PDF.`,
  });

  useEffect(() => {
    if (!settings?.pricing) return;
    setDeliveryOptionId((current) => current || settings.pricing.deliveryOptions[0]?.id || 'pickup');
    setItems((prev) =>
      prev.map((item) =>
        item.priceAmount === null && item.priceCurrency === 'XOF'
          ? { ...item, priceCurrency: settings.pricing.defaultCurrency }
          : item,
      ),
    );
  }, [settings?.pricing]);

  /* Bascule intelligente entre Saint-Louis locale et hors ville quand la ville change (sans toucher au retrait sur place). */
  const handleCityChange = (nextCity: string) => {
    setCity(nextCity);
    if (nextCity === 'Saint-Louis' && deliveryOptionId === 'home') {
      setDeliveryOptionId('local');
    } else if (nextCity !== 'Saint-Louis' && deliveryOptionId === 'local') {
      setDeliveryOptionId('home');
    }
  };

  /* Options de livraison dynamiques : retrait sur place gratuit à Saint-Louis, 2 000 F en local à Saint-Louis, et tarif de la ville configuré dans /admin pour Louga / Thiès / Dakar. */
  const effectiveDeliveryOptions = useMemo(() => {
    const fees = settings?.deliveryFees ?? {};
    const baseOptions = rawPricing.deliveryOptions?.length
      ? rawPricing.deliveryOptions
      : DEFAULT_PRICING.deliveryOptions;

    return baseOptions.map((option) => {
      if (option.id === 'pickup') {
        return {
          ...option,
          label: 'Retrait sur place (Saint-Louis)',
          hint: 'Gratuit uniquement si vous passez récupérer votre colis sur place à Saint-Louis.',
          fee: 0,
        };
      }
      if (option.id === 'local') {
        return {
          ...option,
          label: 'Livraison locale à Saint-Louis',
          hint: 'Livraison à domicile dans la ville de Saint-Louis (Île, Sor et quartiers).',
          fee: fees.city ?? option.fee ?? 2000,
        };
      }
      if (option.id === 'home') {
        let cityFee: number | null = fees.regions ?? option.fee ?? null;
        if (city === 'Louga') cityFee = fees.louga ?? fees.regions ?? null;
        else if (city === 'Thiès') cityFee = fees.thies ?? fees.regions ?? null;
        else if (city === 'Dakar') cityFee = fees.dakar ?? fees.regions ?? null;
        else if (city === 'Saint-Louis') cityFee = fees.around ?? fees.regions ?? null;

        return {
          ...option,
          label:
            city !== 'Saint-Louis'
              ? `Livraison hors ville (${city})`
              : 'Livraison hors ville (Louga, Thiès, Dakar…)',
          hint:
            city !== 'Saint-Louis'
              ? `Expédition jusqu’à ${city}. Tarif appliqué automatiquement selon nos zones.`
              : 'Expédition vers Louga, Thiès, Dakar ou autre ville.',
          fee: cityFee,
        };
      }
      return option;
    });
  }, [rawPricing.deliveryOptions, settings?.deliveryFees, city]);

  /* Tarification effective selon la plateforme :
     - SHEIN / Multi : grille par nombre d'articles (1 000 F / 2 000 F / 3 000 F)
     - Alibaba / 1688 : frais de service fixes de 1 000 FCFA
     - TEMU / Amazon : frais de validation fixes de 1 500 FCFA (et 1 € = 700 F sur Amazon) */
  const effectivePricing = useMemo<PricingConfig>(() => {
    const fixedFee =
      platform === 'temu' || platform === 'amazon'
        ? 1500
        : platform === 'alibaba' || platform === '1688'
          ? 1000
          : null;
    return {
      ...rawPricing,
      ...(platform === 'amazon'
        ? {
            conversionRates: {
              ...rawPricing.conversionRates,
              EUR: AMAZON_EUR_RATE,
            },
          }
        : {}),
      deliveryOptions: effectiveDeliveryOptions,
      ...(fixedFee !== null
        ? {
            strategy: 'item_tiers',
            tiers: [{ id: 'fixed-service', minItems: 1, maxItems: null, fee: fixedFee }],
          }
        : {}),
    };
  }, [rawPricing, effectiveDeliveryOptions, platform]);

  const offers = useMemo(
    () => visiblePromotions(settings?.promotions ?? [], 'shein'),
    [settings?.promotions],
  );
  const asksStudent = offers.some((offer) => offer.studentOnly);

  const promoContext = useMemo(
    () => ({
      kind: 'shein' as const,
      isStudent,
      groupingId: null,
      deliveryOptionId,
    }),
    [isStudent, deliveryOptionId],
  );

  const quote = useMemo(
    () =>
      computeQuote(items, deliveryOptionId, effectivePricing, settings?.promotions ?? [], {
        ...promoContext,
        code: promoCode,
      }),
    [items, deliveryOptionId, effectivePricing, settings?.promotions, promoContext, promoCode],
  );

  const updateItem = (index: number, patch: Partial<SheinItem>) => {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
    setErrors((prev) => ({ ...prev, [`item-${index}`]: '' }));
  };

  const addItem = () => setItems((prev) => [...prev, emptyItem(defaultCurrency)]);

  const removeItem = (index: number) =>
    setItems((prev) => (prev.length === 1 ? prev : prev.filter((_, i) => i !== index)));

  const handleScreenshot = async (index: number, file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      notify('Image trop lourde (8 Mo maximum).', 'error');
      return;
    }
    try {
      const data = await compressImage(file);
      updateItem(index, { screenshotName: file.name, screenshotData: data });
    } catch {
      notify("Cette image n'a pas pu être lue.", 'error');
    }
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!customerName.trim()) next.customerName = 'Indiquez votre nom.';
    if (!phone.trim()) next.phone = 'Le numéro WhatsApp est indispensable pour vous répondre.';
    else if (!isValidSenegalPhone(phone)) next.phone = 'Numéro invalide. Exemple : 77 123 45 67';

    const hasOne = items.some((item) => item.productUrl.trim() || item.reference.trim());
    if (!hasOne) next['item-0'] = 'Ajoutez au moins un lien ou une référence.';

    items.forEach((item, index) => {
      const filled = item.productUrl.trim() || item.reference.trim();
      if (!filled && items.length > 1) return;
      if (item.productUrl.trim() && !/^https?:\/\//i.test(item.productUrl.trim())) {
        next[`item-${index}`] = 'Le lien doit commencer par https://';
      }
    });

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) {
      notify('Vérifiez les champs signalés.', 'error');
      return;
    }
    setSubmitError(null);
    setRelecture(true);
  };

  const envoyer = async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const resolvedTransitMode: TransitOptionId | undefined =
        platform === 'alibaba'
          ? alibabaTransitMode === 'alibaba_express'
            ? 'alibaba_express'
            : 'express_avion'
          : platform === 'temu'
            ? alibabaTransitMode === 'fret_maritime' || alibabaTransitMode === 'temu_express'
              ? alibabaTransitMode
              : 'express_avion'
            : platform === '1688'
              ? 'express_avion'
              : undefined;

      const parsedGlobalAmount = parseFloat(usdAmount);
      const hasGlobalAmount = Number.isFinite(parsedGlobalAmount) && parsedGlobalAmount > 0;
      const globalCurLabel =
        basketCurrency === 'EUR' ? '€ EUR' : basketCurrency === 'XOF' ? 'FCFA' : '$ USD';

      const noteParts = [
        note.trim(),
        platform === 'alibaba'
          ? `Acheminement Alibaba : ${
              resolvedTransitMode === 'alibaba_express'
                ? 'Alibaba Express (13 000 FCFA/kg + 1 000 FCFA frais)'
                : 'Fret Aérien (8 500 FCFA/kg + 1 000 FCFA frais)'
            }`
          : platform === '1688'
            ? 'Acheminement 1688 : Fret Aérien (8 500 FCFA/kg + 1 000 FCFA frais)'
            : platform === 'temu'
              ? `Acheminement TEMU : ${
                  resolvedTransitMode === 'temu_express'
                    ? 'Express (12 500 FCFA/kg + 1 500 FCFA validation)'
                    : resolvedTransitMode === 'fret_maritime'
                      ? 'Voie maritime (10 500 FCFA/kg + 1 500 FCFA validation)'
                      : 'Voie aérienne (10 000 FCFA/kg + 1 500 FCFA validation)'
                } · Délai : 5 à 9 jours (10 jours max)`
              : platform === 'amazon'
                ? `Amazon : Frais de validation 1 500 FCFA (1 € = ${AMAZON_EUR_RATE} FCFA) · Délai : 1 semaine maximum`
                : '',
        hasGlobalAmount
          ? `Panier déclaré : ${parsedGlobalAmount} ${globalCurLabel} (~${Math.round(
              parsedGlobalAmount * appliedBasketRate,
            ).toLocaleString('fr-FR')} FCFA)`
          : '',
      ].filter(Boolean);

      const request = await db.createSheinRequest({
        customerName,
        phone,
        city,
        note: noteParts.join(' · '),
        deliveryOptionId,
        isStudent,
        promoCode,
        platform,
        alibabaTransitMode: resolvedTransitMode,
        currencyAmount: hasGlobalAmount && basketCurrency === 'USD' ? parsedGlobalAmount : null,
        usdRateApplied: usdRate,
        items: items.filter((item) => item.productUrl.trim() || item.reference.trim()),
      });

      const mine = readJson<Array<{ requestNumber: string; phone: string }>>(STORAGE_KEYS.myShein, []);
      writeJson(STORAGE_KEYS.myShein, [
        { requestNumber: request.requestNumber, phone: normalizePhone(phone) },
        ...mine.filter((m) => m.requestNumber !== request.requestNumber),
      ]);

      setRelecture(false);
      navigate(`/shein/confirmation/${request.requestNumber}`);
      openWhatsapp(whatsapp.url(buildSheinMessage(request)));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Envoi impossible pour le moment.';
      setSubmitError(message);
      notify(message, 'error');
      setSubmitting(false);
      setRelecture(false);
    }
  };

  const retenus = items.filter((item) => item.productUrl.trim() || item.reference.trim());
  const nbArticles = retenus.reduce((n, i) => n + Math.max(1, i.quantity), 0);
  const optionLivraison = effectiveDeliveryOptions.find((o) => o.id === deliveryOptionId);
  const recapitulatif: LigneRecap[] = [
    { label: 'Nom', value: customerName.trim() || '—' },
    { label: 'Téléphone', value: prettyPhone(phone) || '—', cle: true },
    {
      label: 'Plateforme',
      value: platform === 'mixed' ? 'Multi-boutiques' : platform.toUpperCase(),
    },
    { label: 'Ville', value: city },
    { label: 'Livraison', value: optionLivraison?.label ?? '—' },
    { label: 'Articles', value: `${nbArticles} article${nbArticles > 1 ? 's' : ''}` },
    {
      label: 'Devis estimé',
      value:
        quote && quote.total !== null
          ? `${formatFcfa(quote.total)} — à confirmer`
          : 'confirmé avant paiement',
    },
  ];

  return (
    <form onSubmit={submit} className="container-page py-6 sm:py-8">
      {/* ── En-tête Bordeaux signature ── */}
      <div className="cadre-3d-bordeaux relative isolate overflow-hidden rounded-[26px] p-6 text-white sm:rounded-[34px] sm:p-8 lg:p-10">
        {fondServices ? (
          <>
            <img
              src={fondServices}
              alt=""
              aria-hidden
              className="animate-fade absolute inset-0 -z-10 size-full object-cover object-center brightness-[0.72] contrast-[1.03]"
            />
            <div
              aria-hidden
              className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgba(32,7,16,0.86)_0%,rgba(32,7,16,0.62)_55%,rgba(32,7,16,0.42)_100%)]"
            />
          </>
        ) : (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_88%_14%,rgba(226,150,169,0.28),transparent_46%),radial-gradient(circle_at_12%_86%,rgba(251,146,60,0.22),transparent_48%)]"
          />
        )}

        <p className="relative z-10 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FCE8EE]">
          <Sparkles className="size-3.5 text-[#F4C7D3]" />
          <span>Commande groupée sur mesure · {SERVICES_ET}</span>
        </p>
        <h1 className="relative z-10 mt-2.5 text-balance font-serif text-[30px] leading-[1.08] text-white sm:text-[44px]">
          Transmettre mon panier
        </h1>
        <p className="relative z-10 mt-3 max-w-2xl text-[14.5px] leading-relaxed text-[#FCE8EE]/95 sm:text-[15.5px]">
          Choisissez votre plateforme, ajoutez vos liens ou captures puis téléchargez votre devis estimatif en PDF. Aucun paiement n’est demandé à cette étape.
        </p>
      </div>

      {/* ── Alertes Groupage & Offres ── */}
      <div className="mt-6 grid gap-3 lg:grid-cols-2 lg:items-start">
        <PromotionNotice kind="shein" />
        <GroupingCapacity grouping={displayed} settings={settings} compact />
      </div>
      {!active && displayed && (
        <p className="mt-2.5 text-[12.5px] leading-relaxed text-[#6E4956]">
          Ce départ est complet : votre demande sera rattachée au groupage suivant dès son ouverture.
        </p>
      )}

      {/* ── Grille principale Formulaire + Devis PDF à droite ── */}
      <div className="mt-8 grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-start lg:gap-10">
        <div className="space-y-8">
          {/* 1. Choix de la plateforme avec logos officiels */}
          <section className="rounded-[26px] border border-[#F4C7D3]/80 bg-white p-5 shadow-[0_18px_40px_-24px_rgba(88,17,39,0.16)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="eyebrow">Étape 1</p>
                <h2 className="mt-0.5 font-serif text-[22px] font-medium text-[#2D0D18]">
                  Plateforme de commande
                </h2>
              </div>
              <Link
                to={`/shein?service=${platform === 'mixed' ? 'shein' : platform}`}
                className="text-[12px] font-semibold text-[#7E1E3C] underline underline-offset-4 hover:text-[#581127]"
              >
                Voir le détail des tarifs →
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6">
              {PLATEFORMES.map((p) => {
                const selected = platform === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setPlatform(p.id);
                      if (p.id === 'amazon') setBasketCurrency('EUR');
                      if (p.modes && p.modes.length > 0 && !p.modes.some((m) => m.id === alibabaTransitMode)) {
                        setAlibabaTransitMode(p.modes[0].id);
                      }
                    }}
                    aria-pressed={selected}
                    className={cn(
                      'press flex cursor-pointer items-center gap-2.5 rounded-2xl border p-3 text-left transition-all',
                      selected
                        ? 'border-[#7E1E3C] bg-[#FAF3F4] shadow-xs ring-2 ring-[#7E1E3C]/20'
                        : 'border-[#F4C7D3]/75 bg-white hover:border-[#E296A9]',
                    )}
                  >
                    <span className="size-10 shrink-0 overflow-hidden rounded-xl border border-[#F4C7D3]/50 bg-white">
                      <img
                        src={p.logo}
                        alt={`Logo ${p.nom}`}
                        referrerPolicy="no-referrer"
                        className={`size-full object-cover ${p.recadre}`}
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-1">
                        <span className={cn('truncate text-[13.5px] font-bold', p.couleursTexte)}>
                          {p.nom}
                        </span>
                        {selected && <Check className="size-3.5 shrink-0 text-[#7E1E3C]" />}
                      </span>
                      <span className="block truncate text-[11px] text-[#6E4956]">{p.sousTitre}</span>
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setPlatform('mixed')}
                aria-pressed={platform === 'mixed'}
                className={cn(
                  'press flex cursor-pointer items-center gap-2.5 rounded-2xl border p-3 text-left transition-all',
                  platform === 'mixed'
                    ? 'border-[#7E1E3C] bg-[#FAF3F4] shadow-xs ring-2 ring-[#7E1E3C]/20'
                    : 'border-[#F4C7D3]/75 bg-white hover:border-[#E296A9]',
                )}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#FCE8EE] text-[#7E1E3C]">
                  <Layers className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-1">
                    <span className="truncate text-[13.5px] font-bold text-[#2D0D18]">Multi</span>
                    {platform === 'mixed' && <Check className="size-3.5 shrink-0 text-[#7E1E3C]" />}
                  </span>
                  <span className="block truncate text-[11px] text-[#6E4956]">Plusieurs sites</span>
                </span>
              </button>
            </div>

            {/* Détails tarifaires selon la plateforme choisie */}
            {platform === 'alibaba' && (
              <div className="mt-4 rounded-2xl border border-[#F4C7D3]/75 bg-[#FAF3F4]/70 p-4">
                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#7E1E3C]">
                  Mode d’acheminement Alibaba (sans transitaire)
                </p>
                <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setAlibabaTransitMode('express_avion')}
                    className={cn(
                      'press flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-left transition-all',
                      alibabaTransitMode === 'express_avion'
                        ? 'border-[#7E1E3C] bg-white shadow-xs ring-2 ring-[#7E1E3C]/15'
                        : 'border-[#F4C7D3]/70 bg-white/75 hover:bg-white',
                    )}
                  >
                    <Plane className="mt-0.5 size-4 shrink-0 text-[#7E1E3C]" />
                    <div>
                      <p className="text-[13.5px] font-bold text-[#2D0D18]">Fret Aérien (Standard)</p>
                      <p className="mt-0.5 text-[12px] font-semibold tabular-nums text-[#581127]">
                        8 500 FCFA / kg · + 1 000 F frais
                      </p>
                      <p className="text-[11px] text-[#6E4956]">15 à 20 jours ouvrés</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAlibabaTransitMode('alibaba_express')}
                    className={cn(
                      'press flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-left transition-all',
                      alibabaTransitMode === 'alibaba_express'
                        ? 'border-[#7E1E3C] bg-white shadow-xs ring-2 ring-[#7E1E3C]/15'
                        : 'border-[#F4C7D3]/70 bg-white/75 hover:bg-white',
                    )}
                  >
                    <Zap className="mt-0.5 size-4 shrink-0 text-[#7E1E3C]" />
                    <div>
                      <p className="text-[13.5px] font-bold text-[#2D0D18]">Alibaba Express</p>
                      <p className="mt-0.5 text-[12px] font-semibold tabular-nums text-[#581127]">
                        13 000 FCFA / kg · + 1 000 F frais
                      </p>
                      <p className="text-[11px] text-[#6E4956]">7 à 12 jours ouvrés (prioritaire)</p>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {platform === '1688' && (
              <div className="mt-4 flex items-start gap-3 rounded-2xl border border-[#F4C7D3]/75 bg-[#FAF3F4]/70 p-4 text-[12.5px] text-[#4A2030]">
                <Plane className="mt-0.5 size-4 shrink-0 text-[#7E1E3C]" />
                <div>
                  <p className="font-bold text-[#2D0D18]">
                    1688.com — Fret Aérien uniquement (8 500 FCFA / kg + 1 000 FCFA de frais fixes)
                  </p>
                  <p className="mt-0.5 text-[#6E4956]">
                    Pas d’option Express ni Maritime sur 1688. Nous gérons le fournisseur et l’expédition jusqu’au Sénégal.
                  </p>
                </div>
              </div>
            )}

            {platform === 'temu' && (
              <div className="mt-4 rounded-2xl border border-[#F4C7D3]/75 bg-[#FAF3F4]/70 p-4">
                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#7E1E3C]">
                  Mode d’acheminement TEMU · Frais de validation : 1 500 FCFA
                </p>
                <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => setAlibabaTransitMode('express_avion')}
                    className={cn(
                      'press flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-left transition-all',
                      alibabaTransitMode === 'express_avion'
                        ? 'border-[#7E1E3C] bg-white shadow-xs ring-2 ring-[#7E1E3C]/15'
                        : 'border-[#F4C7D3]/70 bg-white/75 hover:bg-white',
                    )}
                  >
                    <Plane className="mt-0.5 size-4 shrink-0 text-[#7E1E3C]" />
                    <div>
                      <p className="text-[13px] font-bold text-[#2D0D18]">Standard · Voie aérienne</p>
                      <p className="mt-0.5 text-[12px] font-semibold tabular-nums text-[#581127]">
                        10 000 F / kg · + 1 500 F
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAlibabaTransitMode('fret_maritime')}
                    className={cn(
                      'press flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-left transition-all',
                      alibabaTransitMode === 'fret_maritime'
                        ? 'border-[#7E1E3C] bg-white shadow-xs ring-2 ring-[#7E1E3C]/15'
                        : 'border-[#F4C7D3]/70 bg-white/75 hover:bg-white',
                    )}
                  >
                    <Ship className="mt-0.5 size-4 shrink-0 text-[#7E1E3C]" />
                    <div>
                      <p className="text-[13px] font-bold text-[#2D0D18]">Standard · Voie maritime</p>
                      <p className="mt-0.5 text-[12px] font-semibold tabular-nums text-[#581127]">
                        10 500 F / kg · + 1 500 F
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAlibabaTransitMode('temu_express')}
                    className={cn(
                      'press flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-left transition-all',
                      alibabaTransitMode === 'temu_express'
                        ? 'border-[#7E1E3C] bg-white shadow-xs ring-2 ring-[#7E1E3C]/15'
                        : 'border-[#F4C7D3]/70 bg-white/75 hover:bg-white',
                    )}
                  >
                    <Zap className="mt-0.5 size-4 shrink-0 text-[#7E1E3C]" />
                    <div>
                      <p className="text-[13px] font-bold text-[#2D0D18]">TEMU Express</p>
                      <p className="mt-0.5 text-[12px] font-semibold tabular-nums text-[#581127]">
                        12 500 F / kg · + 1 500 F
                      </p>
                    </div>
                  </button>
                </div>
                <p className="mt-2.5 text-[12px] text-[#6E4956]">
                  Délai d’arrivée TEMU :{' '}
                  <strong className="font-semibold text-[#581127]">
                    5 à 9 jours (10 jours maximum)
                  </strong>{' '}
                  après validation de votre commande.
                </p>
              </div>
            )}

            {platform === 'amazon' && (
              <div className="mt-4 flex items-start gap-3 rounded-2xl border border-[#F4C7D3]/75 bg-[#FAF3F4]/70 p-4 text-[12.5px] text-[#4A2030]">
                <ShoppingBag className="mt-0.5 size-4 shrink-0 text-[#7E1E3C]" />
                <div>
                  <p className="font-bold text-[#2D0D18]">
                    Amazon — Frais de validation : 1 500 FCFA · Taux Euro : 1 € = {AMAZON_EUR_RATE} FCFA
                  </p>
                  <p className="mt-0.5 text-[#6E4956]">
                    Délai d’arrivée :{' '}
                    <strong className="font-semibold text-[#581127]">1 semaine maximum</strong>. Les
                    frais d’importation et de livraison évoluent selon le montant total du panier et
                    vous sont confirmés sur votre devis avant paiement.
                  </p>
                </div>
              </div>
            )}

            {platform === 'shein' && (
              <div className="mt-4 rounded-2xl border border-[#F4C7D3]/75 bg-[#FAF3F4]/70 p-4 text-[12.5px] text-[#4A2030]">
                <p className="font-bold text-[#2D0D18]">
                  Grille SHEIN : 1–10 articles (1 000 F) · 11–20 articles (2 000 F) · 21+ articles (3 000 F)
                </p>
                <p className="mt-0.5 text-[#6E4956]">
                  Délai maximum 15 jours (2 semaines). Taux USD appliqué : 1 $ = {usdRate} FCFA.
                </p>
              </div>
            )}

            {/* Convertisseur rapide panier -> FCFA */}
            <div className="mt-4 border-t border-[#F4C7D3]/60 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="usd-total"
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#2D0D18]"
                >
                  <Calculator className="size-4 text-[#7E1E3C]" />
                  <span>Montant total du panier affiché (facultatif) :</span>
                </label>
                <span className="text-[12px] font-semibold tabular-nums text-[#7E1E3C]">
                  {basketCurrency === 'EUR'
                    ? `1 € = ${platform === 'amazon' ? AMAZON_EUR_RATE : Math.round(generalEurRate)} FCFA`
                    : basketCurrency === 'USD'
                      ? `1 $ USD = ${usdRate} FCFA`
                      : 'Montant direct en FCFA'}
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <input
                    id="usd-total"
                    type="number"
                    min="0"
                    step="any"
                    placeholder={basketCurrency === 'XOF' ? 'Ex: 25000' : 'Ex: 50'}
                    value={usdAmount}
                    onChange={(e) => setUsdAmount(e.target.value)}
                    className="w-36 rounded-xl border border-[#F4C7D3] bg-white px-3.5 py-2 text-[14px] font-semibold tabular-nums text-[#2D0D18] focus:border-[#7E1E3C] focus:outline-none focus:ring-2 focus:ring-[#7E1E3C]/15"
                  />
                  <div className="inline-flex overflow-hidden rounded-xl border border-[#F4C7D3] bg-[#FAF3F4]">
                    {(['USD', 'EUR', 'XOF'] as const).map((cur) => (
                      <button
                        key={cur}
                        type="button"
                        onClick={() => setBasketCurrency(cur)}
                        className={cn(
                          'cursor-pointer px-2.5 py-2 text-[11.5px] font-bold transition-colors',
                          basketCurrency === cur
                            ? 'bg-[#581127] text-white'
                            : 'text-[#581127] hover:bg-[#FCE8EE]',
                        )}
                      >
                        {cur === 'XOF' ? 'FCFA' : cur === 'EUR' ? '€' : '$'}
                      </button>
                    ))}
                  </div>
                </div>
                {parseFloat(usdAmount) > 0 && (
                  <p className="text-[13.5px] font-medium text-[#4A2030]">
                    Soit environ{' '}
                    <strong className="font-bold tabular-nums text-[#581127]">
                      {formatFcfa(Math.round(parseFloat(usdAmount) * appliedBasketRate))}
                    </strong>
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* 2. Vos coordonnées & ville */}
          <section className="rounded-[26px] border border-[#F4C7D3]/80 bg-white p-5 shadow-[0_18px_40px_-24px_rgba(88,17,39,0.16)] sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#FAF3F4] text-[#7E1E3C]">
                <MapPin className="size-4" />
              </span>
              <div>
                <p className="eyebrow">Étape 2</p>
                <h2 className="font-serif text-[22px] font-medium text-[#2D0D18]">
                  Vos coordonnées &amp; ville
                </h2>
              </div>
            </div>

            <div className="mt-5 grid gap-x-4 sm:grid-cols-2">
              <FormRow>
                <Label htmlFor="name">Nom complet</Label>
                <Input
                  id="name"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setErrors((prev) => ({ ...prev, customerName: '' }));
                  }}
                  error={errors.customerName}
                  autoComplete="name"
                />
                <ErrorText>{errors.customerName}</ErrorText>
              </FormRow>
              <FormRow>
                <Label htmlFor="phone">Numéro WhatsApp</Label>
                <Input
                  id="phone"
                  type="tel"
                  inputMode="tel"
                  placeholder="77 123 45 67"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setErrors((prev) => ({ ...prev, phone: '' }));
                  }}
                  error={errors.phone}
                  autoComplete="tel"
                />
                <ErrorText>{errors.phone}</ErrorText>
              </FormRow>

              <FormRow className="sm:col-span-2">
                <Label htmlFor="city">Ville de destination</Label>
                <Select
                  id="city"
                  value={city}
                  onChange={(e) => handleCityChange(e.target.value)}
                >
                  <option value="Saint-Louis">Saint-Louis (Île, Sor et quartiers)</option>
                  <option value="Dakar">Dakar (Mermoz, Almadies, Plateau, etc.)</option>
                  <option value="Thiès">Thiès</option>
                  <option value="Louga">Louga</option>
                  <option value="Autre localité">Autre ville / région (Sénégal)</option>
                </Select>
              </FormRow>
            </div>
          </section>

          {/* 3. Vos articles (bloc complet conservé) */}
          <section className="rounded-[26px] border border-[#F4C7D3]/80 bg-white p-5 shadow-[0_18px_40px_-24px_rgba(88,17,39,0.16)] sm:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <div>
                <p className="eyebrow">Étape 3</p>
                <h2 className="mt-0.5 font-serif text-[22px] font-medium text-[#2D0D18]">
                  Vos articles
                </h2>
              </div>
              <span className="text-[13px] font-medium tabular-nums text-[#6E4956]">
                {items.length} article{items.length > 1 ? 's' : ''}
              </span>
            </div>

            <ul className="mt-5 space-y-4">
              {items.map((item, index) => (
                <li
                  key={index}
                  className="rounded-2xl border border-[#F4C7D3]/75 bg-[#FAF3F4]/45 p-4 sm:p-5"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-display text-[19px] font-medium text-[#2D0D18]">
                      Article {index + 1}
                    </p>
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItem(index)}
                        className="press inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] text-[#8A6470] hover:text-[#8a2f2f]"
                      >
                        <Trash2 className="size-3.5" /> Retirer
                      </button>
                    )}
                  </div>

                  <div className="mt-4">
                    <FormRow>
                      <Label htmlFor={`url-${index}`}>
                        {platform === 'mixed' ? 'Lien du produit' : `Lien du produit ${platformName}`}
                      </Label>
                      <Input
                        id={`url-${index}`}
                        type="url"
                        inputMode="url"
                        placeholder="https://…"
                        value={item.productUrl}
                        onChange={(e) => updateItem(index, { productUrl: e.target.value })}
                        error={errors[`item-${index}`]}
                      />
                      <ErrorText>{errors[`item-${index}`]}</ErrorText>
                    </FormRow>

                    <div className="grid gap-x-4 sm:grid-cols-2">
                      <FormRow>
                        <Label htmlFor={`ref-${index}`} hint="(si vous l'avez)">
                          Référence / nom
                        </Label>
                        <Input
                          id={`ref-${index}`}
                          value={item.reference}
                          onChange={(e) => updateItem(index, { reference: e.target.value })}
                          placeholder="Ex : sw2309… ou « robe satin noire »"
                        />
                      </FormRow>
                      <FormRow>
                        <Label htmlFor={`price-${index}`} hint="tel qu'affiché">
                          {platform === 'mixed' ? 'Prix sur la boutique' : `Prix sur ${platformName}`}
                        </Label>
                        <div className="flex gap-2">
                          <Input
                            id={`price-${index}`}
                            type="number"
                            inputMode="decimal"
                            min={0}
                            step="0.01"
                            className="flex-1"
                            value={item.priceAmount ?? ''}
                            onChange={(e) => {
                              const amount = e.target.value === '' ? null : Number(e.target.value);
                              updateItem(index, {
                                priceAmount: amount,
                                displayedPrice: priceLabel(amount, item.priceCurrency),
                              });
                            }}
                            placeholder="12,99"
                          />
                          <div className="w-24 shrink-0">
                            <Select
                              aria-label="Devise"
                              value={item.priceCurrency}
                              onChange={(e) => {
                                const currency = e.target.value;
                                updateItem(index, {
                                  priceCurrency: currency,
                                  displayedPrice: priceLabel(item.priceAmount, currency),
                                });
                              }}
                            >
                              {currencies.map((code) => (
                                <option key={code} value={code}>
                                  {CURRENCY_LABELS[code] ?? code}
                                </option>
                              ))}
                            </Select>
                          </div>
                        </div>
                      </FormRow>
                      <FormRow>
                        <Label htmlFor={`size-${index}`}>Taille</Label>
                        <Input
                          id={`size-${index}`}
                          value={item.size}
                          onChange={(e) => updateItem(index, { size: e.target.value })}
                          placeholder="M, 38, XL…"
                        />
                      </FormRow>
                      <FormRow>
                        <Label htmlFor={`color-${index}`}>Couleur</Label>
                        <Input
                          id={`color-${index}`}
                          value={item.color}
                          onChange={(e) => updateItem(index, { color: e.target.value })}
                          placeholder="Noir, beige…"
                        />
                      </FormRow>
                    </div>

                    <div className="flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <p className="mb-2 text-[13px] font-medium text-[#2D0D18]">Quantité</p>
                        <QuantityStepper
                          value={item.quantity}
                          onChange={(quantity) => updateItem(index, { quantity })}
                          size="sm"
                        />
                      </div>

                      <div>
                        {item.screenshotData ? (
                          <div className="flex items-center gap-3">
                            <img
                              src={item.screenshotData}
                              alt=""
                              className="size-14 rounded-xl border border-[#F4C7D3] object-cover"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateItem(index, { screenshotData: undefined, screenshotName: undefined })
                              }
                              className="press inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] text-[#6E4956] hover:text-[#581127]"
                            >
                              <X className="size-3.5" /> Retirer la capture
                            </button>
                          </div>
                        ) : (
                          <label className="press inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#F4C7D3] bg-white px-4 py-2 text-[13px] font-medium text-[#581127] hover:border-[#7E1E3C]">
                            <ImagePlus className="size-4 text-[#7E1E3C]" />
                            <span>Ajouter une capture</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              onChange={(e) => void handleScreenshot(index, e.target.files?.[0])}
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={addItem}
              className="press mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-[#E296A9] bg-[#FAF3F4]/60 py-3.5 text-[14px] font-semibold text-[#581127] transition-colors hover:bg-[#FCE8EE]"
            >
              <Plus className="size-4" /> Ajouter un article
            </button>
          </section>

          {/* 4. Livraison & Code Promo */}
          <section className="rounded-[26px] border border-[#F4C7D3]/80 bg-white p-5 shadow-[0_18px_40px_-24px_rgba(88,17,39,0.16)] sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#FAF3F4] text-[#7E1E3C]">
                <Truck className="size-4" />
              </span>
              <div>
                <p className="eyebrow">Étape 4</p>
                <h2 className="font-serif text-[22px] font-medium text-[#2D0D18]">
                  Mode de livraison
                </h2>
              </div>
            </div>
            <p className="mt-2 text-[13px] text-[#6E4956]">
              Le retrait est gratuit uniquement sur place à Saint-Louis. La livraison à Saint-Louis est à 2 000 FCFA et les expéditions vers Louga, Thiès ou Dakar suivent nos tarifs de zone.
            </p>

            <div className="mt-4 space-y-2.5">
              {effectiveDeliveryOptions.map((option) => {
                const selected = deliveryOptionId === option.id;
                return (
                  <label
                    key={option.id}
                    className={cn(
                      'press flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-all',
                      selected
                        ? 'border-[#7E1E3C] bg-[#FAF3F4] shadow-2xs ring-2 ring-[#7E1E3C]/15'
                        : 'border-[#F4C7D3]/75 bg-white hover:border-[#E296A9]',
                    )}
                  >
                    <input
                      type="radio"
                      name="shein-delivery"
                      value={option.id}
                      checked={selected}
                      onChange={() => setDeliveryOptionId(option.id)}
                      className="mt-1 accent-[#7E1E3C]"
                    />
                    <span className="flex-1">
                      <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                        <span className="text-[14.5px] font-semibold text-[#2D0D18]">
                          {option.label}
                        </span>
                        <span className="shrink-0 text-[13.5px] font-bold tabular-nums text-[#581127]">
                          {option.fee === null
                            ? 'Tarif confirmé sur WhatsApp'
                            : option.fee === 0
                              ? 'Gratuit (sur place)'
                              : formatFcfa(option.fee)}
                        </span>
                      </span>
                      {option.hint && (
                        <span className="mt-1 block text-[12px] text-[#6E4956]">{option.hint}</span>
                      )}
                    </span>
                  </label>
                );
              })}
            </div>

            {asksStudent && (
              <div className="mt-4 rounded-2xl border border-[#F4C7D3]/75 bg-[#FAF3F4] p-4">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={isStudent}
                    onChange={(e) => setIsStudent(e.target.checked)}
                    className="mt-1 size-4 accent-[#7E1E3C]"
                  />
                  <span className="text-[13.5px] leading-relaxed text-[#2D0D18]">
                    <span className="font-semibold">Je suis étudiante</span>
                    <span className="mt-1 block text-[12px] text-[#6E4956]">
                      Une offre en cours est réservée aux étudiantes. Nous vous demanderons votre carte
                      d’étudiante sur WhatsApp avant de l’appliquer.
                    </span>
                  </span>
                </label>
              </div>
            )}

            <div className="mt-4">
              <PromoCodeField
                value={promoCode}
                onChange={setPromoCode}
                context={{ ...promoContext, subtotal: quote?.itemsSubtotal ?? null }}
              />
            </div>

            <div className="mt-5">
              <FormRow>
                <Label htmlFor="note" hint="(facultatif)">
                  Précisions complémentaires
                </Label>
                <Textarea
                  id="note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ex : si le noir n'est pas disponible, prenez le beige."
                />
              </FormRow>
            </div>
          </section>
        </div>

        {/* ── Colonne droite : Devis Estimatif PDF + Rappel Mesures + Envoi ── */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <DevisDemande
            quote={quote}
            platform={platform}
            transitMode={alibabaTransitMode}
            customerName={customerName}
            phone={phone}
            city={city}
            items={items}
            usdAmount={usdAmount}
            usdRate={usdRate}
            basketCurrency={basketCurrency}
            pricing={effectivePricing}
          />

          {submitError && (
            <p className="flex gap-2 rounded-2xl border border-[#8a2f2f]/25 bg-[#f6e9e9] px-4 py-3 text-[13px] text-[#8a2f2f]">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              {submitError}
            </p>
          )}

          <RappelMesures contexte="shein" />

          <div>
            <Button type="submit" size="lg" full loading={submitting}>
              Envoyer ma demande sur WhatsApp
            </Button>
            <p className="mt-3 text-center text-[12.5px] leading-relaxed text-[#6E4956]">
              Un doute sur une taille&nbsp;?{' '}
              <Link
                to="/guide-des-tailles"
                className="font-semibold text-[#7E1E3C] underline underline-offset-2"
              >
                Ouvrir le guide des tailles
              </Link>
            </p>
            <p className="mt-1.5 text-center text-[12px] leading-relaxed text-[#8A6470]">
              Vous recevez un numéro de suivi
              {whatsapp.prefill ? ", puis WhatsApp s'ouvre avec le récapitulatif" : ''}. Aucun
              paiement à cette étape.
            </p>
          </div>
        </aside>
      </div>

      <ConfirmerEnvoi
        open={relecture}
        onClose={() => setRelecture(false)}
        onConfirm={() => void envoyer()}
        busy={submitting}
        lignes={recapitulatif}
        action="Oui, envoyer ma demande"
        rappel="Vérifiez les tailles saisies : elles varient d'un article à l'autre, et un article commandé ne s'échange pas. Le guide des mesures est disponible juste au-dessus du bouton d'envoi."
      />
    </form>
  );
}
