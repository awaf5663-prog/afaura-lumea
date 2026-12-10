import { TraitEcrit } from '@/src/components/brand/Encre';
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

  return (
    <section className="container-page mt-24">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Les rayons</p>
            <h2 className="mt-3 max-w-xl text-[28px] leading-tight sm:text-[34px]">
              Tout ce qu'une jeune femme cherche, au{' '}
              <span className="font-plume text-[1.18em] font-semibold text-brand">même endroit</span>.
            </h2>
            <TraitEcrit className="mt-2.5" largeur="w-[170px] sm:w-[205px]" />
          </div>
          <Link to="/boutique" className="link-underline inline-flex items-center gap-1.5 text-[13.5px]">
            Voir toute la boutique
            <ArrowRight className="size-4" />
          </Link>
        </div>

        {/*
         * Les rayons en pastilles rondes.
         *
         * C'étaient des cartes blanches à bordure et ombre, posées sur
         * un fond rose : huit cadres qui se battaient pour l'attention
         * de la même visiteuse. Un cercle n'a pas de cadre à dessiner —
         * la photo EST la forme — et le nom se lit dessous, au calme.
         */}
        <ul className="mt-8 grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 sm:gap-x-5 lg:grid-cols-6">
          {rayons.map((rayon) => (
            <li key={rayon.id}>
              <Link
                to={`/boutique?famille=${rayon.id}`}
                className="group block text-center"
              >
                <div className="relative mx-auto aspect-square w-full max-w-[112px] overflow-hidden rounded-full bg-ivory ring-1 ring-blush/70 transition-[transform,box-shadow] duration-300 group-hover:-translate-y-0.5 group-hover:ring-brand/40">
                  {rayon.photo ? (
                    <img
                      src={rayon.photo}
                      alt={rayon.name}
                      loading="lazy"
                      decoding="async"
                      className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                  ) : (
                    <div className="grid size-full place-items-center px-2 text-center">
                      <span className="font-display text-[13px] leading-tight text-brand">
                        {rayon.name}
                      </span>
                    </div>
                  )}
                </div>
                <p className="mt-2.5 truncate text-[12.5px] font-medium leading-tight text-ink transition-colors group-hover:text-brand sm:text-[13.5px]">
                  {rayon.name}
                </p>
                <p className="mt-0.5 text-[11px] text-stone">
                  {rayon.nombre} modèle{rayon.nombre > 1 ? 's' : ''}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
