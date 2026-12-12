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
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { WhatsAppCommunityCard } from '@/src/components/brand/WhatsAppCommunityCard';
import { GroupingCapacity } from '@/src/components/shein/GroupingCapacity';
import { PromotionNotice } from '@/src/components/shein/PromotionNotice';
import { BlocRepliable } from '@/src/components/ui/BlocRepliable';
import { Button } from '@/src/components/ui/Button';
import {
  PLATEFORMES,
  getPlateforme,
  type PlateformeId,
  type TransitOptionId,
} from '@/src/config/plateformes';
import { SERVICES_ET, SERVICES_OU } from '@/src/config/site';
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
  }
}

function iconeRubrique(label: string) {
  const l = label.toLowerCase();
  if (l.includes('maritime') || l.includes('bateau') || l.includes('conteneur')) return Ship;
  if (l.includes('avion') || l.includes('express')) return Plane;
  return Package;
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

  useEffect(() => {
    if (paramService) {
      setSelectedId(getPlateforme(paramService).id);
    }
  }, [paramService]);

  const activeService = useMemo(() => getPlateforme(selectedId), [selectedId]);
  const pricing = settings?.pricing;
  const allRubrics = pricing?.serviceRubrics ?? [];

  /* Rubriques actives configurées dans /admin → Tarification pour le service sélectionné. */
  const serviceRubrics = useMemo<ServiceRubric[]>(
    () => allRubrics.filter((r) => r.active && r.service === activeService.serviceKey),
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
    const keyword = activeMode.id === 'express_avion' ? 'avion' : 'maritime';
    return serviceRubrics.find((r) => r.label.toLowerCase().includes(keyword)) ?? null;
  }, [activeMode, serviceRubrics]);

  const whatsappHelpUrl = whatsapp.url(
    `Bonjour Espace AFAURA, j’ai besoin d’aide pour commander sur ${activeService.nom}.`,
  );

  useSeo({
    title: `Services & Commandes Groupées ${SERVICES_ET} — Espace AFAURA`,
    description: `Commandez sur ${SERVICES_OU} avec Espace AFAURA : choix du service, fret avion ou maritime, prise en charge sans transitaire et livraison au Sénégal.`,
  });

  return (
    <div className="pt-6 sm:pt-8">
      {/* ── 1. Cadre d'entrée (photo admin optionnelle ou dégradé multicolore irisé) ── */}
      <section className="container-page">
        <div className="cadre-3d-bordeaux relative isolate overflow-hidden rounded-[26px] p-5 text-white sm:rounded-[36px] sm:p-8 lg:p-10">
          {fond ? (
            <>
              <img
                src={fond}
                alt=""
                aria-hidden
                className="animate-fade absolute inset-0 -z-10 size-full object-cover object-center brightness-[0.76] contrast-[1.03]"
              />
              <div
                aria-hidden
                className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgba(32,7,16,0.78)_0%,rgba(32,7,16,0.58)_54%,rgba(32,7,16,0.42)_100%)] lg:bg-[linear-gradient(to_right,rgba(32,7,16,0.82)_0%,rgba(32,7,16,0.56)_50%,rgba(32,7,16,0.34)_100%)]"
              />
            </>
          ) : (
            <>
              {/* Dégradé multicolore irisé chaleureux quand aucune photo n'est importée */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_88%_14%,rgba(251,146,60,0.44),transparent_44%),radial-gradient(circle_at_12%_86%,rgba(168,85,247,0.38),transparent_46%),radial-gradient(circle_at_54%_10%,rgba(56,189,248,0.28),transparent_42%),radial-gradient(circle_at_76%_84%,rgba(236,72,153,0.44),transparent_46%)]"
              />
              <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 -z-10 size-72 rounded-full bg-amber-300/15 blur-3xl" />
              <div aria-hidden className="pointer-events-none absolute -bottom-20 -left-16 -z-10 size-80 rounded-full bg-fuchsia-400/20 blur-3xl" />
            </>
          )}

          <p className="relative z-10 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/35 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FCE8EE] backdrop-blur-md">
            <Sparkles className="size-3.5 shrink-0 text-[#F4C7D3]" />
            Service de commande groupée officiel · {SERVICES_ET}
          </p>

          <h1 className="relative z-10 mt-4 max-w-3xl font-serif text-[30px] leading-[1.08] text-white drop-shadow-md sm:text-[50px]">
            Tu choisis sur {SERVICES_OU}.{' '}
            <span className="font-semibold text-[#FCE8EE]">Nous, on s’occupe de TOUT.</span>
          </h1>

          <p className="relative z-10 mt-4 max-w-2xl text-[14.5px] font-light leading-relaxed text-[#FCE8EE] drop-shadow-sm sm:text-base">
            Pas de carte bancaire internationale, pas de compte en devises, et surtout{' '}
            <strong className="font-medium text-white">aucun transitaire à chercher</strong>.
            <span className="hidden sm:inline">
              {' '}
              Sélectionnez votre plateforme ci-dessous, consultez les infos et délais exacts, puis
              transmettez votre panier pour un chiffrage garanti en FCFA.
            </span>
          </p>

          <div className="relative z-10 mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(`/shein/demande?plateforme=${activeService.id}`)}
              className="button-3d-rose-poudre flex cursor-pointer items-center gap-2 rounded-full px-6 py-3.5 text-[11.5px] font-bold uppercase tracking-wider text-[#581127] shadow-xl sm:px-7 sm:text-xs"
            >
              <span>Transmettre mon panier</span>
              <ArrowRight className="size-4 text-[#581127]" strokeWidth={2.5} />
            </button>
            <button
              type="button"
              onClick={() => navigate('/suivi')}
              className="flex cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-white/15 px-5 py-3.5 text-[11.5px] font-semibold text-[#FCE8EE] backdrop-blur-md transition-all hover:bg-white/25 sm:text-xs"
            >
              Suivre une demande
            </button>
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

        {/* 4 Cartes de sélection avec logos officiels & icônes */}
        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {PLATEFORMES.map((p) => {
            const Icone = iconeService(p.id);
            const selected = activeService.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedId(p.id)}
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
              className="press inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-[#7E1E3C]/30 bg-[#FAF3F4] px-5 py-3 text-[12.5px] font-bold text-[#581127] transition-colors hover:border-[#7E1E3C] hover:bg-[#FCE8EE]"
            >
              <span>{activeService.appButtonLabel}</span>
              <ExternalLink className="size-4 shrink-0" />
            </a>
          </div>

          {/* ── Sélecteur Fret Avion / Fret Maritime (pour Alibaba & 1688) ── */}
          {activeService.modes && activeMode ? (
            <div className="mt-6">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#7E1E3C]">
                Choisissez le mode d’acheminement {activeService.nom}
              </p>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {activeService.modes.map((mode) => {
                  const ModeIcon = mode.icon === 'plane' ? Plane : Ship;
                  const isModeSelected = activeMode.id === mode.id;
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
                          <span className="text-[11.5px] font-semibold text-[#7E1E3C]">{mode.badge}</span>
                        </div>
                        <p className="mt-1 text-[12.5px] leading-snug text-[#6E4956]">{mode.idealPour}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Détails complets du mode Avion ou Maritime sélectionné */}
              <div className="mt-4 rounded-2xl border border-[#F4C7D3]/70 bg-[#FAF3F4]/70 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h4 className="font-serif text-[20px] font-medium text-[#2D0D18]">
                    {activeModeRubric?.label || `${activeService.nom} — ${activeMode.label}`}
                  </h4>
                  <div className="flex flex-wrap items-center gap-2 text-[12.5px] font-semibold text-[#581127]">
                    <span>
                      Délai : {activeModeRubric?.delay.trim() || activeMode.delaiDefaut}
                    </span>
                    {activeModeRubric?.perKilo !== null && activeModeRubric?.perKilo !== undefined && (
                      <>
                        <span aria-hidden>·</span>
                        <span className="tabular-nums">{formatFcfa(activeModeRubric.perKilo)} / kg</span>
                      </>
                    )}
                    {activeModeRubric?.flatFee !== null && activeModeRubric?.flatFee !== undefined && (
                      <>
                        <span aria-hidden>·</span>
                        <span className="tabular-nums">+ {formatFcfa(activeModeRubric.flatFee)} frais fixes</span>
                      </>
                    )}
                  </div>
                </div>

                {activeModeRubric?.note.trim() && (
                  <p className="mt-2 text-[13.5px] font-medium text-[#581127]">{activeModeRubric.note}</p>
                )}

                <ul className="mt-3 space-y-2">
                  {activeMode.details.map((detail) => (
                    <li key={detail} className="flex items-start gap-2.5 text-[13.5px] text-[#4A2030]">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#7E1E3C]" />
                      <span>{detail}</span>
                    </li>
                  ))}
                </ul>

                {(!activeModeRubric || (activeModeRubric.perKilo === null && activeModeRubric.flatFee === null)) && (
                  <p className="mt-3 text-[12.5px] text-[#6E4956]">
                    Le tarif complet (prix fournisseur + fret) vous est confirmé en FCFA sur WhatsApp{' '}
                    <strong className="font-semibold text-[#2D0D18]">avant tout paiement</strong>.
                  </p>
                )}
              </div>
            </div>
          ) : (
            /* ── Infos & Rubriques pour SHEIN ou TEMU ── */
            <div className="mt-6">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#7E1E3C]">
                Tarifs &amp; délais {activeService.nom}
              </p>

              {serviceRubrics.length > 0 ? (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {serviceRubrics.map((rubrique) => {
                    const RubIcon = iconeRubrique(rubrique.label);
                    return (
                      <div
                        key={rubrique.id}
                        className="rounded-2xl border border-[#F4C7D3]/75 bg-[#FAF3F4]/70 p-4"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#581127] text-white">
                            <RubIcon className="size-4" />
                          </span>
                          <div>
                            <h4 className="text-[15px] font-bold text-[#2D0D18]">{rubrique.label}</h4>
                            <p className="text-[12px] text-[#6E4956]">
                              {rubrique.delay.trim()
                                ? `Réception en ${rubrique.delay}`
                                : `Délai : ${activeService.delaiDefaut}`}
                            </p>
                          </div>
                        </div>

                        {rubrique.note.trim() && (
                          <p className="mt-2.5 text-[13px] leading-relaxed text-[#4A2030]">{rubrique.note}</p>
                        )}

                        <div className="mt-3 flex flex-wrap gap-2 text-[12.5px] font-semibold text-[#581127]">
                          {rubrique.perKilo !== null && (
                            <span className="rounded-lg bg-white px-3 py-1 tabular-nums shadow-2xs">
                              {formatFcfa(rubrique.perKilo)} / kg
                            </span>
                          )}
                          {rubrique.flatFee !== null && (
                            <span className="rounded-lg bg-white px-3 py-1 tabular-nums shadow-2xs">
                              + {formatFcfa(rubrique.flatFee)} de frais
                            </span>
                          )}
                          {rubrique.perKilo === null && rubrique.flatFee === null && (
                            <span className="text-[12.5px] font-normal text-[#6E4956]">
                              Montant confirmé en FCFA sur WhatsApp{' '}
                              <strong className="font-semibold text-[#2D0D18]">avant tout paiement</strong>.
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-3 rounded-2xl border border-[#F4C7D3]/75 bg-[#FAF3F4]/70 p-4 text-[13.5px] text-[#4A2030]">
                  Délai estimé : <strong className="font-semibold text-[#2D0D18]">{activeService.delaiDefaut}</strong>.
                  Le montant complet vous est confirmé en FCFA sur WhatsApp avant tout paiement.
                </div>
              )}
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
                    className="press mt-2 inline-flex items-center gap-2 rounded-full bg-[#10B981] px-4 py-2 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#059669]"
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

        {/* Grille détaillée repliable des frais de traitement et livraison */}
        <div className="mt-6">
          <BlocRepliable
            relief
            taille="section"
            titre="Ce que vous payez, ligne par ligne"
            resume="Frais de traitement et livraison, séparés du prix des articles."
          >
            <p className="max-w-2xl text-[14.5px] leading-relaxed text-graphite">
              Nous séparons toujours le prix de vos articles et nos frais de service. Ces frais
              couvrent la vérification, la commande, le regroupement, l’organisation de
              l’acheminement et le suivi.
            </p>

            <div className="mt-7 grid gap-4 lg:grid-cols-2">
              <div className="rounded-[--radius-lg] border border-line bg-white p-5">
                <p className="eyebrow">Frais de traitement</p>
                <ul className="mt-4 divide-y divide-line">
                  {(pricing?.tiers ?? []).map((tier) => (
                    <li key={tier.id} className="flex items-baseline justify-between gap-4 py-2.5 text-[14px]">
                      <span>
                        {tier.maxItems === null
                          ? `${tier.minItems} articles et plus`
                          : `${tier.minItems} à ${tier.maxItems} articles`}
                      </span>
                      <span className="shrink-0 tabular-nums">
                        {tier.fee === null ? (
                          <span className="text-[13px] text-stone">Calcul personnalisé</span>
                        ) : (
                          formatFcfa(tier.fee)
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-[--radius-lg] border border-line bg-white p-5">
                <p className="eyebrow">Livraison</p>
                <ul className="mt-4 divide-y divide-line">
                  {(pricing?.deliveryOptions ?? []).map((option) => (
                    <li key={option.id} className="flex items-baseline justify-between gap-4 py-2.5 text-[14px]">
                      <span>
                        {option.label}
                        {option.hint && (
                          <span className="mt-0.5 block text-[12px] leading-snug text-stone">{option.hint}</span>
                        )}
                      </span>
                      <span className="shrink-0 tabular-nums">
                        {option.fee === null ? (
                          <span className="text-[13px] text-stone">Communiqué après validation</span>
                        ) : option.fee === 0 ? (
                          'Gratuit'
                        ) : (
                          formatFcfa(option.fee)
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <p className="mt-4 text-[12.5px] leading-relaxed text-stone">
              Le prix des articles s’ajoute à ces frais. Le montant final vous est confirmé après
              vérification, avant tout paiement.
            </p>
          </BlocRepliable>
        </div>
      </section>

      {/* ── 4. Communauté Privée WhatsApp ── */}
      <section className="container-page mt-10">
        <WhatsAppCommunityCard />
      </section>

      {/* ── 5. Encart final d'envoi ── */}
      <section className="container-page mt-12">
        <div className="cadre-3d-bordeaux relative isolate overflow-hidden rounded-[--radius-xl] px-6 py-12 text-center text-ivory sm:px-12">
          <div aria-hidden className="pointer-events-none absolute -top-16 left-1/2 size-72 -translate-x-1/2 rounded-full bg-[#E296A9]/20 blur-3xl" />
          <h2 className="relative z-10 text-[28px] text-ivory drop-shadow-md sm:text-[36px]">
            Prête à envoyer votre sélection ?
          </h2>
          <p className="relative z-10 mx-auto mt-3 max-w-md text-[14.5px] text-ivory/80">
            Comptez deux minutes. Vous recevez ensuite votre numéro de demande et notre réponse sur
            WhatsApp.
          </p>
          <Button
            size="lg"
            variant="light"
            className="button-3d-rose-poudre relative z-10 mt-7"
            onClick={() => navigate(`/shein/demande?plateforme=${activeService.id}`)}
          >
            Transmettre mon panier
          </Button>
        </div>
      </section>
    </div>
  );
}
