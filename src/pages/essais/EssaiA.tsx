import { ArrowRight } from 'lucide-react';
import heroBordeaux from '@/src/assets/products/nayra-bordeaux.webp';
import { BRAND, SERVICES_ET } from '@/src/config/site';
import { useProducts } from '@/src/hooks/useProducts';
import { IMAGE_LOGO, useSiteImage } from '@/src/hooks/useSiteImage';
import symbole from '@/src/assets/brand/logo-afaura.webp';
import { Link } from '@/src/lib/router';
import { useSeo } from '@/src/lib/seo';
import { Apparait, BandeauEssai, PieceNue } from './communs';

/**
 * ─────────────────────────────────────────────────────────────
 *  PROPOSITION A — « ÉCRIN »
 * ─────────────────────────────────────────────────────────────
 *  La leçon de jamalnadir.com, appliquée honnêtement.
 *
 *  Ce site-là n'a ni 3D, ni vidéo, ni animation : zéro canvas, zéro
 *  balise vidéo, deux images en tout, neuf cents pixels de haut. Ce qui
 *  frappe, c'est UNE photo immense, une écriture, un bouton, et rien
 *  d'autre. La force vient de ce qui a été retiré.
 *
 *  Ici : la photo tient tout l'écran, le nom est posé dessus, un seul
 *  bouton. Pas de pétales, pas de pastilles, pas de compte à rebours,
 *  pas de barre flottante. Le catalogue commence juste en dessous, nu,
 *  deux colonnes, sans cadre ni ombre.
 *
 *  Le pari : une boutique qui montre moins paraît valoir plus cher.
 */
export function EssaiA() {
  const { products } = useProducts();
  const logo = useSiteImage(IMAGE_LOGO) ?? symbole;
  useSeo({ title: 'Proposition A — Écrin', description: "Proposition d'accueil." });

  return (
    <div className="bg-[#FAF3F4]">
      <BandeauEssai lettre="A" nom="Écrin" />

      {/* ── L'écran d'ouverture ── */}
      <section className="relative isolate flex min-h-[86svh] items-end overflow-hidden">
        <img
          src={heroBordeaux}
          alt=""
          aria-hidden
          className="absolute inset-0 -z-10 size-full object-cover object-top"
        />
        {/* Un seul voile, du bas vers le haut : le texte est en bas, la
            photo doit rester intacte en haut. */}
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgba(28,8,15,0.88),rgba(28,8,15,0.45)_38%,rgba(28,8,15,0.05)_72%)]"
        />

        <div className="container-page pb-14 pt-24 sm:pb-20">
          <img src={logo} alt="" className="mb-6 size-14 object-contain sm:size-16" />
          <p className="text-[11px] uppercase tracking-[0.42em] text-[#F4C7D3]">Saint-Louis</p>
          <h1 className="mt-4 max-w-[12ch] font-serif text-[46px] font-medium leading-[0.98] text-white sm:text-[76px]">
            {BRAND.name}
          </h1>
          <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-white/85">
            {BRAND.tagline}
          </p>
          <Link
            to="/boutique"
            className="press mt-9 inline-flex items-center gap-3 border-b border-white/40 pb-2 text-[12px] font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:border-white"
          >
            Entrer dans la boutique
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      {/* ── Le catalogue, nu ── */}
      <section className="container-page py-16 sm:py-24">
        <Apparait>
          <p className="text-[11px] uppercase tracking-[0.34em] text-stone">La sélection</p>
        </Apparait>
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-8 lg:grid-cols-4">
          {products.slice(0, 8).map((p, i) => (
            <Apparait key={p.id} delai={(i % 4) * 60}>
              <PieceNue produit={p} />
            </Apparait>
          ))}
        </div>
        <div className="mt-14 text-center">
          <Link
            to="/boutique"
            className="press inline-flex items-center gap-3 border border-ink px-8 py-4 text-[11.5px] font-semibold uppercase tracking-[0.2em] text-ink transition-colors hover:bg-ink hover:text-ivory"
          >
            Tout le catalogue
          </Link>
        </div>
      </section>

      {/* ── Une seule phrase sur le service ── */}
      <section className="bg-ink py-20 text-center text-ivory sm:py-28">
        <div className="container-page">
          <p className="text-[11px] uppercase tracking-[0.34em] text-[#E296A9]">Et aussi</p>
          <h2 className="mx-auto mt-5 max-w-[16ch] font-serif text-[32px] leading-tight text-ivory sm:text-[48px]">
            Nous commandons pour vous sur {SERVICES_ET}.
          </h2>
          <Link
            to="/shein"
            className="press mt-9 inline-flex items-center gap-3 border-b border-ivory/40 pb-2 text-[12px] font-semibold uppercase tracking-[0.2em] transition-colors hover:border-ivory"
          >
            Comment ça marche
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
