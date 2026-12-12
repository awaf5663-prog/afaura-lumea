import { ArrowRight } from 'lucide-react';
import { apercuDe } from '@/src/lib/apercu';
import { cn } from '@/src/lib/cn';
import { famillesGarnies } from '@/src/data/familles';
import { Reveal } from '@/src/components/ui/Reveal';
import { Link } from '@/src/lib/router';
import type { Product } from '@/src/types';

const FAMILLES = famillesGarnies();

/**
 * ─────────────────────────────────────────────────────────────
 *  LES RAYONS DE LA BOUTIQUE
 * ─────────────────────────────────────────────────────────────
 *  Afaura Luméa a commencé avec des voiles et un service de commande
 *  groupée. La boutique compte aujourd'hui des parfums, des soins, des
 *  sacs, des chaussures, du maquillage, des tenues de nuit — et la page
 *  d'accueil n'en disait rien. Une visiteuse repartait en croyant à une
 *  boutique de hijabs qui fait aussi du SHEIN.
 *
 *  Cette section montre les rayons tels qu'ils existent, avec une photo
 *  prise dans chacun d'eux. Rien n'est annoncé qui ne soit en vente : un
 *  rayon vide ne s'affiche pas, et la photo est celle d'un vrai article.
 */
export function Rayons({ products }: { products: Product[] }) {
  const rayons = FAMILLES.map((famille) => {
    const dedans = products.filter((p) => famille.categories.includes(p.category));
    const illustre = dedans.find((p) => p.thumbnails?.[0] ?? p.images[0]);
    return {
      id: famille.id,
      name: famille.name,
      nombre: dedans.length,
      photo: illustre ? apercuDe(illustre.thumbnails?.[0] ?? illustre.images[0]) : undefined,
    };
  }).filter((rayon) => rayon.nombre > 0);

  // Rien en base pour le moment : mieux vaut ne rien annoncer du tout.
  if (rayons.length === 0) return null;

  const apercu = rayons.slice(0, 4);
  const reste = rayons.length - apercu.length;

  return (
    <section className="container-page mt-12 sm:mt-14">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Les rayons</p>
            <h2 className="mt-1.5 max-w-xl text-[22px] leading-tight sm:text-[26px]">
              Un aperçu de la boutique
            </h2>
          </div>
          <Link to="/boutique" className="link-underline inline-flex items-center gap-1.5 text-[13px] font-medium text-[#7E1E3C]">
            Voir tout le catalogue
            <ArrowRight className="size-3.5" />
          </Link>
        </div>

        <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3.5">
          {apercu.map((rayon) => (
            <li key={rayon.id}>
              <Link
                to={`/boutique?famille=${rayon.id}`}
                className="card-3d-soft group block rounded-2xl border border-[#F4C7D3]/60 bg-white p-2 transition-all hover:border-[#E296A9]"
              >
                <div className="relative overflow-hidden rounded-xl border border-[#F4C7D3]/30 bg-[#FAF3F4]">
                  {rayon.photo ? (
                    <img
                      src={rayon.photo}
                      alt={rayon.name}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                  ) : (
                    <div className="grid aspect-[4/3] w-full place-items-center bg-[#FAF3F4] px-2 text-center">
                      <span className="font-display text-[15px] leading-tight text-[#7E1E3C]">
                        {rayon.name}
                      </span>
                    </div>
                  )}
                </div>
                <div className="mt-2 px-1">
                  <p className="truncate font-serif text-[13.5px] font-semibold leading-tight text-[#3D1220] transition-colors group-hover:text-[#7E1E3C] sm:text-[14.5px]">
                    {rayon.name}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-[#8A6470]">
                    {rayon.nombre} modèle{rayon.nombre > 1 ? 's' : ''}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>

        {reste > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[--radius-md] border border-line bg-cream/60 px-4 py-2.5 text-[13px] text-graphite">
            <span>
              + {reste} autre{reste > 1 ? 's' : ''} rayon{reste > 1 ? 's' : ''} (maquillage, parfums,
              accessoires…) disponible{reste > 1 ? 's' : ''} dans le catalogue.
            </span>
            <Link
              to="/boutique"
              className="inline-flex items-center gap-1 font-semibold text-[#7E1E3C] hover:underline"
            >
              Voir le reste au catalogue
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        )}
      </Reveal>
    </section>
  );
}
