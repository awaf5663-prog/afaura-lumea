import {
  AlertCircle,
  ArrowRight,
  Calculator,
  CheckCircle2,
  MessageCircle,
  Plane,
  Ship,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  PLATEFORMES,
  getPlateforme,
  type PlateformeId,
  type TransitOptionId,
} from '@/src/config/plateformes';
import { DEFAULT_PRICING } from '@/src/config/pricing';
import { AMAZON_EUR_RATE } from '@/src/config/site';
import { useWhatsapp } from '@/src/hooks/useSettings';
import { cn } from '@/src/lib/cn';
import { formatFcfa } from '@/src/lib/format';
import { useRouter } from '@/src/lib/router';
import { buildSimulatorMessage } from '@/src/lib/whatsapp';
import type { PricingConfig, ServiceRubric } from '@/src/types';

type SimCurrency = 'XOF' | 'USD' | 'EUR';

interface QuoteSimulatorProps {
  pricing: PricingConfig;
  selectedPlatform: PlateformeId;
  selectedTransitMode: TransitOptionId;
  onSelectPlatform?: (id: PlateformeId) => void;
  onSelectTransitMode?: (mode: TransitOptionId) => void;
}

export function QuoteSimulator({
  pricing,
  selectedPlatform,
  selectedTransitMode,
  onSelectPlatform,
  onSelectTransitMode,
}: QuoteSimulatorProps) {
  const { navigate } = useRouter();
  const whatsapp = useWhatsapp();

  const [platformId, setPlatformId] = useState<PlateformeId>(selectedPlatform);
  const [transitMode, setTransitMode] = useState<TransitOptionId>(selectedTransitMode);
  const [amountInput, setAmountInput] = useState('');
  const [currency, setCurrency] = useState<SimCurrency>(() =>
    selectedPlatform === 'amazon' ? 'EUR' : selectedPlatform === 'alibaba' || selectedPlatform === '1688' ? 'USD' : 'XOF',
  );
  const [sheinItemsCount, setSheinItemsCount] = useState<number>(5);
  const [weightInput, setWeightInput] = useState('');
  const [deliveryOptionId, setDeliveryOptionId] = useState<string>(
    pricing.deliveryOptions[0]?.id ?? 'pickup',
  );

  useEffect(() => {
    setPlatformId(selectedPlatform);
    if (selectedPlatform === 'amazon') {
      setCurrency('EUR');
    }
  }, [selectedPlatform]);

  useEffect(() => {
    setTransitMode(selectedTransitMode);
  }, [selectedTransitMode]);

  const service = useMemo(() => getPlateforme(platformId), [platformId]);

  const handleChooseService = (id: PlateformeId) => {
    setPlatformId(id);
    onSelectPlatform?.(id);
    const info = getPlateforme(id);
    if (info.modes && info.modes.length > 0) {
      const valid = info.modes.some((m) => m.id === transitMode);
      const nextMode = valid ? transitMode : info.modes[0].id;
      setTransitMode(nextMode);
      onSelectTransitMode?.(nextMode);
    }
    if (id === 'amazon') setCurrency('EUR');
    else if ((id === 'alibaba' || id === '1688') && !amountInput) setCurrency('USD');
  };

  const handleChooseMode = (mode: TransitOptionId) => {
    setTransitMode(mode);
    onSelectTransitMode?.(mode);
  };

  const usdRate = pricing.conversionRates?.USD || DEFAULT_PRICING.conversionRates.USD || 575;
  const generalEurRate = pricing.conversionRates?.EUR || DEFAULT_PRICING.conversionRates.EUR || 655.957;
  const effectiveEurRate = platformId === 'amazon' ? AMAZON_EUR_RATE : generalEurRate;

  const activeRubrics = useMemo<ServiceRubric[]>(
    () => (pricing.serviceRubrics ?? []).filter((r) => r.active && r.service === service.serviceKey),
    [pricing.serviceRubrics, service.serviceKey],
  );

  const activeMode = useMemo(() => {
    if (!service.modes || service.modes.length === 0) return null;
    return service.modes.find((m) => m.id === transitMode) ?? service.modes[0];
  }, [service, transitMode]);

  const activeModeRubric = useMemo(() => {
    if (!activeMode) return null;
    return activeRubrics.find((r) => r.id === activeMode.rubricId) ?? null;
  }, [activeMode, activeRubrics]);

  const singleRubric = useMemo(() => {
    if (service.modes) return null;
    return activeRubrics[0] ?? null;
  }, [service.modes, activeRubrics]);

  const perKilo = activeMode
    ? (activeModeRubric?.perKilo ?? activeMode.perKiloDefaut)
    : (singleRubric?.perKilo ?? service.perKiloDefaut ?? null);

  // Frais AFAURA inclus selon le service choisi
  const serviceFee = useMemo(() => {
    if (platformId === 'amazon') {
      return singleRubric?.flatFee ?? service.flatFeeDefaut ?? 1500;
    }
    if (platformId === 'temu') {
      return activeModeRubric?.flatFee ?? activeMode?.flatFeeDefaut ?? 1500;
    }
    if (platformId === 'alibaba') {
      return activeModeRubric?.flatFee ?? activeMode?.flatFeeDefaut ?? 1000;
    }
    if (platformId === '1688') {
      return singleRubric?.flatFee ?? service.flatFeeDefaut ?? 1000;
    }
    // SHEIN : grille par tranche de nombre d'articles (1-10 -> 1000, 11-20 -> 2000, 21+ -> 3000)
    const tiers = pricing.tiers?.length ? pricing.tiers : DEFAULT_PRICING.tiers;
    const matched = tiers.find(
      (t) => sheinItemsCount >= t.minItems && (t.maxItems === null || sheinItemsCount <= t.maxItems),
    );
    return matched?.fee ?? 1000;
  }, [platformId, singleRubric, service.flatFeeDefaut, activeModeRubric, activeMode, pricing.tiers, sheinItemsCount]);

  const parsedBasket = parseFloat(amountInput);
  const hasBasket = Number.isFinite(parsedBasket) && parsedBasket > 0;

  const basketFcfa = useMemo(() => {
    if (!hasBasket) return null;
    if (currency === 'XOF') return Math.round(parsedBasket);
    if (currency === 'USD') return Math.round(parsedBasket * usdRate);
    return Math.round(parsedBasket * effectiveEurRate);
  }, [hasBasket, parsedBasket, currency, usdRate, effectiveEurRate]);

  const parsedWeight = parseFloat(weightInput);
  const hasWeight = Number.isFinite(parsedWeight) && parsedWeight > 0;
  const weightFee = perKilo !== null && hasWeight ? Math.round(parsedWeight * perKilo) : null;

  const deliveryOptions = pricing.deliveryOptions?.length
    ? pricing.deliveryOptions
    : DEFAULT_PRICING.deliveryOptions;
  const selectedDelivery =
    deliveryOptions.find((o) => o.id === deliveryOptionId) ?? deliveryOptions[0];
  const deliveryFee = selectedDelivery?.fee ?? null;

  const isAmazon = platformId === 'amazon';
  const totalEstime =
    !isAmazon && basketFcfa !== null
      ? basketFcfa + serviceFee + (weightFee ?? 0) + (deliveryFee ?? 0)
      : null;

  const currencyLabel = currency === 'XOF' ? 'FCFA' : currency === 'USD' ? '$ USD' : '€ EUR';
  const basketDisplay = hasBasket ? `${parsedBasket.toLocaleString('fr-FR')} ${currencyLabel}` : '';

  const siteContinueUrl = useMemo(() => {
    const params = new URLSearchParams();
    params.set('plateforme', platformId);
    if (activeMode) params.set('mode', activeMode.id);
    if (hasBasket) {
      params.set('montant', String(parsedBasket));
      params.set('devise', currency);
    }
    if (selectedDelivery?.id) params.set('livraison', selectedDelivery.id);
    return `/shein/demande?${params.toString()}`;
  }, [platformId, activeMode, hasBasket, parsedBasket, currency, selectedDelivery]);

  const whatsappMessage = useMemo(
    () =>
      buildSimulatorMessage({
        platformLabel: service.nom,
        modeLabel: activeMode?.label,
        basketDisplay,
        basketFcfa,
        serviceFee,
        weightKg: hasWeight ? parsedWeight : null,
        shippingFee: weightFee,
        perKilo,
        deliveryLabel: selectedDelivery?.label ?? 'Retrait Saint-Louis',
        deliveryFee,
        total: totalEstime,
        isAmazon,
      }),
    [
      service.nom,
      activeMode?.label,
      basketDisplay,
      basketFcfa,
      serviceFee,
      hasWeight,
      parsedWeight,
      weightFee,
      perKilo,
      selectedDelivery?.label,
      deliveryFee,
      totalEstime,
      isAmazon,
    ],
  );

  const whatsappUrl = whatsapp.url(whatsappMessage);

  return (
    <div
      id="simulateur-devis"
      className="mt-8 overflow-hidden rounded-[26px] border border-[#E296A9]/80 bg-white shadow-[0_22px_54px_-24px_rgba(88,17,39,0.20)] sm:rounded-[32px]"
    >
      {/* En-tête bordeaux clair / rose poudré */}
      <div className="border-b border-[#F4C7D3]/70 bg-[linear-gradient(125deg,#FAF3F4_0%,#FCE8EE_100%)] px-5 py-5 sm:px-8 sm:py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#7E1E3C]">
              <Calculator className="size-3.5" />
              <span>Simulation de devis instantanée</span>
            </p>
            <h2 className="mt-1 font-serif text-[24px] font-medium leading-tight text-[#2D0D18] sm:text-[30px]">
              Calculez votre panier avec nos frais inclus
            </h2>
          </div>
          <span className="rounded-full border border-[#E296A9]/75 bg-white px-3.5 py-1.5 text-[11.5px] font-semibold text-[#581127] shadow-2xs">
            Estimation immédiate en FCFA
          </span>
        </div>
        <p className="mt-1.5 max-w-2xl text-[13.5px] text-[#4A2030]">
          Entrez le montant de votre panier, choisissez le service et le mode d’expédition, puis validez directement sur le site ou sur WhatsApp.
        </p>
      </div>

      <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-12 lg:gap-8">
        {/* Colonne gauche : Paramètres de la simulation */}
        <div className="space-y-5 lg:col-span-7">
          {/* 1. Service */}
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#7E1E3C]">
              1. Choisissez votre service
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
              {PLATEFORMES.map((p) => {
                const selected = platformId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleChooseService(p.id)}
                    aria-pressed={selected}
                    className={cn(
                      'press flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition-all',
                      selected
                        ? 'border-[#7E1E3C] bg-[#FAF3F4] shadow-2xs ring-2 ring-[#7E1E3C]/20'
                        : 'border-[#F4C7D3]/80 bg-white hover:border-[#E296A9]',
                    )}
                  >
                    <span className="size-7 shrink-0 overflow-hidden rounded-lg border border-[#F4C7D3]/50 bg-white">
                      <img
                        src={p.logo}
                        alt=""
                        className={`size-full object-cover ${p.recadre}`}
                      />
                    </span>
                    <span className={cn('truncate text-[13px] font-bold', p.couleursTexte)}>
                      {p.nom}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Mode d'acheminement si Alibaba ou TEMU */}
          {service.modes && activeMode && (
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#7E1E3C]">
                2. Mode d’acheminement {service.nom}
              </p>
              <div
                className={cn(
                  'mt-2.5 grid gap-2.5',
                  service.modes.length >= 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2',
                )}
              >
                {service.modes.map((m) => {
                  const Icon = m.icon === 'zap' ? Zap : m.icon === 'ship' ? Ship : Plane;
                  const active = activeMode.id === m.id;
                  const r = activeRubrics.find((rub) => rub.id === m.rubricId);
                  const kilo = r?.perKilo ?? m.perKiloDefaut;
                  const flat = r?.flatFee ?? m.flatFeeDefaut;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleChooseMode(m.id)}
                      aria-pressed={active}
                      className={cn(
                        'press flex cursor-pointer flex-col items-start rounded-xl border p-3 text-left transition-all',
                        active
                          ? 'border-[#7E1E3C] bg-[#FAF3F4] ring-2 ring-[#7E1E3C]/15'
                          : 'border-[#F4C7D3]/80 bg-white hover:border-[#E296A9]',
                      )}
                    >
                      <span className="flex items-center gap-1.5 text-[13px] font-bold text-[#2D0D18]">
                        <Icon className="size-3.5 shrink-0 text-[#7E1E3C]" />
                        <span>{m.label}</span>
                      </span>
                      <span className="mt-1 text-[11.5px] font-semibold tabular-nums text-[#581127]">
                        {formatFcfa(kilo)}/kg · +{formatFcfa(flat)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. Prix du panier + devise */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sim-basket"
                className="block text-[12px] font-bold uppercase tracking-[0.12em] text-[#7E1E3C]"
              >
                {service.modes ? '3. Prix de votre panier' : '2. Prix de votre panier'}
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  id="sim-basket"
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  placeholder={currency === 'XOF' ? 'Ex : 25000' : 'Ex : 45'}
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="w-full min-w-0 flex-1 rounded-xl border border-[#F4C7D3] bg-[#FFFDFD] px-3.5 py-2.5 text-[15px] font-bold tabular-nums text-[#2D0D18] focus:border-[#7E1E3C] focus:outline-none focus:ring-2 focus:ring-[#7E1E3C]/15"
                />
                <div className="inline-flex shrink-0 overflow-hidden rounded-xl border border-[#F4C7D3] bg-[#FAF3F4]">
                  {(['XOF', 'EUR', 'USD'] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCurrency(c)}
                      className={cn(
                        'cursor-pointer px-2.5 py-2 text-[12px] font-bold transition-colors',
                        currency === c
                          ? 'bg-[#581127] text-white'
                          : 'text-[#581127] hover:bg-[#FCE8EE]',
                      )}
                    >
                      {c === 'XOF' ? 'FCFA' : c === 'EUR' ? '€' : '$'}
                    </button>
                  ))}
                </div>
              </div>
              <p className="mt-1.5 text-[11.5px] text-[#6E4956]">
                {platformId === 'amazon'
                  ? `Tarif Amazon appliqué : 1 € = ${AMAZON_EUR_RATE} FCFA · 1 $ = ${usdRate} FCFA`
                  : `Taux indicatifs : 1 $ = ${usdRate} F · 1 € ≈ ${Math.round(generalEurRate)} F`}
              </p>
            </div>

            {/* Paramètre complémentaire : Nb articles (SHEIN) ou Poids estimé (Alibaba/TEMU/1688) */}
            {platformId === 'shein' ? (
              <div>
                <label
                  htmlFor="sim-items"
                  className="block text-[12px] font-bold uppercase tracking-[0.12em] text-[#7E1E3C]"
                >
                  3. Nombre d’articles SHEIN
                </label>
                <select
                  id="sim-items"
                  value={sheinItemsCount}
                  onChange={(e) => setSheinItemsCount(Number(e.target.value))}
                  className="mt-2 w-full rounded-xl border border-[#F4C7D3] bg-[#FFFDFD] px-3.5 py-2.5 text-[13.5px] font-semibold text-[#2D0D18] focus:border-[#7E1E3C] focus:outline-none focus:ring-2 focus:ring-[#7E1E3C]/15"
                >
                  <option value={5}>1 à 10 articles (+ 1 000 FCFA)</option>
                  <option value={15}>11 à 20 articles (+ 2 000 FCFA)</option>
                  <option value={25}>21 articles et plus (+ 3 000 FCFA)</option>
                </select>
              </div>
            ) : !isAmazon && perKilo !== null ? (
              <div>
                <label
                  htmlFor="sim-weight"
                  className="block text-[12px] font-bold uppercase tracking-[0.12em] text-[#7E1E3C]"
                >
                  Poids estimé en kg (facultatif)
                </label>
                <div className="relative mt-2">
                  <input
                    id="sim-weight"
                    type="number"
                    min="0"
                    step="0.1"
                    inputMode="decimal"
                    placeholder="Ex : 1.5 (ou laisser vide)"
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    className="w-full rounded-xl border border-[#F4C7D3] bg-[#FFFDFD] px-3.5 py-2.5 pr-10 text-[14px] font-semibold tabular-nums text-[#2D0D18] focus:border-[#7E1E3C] focus:outline-none focus:ring-2 focus:ring-[#7E1E3C]/15"
                  />
                  <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] font-semibold text-[#8A6470]">
                    kg
                  </span>
                </div>
                <p className="mt-1.5 text-[11.5px] text-[#6E4956]">
                  Tarif transport : <strong className="text-[#581127]">{formatFcfa(perKilo)} / kg</strong>
                </p>
              </div>
            ) : (
              <div>
                <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#7E1E3C]">
                  Frais de validation Amazon
                </p>
                <div className="mt-2 rounded-xl border border-[#F4C7D3]/80 bg-[#FAF3F4] px-3.5 py-2.5 text-[13px] font-semibold text-[#581127]">
                  1 500 FCFA fixes · 1 € = {AMAZON_EUR_RATE} FCFA
                </div>
              </div>
            )}
          </div>

          {/* 4. Retrait ou livraison (hors Amazon qui a ses frais variables) */}
          {!isAmazon && (
            <div>
              <label
                htmlFor="sim-delivery"
                className="block text-[12px] font-bold uppercase tracking-[0.12em] text-[#7E1E3C]"
              >
                Retrait ou livraison locale
              </label>
              <select
                id="sim-delivery"
                value={selectedDelivery?.id ?? ''}
                onChange={(e) => setDeliveryOptionId(e.target.value)}
                className="mt-2 w-full rounded-xl border border-[#F4C7D3] bg-[#FFFDFD] px-3.5 py-2.5 text-[13.5px] font-medium text-[#2D0D18] focus:border-[#7E1E3C] focus:outline-none focus:ring-2 focus:ring-[#7E1E3C]/15"
              >
                {deliveryOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label} —{' '}
                    {opt.fee === null ? 'Selon la ville' : opt.fee === 0 ? 'Gratuit' : formatFcfa(opt.fee)}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Colonne droite : Résultat & Boutons Valider */}
        <div className="flex flex-col justify-between rounded-[22px] border border-[#F4C7D3] bg-[#FAF3F4]/80 p-5 sm:p-6 lg:col-span-5">
          {isAmazon ? (
            <div>
              <div className="flex items-start gap-2.5 rounded-2xl border border-[#E296A9] bg-white p-4">
                <AlertCircle className="mt-0.5 size-5 shrink-0 text-[#7E1E3C]" />
                <div>
                  <p className="text-[14px] font-bold text-[#2D0D18]">
                    Pas de simulation fixe sur Amazon
                  </p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[#4A2030]">
                    Sur Amazon, plus le total des articles augmente, plus les frais d’importation et de livraison augmentent. Impossible donc d’afficher un montant fixe à l’avance.
                  </p>
                </div>
              </div>

              <dl className="mt-4 space-y-2.5 rounded-2xl border border-[#F4C7D3]/70 bg-white p-4 text-[13px]">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#6E4956]">Taux Euro Amazon</dt>
                  <dd className="font-bold tabular-nums text-[#2D0D18]">1 € = {AMAZON_EUR_RATE} FCFA</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#6E4956]">Frais de validation AFAURA</dt>
                  <dd className="font-bold tabular-nums text-[#581127]">{formatFcfa(serviceFee)}</dd>
                </div>
                <div className="flex items-start justify-between gap-2 border-t border-[#F4C7D3]/50 pt-2">
                  <dt className="text-[#6E4956]">Délai</dt>
                  <dd className="text-right font-bold text-[#581127]">
                    {singleRubric?.delay.trim() || service.delaiDefaut}
                  </dd>
                </div>
                {basketFcfa !== null && (
                  <div className="flex items-baseline justify-between gap-2 border-t border-[#F4C7D3]/50 pt-2">
                    <dt className="text-[#4A2030]">
                      Panier seul ({basketDisplay})
                      <span className="block text-[11px] text-[#8A6470]">
                        Hors frais d’importation &amp; livraison
                      </span>
                    </dt>
                    <dd className="font-bold tabular-nums text-[#2D0D18]">
                      ≈ {formatFcfa(basketFcfa)}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#7E1E3C]">
                  Récapitulatif estimé
                </p>
                <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#581127]">
                  <Sparkles className="size-3.5" />
                  {service.nom}
                </span>
              </div>

              <dl className="mt-3.5 space-y-2.5 text-[13.5px]">
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-[#4A2030]">
                    Montant du panier
                    {hasBasket && currency !== 'XOF' && (
                      <span className="block text-[11px] text-[#8A6470]">{basketDisplay}</span>
                    )}
                  </dt>
                  <dd className="font-semibold tabular-nums text-[#2D0D18]">
                    {basketFcfa !== null ? formatFcfa(basketFcfa) : 'Entrez un prix'}
                  </dd>
                </div>

                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-[#4A2030]">
                    {platformId === 'shein'
                      ? `Nos frais (${sheinItemsCount <= 10 ? '1–10 art.' : sheinItemsCount <= 20 ? '11–20 art.' : '21+ art.'})`
                      : platformId === 'temu'
                        ? 'Frais de validation TEMU'
                        : 'Frais de service AFAURA'}
                  </dt>
                  <dd className="font-semibold tabular-nums text-[#581127]">
                    + {formatFcfa(serviceFee)}
                  </dd>
                </div>

                {perKilo !== null && (
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-[#4A2030]">
                      Transport {activeMode ? `(${activeMode.label})` : ''}
                      {!hasWeight && (
                        <span className="block text-[11px] text-[#8A6470]">
                          Calculé à la pesée réelle
                        </span>
                      )}
                    </dt>
                    <dd className="font-semibold tabular-nums text-[#2D0D18]">
                      {weightFee !== null
                        ? `+ ${formatFcfa(weightFee)}`
                        : `${formatFcfa(perKilo)} / kg`}
                    </dd>
                  </div>
                )}

                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-[#4A2030]">{selectedDelivery?.label ?? 'Livraison'}</dt>
                  <dd className="font-semibold tabular-nums text-[#2D0D18]">
                    {deliveryFee === null
                      ? 'Selon la ville'
                      : deliveryFee === 0
                        ? 'Gratuit'
                        : `+ ${formatFcfa(deliveryFee)}`}
                  </dd>
                </div>

                <div className="mt-3 flex items-baseline justify-between gap-3 border-t border-[#E296A9]/70 pt-3">
                  <dt className="font-serif text-[18px] font-semibold text-[#2D0D18]">
                    Total estimé
                  </dt>
                  <dd className="text-right">
                    <span className="text-[22px] font-extrabold tabular-nums text-[#581127]">
                      {totalEstime !== null ? formatFcfa(totalEstime) : formatFcfa(serviceFee + (deliveryFee ?? 0))}
                    </span>
                    <span className="block text-[11px] font-medium text-[#6E4956]">
                      {totalEstime === null
                        ? 'Ajoutez le prix du panier ci-contre'
                        : [
                            perKilo !== null && !hasWeight ? `+ ${formatFcfa(perKilo)}/kg` : null,
                            deliveryFee === null ? '+ livraison hors ville' : null,
                          ]
                            .filter(Boolean)
                            .join(' ') || 'Frais AFAURA inclus'}
                    </span>
                  </dd>
                </div>
              </dl>

              {platformId === 'temu' && (
                <p className="mt-3 flex items-start gap-2 rounded-xl bg-white/90 px-3 py-2 text-[11.5px] text-[#4A2030]">
                  <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-[#7E1E3C]" />
                  <span>
                    Délai d’arrivée TEMU :{' '}
                    <strong className="font-semibold text-[#581127]">
                      {activeModeRubric?.delay.trim() || '5 à 9 jours (10 jours max)'}
                    </strong>{' '}
                    après validation de votre commande.
                  </span>
                </p>
              )}
            </div>
          )}

          {/* Boutons Valider : sur le site ou directement sur WhatsApp */}
          <div className="mt-5 space-y-2.5 border-t border-[#F4C7D3]/70 pt-4">
            <button
              type="button"
              onClick={() => navigate(siteContinueUrl)}
              className="button-3d-rose-fonce press flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-3 text-[13px] font-bold text-white shadow-md"
            >
              <span>{isAmazon ? 'Transmettre mon panier Amazon' : 'Valider et remplir sur le site'}</span>
              <ArrowRight className="size-4 shrink-0" />
            </button>

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="press flex w-full items-center justify-center gap-2 rounded-full bg-[#10B981] px-5 py-2.5 text-[13px] font-bold text-white shadow-xs transition-colors hover:bg-[#059669]"
              >
                <MessageCircle className="size-4 shrink-0" />
                <span>{isAmazon ? 'Demander mon devis sur WhatsApp' : 'Valider directement sur WhatsApp'}</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
