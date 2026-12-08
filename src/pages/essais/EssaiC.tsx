import { ArrowRight, BadgeCheck, Package, Truck } from 'lucide-react';
import heroBordeaux from '@/src/assets/products/nayra-bordeaux.webp';
import fulaniDrape from '@/src/assets/products/fulani-drape.webp';
import { BRAND, SERVICES_ET } from '@/src/config/site';
import { useProducts } from '@/src/hooks/useProducts';
import { IMAGE_LOGO, useSiteImage } from '@/src/hooks/useSiteImage';
import symbole from '@/src/assets/brand/logo-afaura.webp';
import { Link } from '@/src/lib/router';
import { useSeo } from '@/src/lib/seo';
import { Apparait, BandeauEssai, PieceNue, useDefilement } from './communs';

const ETAPES = [
  { icone: Package, titre: 'Vous choisissez', texte: 'Dans le catalogue, ou sur SHEIN, ALIBABA et TEMU.' },
  { icone: BadgeCheck, titre: 'Nous confirmons', texte: 'Le montant exact en FCFA, avant tout paiement.' },
  { icone: Truck, titre: 'Nous livrons', texte: 'Saint-Louis, Dakar, Thiès et Louga, suivi en direct.' },
];

/**
 * ─────────────────────────────────────────────────────────────
 *  PROPOSITION C — « IMMERSIVE »
 * ─────────────────────────────────────────────────────────────
 *  Celle qu'Awa demande en disant « 3D immersif ».
 *
 *  LA PROFONDEUR SE FAIT AU DÉFILEMENT, PAS EN WEBGL. La photo du fond
 *  monte moins vite que le texte, les plans se décalent, les cartes se
 *  soulèvent en approchant. C'est ce que font les sites qu'on trouve
 *  « immersifs » : presque aucun n'embarque de vraie 3D — jamalnadir.com
 *  n'en a pas une ligne. Une bibliothèque 3D coûterait des centaines de
 *  kilo-octets à télécharger sur une connexion sénégalaise, pour un
 *  effet que trois transformations font aussi bien.
 *
 *  ET TOUT S'ARRÊTE si le téléphone est réglé sur « animations
 *  réduites » : voir `useDefilement`.
 */
export function EssaiC() {
  const { products } = useProducts();
  const logo = useSiteImage(IMAGE_LOGO) ?? symbole;
  const d = useDefilement();
  useSeo({ title: 'Proposition C — Immersive', description: "Proposition d'accueil." });

  return (
    <div className="bg-[#17110F]">
      <BandeauEssai lettre="C" nom="Immersive" />

      {/* ── Ouverture à plans décalés ── */}
      <section className="relative isolate flex min-h-[94svh] items-center justify-center overflow-hidden">
        <img
          src={heroBordeaux}
          alt=""
          aria-hidden
          /* Le fond monte deux fois moins vite que la page : c'est ce
             décalage, et lui seul, qui donne la sensation de relief. */
          style={{ transform: `translate3d(0, ${d * 18}%, 0) scale(${1.08 + d * 0.06})` }}
          className="absolute inset-0 -z-20 size-full object-cover object-top will-change-transform"
        />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[radial-gradient(120%_90%_at_50%_40%,rgba(28,8,15,0.30),rgba(28,8,15,0.88)_70%)]"
        />

        <div
          className="container-page relative z-10 text-center"
          style={{ transform: `translate3d(0, ${-d * 26}%, 0)`, opacity: 1 - d * 1.15 }}
        >
          <img src={logo} alt="" className="mx-auto mb-7 size-16 object-contain sm:size-20" />
          <p className="text-[11px] uppercase tracking-[0.46em] text-[#F4C7D3]">
            {BRAND.city}
          </p>
          <h1 className="mx-auto mt-5 max-w-[11ch] font-serif text-[52px] font-medium leading-[0.95] text-white sm:text-[92px]">
            {BRAND.name}
          </h1>
          <p className="mx-auto mt-6 max-w-sm text-[15px] leading-relaxed text-white/80">
            {BRAND.tagline}
          </p>
        </div>

        <span
          aria-hidden
          className="absolute bottom-8 left-1/2 -translate-x-1/2 text-[10.5px] uppercase tracking-[0.3em] text-white/50"
          style={{ opacity: 1 - d * 2.4 }}
        >
          Faites défiler
        </span>
      </section>

      {/* ── Ce que nous faisons, en trois temps ── */}
      <section className="relative z-10 bg-[#17110F] py-20 sm:py-28">
        <div className="container-page">
          <Apparait>
            <h2 className="mx-auto max-w-[18ch] text-center font-serif text-[30px] leading-tight text-ivory sm:text-[46px]">
              Commandé pour vous, sans chercher de transitaire.
            </h2>
          </Apparait>
          <div className="mt-14 grid gap-5 sm:grid-cols-3">
            {ETAPES.map((e, i) => (
              <Apparait key={e.titre} delai={i * 110}>
                <div className="h-full rounded-[--radius-lg] border border-[#E296A9]/18 bg-white/[0.045] p-7 backdrop-blur-sm">
                  <e.icone className="size-6 text-[#E296A9]" strokeWidth={1.5} />
                  <p className="mt-5 font-serif text-[22px] text-ivory">{e.titre}</p>
                  <p className="mt-2.5 text-[14px] leading-relaxed text-ivory/65">{e.texte}</p>
                </div>
              </Apparait>
            ))}
          </div>
          <Apparait delai={200}>
            <p className="mt-12 text-center text-[13.5px] text-ivory/55">
              Validation et groupage {SERVICES_ET}. Montant confirmé en FCFA avant tout paiement.
            </p>
          </Apparait>
        </div>
      </section>

      {/* ── Une respiration pleine largeur ── */}
      <section className="relative h-[46svh] overflow-hidden sm:h-[60svh]">
        <img src={fulaniDrape} alt="" aria-hidden className="size-full object-cover" />
        <div aria-hidden className="absolute inset-0 bg-[#17110F]/35" />
      </section>

      {/* ── Le catalogue, sur fond sombre ── */}
      <section className="bg-[#17110F] py-16 sm:py-24">
        <div className="container-page">
          <Apparait>
            <p className="text-[11px] uppercase tracking-[0.34em] text-[#E296A9]">La sélection</p>
          </Apparait>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {products.slice(0, 8).map((p, i) => (
              <Apparait key={p.id} delai={(i % 4) * 60}>
                <div className="[&_p:first-of-type]:text-ivory [&_p:last-of-type]:text-ivory/55">
                  <PieceNue produit={p} />
                </div>
              </Apparait>
            ))}
          </div>
          <div className="mt-14 text-center">
            <Link
              to="/boutique"
              className="press inline-flex items-center gap-3 rounded-full border border-[#E296A9]/40 px-8 py-4 text-[11.5px] font-semibold uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-[#E296A9]/10"
            >
              Tout le catalogue <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
