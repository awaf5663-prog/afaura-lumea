import { ArrowRight, ShieldCheck, ShoppingBag, Sparkles } from 'lucide-react';
import { CartLine } from '@/src/components/cart/CartLine';
import { Button } from '@/src/components/ui/Button';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { useCart } from '@/src/hooks/useCart';
import { useProducts } from '@/src/hooks/useProducts';
import { useSettings } from '@/src/hooks/useSettings';
import { CATEGORIES } from '@/src/data/seed';
import { SERVICES_ET } from '@/src/config/site';
import { offreDuPanier, prochainPalier, remiseDuPack } from '@/src/lib/pricing/packVoiles';
import { formatFcfa, listeLisible } from '@/src/lib/format';
import { fraisBoutique, nombreArticlesFactures, rayonsSansFrais } from '@/src/lib/pricing/storeFee';
import { useRouter } from '@/src/lib/router';
import { useSeo } from '@/src/lib/seo';

export function CartPage() {
  const { items, subtotal, setQuantity, remove, updateOptions, count } = useCart();
  const { products } = useProducts();
  const { settings } = useSettings();
  const { navigate } = useRouter();

  const serviceFee = fraisBoutique(
    nombreArticlesFactures(items, products, settings?.pricing?.feeExemptCategories ?? []),
    settings?.pricing?.tiers ?? [],
  );

  const offrePack = offreDuPanier(settings?.promotions ?? [], subtotal);
  const remisePack = offrePack ? remiseDuPack(offrePack, items, products) : 0;
  const palierSuivant = offrePack ? prochainPalier(offrePack, items, products) : null;
  const dispenses = rayonsSansFrais(
    items,
    products,
    settings?.pricing?.feeExemptCategories ?? [],
  )
    .map((id) => CATEGORIES.find((c) => c.id === id)?.name)
    .filter((nom): nom is string => Boolean(nom));

  useSeo({
    title: 'Mon panier',
    description: 'Vérifiez vos articles, ajustez les quantités et validez votre commande.',
    noIndex: true,
  });

  if (items.length === 0) {
    return (
      <div className="container-page pt-6 pb-4 sm:pt-8 sm:pb-6">
        <section className="cadre-3d-bordeaux relative isolate overflow-hidden rounded-[26px] p-6 text-white sm:rounded-[34px] sm:p-9">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-14 -top-14 -z-10 size-52 rounded-full bg-rose-300/20 blur-3xl"
          />
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FCE8EE]">
            <ShoppingBag className="size-3.5 text-[#F4C7D3]" />
            Espace AFAURA · Panier
          </p>
          <h1 className="mt-2 font-serif text-[28px] leading-tight text-white sm:text-[40px]">
            Mon panier
          </h1>
        </section>

        <div className="mt-6 rounded-[26px] border border-[#F4C7D3]/80 bg-white p-6 shadow-xs sm:p-10">
          <EmptyState
            icon={<ShoppingBag className="size-8 text-[#7E1E3C]" strokeWidth={1.3} />}
            title="Votre panier est vide"
            description={`Ajoutez des pièces depuis la boutique, ou envoyez-nous votre sélection ${SERVICES_ET}.`}
            action={
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button onClick={() => navigate('/boutique')}>Découvrir la boutique</Button>
                <Button variant="secondary" onClick={() => navigate('/shein')}>
                  Commandes {SERVICES_ET}
                </Button>
              </div>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="container-page pt-6 pb-4 sm:pt-8 sm:pb-6">
      {/* En-tête bordeaux harmonisé */}
      <section className="cadre-3d-bordeaux relative isolate overflow-hidden rounded-[26px] p-6 text-white sm:rounded-[34px] sm:p-9">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-14 -top-14 -z-10 size-56 rounded-full bg-rose-300/20 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-14 left-8 -z-10 size-52 rounded-full bg-amber-300/15 blur-3xl"
        />

        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FCE8EE]">
          <Sparkles className="size-3.5 text-[#F4C7D3]" />
          Espace AFAURA · Sélection en cours
        </p>

        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="font-serif text-[28px] leading-tight text-white sm:text-[40px]">
            Mon panier
          </h1>
          <span className="text-[13px] font-semibold tabular-nums text-[#FCE8EE]">
            {count} article{count > 1 ? 's' : ''}
          </span>
        </div>

        <p className="mt-2 text-[13.5px] text-[#FCE8EE]/85">
          Modifiable jusqu’à la validation — montant confirmé avec vous sur WhatsApp avant tout paiement.
        </p>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.45fr_1fr] lg:items-start lg:gap-8">
        {/* Liste des articles */}
        <div className="rounded-[26px] border border-[#F4C7D3]/80 bg-white px-5 py-2 shadow-[0_14px_34px_-16px_rgba(88,17,39,0.1)] sm:px-7">
          <ul className="divide-y divide-[#F4C7D3]/50">
            {items.map((item) => (
              <li key={item.key}>
                <CartLine
                  item={item}
                  product={products.find((p) => p.id === item.productId)}
                  onQuantity={(quantity) => setQuantity(item.key, quantity)}
                  onRemove={() => remove(item.key)}
                  onOptions={(options) => updateOptions(item.key, options)}
                />
              </li>
            ))}
          </ul>
        </div>

        {/* Récapitulatif sticky */}
        <aside className="lg:sticky lg:top-24">
          <div className="rounded-[26px] border border-[#F4C7D3]/80 bg-white p-6 shadow-[0_14px_34px_-16px_rgba(88,17,39,0.12)] sm:p-7">
            <h2 className="font-serif text-[22px] font-medium text-[#2D0D18]">Récapitulatif</h2>

            <dl className="mt-5 space-y-3 text-[14px]">
              <div className="flex justify-between">
                <dt className="text-[#8A6470]">Sous-total</dt>
                <dd className="font-medium tabular-nums text-[#2D0D18]">{formatFcfa(subtotal)}</dd>
              </div>

              {serviceFee > 0 && (
                <div className="flex justify-between">
                  <dt className="text-[#8A6470]">Frais de traitement</dt>
                  <dd className="font-medium tabular-nums text-[#2D0D18]">{formatFcfa(serviceFee)}</dd>
                </div>
              )}

              {dispenses.length > 0 && (
                <div className="flex justify-between gap-3">
                  <dt className="text-[#8A6470]">Frais de traitement</dt>
                  <dd className="text-right text-[12.5px] leading-snug text-[#7E1E3C]">
                    Aucun sur {listeLisible(dispenses)}
                  </dd>
                </div>
              )}

              {remisePack > 0 && offrePack && (
                <div className="flex justify-between gap-3">
                  <dt className="font-medium text-[#7E1E3C]">{offrePack.label}</dt>
                  <dd className="font-semibold tabular-nums text-[#7E1E3C]">
                    −{formatFcfa(remisePack)}
                  </dd>
                </div>
              )}

              <div className="flex justify-between">
                <dt className="text-[#8A6470]">Livraison</dt>
                <dd className="text-[13px] text-[#8A6470]">Choisie à l'étape suivante</dd>
              </div>

              <div className="flex justify-between border-t border-[#F4C7D3]/60 pt-3.5 text-[18px]">
                <dt className="font-serif font-medium text-[#2D0D18]">Total estimé</dt>
                <dd className="font-bold tabular-nums text-[#581127]">
                  {formatFcfa(subtotal + serviceFee - remisePack)}
                </dd>
              </div>
            </dl>

            {palierSuivant && (
              <p className="mt-4 rounded-2xl border border-[#F4C7D3] bg-[#FCE8EE]/70 px-4 py-3 text-[12.5px] leading-relaxed text-[#581127]">
                Encore <strong className="font-semibold">{palierSuivant.manque}</strong> article
                {palierSuivant.manque > 1 ? 's' : ''} pour bénéficier de −{palierSuivant.percent} %.
              </p>
            )}

            <button
              type="button"
              onClick={() => navigate('/commander')}
              className="button-3d-rose-fonce mt-6 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-6 text-[13.5px] font-bold uppercase tracking-wider text-white shadow-md"
            >
              <span>Valider ma commande</span>
              <ArrowRight className="size-4" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/boutique')}
              className="press mt-3 flex h-11 w-full cursor-pointer items-center justify-center rounded-full border border-[#E8DCE0] bg-[#FAF3F4] text-[13px] font-medium text-[#3D1220] transition-colors hover:border-[#7E1E3C]/40 hover:bg-[#FCE8EE]/50"
            >
              Continuer mes achats
            </button>

            <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[11.5px] text-[#8A6470]">
              <ShieldCheck className="size-3.5 text-[#7E1E3C]" />
              <span>Paiement Wave, Orange Money ou à la livraison</span>
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
