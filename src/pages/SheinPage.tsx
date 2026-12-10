import { TraitEcrit } from '@/src/components/brand/Encre';
import { ArrowRight, CircleHelp, Info, Package, Plane, Ship, Sparkles } from 'lucide-react';
import { SERVICES_ET, SERVICES_OU } from '@/src/config/site';
import { BlocRepliable } from '@/src/components/ui/BlocRepliable';
import { GroupingCapacity } from '@/src/components/shein/GroupingCapacity';
import { PromotionNotice } from '@/src/components/shein/PromotionNotice';
import { HowItWorks } from '@/src/components/home/HowItWorks';
import { WhatsAppCommunityCard } from '@/src/components/brand/WhatsAppCommunityCard';
import { Button } from '@/src/components/ui/Button';
import { useGroupings } from '@/src/hooks/useGroupings';
import { useSettings } from '@/src/hooks/useSettings';
import { formatFcfa } from '@/src/lib/format';
import { useRouter } from '@/src/lib/router';
import { useSeo } from '@/src/lib/seo';
import type { ServiceRubric } from '@/src/types';

const WHAT_WE_NEED = [
  `Le lien de l’article (ou bouton « Partager » sur l’application ${SERVICES_OU})`,
  'La taille, variante et couleur exactes',
  'La quantité souhaitée (à l’unité ou en gros pour Alibaba)',
  'Le prix affiché sur la plateforme (en FCFA, USD $ ou EUR €)',
  'Une capture d’écran de votre panier si c’est plus simple pour vous',
];

/**
 * Le pictogramme d'une rubrique, déduit de son titre.
 *
 * Il ne se range pas dans les réglages : une icône n'est pas un montant,
 * et demander à la boutique de choisir entre trois dessins à chaque
 * nouvelle rubrique serait un réglage de plus pour rien.
 */
function iconeDe(label: string) {
  const l = label.toLowerCase();
  if (l.includes('maritime') || l.includes('bateau') || l.includes('conteneur')) return Ship;
  if (l.includes('avion') || l.includes('express')) return Plane;
  return Package;
}

/**
 * Ce qu'une rubrique annonce, en une ligne, sans jamais rien inventer.
 *
 * Le tarif au kilo passe devant le délai : c'est la première question
 * posée sur WhatsApp. Quand ni l'un ni l'autre n'est arrêté, la ligne
 * disparaît plutôt que d'annoncer un chiffre que la commande ne
 * tiendrait pas.
 */
function resumeDe(r: ServiceRubric): string | undefined {
  if (r.perKilo !== null) return `${formatFcfa(r.perKilo)} / kg`;
  if (r.delay.trim()) return r.delay;
  return undefined;
}


export function SheinPage() {
  const { navigate } = useRouter();
  const { displayed } = useGroupings();
  const { settings } = useSettings();
  const pricing = settings?.pricing;
  /* Seules les rubriques cochées s'affichent : la boutique en prépare une
     — TEMU Express — sans la montrer tant que ses montants ne sont pas
     arrêtés. */
  const rubriques = (pricing?.serviceRubrics ?? []).filter((r) => r.active);

  useSeo({
    title: `Commandes Groupées ${SERVICES_ET} — Espace AFAURA`,
    description:
      `Transmettez-nous vos articles ${SERVICES_OU} : validation officielle, groupage mutualisé, prise en charge de A à Z sans transitaire et livraison à Saint-Louis, Dakar, Thiès et Louga.`,
  });

  return (
    <div className="pt-8">
      {/*
        LE CADRE EN RELIEF.

        Le titre, le propos et les deux boutons étaient posés à plat sur
        le crème : la page d'accueil se décolle, celle-ci restait une
        feuille. Même cadre, même matière — `.cadre-3d-bordeaux`, écrit
        une seule fois pour les deux.
      */}
      <section className="container-page">
        <div className="cadre-3d-bordeaux relative isolate overflow-hidden rounded-[26px] p-5 text-white sm:rounded-[36px] sm:p-8 lg:p-10">
          {/* Halos d'ambiance : ils creusent le fond sous le texte. */}
          <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-72 rounded-full bg-white/10 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-20 -left-16 size-80 rounded-full bg-[#E296A9]/20 blur-3xl" />

          <p className="relative z-10 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/35 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FCE8EE] backdrop-blur-md">
            <Sparkles className="size-3.5 shrink-0 text-[#F4C7D3]" />
            Service de commande groupée officiel · {SERVICES_ET}
          </p>
          <h1 className="relative z-10 mt-4 max-w-3xl font-display text-[30px] leading-[1.08] text-white drop-shadow-md sm:text-[52px]">
            Tu choisis sur {SERVICES_OU}.{' '}
            <span className="font-semibold text-[#FCE8EE]">Nous, on s'occupe de TOUT.</span>
          </h1>
          <TraitEcrit
            className="relative z-10 mt-3"
            largeur="w-[170px] sm:w-[210px]"
            couleur="text-[#FCE8EE]"
          />
          <p className="relative z-10 mt-5 max-w-2xl text-[14.5px] font-light leading-relaxed text-[#FCE8EE] drop-shadow-sm sm:text-base">
            Pas de carte bancaire internationale, pas de compte en devises, et surtout{' '}
            <strong className="font-medium text-white">aucun transitaire à chercher</strong>.
            {/* La seconde moitié de la phrase coûtait cinq lignes sur un
                téléphone, et repoussait le bouton sous le bord de l'écran.
                Elle reste entière dès la tablette ; en dessous, la promesse
                tient dans sa première moitié. */}
            <span className="hidden sm:inline">
              {' '}
              Vous nous transmettez vos liens ou captures, nous confirmons le montant exact en FCFA,
              et votre commande voyage avec notre groupage sécurisé jusqu'à Saint-Louis, Dakar,
              Thiès et Louga.
            </span>
          </p>

          <div className="relative z-10 mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/shein/demande')}
              className="button-3d-rose-poudre flex cursor-pointer items-center gap-2 rounded-full px-6 py-3.5 text-[11.5px] font-bold uppercase tracking-wider text-[#581127] shadow-xl sm:px-7 sm:text-xs"
            >
              <span>Transmettre mon panier</span>
              <ArrowRight className="size-4 text-[#581127]" strokeWidth={2.5} />
            </button>
            <button
              type="button"
              onClick={() => navigate('/suivi')}
              className="flex cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-3.5 text-[11.5px] font-semibold text-[#FCE8EE] backdrop-blur-md transition-all hover:bg-white/20 sm:text-xs"
            >
              Suivre une demande
            </button>
          </div>
        </div>

        {/*
          LES RUBRIQUES DE SERVICE — lues dans les réglages, jamais écrites ici.

          Chaque boutique garde sa rubrique, son nom reste lu d'un coup
          d'œil, et le tarif au kilo s'affiche replié : c'est la première
          question posée sur WhatsApp. Le reste s'ouvre en appuyant.

          Elles vivaient en dur dans cette page. Le jour où TEMU est
          arrivé, il a fallu rouvrir le code pour une ligne de prix — et
          un tarif qui se change en rouvrant le code est un tarif qui ne
          se change pas. Elles se modifient maintenant depuis
          Administration → Tarification.
        */}
        {rubriques.length > 0 && (
          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {rubriques.map((rubrique) => {
              const Icone = iconeDe(rubrique.label);
              return (
                <BlocRepliable
                  key={rubrique.id}
                  relief
                  titre={rubrique.label}
                  resume={resumeDe(rubrique)}
                  icone={<Icone className="size-4 shrink-0 text-brand" />}
                >
                  <div className="space-y-2.5 text-[12.5px] leading-relaxed text-graphite">
                    {rubrique.note.trim() && <p>{rubrique.note}</p>}

                    {/* Les montants, en relief : ce sont eux qu'on vient lire. */}
                    {(rubrique.perKilo !== null || rubrique.flatFee !== null) && (
                      <ul className="flex flex-wrap gap-1.5">
                        {rubrique.perKilo !== null && (
                          <li className="card-3d-soft px-2.5 py-1.5 text-[12px] font-semibold text-rosedark">
                            {formatFcfa(rubrique.perKilo)} / kg
                          </li>
                        )}
                        {rubrique.flatFee !== null && (
                          <li className="card-3d-soft px-2.5 py-1.5 text-[12px] font-semibold text-rosedark">
                            + {formatFcfa(rubrique.flatFee)} de frais
                          </li>
                        )}
                      </ul>
                    )}

                    {/*
                      UN TARIF AU KILO N'EST PAS UN TOTAL.

                      « 9 000 FCFA / kg » ne dit rien de ce que la cliente
                      paiera tant que le colis n'est pas pesé. Le lui
                      laisser croire serait annoncer un prix qu'on ne
                      tiendra pas — on dit donc d'où vient le total, et
                      qu'il est confirmé avant qu'elle ne paie.
                    */}
                    {rubrique.perKilo !== null && (
                      <p className="text-[12px] text-stone">
                        Le total dépend du poids : il vous est confirmé sur WhatsApp{' '}
                        <strong className="font-medium text-ink">avant tout paiement</strong>.
                      </p>
                    )}

                    {/*
                      Rien ne s'invente : sans montant enregistré, on écrit
                      ce qui est vrai — le prix vous est confirmé avant que
                      vous ne payiez quoi que ce soit.
                    */}
                    {rubrique.perKilo === null && rubrique.flatFee === null && (
                      <p className="text-stone">
                        Tarif confirmé sur WhatsApp{' '}
                        <strong className="font-medium text-ink">avant tout paiement</strong>.
                      </p>
                    )}

                    <p className={rubrique.delay.trim() ? '' : 'text-stone'}>
                      {rubrique.delay.trim() ? (
                        <>
                          Réception en{' '}
                          <strong className="font-medium text-ink">{rubrique.delay}</strong>.
                        </>
                      ) : (
                        <>
                          Délai confirmé sur WhatsApp{' '}
                          <strong className="font-medium text-ink">avant tout paiement</strong>.
                        </>
                      )}
                    </p>
                  </div>
                </BlocRepliable>
              );
            })}
          </div>
        )}

        <div className="mt-6 max-w-md space-y-3">
          <PromotionNotice kind="shein" />
          <GroupingCapacity grouping={displayed} settings={settings} />
        </div>

        <div className="mt-8">
          <WhatsAppCommunityCard />
        </div>

        <p className="card-3d-soft mt-8 flex max-w-2xl gap-2.5 px-4 py-3.5 text-[13px] leading-relaxed text-graphite">
          <Info className="mt-0.5 size-4 shrink-0 text-mauve" />
          <span>
            Espace AFAURA est un service de conciergerie logistique et commande groupée. Nous validons,
            achetons pour vous, mutualisons le fret et assurons le dédouanement et la livraison locale.
            Montant 100% garanti en FCFA avant tout paiement.
          </span>
        </p>
      </section>

      <HowItWorks variant="shein" repliable />

      <section className="container-page mt-16">
        <div className="grid gap-6 lg:grid-cols-2 lg:gap-16">
          <BlocRepliable
            relief
            taille="section"
            titre="Ce dont nous avons besoin"
            resume="Cinq informations par article. Appuyez pour les voir."
          >
            <ul className="space-y-3">
              {WHAT_WE_NEED.map((item, index) => (
                <li key={item} className="flex gap-3 text-[14.5px] text-graphite">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-cream text-[11px] font-semibold">
                    {index + 1}
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-5 text-[13px] leading-relaxed text-stone">
              Le formulaire vous laisse ajouter autant d'articles que vous voulez, un par un. Il n'y a
              aucune connexion à votre compte : personne ne récupère votre panier à votre place,
              c'est vous qui décidez de ce que vous nous transmettez.
            </p>
          </BlocRepliable>

          <BlocRepliable
            relief
            taille="section"
            titre="Questions fréquentes"
            icone={<CircleHelp className="size-5 shrink-0 text-mauve" />}
            resume="Paiement, calcul du montant, article épuisé, délai."
          >
            <div className="rounded-[--radius-lg] border border-line bg-white p-6">
              <dl className="space-y-5 text-[14px]">
                <div>
                  <dt className="font-medium">Quand est-ce que je paie ?</dt>
                  <dd className="mt-1 text-stone">
                    Après notre vérification, une fois le montant total confirmé en FCFA. Jamais avant.
                  </dd>
                </div>
                <div>
                  <dt className="font-medium">Comment le montant est-il calculé ?</dt>
                  <dd className="mt-1 text-stone">
                    Prix des articles convertis en FCFA, plus la part des frais d'acheminement du
                    groupage. Le détail vous est envoyé avant paiement.
                  </dd>
                </div>
                <div>
                  <dt className="font-medium">Et si un article n'est plus disponible ?</dt>
                  <dd className="mt-1 text-stone">
                    Nous vous prévenons avant de commander : vous choisissez de le remplacer ou de le
                    retirer de la demande.
                  </dd>
                </div>
                <div>
                  <dt className="font-medium">Combien de temps dure l'acheminement ?</dt>
                  <dd className="mt-1 text-stone">
                    Cela dépend du départ et du transporteur. Le délai estimé vous est communiqué au
                    moment de la confirmation, pas avant : nous préférons une date tenue à une
                    promesse.
                  </dd>
                </div>
              </dl>
            </div>
          </BlocRepliable>
        </div>
      </section>

      <section className="container-page mt-16">
        {/*
          Les deux grilles tarifaires restent dans la page — les moteurs
          les lisent repliées — mais elles ne séparent plus l'accueil du
          bouton d'envoi par huit cents pixels de tableau.
        */}
        <BlocRepliable
          relief
          taille="section"
          titre="Ce que vous payez, ligne par ligne"
          resume="Frais de traitement et livraison, séparés du prix des articles."
        >
          <p className="max-w-2xl text-[14.5px] leading-relaxed text-graphite">
            Nous séparons toujours le prix de vos articles et nos frais de service. Ces frais
            couvrent la vérification, la commande, le regroupement, l'organisation de
            l'acheminement et le suivi — ce ne sont pas des frais facturés par SHEIN.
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
            Le prix des articles s'ajoute à ces frais. Le montant final vous est confirmé après
            vérification, avant tout paiement.
          </p>
        </BlocRepliable>
      </section>

      <section className="container-page mt-20">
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
            onClick={() => navigate('/shein/demande')}
          >
            Transmettre mon panier
          </Button>
        </div>
      </section>
    </div>
  );
}
