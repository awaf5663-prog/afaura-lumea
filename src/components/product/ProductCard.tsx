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
    <article className="group relative flex flex-col select-none rounded-[22px] bg-gradient-to-b from-[#FFFFFF] via-[#FFF9FA] to-[#FFF2F5] p-2.5 pt-3.5 sm:p-3 sm:pt-4 border border-[#F4C7D3]/75 shadow-[0_10px_24px_-12px_rgba(126,30,60,0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#E296A9] hover:shadow-[0_16px_32px_-12px_rgba(126,30,60,0.18)]">
      {/* Nœud & petite fleur rose crème en tête du cadre, comme pincé sur l'arrière-plan */}
      <NoeudFleur className="pointer-events-none absolute -top-3.5 left-1/2 z-10 h-7 w-16 -translate-x-1/2 drop-shadow-[0_3px_5px_rgba(126,30,60,0.16)] transition-transform duration-300 group-hover:scale-105" />

      <div className="relative">
        <Link to={`/produit/${product.slug}`} className="block">
          <div
            className={cn(
              'relative overflow-hidden rounded-[16px] border border-[#F4C7D3]/50',
              carre
                ? 'isolate aspect-square bg-white'
                : 'aspect-[4/5] bg-[#FFFDFE]',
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
              <div className="grid size-full place-items-center bg-[#FFF5F7] px-4 text-center">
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
                    : 'bg-white/95 text-[#581127] border border-[#F4C7D3]/80 backdrop-blur-xs',
                )}
              >
                {cornerTag}
              </span>
            )}

            {soldOut && (
              <div className="absolute inset-0 grid place-items-center bg-[#FFF8FA]/75 backdrop-blur-xs">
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
              : 'bg-white/95 text-[#6E3E4E] hover:bg-white hover:text-[#581127] border border-[#F4C7D3]/75',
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

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#F4C7D3]/50 pt-2.5">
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
                className="press grid size-8 shrink-0 place-items-center rounded-full border border-[#F4C7D3] bg-[#FAF3F4] text-[#581127] transition-colors hover:border-[#7E1E3C] hover:bg-[#FCE8EE]"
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

/** Petit nœud satiné rose crème couronné d'une fleur, pincé en tête du cadre. */
function NoeudFleur({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 34" className={className} fill="none" aria-hidden="true">
      {/* Petits pans du ruban */}
      <path
        d="M36 18 C32 24, 27 28, 22 30 C25 26, 28 21, 32 17 Z"
        fill="#F4C7D3"
        stroke="#DF92A6"
        strokeWidth="0.9"
      />
      <path
        d="M44 18 C48 24, 53 28, 58 30 C55 26, 52 21, 48 17 Z"
        fill="#F4C7D3"
        stroke="#DF92A6"
        strokeWidth="0.9"
      />
      {/* Boucles du nœud */}
      <path
        d="M35 16 C25 8, 12 10, 14 18 C16 24, 28 22, 35 18 Z"
        fill="#FCE8EE"
        stroke="#DF92A6"
        strokeWidth="1"
      />
      <path
        d="M45 16 C55 8, 68 10, 66 18 C64 24, 52 22, 45 18 Z"
        fill="#FCE8EE"
        stroke="#DF92A6"
        strokeWidth="1"
      />
      {/* Plis intérieurs des boucles */}
      <path d="M33 17 C27 14, 22 15, 20 17" stroke="#DF92A6" strokeWidth="0.9" strokeLinecap="round" />
      <path d="M47 17 C53 14, 58 15, 60 17" stroke="#DF92A6" strokeWidth="0.9" strokeLinecap="round" />
      {/* Petites feuilles discrètes */}
      <path d="M34 12 C30 7, 26 7, 25 10 C28 11, 31 12, 34 12 Z" fill="#9BBFA5" />
      <path d="M46 12 C50 7, 54 7, 55 10 C52 11, 49 12, 46 12 Z" fill="#9BBFA5" />
      {/* Fleur unique centrale à 5 pétales */}
      <circle cx="40" cy="9.5" r="3.4" fill="#FFF7F9" stroke="#DF92A6" strokeWidth="0.8" />
      <circle cx="45.2" cy="13.2" r="3.4" fill="#FCE8EE" stroke="#DF92A6" strokeWidth="0.8" />
      <circle cx="43.2" cy="19.2" r="3.4" fill="#FFF7F9" stroke="#DF92A6" strokeWidth="0.8" />
      <circle cx="36.8" cy="19.2" r="3.4" fill="#FCE8EE" stroke="#DF92A6" strokeWidth="0.8" />
      <circle cx="34.8" cy="13.2" r="3.4" fill="#FFF7F9" stroke="#DF92A6" strokeWidth="0.8" />
      {/* Cœur de la fleur */}
      <circle cx="40" cy="15" r="2.7" fill="#7E1E3C" />
      <circle cx="39.3" cy="14.3" r="0.9" fill="#FFF7F9" />
    </svg>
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
