import { useEffect, useRef, useState } from 'react';
import { Link } from '@/src/lib/router';
import { formatFcfa } from '@/src/lib/format';
import type { Product } from '@/src/types';

/**
 * ─────────────────────────────────────────────────────────────
 *  PIÈCES COMMUNES AUX TROIS ESSAIS D'ACCUEIL
 * ─────────────────────────────────────────────────────────────
 *  Ces pages ne sont PAS la boutique : ce sont trois propositions
 *  d'accueil, ouvrables à part, pour qu'Awa regarde sur son téléphone
 *  avant qu'on ne touche à quoi que ce soit. Rien ici n'est importé par
 *  la boutique, et rien ne s'affiche sans qu'on tape l'adresse.
 *
 *  Elles affichent les VRAIS articles et les VRAIES photos : juger une
 *  maquette remplie de faux produits ne dit rien de ce que ça donnera.
 */

/** Une pièce, nue : la photo, le nom, le prix. Rien d'autre. */
export function PieceNue({ produit, ratio = 'aspect-[3/4]' }: { produit: Product; ratio?: string }) {
  const photo = produit.images[0] ?? produit.thumbnails?.[0];
  return (
    <Link to={`/produit/${produit.slug}`} className="group block">
      <div className={`${ratio} overflow-hidden bg-cream`}>
        {photo && (
          <img
            src={photo}
            alt={produit.name}
            loading="lazy"
            className="size-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        )}
      </div>
      <p className="mt-3 font-serif text-[15px] text-ink">{produit.name}</p>
      <p className="mt-0.5 text-[13px] tabular-nums text-stone">{formatFcfa(produit.price)}</p>
    </Link>
  );
}

/**
 * Le défilement, en une valeur entre 0 et 1.
 *
 * Sert aux effets de profondeur de l'essai C. Il se fige à 0 quand le
 * téléphone est réglé sur « animations réduites » : une parallaxe est
 * précisément ce que ce réglage demande d'éteindre.
 */
export function useDefilement(): number {
  const [valeur, setValeur] = useState(0);
  useEffect(() => {
    try {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    } catch {
      /* navigateur sans matchMedia */
    }
    let brut = 0;
    let enAttente = false;
    const sur = () => {
      brut = window.scrollY;
      if (enAttente) return;
      enAttente = true;
      /* Une seule mise à jour par image : écouter le défilement sans
         cela repeint des dizaines de fois par seconde pour rien. */
      requestAnimationFrame(() => {
        setValeur(Math.min(1, brut / Math.max(1, window.innerHeight)));
        enAttente = false;
      });
    };
    window.addEventListener('scroll', sur, { passive: true });
    return () => window.removeEventListener('scroll', sur);
  }, []);
  return valeur;
}

/** Un bandeau discret qui rappelle qu'on regarde une proposition. */
export function BandeauEssai({ lettre, nom }: { lettre: string; nom: string }) {
  return (
    <div className="sticky top-0 z-[90] bg-ink px-4 py-2 text-center text-[11.5px] font-medium tracking-wide text-ivory">
      Proposition {lettre} · {nom} — ceci n'est pas la boutique en ligne
      <Link to="/essai" className="ml-3 underline underline-offset-2">
        voir les autres
      </Link>
    </div>
  );
}

/** Apparition au défilement, sans bibliothèque. */
export function Apparait({ children, delai = 0 }: { children: React.ReactNode; delai?: number }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [vu, setVu] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const o = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          setVu(true);
          o.disconnect();
        }
      },
      { rootMargin: '-10% 0px' },
    );
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delai}ms` }}
      className={`transition-all duration-700 motion-reduce:transition-none ${
        vu ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
      }`}
    >
      {children}
    </div>
  );
}
