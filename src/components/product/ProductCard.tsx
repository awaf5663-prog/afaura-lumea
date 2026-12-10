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

/**
 * ─────────────────────────────────────────────────────────────
 *  LA VIGNETTE
 * ─────────────────────────────────────────────────────────────
 *  Elle portait huit choses à la fois : un cadre blanc, une ombre, une
 *  photo re-arrondie à l'intérieur du cadre, un cœur dans une pastille
 *  blanche, jusqu'à cinq étiquettes empilées, les couleurs, un trait de
 *  séparation, le prix et un bouton plein. Mises en grille, ces
 *  vignettes se battaient entre elles et la photo — la seule chose
 *  qu'une cliente regarde — ne pesait plus rien.
 *
 *  Il en reste trois : la photo, le nom, le prix. Rien n'est supprimé
 *  pour autant — le cœur, les étiquettes, les couleurs et le bouton
 *  sont tous là, simplement rendus discrets, et UNE SEULE étiquette
 *  s'affiche à la fois, la plus utile.
 *
 *  Plus de cadre blanc : la vignette repose directement sur le fond de
 *  la page. C'est ce qui fait respirer une grille.
 */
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

  /*
   * UNE étiquette, pas cinq.
   *
   * L'ordre dit ce qui fait décider : une remise chiffrée d'abord, puis
   * la nouveauté, puis le fait que la pièce parte tout de suite, puis
   * qu'elle plaise. Le reste (le tarif de gros) est écrit en toutes
   * lettres sous le nom, où on le lit vraiment.
   */
  const etiquette =
    remise !== null
      ? { texte: `−${remise} %`, fort: true }
      : product.isNew
        ? { texte: 'Nouveau', fort: false }
        : product.readyToShip
          ? { texte: 'En stock', fort: false }
          : product.isPopular
            ? { texte: 'Aimé', fort: false }
            : null;

  return (
    <article className="group relative flex flex-col select-none">
      <Link to={`/produit/${product.slug}`} className="block">
        <div
          className={cn(
            'relative overflow-hidden rounded-[10px]',
            carre ? 'isolate aspect-square bg-white' : 'aspect-[4/5] bg-cream/60',
          )}
        >
          {vignette ? (
            <img
              src={vignette}
              alt={product.name}
              loading={priority ? 'eager' : 'lazy'}
              decoding="async"
              className={cn(
                'size-full transition-transform duration-[700ms] ease-out group-hover:scale-[1.03]',
                carre ? 'object-contain p-2 mix-blend-multiply' : 'object-cover',
              )}
            />
          ) : (
            <div className="grid size-full place-items-center px-3 text-center">
              <span className="font-display text-[15px] leading-tight text-brand">
                {product.name}
              </span>
            </div>
          )}

          {etiquette && !soldOut && (
            <span
              className={cn(
                'absolute left-2 top-2 rounded-full px-2.5 py-[3px] text-[10px] tracking-wide',
                etiquette.fort
                  ? 'bg-rosedark font-semibold tabular-nums text-ivory'
                  : 'bg-ivory/90 font-medium text-brand',
              )}
            >
              {etiquette.texte}
            </span>
          )}

          {soldOut && (
            <div className="absolute inset-0 grid place-items-center bg-ivory/75">
              <span className="rounded-full bg-rosedark px-3 py-1 text-[11px] font-medium text-ivory">
                Indisponible
              </span>
            </div>
          )}
        </div>
      </Link>

      {/*
       * Le cœur n'a plus de pastille blanche : l'icône seule, posée sur
       * la photo, avec un léger voile sombre derrière le trait pour
       * rester lisible sur une photo claire comme sur une photo foncée.
       * La zone tactile fait toujours 36 px, elle est juste invisible.
       */}
      <button
        type="button"
        aria-pressed={favori}
        aria-label={favori ? `Retirer ${product.name} des favoris` : `Mettre ${product.name} de côté`}
        onClick={() => {
          const ajoute = basculer(product.id);
          notify(ajoute ? `${product.name} mis de côté` : `${product.name} retiré des favoris`);
        }}
        className="press absolute right-0.5 top-0.5 grid size-9 place-items-center rounded-full transition-transform active:scale-90"
      >
        <Heart
          className={cn(
            'size-[18px] drop-shadow-[0_1px_2px_rgba(61,18,32,0.45)]',
            favori ? 'fill-brand text-brand' : 'text-white',
          )}
          strokeWidth={1.7}
        />
      </button>

      <div className="mt-2.5 flex min-w-0 flex-grow flex-col">
        <Link to={`/produit/${product.slug}`} className="block">
          <h3 className="line-clamp-2 text-[13.5px] font-normal leading-snug text-ink transition-colors group-hover:text-brand sm:text-sm">
            {product.name}
          </h3>
        </Link>

        {(product.priceDizaine || product.wholesaleLot) && (
          <p className="mt-0.5 text-[10.5px] text-stone">
            Gros :{' '}
            {product.priceDizaine
              ? `${product.priceDizaine.toLocaleString('fr-FR')} F / 10 p`
              : `${product.wholesaleLot?.price.toLocaleString('fr-FR')} F / ${product.wholesaleLot?.quantity} p`}
          </p>
        )}

        {resume && valeursMontrees(resume).montrees.length > 0 ? (
          <OptionsVignette resume={resume} />
        ) : (
          choiceCount > 1 && (
            <p className="mt-1 text-[11px] text-stone">{choiceCount} modèles au choix</p>
          )
        )}

        {/* Plus de trait de séparation : l'espace suffit à séparer. */}
        <div className="mt-auto flex min-w-0 items-center justify-between gap-1.5 pt-1.5">
          <span className="truncate text-[13.5px] font-medium leading-tight text-brand sm:text-sm">
            {aPlusieursPrix && <span className="mr-1 text-[11px] font-normal text-stone">dès</span>}
            <Price
              amount={prixLePlusBas(product)}
              compareAt={product.compareAtPrice}
              className="text-[13.5px] sm:text-sm"
            />
          </span>

          {!soldOut &&
            (needsChoice ? (
              <Link
                to={`/produit/${product.slug}`}
                aria-label={`Choisir les options de ${product.name}`}
                className="press grid size-7.5 shrink-0 place-items-center rounded-full border border-blush text-brand transition-colors hover:border-brand hover:bg-cream"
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
                className="press grid size-7.5 shrink-0 cursor-pointer place-items-center rounded-full border border-blush text-brand transition-colors hover:border-brand hover:bg-cream"
              >
                <Plus className="size-4" strokeWidth={2} />
              </button>
            ))}
        </div>
      </div>
    </article>
  );
}

/**
 * Les couleurs, en plus petit et sans cadre : des pastilles de 12 px
 * qui se lisent comme une ligne de couleur, pas comme des boutons.
 */
function OptionsVignette({ resume }: { resume: ResumeVignette }) {
  const { montrees, caches } = valeursMontrees(resume);

  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1">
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
              'size-3 rounded-full ring-1 ring-inset ring-ink/10',
              valeur.epuise && 'opacity-35',
            )}
          />
        ) : (
          <span
            key={valeur.nom}
            title={valeur.nom}
            aria-hidden="true"
            className={cn(
              'max-w-[86px] truncate text-[10.5px] leading-[1.5] text-stone',
              valeur.epuise && 'line-through opacity-50',
            )}
          >
            {valeur.nom}
          </span>
        ),
      )}
      {caches > 0 && (
        <span aria-hidden="true" className="text-[10.5px] tabular-nums text-stone">
          +{caches}
        </span>
      )}
    </div>
  );
}
