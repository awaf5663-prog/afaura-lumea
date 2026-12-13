import { Heart, Plus, SlidersHorizontal } from 'lucide-react';
import { apercuDe } from '@/src/lib/apercu';
import { cn } from '@/src/lib/cn';
import { cadragePhoto, plusieursPrix, prixLePlusBas } from '@/src/lib/optionPrice';
import {
  pourcentageRemise,
  resumeVignette,
  valeursMontrees,
  type ResumeVignette,
} from '@/src/lib/optionsVignette';
import { Price } from '@/src/components/ui/Price';
import { useCart } from '@/src/hooks/useCart';
import { useFavoris } from '@/src/hooks/useFavoris';
import { useToast } from '@/src/hooks/useToast';
import { Link } from '@/src/lib/router';
import type { Product } from '@/src/types';

export function ProductCard({ product, priority }: { product: Product; priority?: boolean }) {
  const { add } = useCart();
  const { estFavori, basculer } = useFavoris();
  const { notify } = useToast();
  const favori = estFavori(product.id);
  const soldOut = product.status === 'sold_out' || product.stock === 0;
  const needsChoice = product.variants.length > 0;
  const choiceCount = product.variants[0]?.options.length ?? 0;
  const carre = cadragePhoto(product) === 'carre';
  const vignette = apercuDe(product.thumbnails?.[0] ?? product.images[0]);
  const aPlusieursPrix = plusieursPrix(product);
  const resume = resumeVignette(product);
  const remise = pourcentageRemise(product);

  const cornerTag =
    remise !== null
      ? `−${remise} %`
      : product.readyToShip
        ? 'En stock'
        : product.isNew
          ? 'Nouveau'
          : null;

  const wholesaleHint = product.priceDizaine
    ? `Lot 10p · ${product.priceDizaine.toLocaleString('fr-FR')} F`
    : product.wholesaleLot
      ? `Lot ${product.wholesaleLot.quantity}p · ${product.wholesaleLot.price.toLocaleString('fr-FR')} F`
      : null;

  return (
    <article className="group relative flex flex-col select-none rounded-[22px] bg-gradient-to-b from-[#FCE8EE] via-[#FAE0E8] to-[#F7D5DF] p-2.5 sm:p-3 border border-[#E296A9]/75 shadow-[0_10px_24px_-12px_rgba(126,30,60,0.18)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C26D85] hover:shadow-[0_16px_34px_-12px_rgba(88,17,39,0.22)]">
      <div className="relative">
        <Link to={`/produit/${product.slug}`} className="block">
          <div
            className={cn(
              'relative overflow-hidden rounded-[16px] border border-[#E296A9]/45',
              carre
                ? 'isolate aspect-square bg-white'
                : 'aspect-[4/5] bg-[#FDF2F5]',
            )}
          >
            {vignette ? (
              <img
                src={vignette}
                alt={product.name}
                loading={priority ? 'eager' : 'lazy'}
                decoding="async"
                className={cn(
                  'size-full transition-transform duration-500 ease-out group-hover:scale-[1.03]',
                  carre ? 'object-contain p-3 mix-blend-multiply' : 'object-cover',
                )}
              />
            ) : (
              <div className="grid size-full place-items-center bg-[#FCE8EE] px-4 text-center">
                <span className="font-display text-[15px] leading-snug text-[#581127]">
                  {product.name}
                </span>
              </div>
            )}

            {cornerTag && !soldOut && (
              <span
                className={cn(
                  'pointer-events-none absolute left-2.5 top-2.5 rounded-md px-2 py-0.5 text-[10px] font-semibold tracking-wide tabular-nums',
                  remise !== null
                    ? 'bg-[#581127] text-white'
                    : 'bg-white/95 text-[#581127] border border-[#E296A9]/70 backdrop-blur-xs',
                )}
              >
                {cornerTag}
              </span>
            )}

            {soldOut && (
              <div className="absolute inset-0 grid place-items-center bg-[#FCE8EE]/75 backdrop-blur-xs">
                <span className="rounded-md bg-[#3D1220] px-2.5 py-1 text-[11px] font-semibold text-white">
                  Indisponible
                </span>
              </div>
            )}
          </div>
        </Link>

        {/* Wishlist button */}
        <button
          type="button"
          aria-pressed={favori}
          aria-label={favori ? `Retirer ${product.name} des favoris` : `Mettre ${product.name} de côté`}
          onClick={() => {
            const ajoute = basculer(product.id);
            notify(ajoute ? `${product.name} mis de côté` : `${product.name} retiré des favoris`);
          }}
          className={cn(
            'press absolute right-2.5 top-2.5 grid size-8 cursor-pointer place-items-center rounded-full transition-colors',
            favori
              ? 'bg-[#581127] text-white shadow-xs'
              : 'bg-white/90 text-[#6E3E4E] hover:bg-white hover:text-[#581127] border border-[#E296A9]/65',
          )}
        >
          <Heart className={cn('size-3.5', favori && 'fill-white text-white')} strokeWidth={1.8} />
        </button>
      </div>

      {/* Contenu éditorial épuré */}
      <div className="mt-3 flex flex-1 flex-col min-w-0 px-0.5 pb-0.5">
        <Link to={`/produit/${product.slug}`} className="block">
          <h3 className="line-clamp-2 font-display text-[14.5px] sm:text-[15.5px] font-medium leading-snug text-[#2D0D18] transition-colors group-hover:text-[#7E1E3C]">
            {product.name}
          </h3>
        </Link>

        {wholesaleHint && (
          <p className="mt-1 text-[11px] font-medium tabular-nums text-[#6E3E4E]">
            {wholesaleHint}
          </p>
        )}

        {resume && valeursMontrees(resume).montrees.length > 0 ? (
          <OptionsVignette resume={resume} />
        ) : (
          choiceCount > 1 && (
            <p className="mt-1 text-[11px] font-medium text-[#6E3E4E]">
              {choiceCount} coloris au choix
            </p>
          )
        )}

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#E296A9]/35 pt-2.5">
          <div className="min-w-0">
            <span className="inline-flex items-baseline gap-1 text-[13.5px] sm:text-[14.5px] font-semibold tabular-nums text-[#581127]">
              {aPlusieursPrix && (
                <span className="text-[11px] font-normal text-[#6E3E4E]">dès</span>
              )}
              <Price
                amount={prixLePlusBas(product)}
                compareAt={product.compareAtPrice}
                className="text-[13.5px] sm:text-[14.5px]"
              />
            </span>
          </div>

          {!soldOut &&
            (needsChoice ? (
              <Link
                to={`/produit/${product.slug}`}
                aria-label={`Choisir les options de ${product.name}`}
                className="press grid size-8 shrink-0 place-items-center rounded-full border border-[#E296A9] bg-white text-[#581127] transition-colors hover:border-[#7E1E3C] hover:bg-[#FAF3F4]"
              >
                <SlidersHorizontal className="size-3.5" />
              </Link>
            ) : (
              <button
                type="button"
                aria-label={`Ajouter ${product.name} au panier`}
                onClick={() => {
                  add(product, {});
                  notify(`${product.name} ajouté au panier`);
                }}
                className="press grid size-8 shrink-0 cursor-pointer place-items-center rounded-full bg-[#581127] text-white transition-colors hover:bg-[#7E1E3C]"
              >
                <Plus className="size-4 stroke-[2.2]" />
              </button>
            ))}
        </div>
      </div>
    </article>
  );
}

function OptionsVignette({ resume }: { resume: ResumeVignette }) {
  const { montrees, caches } = valeursMontrees(resume);

  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
      <span className="sr-only">
        {resume.libelle} : {resume.valeurs.map((valeur) => valeur.nom).join(', ')}
        {caches > 0 ? ` et ${caches} autre${caches > 1 ? 's' : ''}` : ''}
      </span>
      {montrees.map((valeur) =>
        valeur.hex ? (
          <span
            key={valeur.nom}
            title={valeur.nom}
            aria-hidden="true"
            style={{ backgroundColor: valeur.hex }}
            className={cn(
              'size-3.5 rounded-full border border-black/15',
              valeur.epuise && 'opacity-35',
            )}
          />
        ) : (
          <span
            key={valeur.nom}
            title={valeur.nom}
            aria-hidden="true"
            className={cn(
              'max-w-[84px] truncate text-[11px] text-[#6E3E4E]',
              valeur.epuise && 'line-through opacity-50',
            )}
          >
            {valeur.nom}
          </span>
        ),
      )}
      {caches > 0 && (
        <span aria-hidden="true" className="text-[11px] tabular-nums text-[#6E3E4E]">
          +{caches}
        </span>
      )}
    </div>
  );
}
