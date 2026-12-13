import { Info, Plus, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { QuoteSummary } from '@/src/components/shein/QuoteSummary';
import { Button } from '@/src/components/ui/Button';
import { FormRow, Input, Label, Select } from '@/src/components/ui/Field';
import { PromotionEditor } from '@/src/components/admin/PromotionEditor';
import { useSettings } from '@/src/hooks/useSettings';
import { useSettingsDraft } from '@/src/hooks/useSettingsDraft';
import { DraftStatus } from '@/src/components/admin/DraftStatus';
import { useToast } from '@/src/hooks/useToast';
import { formatFcfa } from '@/src/lib/format';
import { uid } from '@/src/lib/orderNumber';
import { CATEGORIES } from '@/src/data/seed';
import { SERVICES } from '@/src/config/site';
import { SERVICE_FEE_STRATEGIES, computeQuoteFromInput, describeStrategy } from '@/src/lib/pricing';
import type { Grouping, PricingConfig, ServiceRubric } from '@/src/types';

/**
 * PARAMÈTRES → TARIFICATION
 * Tout ce qui chiffre une demande SHEIN se règle ici. Aucun montant n'est
 * écrit dans un composant : les pages lisent cette configuration.
 */
export function AdminPricing({ groupings = [] }: { groupings?: Grouping[] }) {
  const { settings } = useSettings();
  const { notify } = useToast();
  // La saisie survit à un échec d'enregistrement, à un changement d'onglet et
  // même à la fermeture du navigateur. Voir useSettingsDraft.
  const { draft, setDraft, restored, saving, error, commit, discard } =
    useSettingsDraft('lumea.admin.draft.tarification');

  // Simulateur
  const [simItems, setSimItems] = useState(4);
  const [simValue, setSimValue] = useState<number | null>(12000);
  const [simDelivery, setSimDelivery] = useState('');

  useEffect(() => {
    setSimDelivery((current) => current || settings?.pricing?.deliveryOptions?.[0]?.id || '');
  }, [settings]);

  const pricing = draft?.pricing;
  /* Réglage arrivé après coup : une boutique installée avant lui n'a pas la
     clé, et `undefined` casserait les cases à cocher. */
  const exemptes = pricing?.feeExemptCategories ?? [];

  // L'aperçu utilise le brouillon : on teste AVANT de publier les tarifs.
  const preview = useMemo(
    () =>
      pricing
        ? computeQuoteFromInput(
            { itemCount: simItems, declaredValue: simValue, deliveryOptionId: simDelivery },
            pricing,
          )
        : null,
    [pricing, simItems, simValue, simDelivery],
  );

  if (!draft || !pricing) return null;

  const setPricing = (patch: Partial<PricingConfig>) =>
    setDraft({ ...draft, pricing: { ...pricing, ...patch } });

  /* Réglage arrivé après coup, comme les rayons dispensés : la clé peut
     manquer sur une boutique installée avant lui. */
  const rubriques: ServiceRubric[] = pricing.serviceRubrics ?? [];
  const majRubrique = (index: number, patch: Partial<ServiceRubric>) =>
    setPricing({
      serviceRubrics: rubriques.map((r, i) => (i === index ? { ...r, ...patch } : r)),
    });


  const enregistrer = async () => {
    const invalid = pricing.tiers.find((t) => t.maxItems !== null && t.maxItems < t.minItems);
    if (invalid) {
      notify('Une tranche a un maximum inférieur à son minimum.', 'error');
      return;
    }
    if (await commit()) notify('Tarification enregistrée');
    // En cas d'échec, le détail s'affiche dans <DraftStatus> et la saisie reste.
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    void enregistrer();
  };

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-start">
      <div className="min-w-0">
        <p className="eyebrow">Grille &amp; frais</p>
        <h2 className="mt-0.5 font-serif text-[26px] font-bold text-[#3D1220]">Tarification</h2>
        <p className="mt-1.5 text-[13px] text-[#8a6470]">
          Ces montants sont des frais de service, distincts du prix des articles.
        </p>

        <DraftStatus
          restored={restored}
          error={error}
          saving={saving}
          onDiscard={discard}
          onRetry={() => void enregistrer()}
        />

        {/* ── Stratégie ─────────────────────────────────────── */}
        <section className="mt-6 rounded-[22px] border border-[#F4C7D3]/85 bg-white p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.12)]">
          <h3 className="text-[18px]">Mode de calcul des frais de traitement</h3>
          <FormRow className="mt-4">
            <Label htmlFor="strategy">Stratégie active</Label>
            <Select
              id="strategy"
              value={pricing.strategy}
              onChange={(e) => setPricing({ strategy: e.target.value as PricingConfig['strategy'] })}
            >
              {SERVICE_FEE_STRATEGIES.map((strategy) => (
                <option key={strategy.id} value={strategy.id}>
                  {strategy.label}
                </option>
              ))}
            </Select>
            <p className="mt-1.5 text-[12px] text-stone">{describeStrategy(pricing)}</p>
          </FormRow>

          <p className="flex gap-2 rounded-[--radius-sm] bg-cream/70 px-3.5 py-3 text-[12px] leading-relaxed text-graphite">
            <Info className="mt-0.5 size-3.5 shrink-0" />
            Le nombre d'articles ne mesure pas le poids réel : une paire de chaussures pèse plus que
            dix accessoires. D'autres modes de calcul (poids, volume, catégorie) se branchent dans
            <code className="mx-1 break-all rounded bg-white px-1">src/lib/pricing/strategies</code> et
            apparaîtront dans cette liste sans autre modification.
          </p>
        </section>

        {/* ── Tranches ──────────────────────────────────────── */}
        {/*
          Cette grille sert AUSSI aux commandes de la boutique : elle reste
          donc affichée même quand SHEIN utilise un autre mode de calcul. Un
          montant facturé ne doit jamais se régler dans un écran caché.
        */}
        <section className="mt-5 rounded-[22px] border border-[#F4C7D3]/85 bg-white p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.10)]">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[18px]">Tranches par nombre d'articles</h3>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() =>
                  setPricing({
                    tiers: [
                      ...pricing.tiers,
                      { id: uid(), minItems: 1, maxItems: null, fee: null },
                    ],
                  })
                }
              >
                <Plus className="size-4" /> Tranche
              </Button>
            </div>

            <ul className="mt-4 space-y-3">
              {pricing.tiers.map((tier, index) => (
                <li
                  key={tier.id}
                  className="grid grid-cols-2 items-end gap-2 sm:grid-cols-[1fr_1fr_1.2fr_auto]"
                >
                  <label className="text-[11.5px] text-stone">
                    De
                    <Input
                      type="number"
                      min={1}
                      className="mt-1"
                      value={tier.minItems}
                      onChange={(e) =>
                        setPricing({
                          tiers: pricing.tiers.map((t, i) =>
                            i === index ? { ...t, minItems: Number(e.target.value) } : t,
                          ),
                        })
                      }
                    />
                  </label>
                  <label className="text-[11.5px] text-stone">
                    À <span className="text-[10px]">(vide = ∞)</span>
                    <Input
                      type="number"
                      min={1}
                      className="mt-1"
                      value={tier.maxItems ?? ''}
                      onChange={(e) =>
                        setPricing({
                          tiers: pricing.tiers.map((t, i) =>
                            i === index
                              ? { ...t, maxItems: e.target.value === '' ? null : Number(e.target.value) }
                              : t,
                          ),
                        })
                      }
                    />
                  </label>
                  <label className="text-[11.5px] text-stone">
                    Frais <span className="text-[10px]">(vide = devis)</span>
                    <Input
                      type="number"
                      min={0}
                      step={1}
                      className="mt-1"
                      placeholder="Devis manuel"
                      value={tier.fee ?? ''}
                      onChange={(e) =>
                        setPricing({
                          tiers: pricing.tiers.map((t, i) =>
                            i === index
                              ? { ...t, fee: e.target.value === '' ? null : Number(e.target.value) }
                              : t,
                          ),
                        })
                      }
                    />
                  </label>
                  <button
                    type="button"
                    aria-label="Supprimer la tranche"
                    onClick={() =>
                      setPricing({ tiers: pricing.tiers.filter((_, i) => i !== index) })
                    }
                    className="press mb-1 col-span-2 grid size-10 justify-self-end place-items-center rounded-full bg-cream text-[#8a2f2f] sm:col-span-1"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </li>
              ))}
            </ul>

            <p className="mt-4 flex gap-2 rounded-[--radius-sm] bg-cream/70 px-3.5 py-3 text-[12px] leading-relaxed text-graphite">
              <Info className="mt-0.5 size-3.5 shrink-0" />
              Une seule grille pour les deux services : elle chiffre les demandes SHEIN et les
              commandes de la boutique. Les articles se comptent en unités, pas en lignes — douze
              cahiers font douze articles. Une tranche laissée à « devis manuel » ne facture rien
              sur une commande de la boutique, qui part sans passage par un devis.
            </p>
          </section>

          {/* ── Rayons sans frais ─────────────────────────────── */}
          <section className="mt-5 rounded-[22px] border border-[#F4C7D3]/85 bg-white p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.10)]">
            <h3 className="text-[18px]">Rayons sans frais de traitement</h3>
            <p className="mt-1 text-[13px] leading-relaxed text-stone">
              Les frais paient une commande : trouver la pièce, la regrouper, la suivre
              jusqu'ici. Ce qui est acheté par lots et gardé sur place ne demande rien de
              tout cela. Cochez ces rayons : une cliente qui n'achète que ça ne paiera
              aucun frais.
            </p>

            <ul className="mt-4 grid gap-x-4 gap-y-1 sm:grid-cols-2">
              {CATEGORIES.map((rayon) => {
                const coche = exemptes.includes(rayon.id);
                return (
                  <li key={rayon.id}>
                    <label className="flex cursor-pointer items-center gap-2.5 py-1.5 text-[13.5px]">
                      <input
                        type="checkbox"
                        checked={coche}
                        onChange={() =>
                          setPricing({
                            feeExemptCategories: coche
                              ? exemptes.filter((id) => id !== rayon.id)
                              : [...exemptes, rayon.id],
                          })
                        }
                        className="size-4 accent-[--color-brand]"
                      />
                      <span>{rayon.name}</span>
                    </label>
                  </li>
                );
              })}
            </ul>

            <p className="mt-4 flex gap-2 rounded-[--radius-sm] bg-cream/70 px-3.5 py-3 text-[12px] leading-relaxed text-graphite">
              <Info className="mt-0.5 size-3.5 shrink-0" />
              {exemptes.length === 0
                ? 'Aucun rayon dispensé : tous les articles commandés portent des frais.'
                : `${exemptes.length} rayon${exemptes.length > 1 ? 's' : ''} dispensé${
                    exemptes.length > 1 ? 's' : ''
                  }.`}{' '}
              Ne vaut que pour la boutique : une demande SHEIN reste facturée, le travail
              de commande y étant réel. Les articles marqués « déjà en boutique » sont
              dispensés de leur côté, quel que soit leur rayon.
            </p>
          </section>

        {pricing.strategy === 'value_percent' && (
          <section className="mt-5 rounded-[22px] border border-[#F4C7D3]/85 bg-white p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.10)]">
            <h3 className="text-[18px]">Pourcentage de la valeur</h3>
            <div className="mt-4 grid gap-x-4 sm:grid-cols-3">
              <FormRow>
                <Label htmlFor="vp-percent">Pourcentage</Label>
                <Input
                  id="vp-percent"
                  type="number"
                  min={0}
                  step="any"
                  value={pricing.valuePercent.percent}
                  onChange={(e) =>
                    setPricing({
                      valuePercent: { ...pricing.valuePercent, percent: Number(e.target.value) },
                    })
                  }
                />
              </FormRow>
              <FormRow>
                <Label htmlFor="vp-min">Frais minimum</Label>
                <Input
                  id="vp-min"
                  type="number"
                  min={0}
                  step={1}
                  value={pricing.valuePercent.minFee}
                  onChange={(e) =>
                    setPricing({
                      valuePercent: { ...pricing.valuePercent, minFee: Number(e.target.value) },
                    })
                  }
                />
              </FormRow>
              <FormRow>
                <Label htmlFor="vp-max" hint="(vide = aucun)">
                  Plafond
                </Label>
                <Input
                  id="vp-max"
                  type="number"
                  min={0}
                  step={1}
                  value={pricing.valuePercent.maxFee ?? ''}
                  onChange={(e) =>
                    setPricing({
                      valuePercent: {
                        ...pricing.valuePercent,
                        maxFee: e.target.value === '' ? null : Number(e.target.value),
                      },
                    })
                  }
                />
              </FormRow>
            </div>
          </section>
        )}

        {/* ── Livraison ─────────────────────────────────────── */}
        <section className="mt-5 rounded-[22px] border border-[#F4C7D3]/85 bg-white p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.10)]">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[18px]">Livraison</h3>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() =>
                setPricing({
                  deliveryOptions: [
                    ...pricing.deliveryOptions,
                    { id: uid(), label: 'Nouvelle option', fee: null, type: 'delivery' },
                  ],
                })
              }
            >
              <Plus className="size-4" /> Option
            </Button>
          </div>
          <p className="mt-1.5 text-[12px] text-stone">
            Laissez le tarif vide pour afficher « Tarif communiqué après validation de la commande ».
          </p>

          <ul className="mt-4 space-y-3">
            {pricing.deliveryOptions.map((option, index) => (
              <li
                key={option.id}
                className="grid grid-cols-2 items-end gap-2 sm:grid-cols-[1.6fr_1fr_auto]"
              >
                <label className="text-[11.5px] text-stone">
                  Intitulé
                  <Input
                    className="mt-1"
                    value={option.label}
                    onChange={(e) =>
                      setPricing({
                        deliveryOptions: pricing.deliveryOptions.map((o, i) =>
                          i === index ? { ...o, label: e.target.value } : o,
                        ),
                      })
                    }
                  />
                </label>
                <label className="text-[11.5px] text-stone">
                  Tarif <span className="text-[10px]">(vide = à confirmer)</span>
                  <Input
                    className="mt-1"
                    type="number"
                    min={0}
                    step={1}
                    placeholder="À confirmer"
                    value={option.fee ?? ''}
                    onChange={(e) =>
                      setPricing({
                        deliveryOptions: pricing.deliveryOptions.map((o, i) =>
                          i === index
                            ? { ...o, fee: e.target.value === '' ? null : Number(e.target.value) }
                            : o,
                        ),
                      })
                    }
                  />
                </label>
                <button
                  type="button"
                  aria-label="Supprimer l'option"
                  onClick={() =>
                    setPricing({
                      deliveryOptions: pricing.deliveryOptions.filter((_, i) => i !== index),
                    })
                  }
                  className="press mb-1 col-span-2 grid size-10 justify-self-end place-items-center rounded-full bg-cream text-[#8a2f2f] sm:col-span-1"
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        </section>

        {/* ── Rubriques de service ──────────────────────────── */}
        <section className="mt-5 rounded-[22px] border border-[#F4C7D3]/85 bg-white p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.10)]">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[18px]">Rubriques de service</h3>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() =>
                setPricing({
                  serviceRubrics: [
                    ...rubriques,
                    {
                      id: uid(),
                      service: SERVICES[0] ?? '',
                      label: 'Nouvelle rubrique',
                      delay: '',
                      perKilo: null,
                      flatFee: null,
                      note: '',
                      active: true,
                    },
                  ],
                })
              }
            >
              <Plus className="size-4" /> Rubrique
            </Button>
          </div>
          <p className="mt-1.5 text-[12px] leading-relaxed text-stone">
            Ce que la page des services affiche pour chaque boutique : le délai, le tarif au kilo et
            les frais. <strong className="font-medium text-ink">Un champ laissé vide n'est jamais
            inventé</strong> — la page écrit « confirmé sur WhatsApp avant tout paiement » à la
            place. Décochez une rubrique pour la préparer sans l'afficher.
          </p>

          <ul className="mt-4 space-y-3">
            {rubriques.map((rubrique, index) => (
              <li key={rubrique.id} className="rounded-[--radius-md] border border-line bg-cream/50 p-3.5">
                <div className="flex items-start gap-2">
                  <label className="min-w-0 flex-1 text-[11.5px] text-stone">
                    Titre affiché
                    <Input
                      className="mt-1"
                      value={rubrique.label}
                      onChange={(e) => majRubrique(index, { label: e.target.value })}
                    />
                  </label>
                  <button
                    type="button"
                    aria-label={`Supprimer ${rubrique.label}`}
                    onClick={() =>
                      setPricing({ serviceRubrics: rubriques.filter((_, i) => i !== index) })
                    }
                    className="press mt-[18px] grid size-10 shrink-0 place-items-center rounded-full bg-cream text-[#8a2f2f]"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>

                <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
                  <label className="text-[11.5px] text-stone">
                    Boutique
                    <Select
                      className="mt-1"
                      value={rubrique.service}
                      onChange={(e) => majRubrique(index, { service: e.target.value })}
                    >
                      {SERVICES.map((nom) => (
                        <option key={nom} value={nom}>
                          {nom}
                        </option>
                      ))}
                    </Select>
                  </label>
                  <label className="text-[11.5px] text-stone">
                    FCFA par kilo <span className="text-[10px]">(vide = à confirmer)</span>
                    <Input
                      className="mt-1"
                      type="number"
                      min={0}
                      step={1}
                      placeholder="À confirmer"
                      value={rubrique.perKilo ?? ''}
                      onChange={(e) =>
                        majRubrique(index, {
                          perKilo: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                    />
                  </label>
                  <label className="text-[11.5px] text-stone">
                    Frais fixes <span className="text-[10px]">(vide = à confirmer)</span>
                    <Input
                      className="mt-1"
                      type="number"
                      min={0}
                      step={1}
                      placeholder="À confirmer"
                      value={rubrique.flatFee ?? ''}
                      onChange={(e) =>
                        majRubrique(index, {
                          flatFee: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                    />
                  </label>
                </div>

                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  <label className="text-[11.5px] text-stone">
                    Délai annoncé <span className="text-[10px]">(vide = confirmé sur WhatsApp)</span>
                    <Input
                      className="mt-1"
                      placeholder="15 jours max"
                      value={rubrique.delay}
                      onChange={(e) => majRubrique(index, { delay: e.target.value })}
                    />
                  </label>
                  <label className="text-[11.5px] text-stone">
                    Phrase sous le titre
                    <Input
                      className="mt-1"
                      placeholder="Acheminement régulier par groupage."
                      value={rubrique.note}
                      onChange={(e) => majRubrique(index, { note: e.target.value })}
                    />
                  </label>
                </div>

                <label className="mt-3 flex cursor-pointer items-center gap-2 text-[12.5px] text-graphite">
                  <input
                    type="checkbox"
                    className="size-4 accent-[#7E1E3C]"
                    checked={rubrique.active}
                    onChange={(e) => majRubrique(index, { active: e.target.checked })}
                  />
                  Afficher cette rubrique sur le site
                </label>
              </li>
            ))}
          </ul>

          {rubriques.length === 0 && (
            <p className="mt-4 rounded-[--radius-md] bg-cream px-3.5 py-3 text-[12.5px] text-stone">
              Aucune rubrique : la page des services n'affiche aucune grille d'acheminement.
            </p>
          )}
        </section>

        {/* ── Devises ───────────────────────────────────────── */}
        <section className="mt-5 rounded-[22px] border border-[#F4C7D3]/85 bg-white p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.10)]">
          <h3 className="text-[18px]">Conversion vers le FCFA</h3>
          <p className="mt-1.5 text-[12px] leading-relaxed text-stone">
            L'euro a une parité fixe (1 € = 655,957 FCFA). Les autres devises flottent : tant que le
            taux est vide, le site affiche « à confirmer » au lieu d'un montant approximatif.
          </p>
          <div className="mt-4 grid gap-x-4 sm:grid-cols-3">
            {Object.entries(pricing.conversionRates).map(([code, rate]) => (
              <FormRow key={code}>
                <Label htmlFor={`rate-${code}`}>1 {code} =</Label>
                <Input
                  id={`rate-${code}`}
                  type="number"
                  min={0}
                  step="any"
                  placeholder="Non configuré"
                  disabled={code === 'XOF'}
                  value={rate ?? ''}
                  onChange={(e) =>
                    setPricing({
                      conversionRates: {
                        ...pricing.conversionRates,
                        [code]: e.target.value === '' ? null : Number(e.target.value),
                      },
                    })
                  }
                />
              </FormRow>
            ))}
          </div>
          <FormRow className="mb-0 max-w-xs">
            <Label htmlFor="default-currency">Devise proposée par défaut</Label>
            <Select
              id="default-currency"
              value={pricing.defaultCurrency}
              onChange={(e) => setPricing({ defaultCurrency: e.target.value })}
            >
              {Object.keys(pricing.conversionRates).map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </Select>
          </FormRow>
        </section>

        {/* ── Seuils d'alerte ───────────────────────────────── */}
        <section className="mt-5 rounded-[22px] border border-[#F4C7D3]/85 bg-white p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.10)]">
          <h3 className="text-[18px]">Seuils d'alerte des groupages</h3>
          <div className="mt-4 grid gap-x-4 sm:grid-cols-2">
            <FormRow>
              <Label htmlFor="th-warning">« Commence à se remplir » (%)</Label>
              <Input
                id="th-warning"
                type="number"
                min={1}
                max={100}
                value={draft.alertThresholds.warning}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    alertThresholds: { ...draft.alertThresholds, warning: Number(e.target.value) },
                  })
                }
              />
            </FormRow>
            <FormRow>
              <Label htmlFor="th-almost">« Presque complet » (%)</Label>
              <Input
                id="th-almost"
                type="number"
                min={1}
                max={100}
                value={draft.alertThresholds.almostFull}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    alertThresholds: { ...draft.alertThresholds, almostFull: Number(e.target.value) },
                  })
                }
              />
            </FormRow>
          </div>
        </section>

        {/* ── Offres ────────────────────────────────────────── */}
        <section className="mt-5 rounded-[22px] border border-[#F4C7D3]/85 bg-white p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.10)]">
          <h3 className="text-[18px]">Offres</h3>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-stone">
            Les conditions se cumulent : une offre s'applique quand toutes celles que vous
            renseignez sont remplies. Ce qui reste vide ne restreint rien.
          </p>
          <div className="mt-4">
            <PromotionEditor
              promotions={draft.promotions}
              deliveryOptions={pricing.deliveryOptions}
              groupings={groupings}
              onChange={(promotions) => setDraft({ ...draft, promotions })}
            />
          </div>
        </section>

        <Button type="submit" size="lg" className="mt-6" loading={saving}>
          Enregistrer les modifications
        </Button>
      </div>

      {/* ── Aperçu du calcul ────────────────────────────────── */}
      <aside className="min-w-0 lg:sticky lg:top-6">
        <div className="rounded-[22px] border border-[#F4C7D3] bg-[linear-gradient(145deg,#FFF9FA_0%,#FCE8EE_100%)] p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.16)]">
          <p className="eyebrow">Simulateur en direct</p>
          <h3 className="mt-1 font-serif text-[20px] font-bold text-[#3D1220]">Aperçu du calcul</h3>
          <p className="mt-1.5 text-[12px] leading-relaxed text-stone">
            Testez une commande avec les valeurs ci-contre <strong>avant</strong> de les enregistrer.
          </p>

          <div className="mt-4 grid gap-x-3 sm:grid-cols-2">
            <FormRow>
              <Label htmlFor="sim-items">Nombre d'articles</Label>
              <Input
                id="sim-items"
                type="number"
                min={1}
                value={simItems}
                onChange={(e) => setSimItems(Math.max(1, Number(e.target.value)))}
              />
            </FormRow>
            <FormRow>
              <Label htmlFor="sim-value" hint="(FCFA)">
                Valeur articles
              </Label>
              <Input
                id="sim-value"
                type="number"
                min={0}
                step={1}
                placeholder="Inconnue"
                value={simValue ?? ''}
                onChange={(e) => setSimValue(e.target.value === '' ? null : Number(e.target.value))}
              />
            </FormRow>
          </div>
          <FormRow>
            <Label htmlFor="sim-delivery">Livraison</Label>
            <Select
              id="sim-delivery"
              value={simDelivery}
              onChange={(e) => setSimDelivery(e.target.value)}
            >
              {pricing.deliveryOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </Select>
          </FormRow>

          {preview && (
            <div className="mt-2">
              <QuoteSummary quote={preview} title="Ce que verrait la cliente" />
              <p className="mt-3 text-[12px] text-stone">
                Frais de traitement encaissés sur cette commande :{' '}
                <span className="font-medium text-ink">
                  {preview.serviceFee === null ? 'devis manuel' : formatFcfa(preview.serviceFee)}
                </span>
              </p>
            </div>
          )}
        </div>
      </aside>
    </form>
  );
}
