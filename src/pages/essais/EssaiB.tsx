import { ArrowRight, Package, Plane, Ship } from 'lucide-react';
import fulaniDrape from '@/src/assets/products/fulani-drape.webp';
import nayraDuo from '@/src/assets/products/nayra-duo.webp';
import fulaniPlies from '@/src/assets/products/fulani-plies.webp';
import { BRAND } from '@/src/config/site';
import { useProducts } from '@/src/hooks/useProducts';
import { useSettings } from '@/src/hooks/useSettings';
import { IMAGE_LOGO, useSiteImage } from '@/src/hooks/useSiteImage';
import symbole from '@/src/assets/brand/logo-afaura.webp';
import { Link } from '@/src/lib/router';
import { useSeo } from '@/src/lib/seo';
import { Apparait, BandeauEssai, PieceNue } from './communs';

const PICTO = [Package, Plane, Ship, Package];

/**
 * ─────────────────────────────────────────────────────────────
 *  PROPOSITION B — « VITRINE »
 * ─────────────────────────────────────────────────────────────
 *  Celle qui RACONTE. Awa veut « toutes les infos sur ce que
 *  l'entreprise fait » : ici chaque service a sa bande pleine largeur,
 *  avec sa photo, son tarif et son délai, lus dans la Tarification —
 *  jamais écrits dans la page.
 *
 *  L'ouverture est coupée en deux : le nom et la promesse d'un côté,
 *  trois photos décalées de l'autre. On voit donc en même temps ce que
 *  la maison est et ce qu'elle vend, sans faire défiler.
 *
 *  C'est la plus informative des trois, et la moins silencieuse.
 */
export function EssaiB() {
  const { products } = useProducts();
  const { settings } = useSettings();
  const logo = useSiteImage(IMAGE_LOGO) ?? symbole;
  const rubriques = (settings?.pricing?.serviceRubrics ?? []).filter((r) => r.active);
  useSeo({ title: 'Proposition B — Vitrine', description: "Proposition d'accueil." });

  return (
    <div className="bg-[#FAF3F4]">
      <BandeauEssai lettre="B" nom="Vitrine" />

      {/* ── Ouverture en deux ── */}
      <section className="container-page grid items-center gap-10 py-12 lg:grid-cols-2 lg:gap-16 lg:py-20">
        <div>
          <img src={logo} alt="" className="mb-5 size-14 object-contain" />
          <h1 className="font-serif text-[40px] font-medium leading-[1.03] text-ink sm:text-[62px]">
            Voiles d'exception,
            <br />
            <span className="text-rosedark">commandés pour vous.</span>
          </h1>
          <p className="mt-6 max-w-md text-[15.5px] leading-relaxed text-graphite">
            {BRAND.tagline} Maison de confection et de sélection modeste à {BRAND.city}.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/boutique"
              className="press inline-flex items-center gap-2.5 rounded-full bg-ink px-7 py-4 text-[11.5px] font-semibold uppercase tracking-[0.18em] text-ivory"
            >
              Le catalogue <ArrowRight className="size-4" />
            </Link>
            <Link
              to="/shein"
              className="press inline-flex items-center gap-2.5 rounded-full border border-ink/25 px-7 py-4 text-[11.5px] font-semibold uppercase tracking-[0.18em] text-ink"
            >
              Nos services
            </Link>
          </div>
        </div>

        {/* Trois photos décalées : la profondeur vient du décalage, pas
            d'une ombre portée. */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <img src={nayraDuo} alt="" className="col-span-1 row-span-2 h-full w-full rounded-[--radius-lg] object-cover" />
          <img src={fulaniDrape} alt="" className="aspect-square w-full rounded-[--radius-lg] object-cover" />
          <img src={fulaniPlies} alt="" className="aspect-square w-full rounded-[--radius-lg] object-cover" />
        </div>
      </section>

      {/* ── Ce que la maison fait, service par service ── */}
      <section className="bg-white py-16 sm:py-24">
        <div className="container-page">
          <Apparait>
            <p className="text-[11px] uppercase tracking-[0.34em] text-stone">Ce que nous faisons</p>
            <h2 className="mt-4 max-w-[18ch] font-serif text-[30px] leading-tight text-ink sm:text-[44px]">
              Vous choisissez. Nous achetons, groupons et livrons.
            </h2>
          </Apparait>

          {rubriques.length > 0 ? (
            <ul className="mt-12 space-y-4">
              {rubriques.map((r, i) => {
                const Icone = PICTO[i % PICTO.length]!;
                return (
                  <Apparait key={r.id} delai={i * 70}>
                    <li className="flex flex-wrap items-baseline gap-x-6 gap-y-2 border-t border-line py-6">
                      <span className="flex items-center gap-3">
                        <Icone className="size-5 shrink-0 text-mauve" strokeWidth={1.6} />
                        <span className="font-serif text-[21px] text-ink sm:text-[26px]">
                          {r.label}
                        </span>
                      </span>
                      <span className="text-[14px] text-stone">{r.note}</span>
                      <span className="ml-auto text-right text-[14px] tabular-nums text-graphite">
                        {r.perKilo !== null ? (
                          <strong className="font-medium text-ink">
                            {r.perKilo.toLocaleString('fr-FR')} FCFA / kg
                          </strong>
                        ) : (
                          <span className="text-stone">Tarif confirmé sur WhatsApp</span>
                        )}
                        <span className="block text-[12.5px] text-stone">
                          {r.delay.trim() || 'Délai confirmé avant tout paiement'}
                        </span>
                      </span>
                    </li>
                  </Apparait>
                );
              })}
            </ul>
          ) : (
            <p className="mt-10 text-[14px] text-stone">
              Les rubriques de service se règlent dans Administration → Tarification.
            </p>
          )}
        </div>
      </section>

      {/* ── Le catalogue ── */}
      <section className="container-page py-16 sm:py-24">
        <Apparait>
          <p className="text-[11px] uppercase tracking-[0.34em] text-stone">La sélection</p>
        </Apparait>
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
          {products.slice(0, 8).map((p, i) => (
            <Apparait key={p.id} delai={(i % 4) * 60}>
              <PieceNue produit={p} />
            </Apparait>
          ))}
        </div>
      </section>
    </div>
  );
}
