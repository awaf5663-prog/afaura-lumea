import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  Info,
  MessageCircle,
  Package,
  Plane,
  Ship,
  ShoppingBag,
  Sparkles,
  Truck,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { WhatsAppCommunityCard } from '@/src/components/brand/WhatsAppCommunityCard';
import { GroupingCapacity } from '@/src/components/shein/GroupingCapacity';
import { PromotionNotice } from '@/src/components/shein/PromotionNotice';
import { QuoteSimulator } from '@/src/components/shein/QuoteSimulator';
import { Button } from '@/src/components/ui/Button';
import {
  PLATEFORMES,
  getPlateforme,
  type PlateformeId,
  type TransitOptionId,
} from '@/src/config/plateformes';
import { DEFAULT_PRICING } from '@/src/config/pricing';
import { AMAZON_EUR_RATE, DELIVERY_ZONES, SERVICES_ET, SERVICES_OU } from '@/src/config/site';
import { useGroupings } from '@/src/hooks/useGroupings';
import { useSettings, useWhatsapp } from '@/src/hooks/useSettings';
import { IMAGE_SERVICES, useSiteImage } from '@/src/hooks/useSiteImage';
import { cn } from '@/src/lib/cn';
import { formatFcfa } from '@/src/lib/format';
import { Link, useRouter } from '@/src/lib/router';
import { useSeo } from '@/src/lib/seo';
import type { ServiceRubric } from '@/src/types';

function iconeService(id: PlateformeId) {
  switch (id) {
    case 'shein':
      return Sparkles;
    case 'alibaba':
      return Plane;
    case 'temu':
      return Package;
    case '1688':
      return Building2;
    case 'amazon':
      return ShoppingBag;
  }
}

export function SheinPage() {
  const { navigate, search } = useRouter();
  const { displayed } = useGroupings();
  const { settings } = useSettings();
  const whatsapp = useWhatsapp();
  const fond = useSiteImage(IMAGE_SERVICES);

  const paramService = search.get('service');
  const [selectedId, setSelectedId] = useState<PlateformeId>(() => getPlateforme(paramService).id);
  const [transitMode, setTransitMode] = useState<TransitOptionId>('express_avion');

  const handleSelectService = (id: PlateformeId) => {
    setSelectedId(id);
    const info = getPlateforme(id);
    if (info.modes && info.modes.length > 0) {
      const stillValid = info.modes.some((m) => m.id === transitMode);
      if (!stillValid) setTransitMode(info.modes[0].id);
    }
  };

  useEffect(() => {
    if (paramService) {
      const info = getPlateforme(paramService);
      setSelectedId(info.id);
      if (info.modes && info.modes.length > 0 && !info.modes.some((m) => m.id === transitMode)) {
        setTransitMode(info.modes[0].id);
      }
    }
  }, [paramService, transitMode]);

  const activeService = useMemo(() => getPlateforme(selectedId), [selectedId]);
  const pricing = settings?.pricing ?? DEFAULT_PRICING;
  const usdRate = pricing.conversionRates?.USD || DEFAULT_PRICING.conversionRates.USD || 575;
  const allRubrics = pricing.serviceRubrics ?? [];

  /* Rubriques actives pour le service sélectionné (la voie maritime reste disponible uniquement pour TEMU). */
  const serviceRubrics = useMemo<ServiceRubric[]>(
    () =>
      allRubrics.filter((r) => {
        if (!r.active || r.service !== activeService.serviceKey) return false;
        if (activeService.serviceKey !== 'TEMU') {
          return !r.id.includes('maritime') && !r.label.toLowerCase().includes('maritime');
        }
        return true;
      }),
    [allRubrics, activeService.serviceKey],
  );

  const activeMode = useMemo(() => {
    if (!activeService.modes) return null;
    return activeService.modes.find((m) => m.id === transitMode) ?? activeService.modes[0];
  }, [activeService, transitMode]);

  const activeModeRubric = useMemo<ServiceRubric | null>(() => {
    if (!activeMode) return null;
    const byId = serviceRubrics.find((r) => r.id === activeMode.rubricId);
    if (byId) return byId;
    const keyword =
      activeMode.id === 'alibaba_express' || activeMode.id === 'temu_express'
        ? 'express'
        : activeMode.id === 'fret_maritime'
          ? 'maritime'
          : 'avion';
    return serviceRubrics.find((r) => r.label.toLowerCase().includes(keyword)) ?? null;
  }, [activeMode, serviceRubrics]);

  const singleServiceRubric = useMemo<ServiceRubric | null>(() => {
    if (activeService.modes) return null;
    return serviceRubrics[0] ?? null;
  }, [activeService.modes, serviceRubrics]);

  const whatsappHelpUrl = whatsapp.url(
    `Bonjour Espace AFAURA, j’ai besoin d’aide pour commander sur ${activeService.nom}.`,
  );

  /* Tarifs de livraison configurés pour l'affichage dans l'onglet SHEIN. */
  const cityFees = useMemo(() => {
    const fees = settings?.deliveryFees ?? {};
    const pickupDefault =
      DELIVERY_ZONES.find((z) => z.id === 'pickup')?.fee ?? 0;
    const saintLouisFee =
      fees.city ??
      pricing.deliveryOptions.find((o) => o.id === 'local')?.fee ??
      2000;
    return {
      pickup: fees.pickup ?? pickupDefault ?? 0,
      saintLouis: saintLouisFee,
      louga: fees.louga ?? null,
      thies: fees.thies ?? null,
      dakar: fees.dakar ?? null,
      regions: fees.regions ?? null,
    };
  }, [settings?.deliveryFees, pricing.deliveryOptions]);

  useSeo({
    title: `Services & Commandes Groupées ${SERVICES_ET} — Espace AFAURA`,
    description: `Commandez sur ${SERVICES_OU} avec Espace AFAURA : tarifs transparents en FCFA, fret aérien ou express, prise en charge sans transitaire et livraison au Sénégal.`,
  });

  const activePerKilo = activeMode
    ? (activeModeRubric?.perKilo ?? activeMode.perKiloDefaut)
    : (singleServiceRubric?.perKilo ?? activeService.perKiloDefaut ?? null);

  const activeFlatFee = activeMode
    ? (activeModeRubric?.flatFee ?? activeMode.flatFeeDefaut)
    : (singleServiceRubric?.flatFee ?? activeService.flatFeeDefaut ?? null);

  return (
    <div className="pt-6 sm:pt-8">
      {/* ── 1. Cadre d'entrée (photo admin optionnelle ou dégradé rose clair / rose foncé, sans rose crème) ── */}
      <section className="container-page">
        <div className="relative isolate overflow-hidden rounded-[26px] border border-[#E296A9]/80 bg-[linear-gradient(128deg,#FCE8EE_0%,#F6C7D6_38%,#DC8BA4_72%,#6F1734_100%)] p-5 text-[#2D0D18] shadow-[0_24px_54px_-22px_rgba(111,23,52,0.30),inset_0_1px_0_rgba(255,255,255,0.65)] sm:rounded-[36px] sm:p-8 lg:p-10">
          {fond ? (
            <>
              <img
                src={fond}
                alt=""
                aria-hidden
                className="animate-fade absolute inset-0 -z-10 size-full object-cover object-center brightness-[0.86] contrast-[1.03]"
              />
              <div
                aria-hidden
                className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgba(61,18,32,0.34)_0%,rgba(61,18,32,0.22)_100%)]"
              />
            </>
          ) : (
            <>
              <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 -z-10 size-72 rounded-full bg-[#F4C7D3]/45 blur-3xl" />
              <div aria-hidden className="pointer-events-none absolute -bottom-20 -left-16 -z-10 size-80 rounded-full bg-[#FCE8EE]/50 blur-3xl" />
            </>
          )}

          <div
            className={
              fond
                ? 'relative z-10 max-w-3xl rounded-[22px] border border-[#F4C7D3]/85 bg-[#FCE8EE]/92 p-5 shadow-lg backdrop-blur-md sm:p-6'
                : 'relative z-10'
            }
          >
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7E1E3C]">
              <Sparkles className="size-3.5 shrink-0 text-[#9E2E51]" />
              Service de commande groupée officiel · {SERVICES_ET}
            </p>

            <h1 className="mt-3 max-w-3xl text-balance font-serif text-[30px] leading-[1.08] text-[#3D1220] sm:text-[50px]">
              Tu choisis sur {SERVICES_OU}.{' '}
              <span className="font-semibold text-[#7E1E3C]">Nous, on s’occupe de TOUT.</span>
            </h1>

            <p className="mt-4 max-w-2xl text-[15px] font-normal leading-relaxed text-[#2D0D18] sm:text-base">
              Pas de carte bancaire internationale, pas de compte en devises, et surtout{' '}
              <strong className="font-semibold text-[#581127]">aucun transitaire à chercher</strong>.
              <span className="hidden sm:inline">
                {' '}
                Sélectionnez votre plateforme ci-dessous, consultez les tarifs et délais exacts, puis
                transmettez votre panier pour recevoir votre devis en FCFA.
              </span>
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate(`/shein/demande?plateforme=${activeService.id}`)}
                className="button-3d-rose-fonce flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-6 py-3.5 text-[11.5px] font-bold uppercase tracking-wider text-white shadow-xl sm:px-7 sm:text-xs"
              >
                <span>Transmettre mon panier</span>
                <ArrowRight className="size-4 text-white" strokeWidth={2.5} />
              </button>
              <button
                type="button"
                onClick={() => navigate('/suivi')}
                className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-[#E296A9] bg-white/95 px-5 py-3.5 text-[11.5px] font-semibold text-[#581127] shadow-xs transition-all hover:border-[#7E1E3C] hover:bg-white sm:text-xs"
              >
                Suivre une demande
              </button>
            </div>
          </div>
        </div>

        {/* ── 2. Groupage ouvert (concerne tous les services + commandes boutique) ── */}
        <div className="mt-6 grid gap-4 lg:grid-cols-12 lg:items-start">
          <div className="space-y-3 lg:col-span-6">
            <PromotionNotice kind="shein" />
            <GroupingCapacity grouping={displayed} settings={settings} />
          </div>

          <div className="rounded-[22px] border border-[#F4C7D3]/80 bg-white p-5 shadow-xs lg:col-span-6">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#FAF3F4] text-[#7E1E3C]">
                <Info className="size-4" />
              </span>
              <div>
                <h2 className="font-serif text-[20px] font-medium text-[#2D0D18]">
                  À quoi sert l’ouverture du groupage&nbsp;?
                </h2>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#4A2030]">
                  Quand un groupage est ouvert, il rassemble{' '}
                  <strong className="font-semibold text-[#581127]">
                    tous nos services ({SERVICES_ET})
                  </strong>{' '}
                  ainsi que les pièces sur commande de la boutique. Vous partagez ainsi le voyage et
                  bénéficiez de tarifs groupés sans vous occuper d’aucun transitaire.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. Choix du Service (4 logos + icônes) + Détails dédiés ── */}
      <section className="container-page mt-10">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Tous nos services</p>
            <h2 className="mt-1 font-serif text-[26px] font-medium text-[#2D0D18] sm:text-[32px]">
              Choisissez une plateforme pour voir ses infos
            </h2>
          </div>
          <p className="text-[13px] text-stone">
            Appuyez sur un service ci-dessous ou ouvrez son application directement.
          </p>
        </div>

        {/* 5 Cartes de sélection avec logos officiels & icônes */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {PLATEFORMES.map((p) => {
            const Icone = iconeService(p.id);
            const selected = activeService.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectService(p.id)}
                aria-pressed={selected}
                className={cn(
                  'press group flex cursor-pointer items-center gap-3 rounded-[20px] border p-3.5 text-left transition-all sm:p-4',
                  selected
                    ? 'border-[#7E1E3C] bg-white shadow-[0_16px_34px_-16px_rgba(88,17,39,0.28)] ring-2 ring-[#7E1E3C]/20'
                    : 'border-[#F4C7D3]/75 bg-white/80 hover:border-[#E296A9] hover:bg-white',
                )}
              >
                <span className="size-12 shrink-0 overflow-hidden rounded-[14px] border border-[#F4C7D3]/50 bg-white shadow-2xs">
                  <img
                    src={p.logo}
                    alt={`Logo ${p.nom}`}
                    referrerPolicy="no-referrer"
                    className={`size-full object-cover ${p.recadre}`}
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className={cn('truncate font-sans text-[15px] font-extrabold sm:text-[16px]', p.couleursTexte)}>
                      {p.nom}
                    </span>
                    <Icone className={cn('size-3.5 shrink-0', selected ? 'text-[#7E1E3C]' : 'text-stone')} />
                  </span>
                  <span className="mt-0.5 block truncate text-[11.5px] text-[#6E4956]">{p.sousTitre}</span>
                  <span className="mt-1 block text-[11px] font-semibold text-[#7E1E3C]">
                    {selected ? 'Affiché ci-dessous' : 'Voir les infos →'}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* ── Panneau complet du service sélectionné uniquement ── */}
        <div className="mt-6 rounded-[26px] border border-[#F4C7D3]/80 bg-white p-5 shadow-[0_22px_50px_-24px_rgba(88,17,39,0.16)] sm:p-8">
          {/* En-tête du service sélectionné + lien direct vers l'application officielle */}
          <div className="flex flex-col gap-4 border-b border-[#F4C7D3]/55 pb-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <span className="size-14 shrink-0 overflow-hidden rounded-[16px] border border-[#F4C7D3]/70 bg-white shadow-xs sm:size-16">
                <img
                  src={activeService.logo}
                  alt={`Logo ${activeService.nom}`}
                  referrerPolicy="no-referrer"
                  className={`size-full object-cover ${activeService.recadre}`}
                />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7E1E3C]">
                  Service {activeService.nom}
                </p>
                <h3 className="mt-0.5 font-serif text-[24px] font-medium text-[#2D0D18] sm:text-[30px]">
                  Commander sur {activeService.nom} avec Espace AFAURA
                </h3>
                <p className="mt-1.5 max-w-2xl text-[13.5px] leading-relaxed text-[#4A2030]">
                  {activeService.resume}
                </p>
              </div>
            </div>

            <a
              href={activeService.appUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="press inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#7E1E3C]/30 bg-[#FAF3F4] px-5 py-3 text-[12.5px] font-bold text-[#581127] transition-colors hover:border-[#7E1E3C] hover:bg-[#FCE8EE]"
            >
              <span>{activeService.appButtonLabel}</span>
              <ExternalLink className="size-4 shrink-0" />
            </a>
          </div>

          {/* ── Tarifs & infos spécifiques au service sélectionné ── */}
          {activeService.id === 'shein' ? (
            /* ── SHEIN UNIQUEMENT : Frais par nombre d'articles + Taux USD + Livraison ── */
            <div className="mt-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#7E1E3C]">
                  Tarifs &amp; ce que vous payez sur SHEIN, ligne par ligne
                </p>
                <span className="text-[12.5px] font-semibold tabular-nums text-[#581127]">
                  Taux appliqué : 1 $ USD = {usdRate} FCFA · Délai {activeService.delaiDefaut}
                </span>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                {/* Frais de traitement selon le nombre d'articles (SHEIN uniquement) */}
                <div className="rounded-2xl border border-[#F4C7D3]/75 bg-[#FAF3F4]/70 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#7E1E3C]">
                      Frais de traitement SHEIN
                    </p>
                    <span className="text-[11.5px] text-[#6E4956]">Selon le nombre d’articles</span>
                  </div>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#4A2030]">
                    Nous séparons toujours le prix de vos articles SHEIN (converti à{' '}
                    <strong className="font-semibold text-[#581127] tabular-nums">{usdRate} FCFA/$</strong>) et
                    nos frais de traitement :
                  </p>
                  <ul className="mt-4 divide-y divide-[#F4C7D3]/50 rounded-xl border border-[#F4C7D3]/60 bg-white px-4">
                    {(pricing.tiers ?? DEFAULT_PRICING.tiers).map((tier) => (
                      <li
                        key={tier.id}
                        className="flex items-baseline justify-between gap-4 py-3 text-[13.5px]"
                      >
                        <span className="font-medium text-[#2D0D18]">
                          {tier.maxItems === null
                            ? `Plus de ${tier.minItems - 1} articles (${tier.minItems} et +)`
                            : `${tier.minItems} à ${tier.maxItems} articles`}
                        </span>
                        <span className="shrink-0 font-bold tabular-nums text-[#581127]">
                          {tier.fee === null ? 'Calcul personnalisé' : formatFcfa(tier.fee)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Retrait & Livraison */}
                <div className="rounded-2xl border border-[#F4C7D3]/75 bg-[#FAF3F4]/70 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#7E1E3C]">
                      Livraison &amp; retrait au Sénégal
                    </p>
                    <Truck className="size-4 text-[#7E1E3C]" />
                  </div>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#4A2030]">
                    Le retrait est gratuit <strong className="font-semibold text-[#581127]">uniquement</strong> si
                    vous passez récupérer votre colis sur place à Saint-Louis.
                  </p>
                  <ul className="mt-4 divide-y divide-[#F4C7D3]/50 rounded-xl border border-[#F4C7D3]/60 bg-white px-4">
                    <li className="flex items-baseline justify-between gap-4 py-3 text-[13.5px]">
                      <span className="font-medium text-[#2D0D18]">
                        Retrait sur place (Saint-Louis)
                      </span>
                      <span className="shrink-0 font-bold text-emerald-700">
                        {cityFees.pickup === 0 ? 'Gratuit' : formatFcfa(cityFees.pickup)}
                      </span>
                    </li>
                    <li className="flex items-baseline justify-between gap-4 py-3 text-[13.5px]">
                      <span className="font-medium text-[#2D0D18]">
                        Livraison locale à Saint-Louis
                      </span>
                      <span className="shrink-0 font-bold tabular-nums text-[#581127]">
                        {formatFcfa(cityFees.saintLouis)}
                      </span>
                    </li>
                    <li className="flex items-baseline justify-between gap-4 py-3 text-[13.5px]">
                      <span>
                        <span className="block font-medium text-[#2D0D18]">
                          Hors Saint-Louis (Louga, Thiès, Dakar…)
                        </span>
                        <span className="mt-0.5 block text-[11.5px] text-[#6E4956]">
                          {[
                            cityFees.louga !== null ? `Louga : ${formatFcfa(cityFees.louga)}` : null,
                            cityFees.thies !== null ? `Thiès : ${formatFcfa(cityFees.thies)}` : null,
                            cityFees.dakar !== null ? `Dakar : ${formatFcfa(cityFees.dakar)}` : null,
                          ]
                            .filter(Boolean)
                            .join(' · ') || 'Tarif appliqué automatiquement selon la ville choisie'}
                        </span>
                      </span>
                      <span className="shrink-0 text-[12px] font-semibold text-[#7E1E3C]">
                        {cityFees.regions !== null ? formatFcfa(cityFees.regions) : 'Selon la ville'}
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          ) : activeService.modes && activeMode ? (
            /* ── ALIBABA (Aérien / Express) & TEMU (Voie aérienne / Voie maritime / Express) ── */
            <div className="mt-6">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#7E1E3C]">
                Choisissez votre mode d’acheminement {activeService.nom}
              </p>

              <div
                className={cn(
                  'mt-3 grid gap-3',
                  activeService.modes.length >= 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2',
                )}
              >
                {activeService.modes.map((mode) => {
                  const ModeIcon =
                    mode.icon === 'zap' ? Zap : mode.icon === 'ship' ? Ship : Plane;
                  const isModeSelected = activeMode.id === mode.id;
                  const modeRubric = serviceRubrics.find((r) => r.id === mode.rubricId);
                  const modeKilo = modeRubric?.perKilo ?? mode.perKiloDefaut;
                  const modeFlat = modeRubric?.flatFee ?? mode.flatFeeDefaut;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setTransitMode(mode.id)}
                      aria-pressed={isModeSelected}
                      className={cn(
                        'press flex cursor-pointer items-start gap-3.5 rounded-2xl border p-4 text-left transition-all',
                        isModeSelected
                          ? 'border-[#7E1E3C] bg-[#FAF3F4] shadow-xs ring-2 ring-[#7E1E3C]/15'
                          : 'border-[#F4C7D3]/75 bg-white hover:border-[#E296A9]',
                      )}
                    >
                      <span
                        className={cn(
                          'grid size-10 shrink-0 place-items-center rounded-xl',
                          isModeSelected ? 'bg-[#581127] text-white' : 'bg-[#FAF3F4] text-[#7E1E3C]',
                        )}
                      >
                        <ModeIcon className="size-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[15px] font-bold text-[#2D0D18]">{mode.label}</span>
                          <span className="text-[12px] font-bold tabular-nums text-[#7E1E3C]">
                            {formatFcfa(modeKilo)}/kg · +{formatFcfa(modeFlat)}
                          </span>
                        </div>
                        <p className="mt-1 text-[12.5px] leading-snug text-[#6E4956]">{mode.idealPour}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Détails complets du mode choisi */}
              <div className="mt-4 rounded-2xl border border-[#F4C7D3]/70 bg-[#FAF3F4]/70 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h4 className="font-serif text-[20px] font-medium text-[#2D0D18]">
                    {activeModeRubric?.label || `${activeService.nom} — ${activeMode.label}`}
                  </h4>
                  <div className="flex flex-wrap items-center gap-2 text-[13px] font-bold tabular-nums text-[#581127]">
                    <span>
                      Délai : {activeModeRubric?.delay.trim() || activeMode.delaiDefaut}
                    </span>
                    {activePerKilo !== null && (
                      <>
                        <span aria-hidden>·</span>
                        <span className="rounded-lg bg-white px-2.5 py-1 shadow-2xs">
                          {formatFcfa(activePerKilo)} / kg
                        </span>
                      </>
                    )}
                    {activeFlatFee !== null && (
                      <>
                        <span aria-hidden>·</span>
                        <span className="rounded-lg bg-white px-2.5 py-1 shadow-2xs">
                          + {formatFcfa(activeFlatFee)} {activeService.id === 'temu' ? 'frais de validation' : 'frais fixes'}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <ul className="mt-4 space-y-2">
                  {activeMode.details.map((detail) => (
                    <li key={detail} className="flex items-start gap-2.5 text-[13.5px] text-[#4A2030]">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#7E1E3C]" />
                      <span>{detail}</span>
                    </li>
                  ))}
                </ul>

                <p className="mt-3 text-[12px] text-[#6E4956]">
                  {activeService.id === 'temu' ? (
                    <>
                      Frais de validation fixes :{' '}
                      <strong className="font-semibold text-[#581127]">
                        {formatFcfa(activeFlatFee ?? 1500)}
                      </strong>
                      . Délai d’arrivée :{' '}
                      <strong className="font-semibold text-[#581127]">
                        5 à 9 jours (10 jours maximum)
                      </strong>{' '}
                      après validation de votre commande.
                    </>
                  ) : (
                    <>
                      Les frais de service de{' '}
                      <strong className="font-semibold text-[#581127]">
                        {formatFcfa(activeFlatFee ?? 1000)}
                      </strong>{' '}
                      sont fixes quel que soit le poids de votre commande. Le montant total (articles + transport au poids + livraison) est confirmé en FCFA avant tout paiement.
                    </>
                  )}
                </p>
              </div>
            </div>
          ) : activeService.id === 'amazon' ? (
            /* ── AMAZON : Frais de validation 1 500 F, 1 € = 700 F, délai & import/livraison sur devis ── */
            <div className="mt-6">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#7E1E3C]">
                Tarifs &amp; validation Amazon
              </p>

              <div className="mt-3 rounded-2xl border border-[#F4C7D3]/75 bg-[#FAF3F4]/70 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#581127] text-white">
                      <ShoppingBag className="size-5" />
                    </span>
                    <div>
                      <h4 className="font-serif text-[20px] font-medium text-[#2D0D18]">
                        {singleServiceRubric?.label || 'Amazon — Validation de panier'}
                      </h4>
                      <p className="text-[12.5px] text-[#6E4956]">
                        Délai : {singleServiceRubric?.delay.trim() || activeService.delaiDefaut}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[13px] font-bold tabular-nums text-[#581127]">
                    <span className="rounded-lg bg-white px-3 py-1.5 shadow-2xs">
                      1 € = {AMAZON_EUR_RATE} FCFA
                    </span>
                    <span className="rounded-lg bg-white px-3 py-1.5 shadow-2xs">
                      + {formatFcfa(activeFlatFee ?? 1500)} frais de validation
                    </span>
                  </div>
                </div>

                <p className="mt-3 text-[13px] leading-relaxed text-[#4A2030]">
                  Le tarif Euro Amazon est simplifié à <strong className="font-semibold text-[#581127]">1 € = {AMAZON_EUR_RATE} FCFA</strong> avec{' '}
                  <strong className="font-semibold text-[#581127]">1 500 FCFA de frais de validation</strong> et un délai de livraison de{' '}
                  <strong className="font-semibold text-[#581127]">1 semaine maximum</strong>. Parce que les frais d’importation et de livraison Amazon augmentent avec le montant total de votre panier, le montant final complet est chiffré et confirmé dès validation de votre commande.
                </p>
              </div>
            </div>
          ) : (
            /* ── 1688.com (8 500 F/kg + 1 000 F, sans Express ni Maritime) ── */
            <div className="mt-6">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#7E1E3C]">
                Tarifs &amp; délais {activeService.nom}
              </p>

              <div className="mt-3 rounded-2xl border border-[#F4C7D3]/75 bg-[#FAF3F4]/70 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#581127] text-white">
                      <Plane className="size-5" />
                    </span>
                    <div>
                      <h4 className="font-serif text-[20px] font-medium text-[#2D0D18]">
                        {singleServiceRubric?.label || '1688.com — Fret Aérien'}
                      </h4>
                      <p className="text-[12.5px] text-[#6E4956]">
                        Délai estimé : {singleServiceRubric?.delay.trim() || activeService.delaiDefaut}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[13px] font-bold tabular-nums text-[#581127]">
                    {activePerKilo !== null && (
                      <span className="rounded-lg bg-white px-3 py-1.5 shadow-2xs">
                        {formatFcfa(activePerKilo)} / kg
                      </span>
                    )}
                    {activeFlatFee !== null && (
                      <span className="rounded-lg bg-white px-3 py-1.5 shadow-2xs">
                        + {formatFcfa(activeFlatFee)} frais de service
                      </span>
                    )}
                  </div>
                </div>

                <p className="mt-3 text-[13px] leading-relaxed text-[#4A2030]">
                  Sur 1688.com, les expéditions se font uniquement par Fret Aérien au tarif de 8 500 FCFA / kg avec 1 000 FCFA de frais fixes (aucune option Express ni Maritime). Aucun transitaire externe n’est nécessaire.
                </p>
              </div>
            </div>
          )}

          {/* ── Comment commander sur CE service + Ce qu'il vous faut ── */}
          <div className="mt-7 grid gap-6 border-t border-[#F4C7D3]/55 pt-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h4 className="font-serif text-[21px] font-medium text-[#2D0D18]">
                Comment commander sur {activeService.nom}&nbsp;?
              </h4>
              <ol className="mt-4 grid gap-3 sm:grid-cols-2">
                {activeService.etapes.map((etape, idx) => (
                  <li
                    key={etape.titre}
                    className="rounded-2xl border border-[#F4C7D3]/65 bg-[#FFFDFD] p-4"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#581127] text-[11px] font-bold text-white">
                        {idx + 1}
                      </span>
                      <span className="text-[14px] font-bold text-[#2D0D18]">{etape.titre}</span>
                    </div>
                    <p className="mt-2 text-[12.5px] leading-relaxed text-[#6E4956]">{etape.texte}</p>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-2xl border border-[#F4C7D3]/70 bg-[#FAF3F4]/60 p-5 lg:col-span-5">
              <h4 className="font-serif text-[20px] font-medium text-[#2D0D18]">
                Ce qu’il nous faut pour {activeService.nom}
              </h4>
              <ul className="mt-3.5 space-y-2.5">
                {activeService.infosRequises.map((info, i) => (
                  <li key={info} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-[#4A2030]">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-white text-[11px] font-bold text-[#7E1E3C]">
                      {i + 1}
                    </span>
                    <span>{info}</span>
                  </li>
                ))}
              </ul>

              {whatsappHelpUrl && (
                <div className="mt-5 border-t border-[#F4C7D3]/60 pt-4">
                  <p className="text-[12px] text-[#6E4956]">
                    Un doute ou un souci avec un lien {activeService.nom}&nbsp;?
                  </p>
                  <a
                    href={whatsappHelpUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press mt-2 inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#10B981] px-4 py-2 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#059669]"
                  >
                    <MessageCircle className="size-4" />
                    <span>Contacter sur WhatsApp direct</span>
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* ── Barre d'action du service sélectionné ── */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#F4C7D3]/55 pt-5">
            <div className="flex flex-wrap items-center gap-3">
              <Button
                size="lg"
                onClick={() => navigate(`/shein/demande?plateforme=${activeService.id}`)}
              >
                Transmettre mon panier {activeService.nom}
                <ArrowRight className="size-4" />
              </Button>
              <a
                href={activeService.appUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#7E1E3C] underline underline-offset-4 hover:text-[#581127]"
              >
                <span>Aller sur {activeService.nom}</span>
                <ExternalLink className="size-3.5" />
              </a>
            </div>

            <Link
              to="/faq"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6E4956] hover:text-[#581127]"
            >
              <HelpCircle className="size-4 text-[#7E1E3C]" />
              <span>Toutes les questions fréquentes (FAQ) →</span>
            </Link>
          </div>
        </div>

        {/* ── 3b. Simulation de devis interactive ── */}
        <QuoteSimulator
          pricing={pricing}
          selectedPlatform={activeService.id}
          selectedTransitMode={transitMode}
          onSelectPlatform={handleSelectService}
          onSelectTransitMode={setTransitMode}
        />
      </section>

      {/* ── 4. Communauté Privée WhatsApp ── */}
      <section className="container-page mt-10">
        <WhatsAppCommunityCard />
      </section>

      {/* ── 5. Encart final d'envoi ── */}
      <section className="container-page mt-12">
        <div className="relative isolate overflow-hidden rounded-[--radius-xl] border border-[#E296A9]/80 bg-[linear-gradient(128deg,#FCE8EE_0%,#F4C7D3_48%,#C96989_100%)] px-6 py-12 text-center text-[#2D0D18] shadow-[0_22px_50px_-22px_rgba(111,23,52,0.24)] sm:px-12">
          <div aria-hidden className="pointer-events-none absolute -top-16 left-1/2 size-72 -translate-x-1/2 rounded-full bg-white/35 blur-3xl" />
          <h2 className="relative z-10 text-balance text-[28px] text-[#3D1220] sm:text-[36px]">
            Prête à envoyer votre sélection&nbsp;?
          </h2>
          <p className="relative z-10 mx-auto mt-3 max-w-md text-[14.5px] font-medium text-[#3D1220]/90">
            Comptez deux minutes. Vous recevez ensuite votre devis estimatif et notre réponse sur
            WhatsApp.
          </p>
          <Button
            size="lg"
            className="button-3d-rose-fonce relative z-10 mt-7"
            onClick={() => navigate(`/shein/demande?plateforme=${activeService.id}`)}
          >
            Transmettre mon panier
          </Button>
        </div>
      </section>
    </div>
  );
}
