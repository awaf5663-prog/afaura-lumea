import { ArrowRight, Loader2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { computeQuoteFromInput, convertToFcfa } from '@/src/lib/pricing/quote';
import { cn } from '@/src/lib/cn';
import { useRouter } from '@/src/lib/router';
import { useSettings } from '@/src/hooks/useSettings';

/**
 * ─────────────────────────────────────────────────────────────
 *  LE CONVERTISSEUR
 * ─────────────────────────────────────────────────────────────
 *  La première question d'une cliente qui a rempli un panier SHEIN
 *  n'est pas « quelle est la nouvelle collection ». C'est : « ça me
 *  fait combien en francs ? ». Jusqu'ici, il fallait remplir un
 *  formulaire et attendre une réponse pour l'apprendre.
 *
 *  Elle tape le montant qu'elle a sous les yeux, et le total s'affiche.
 *  Tout de suite, sans formulaire, sans attendre, dès l'accueil.
 *
 *  ── POURQUOI C'EST HONNÊTE ──
 *
 *  Le calcul n'est pas une approximation écrite à part : c'est
 *  `computeQuoteFromInput`, LA fonction qui établit les devis, appelée
 *  avec la configuration tarifaire enregistrée. Le chiffre affiché ici
 *  est donc, au centime près, celui que la cliente retrouvera dans sa
 *  demande. Aucun tarif n'est écrit dans ce composant.
 *
 *  Si un taux manque, rien n'est inventé : la ligne dit « à confirmer »
 *  et le bouton d'envoi reste, parce qu'une demande peut toujours être
 *  déposée — c'est l'estimation qui manque, pas le service.
 *
 *  ── CE QU'IL NE MONTRE JAMAIS ──
 *
 *  La marge. La cliente voit le prix de ses articles, les frais de
 *  traitement annoncés comme le service qu'ils sont, la livraison, et
 *  le total. Rien de ce qui reste à la boutique.
 */
export function Convertisseur() {
  const { navigate } = useRouter();
  const { settings, loading } = useSettings();
  const config = settings?.pricing ?? null;

  const [saisie, setSaisie] = useState('');
  const [devise, setDevise] = useState<string | null>(null);
  const [articles, setArticles] = useState(1);
  const [livraisonId, setLivraisonId] = useState<string | null>(null);

  /*
   * Les devises proposées sont celles qui ont VRAIMENT un taux. Une
   * devise listée sans taux donnerait un total « à confirmer » sans que
   * la cliente comprenne pourquoi — autant ne pas la proposer.
   */
  const devises = useMemo(() => {
    if (!config) return [];
    return Object.entries(config.conversionRates)
      .filter(([code, taux]) => code !== 'XOF' && typeof taux === 'number' && taux > 0)
      .map(([code]) => code);
  }, [config]);

  const deviseActive = devise ?? devises[0] ?? null;
  const livraisons = config?.deliveryOptions ?? [];
  const livraisonActive = livraisonId ?? livraisons[0]?.id ?? '';

  const montant = Number.parseFloat(saisie.replace(',', '.'));
  const montantValide = Number.isFinite(montant) && montant > 0;

  const chiffrage = useMemo(() => {
    if (!config || !montantValide || !deviseActive) return null;
    const enFcfa = convertToFcfa(montant, deviseActive, config);
    return {
      articlesFcfa: enFcfa,
      devis: computeQuoteFromInput(
        { itemCount: articles, declaredValue: enFcfa, deliveryOptionId: livraisonActive },
        config,
      ),
    };
  }, [config, montant, montantValide, deviseActive, articles, livraisonActive]);

  const fr = (n: number) => n.toLocaleString('fr-FR');

  return (
    <div className="rounded-[18px] border border-blush bg-rosecreme p-5 sm:p-6">
      <p className="text-[11px] uppercase tracking-[0.22em] text-stone">
        Avant même de nous écrire
      </p>
      <h2 className="mt-2 text-[22px] leading-tight text-ink sm:text-[25px]">
        Ton panier fait{' '}
        <span className="font-plume text-[1.22em] font-semibold text-brand">combien</span> en
        francs ?
      </h2>

      {loading && !config ? (
        <p className="mt-6 flex items-center gap-2 text-[13px] text-stone">
          <Loader2 className="size-4 animate-spin" />
          Chargement des taux…
        </p>
      ) : devises.length === 0 ? (
        /* Aucun taux enregistré : on ne bricole pas un chiffre, on le dit. */
        <p className="mt-5 text-[13.5px] leading-relaxed text-graphite">
          Les taux ne sont pas encore renseignés. Envoie-nous ton panier, le montant exact
          t'est donné en retour.
        </p>
      ) : (
        <>
          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="conv-montant"
                className="block text-[12.5px] font-medium text-graphite"
              >
                Le total affiché sur la boutique
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="conv-montant"
                  inputMode="decimal"
                  placeholder="19,37"
                  value={saisie}
                  onChange={(e) => setSaisie(e.target.value)}
                  className="min-w-0 flex-1 rounded-[10px] border border-blush bg-white px-3.5 py-2.5 text-[16px] tabular-nums text-ink outline-none focus:border-brand"
                />
                <select
                  aria-label="Devise"
                  value={deviseActive ?? ''}
                  onChange={(e) => setDevise(e.target.value)}
                  className="rounded-[10px] border border-blush bg-white px-3 py-2.5 text-[15px] font-medium text-brand outline-none focus:border-brand"
                >
                  {devises.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-[12.5px] font-medium text-graphite">Nombre d'articles</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Un article de moins"
                  onClick={() => setArticles((n) => Math.max(1, n - 1))}
                  className="press grid size-8 place-items-center rounded-full border border-blush text-brand hover:bg-cream"
                >
                  −
                </button>
                <span className="w-8 text-center text-[15px] font-medium tabular-nums text-ink">
                  {articles}
                </span>
                <button
                  type="button"
                  aria-label="Un article de plus"
                  onClick={() => setArticles((n) => Math.min(99, n + 1))}
                  className="press grid size-8 place-items-center rounded-full border border-blush text-brand hover:bg-cream"
                >
                  +
                </button>
              </div>
            </div>

            {livraisons.length > 1 && (
              <div>
                <span className="block text-[12.5px] font-medium text-graphite">Réception</span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {livraisons.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={option.id === livraisonActive}
                      onClick={() => setLivraisonId(option.id)}
                      className={cn(
                        'press rounded-full border px-3.5 py-1.5 text-[12.5px] transition-colors',
                        option.id === livraisonActive
                          ? 'border-rosedark bg-rosedark text-ivory'
                          : 'border-blush text-brand hover:bg-cream',
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ── Le résultat ── */}
          <div className="mt-5 border-t border-blush/70 pt-4">
            {!chiffrage ? (
              <p className="text-[13px] text-stone">
                Entre un montant pour voir le total.
              </p>
            ) : (
              <>
                <dl className="space-y-1.5 text-[13px]">
                  <Ligne
                    nom="Tes articles"
                    valeur={
                      chiffrage.articlesFcfa === null
                        ? null
                        : `${fr(chiffrage.articlesFcfa)} FCFA`
                    }
                  />
                  <Ligne
                    nom="Frais de traitement"
                    valeur={
                      chiffrage.devis.serviceFee === null
                        ? null
                        : `${fr(chiffrage.devis.serviceFee)} FCFA`
                    }
                  />
                  <Ligne
                    nom={chiffrage.devis.deliveryLabel || 'Réception'}
                    valeur={
                      chiffrage.devis.deliveryFee === null
                        ? null
                        : chiffrage.devis.deliveryFee === 0
                          ? 'Gratuit'
                          : `${fr(chiffrage.devis.deliveryFee)} FCFA`
                    }
                  />
                </dl>

                <div className="mt-3.5 flex items-baseline justify-between gap-3 border-t border-blush/70 pt-3.5">
                  <span className="text-[12px] uppercase tracking-[0.18em] text-stone">
                    À prévoir
                  </span>
                  <span className="font-display text-[26px] font-medium tabular-nums leading-none text-brand sm:text-[30px]">
                    {chiffrage.devis.isPartial ? 'à confirmer' : `${fr(chiffrage.devis.total)} F`}
                  </span>
                </div>

                <p className="mt-3 text-[11.5px] leading-relaxed text-stone">
                  Estimation d'après les taux du jour. Le montant exact t'est confirmé avant
                  tout paiement.
                </p>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => navigate('/shein')}
            className="press mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-rosedark px-6 py-3.5 text-[14px] font-medium text-ivory transition-colors hover:bg-brand"
          >
            Envoyer ce panier
            <ArrowRight className="size-4" />
          </button>
        </>
      )}
    </div>
  );
}

function Ligne({ nom, valeur }: { nom: string; valeur: string | null }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-graphite">{nom}</dt>
      <dd
        className={cn(
          'shrink-0 tabular-nums',
          valeur === null ? 'text-stone italic' : 'font-medium text-ink',
        )}
      >
        {valeur ?? 'à confirmer'}
      </dd>
    </div>
  );
}
