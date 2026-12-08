import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { PetalesRoses } from '@/src/components/brand/PetalesRoses';
import { BRAND } from '@/src/config/site';
import { useProducts } from '@/src/hooks/useProducts';
import { formatFcfa } from '@/src/lib/format';
import { Link } from '@/src/lib/router';
import { useSeo } from '@/src/lib/seo';
import { teinteMoyenne } from '@/src/lib/teinte';
import type { Product } from '@/src/types';
import { BandeauEssai } from './communs';

/**
 * ─────────────────────────────────────────────────────────────
 *  PROPOSITION D — « DÉFILÉ »
 * ─────────────────────────────────────────────────────────────
 *  Celle qui répond aux trois vidéos.
 *
 *  CE QU'ELLES ONT EN COMMUN, une fois regardées image par image :
 *    • chaque produit possède TOUT l'écran — fond, couleur, typo ;
 *    • la couleur du monde vient du produit, et change à chaque fois ;
 *    • un mot immense passe DERRIÈRE le produit, à moitié masqué ;
 *    • des éléments du produit flottent autour (pétales, feuilles,
 *      fruits) ;
 *    • un compteur 01 — 06 et une rangée de vignettes en bas ;
 *    • on fait glisser, et le monde entier bascule.
 *
 *  Rien de tout cela n'est de la 3D. C'est du plein écran, de la
 *  couleur et du très grand texte. La boutique a déjà les pétales et
 *  les photos : il manquait de leur donner tout l'écran.
 *
 *  LA COULEUR DE CHAQUE MONDE EST LUE DANS LA PHOTO (voir lib/teinte) :
 *  une pièce bordeaux fait un monde bordeaux, une pièce sable un monde
 *  sable, sans que la boutique ait à saisir quoi que ce soit.
 *
 *  LE GLISSEMENT EST DU `scroll-snap`, pas une bibliothèque : le
 *  navigateur le fait nativement, à la bonne vitesse, avec l'inertie
 *  du système. Aucun kilo-octet téléchargé pour ça.
 */

/** Le monde d'une pièce : fond teinté, photo plein cadre, nom immense. */
function Monde({
  produit,
  rang,
  total,
}: {
  produit: Product;
  rang: number;
  total: number;
}) {
  const [teinte, setTeinte] = useState<string | null>(null);
  const photo = produit.images[0] ?? produit.thumbnails?.[0];

  useEffect(() => {
    if (!photo) return;
    let vivant = true;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      const lu = teinteMoyenne(image);
      if (vivant && lu) setTeinte(lu.teinte);
    };
    image.src = photo;
    return () => {
      vivant = false;
    };
  }, [photo]);

  /* Deux mots : le premier droit, le second en italique. C'est la
     signature typographique des trois vidéos, et elle tient en une
     ligne de code plutôt qu'en une police de plus à télécharger. */
  const mots = produit.name.split(' ');
  const premier = mots[0] ?? produit.name;
  const reste = mots.slice(1).join(' ');

  return (
    <section
      className="relative isolate flex h-[100svh] shrink-0 snap-start items-end overflow-hidden"
      style={{
        backgroundColor: teinte
          ? `color-mix(in srgb, ${teinte} 62%, #17110F)`
          : '#2A1520',
      }}
    >
      {photo && (
        <img
          src={photo}
          alt=""
          aria-hidden
          className="absolute inset-0 -z-20 size-full object-cover opacity-80"
        />
      )}
      {/* Le mot fantôme, à moitié derrière la pièce. */}
      <span
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[38%] -z-10 w-full -translate-x-1/2 -translate-y-1/2 text-center font-serif text-[21vw] font-medium uppercase leading-none tracking-tight text-white/10 mix-blend-overlay"
      >
        {premier}
      </span>
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgba(14,6,10,0.92),rgba(14,6,10,0.35)_42%,rgba(14,6,10,0)_72%)]"
      />

      <div className="container-page relative z-10 pb-20 sm:pb-24">
        <p className="text-[10.5px] uppercase tracking-[0.42em] text-white/60">
          {String(rang).padStart(2, '0')} — {String(total).padStart(2, '0')}
        </p>
        <h2 className="mt-4 max-w-[9ch] font-serif text-[52px] font-medium leading-[0.92] text-white sm:text-[86px]">
          {premier}
          {reste && (
            <>
              <br />
              <em className="font-light italic text-[#F4C7D3]">{reste}</em>
            </>
          )}
        </h2>
        <p className="mt-5 text-[15px] tabular-nums text-white/80">{formatFcfa(produit.price)}</p>
        <Link
          to={`/produit/${produit.slug}`}
          className="press mt-7 inline-flex items-center gap-3 rounded-full bg-white/95 px-7 py-3.5 text-[11.5px] font-bold uppercase tracking-[0.18em] text-ink"
        >
          Voir la pièce <ArrowRight className="size-4" />
        </Link>
      </div>
    </section>
  );
}

export function EssaiD() {
  const { products } = useProducts();
  const piste = useRef<HTMLDivElement | null>(null);
  useSeo({ title: 'Proposition D — Défilé', description: "Proposition d'accueil." });

  const pieces = products.filter((p) => (p.images[0] ?? p.thumbnails?.[0])).slice(0, 6);

  return (
    <div className="bg-[#17110F]">
      <BandeauEssai lettre="D" nom="Défilé" />
      {/* Les pétales de la maison, déjà écrites, posées par-dessus. */}
      <PetalesRoses />

      {/*
        Un conteneur qui AIMANTE chaque monde. `h-[100svh]` et non `100vh` :
        sur un téléphone, la barre d'adresse mange une bande de vh, et le
        monde suivant dépassait de quarante pixels en bas.
      */}
      <div
        ref={piste}
        className="h-[100svh] snap-y snap-mandatory overflow-y-auto overscroll-contain"
      >
        {/* L'ouverture : le nom de la maison, et l'invitation à glisser. */}
        <section className="relative flex h-[100svh] snap-start flex-col items-center justify-center bg-[#17110F] text-center">
          <p className="text-[10.5px] uppercase tracking-[0.46em] text-[#E296A9]">{BRAND.city}</p>
          <h1 className="mt-6 font-serif text-[16vw] font-medium leading-[0.86] text-white sm:text-[9vw]">
            Afaura
            <br />
            <em className="font-light italic text-[#F4C7D3]">Luméa</em>
          </h1>
          <p className="mt-7 max-w-[22ch] text-[14.5px] leading-relaxed text-white/60">
            {BRAND.tagline}
          </p>
          <span className="absolute bottom-10 text-[10.5px] uppercase tracking-[0.3em] text-white/40">
            Glissez vers le haut
          </span>
        </section>

        {pieces.map((p, i) => (
          <Monde key={p.id} produit={p} rang={i + 1} total={pieces.length} />
        ))}

        {/* La sortie : pour celles qui veulent tout voir d'un coup. */}
        <section className="flex h-[100svh] snap-start flex-col items-center justify-center bg-[#17110F] px-6 text-center">
          <h2 className="max-w-[14ch] font-serif text-[34px] leading-tight text-white sm:text-[54px]">
            Tout le reste vous attend.
          </h2>
          <Link
            to="/boutique"
            className="press mt-9 inline-flex items-center gap-3 rounded-full border border-[#E296A9]/45 px-8 py-4 text-[11.5px] font-bold uppercase tracking-[0.2em] text-white"
          >
            Le catalogue <ArrowRight className="size-4" />
          </Link>
        </section>
      </div>
    </div>
  );
}
