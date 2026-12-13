import { ArrowRight } from 'lucide-react';
import { Reveal } from '@/src/components/ui/Reveal';
import { apercuDe } from '@/src/lib/apercu';
import { formatFcfa } from '@/src/lib/format';
import { prixLePlusBas } from '@/src/lib/optionPrice';
import { Link } from '@/src/lib/router';
import type { Product } from '@/src/types';

/**
 * Aperçu discret et compact du catalogue sur la page d'accueil (taille réduite).
 */
export function FeaturedProducts({
  products,
  loading,
}: {
  products: Product[];
  loading: boolean;
}) {
  const activeProducts = products.filter((p) => p.status === 'active');
  const selection = activeProducts.slice(0, 4);

  if (!loading && selection.length === 0) return null;

  return (
    <section className="container-page mt-10 sm:mt-14">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Boutique · Sélection discrète</p>
            <h2 className="mt-1 font-serif text-[21px] font-medium text-[#2D0D18] sm:text-[25px]">
              À la une du catalogue
            </h2>
          </div>

          <Link
            to="/boutique"
            className="link-underline inline-flex items-center gap-1.5 whitespace-nowrap text-[12.5px] font-semibold text-[#7E1E3C]"
          >
            <span>Voir le catalogue</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </Reveal>

      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3.5">
        {loading
          ? Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="skeleton h-40 rounded-2xl border border-[#F4C7D3]/50"
              />
            ))
          : selection.map((product) => {
              const photo = apercuDe(product.thumbnails?.[0] ?? product.images[0]);
              return (
                <Link
                  key={product.id}
                  to={`/produit/${product.slug}`}
                  className="group flex items-center gap-3 rounded-2xl border border-[#F4C7D3]/70 bg-white p-2 shadow-2xs transition-all hover:border-[#E296A9] hover:shadow-xs sm:flex-col sm:items-stretch sm:p-2.5"
                >
                  <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-[#FAF3F4] sm:aspect-[4/3] sm:h-auto sm:w-full">
                    {photo ? (
                      <img
                        src={photo}
                        alt={product.name}
                        loading="lazy"
                        className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="grid size-full place-items-center px-2 text-center text-[11px] font-medium text-[#7E1E3C]">
                        {product.name}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 sm:pt-0.5">
                    <h3 className="line-clamp-1 font-sans text-[12.5px] font-semibold text-[#2D0D18] transition-colors group-hover:text-[#7E1E3C] sm:text-[13px]">
                      {product.name}
                    </h3>
                    <p className="mt-0.5 text-[12px] font-bold tabular-nums text-[#7E1E3C]">
                      {formatFcfa(prixLePlusBas(product))}
                    </p>
                  </div>
                </Link>
              );
            })}
      </div>
    </section>
  );
}
