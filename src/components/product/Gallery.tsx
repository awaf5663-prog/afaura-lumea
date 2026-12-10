import { CadreTrace } from '@/src/components/brand/Encre';
import { useEffect, useRef } from 'react';
import { cn } from '@/src/lib/cn';

/**
 * Galerie produit.
 *
 * Sur téléphone, on fait défiler les photos au doigt : un simple conteneur à
 * défilement horizontal avec accrochage, plutôt qu'un carrousel en JavaScript.
 * C'est le geste que les clientes connaissent déjà, et ça reste fluide sur une
 * connexion mobile.
 *
 * L'index est piloté par le parent : sur une fiche « Pièce unique », faire
 * défiler sélectionne le modèle correspondant, et choisir un modèle amène sa
 * photo. Les deux sens fonctionnent.
 */
export function Gallery({
  images,
  alt,
  labels,
  activeIndex,
  onIndexChange,
  cadrage = 'portrait',
}: {
  images: string[];
  alt: string;
  /**
   * `portrait` : la photo remplit le cadre, quitte à rogner — un voile porté.
   * `carre` : la photo entière tient dans un carré — un article photographié
   * sur fond neutre, qu'on ne peut pas rogner sans lui couper un bout.
   */
  cadrage?: 'portrait' | 'carre';
  /** Libellé de chaque photo (nom du modèle), affiché sous la galerie. */
  labels?: string[];
  activeIndex: number;
  onIndexChange: (index: number) => void;
}) {
  const list = images.length > 0 ? images : [''];
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  /**
   * Position visée par un défilement programmé.
   *
   * Tant qu'elle n'est pas atteinte, les événements de défilement sont ignorés :
   * l'animation traverse les photos intermédiaires, et les prendre pour un geste
   * de la cliente ferait osciller la galerie sans fin. Un simple délai fixe ne
   * suffit pas — un saut de la photo 1 à la photo 9 dure bien plus longtemps
   * qu'un saut d'une photo à la suivante.
   */
  const pending = useRef<number | null>(null);
  const bandeRef = useRef<HTMLDivElement | null>(null);

  // Le parent change de modèle : on amène la photo correspondante.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const target = activeIndex * scroller.clientWidth;
    const distance = Math.abs(scroller.scrollLeft - target);
    if (distance < 8) {
      pending.current = null;
      return;
    }
    pending.current = target;
    // Au-delà de deux photos, l'animation devient longue et donne le tournis :
    // on saute directement.
    const smooth = distance <= scroller.clientWidth * 2;
    scroller.scrollTo({ left: target, behavior: smooth ? 'smooth' : 'auto' });
    // Filet de sécurité si l'animation n'arrive jamais au bout (onglet en
    // arrière-plan, animations désactivées) : on ne reste pas bloqué.
    const timer = window.setTimeout(() => {
      pending.current = null;
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [activeIndex]);

  /*
   * La vignette active vient se montrer dans sa bande.
   *
   * Sur une fiche à soixante-dix photos, la vignette de la teinte choisie est
   * loin hors de la bande : sans cela, rien ne dirait où l'on est. On déplace
   * la BANDE seulement, jamais la page — `scrollIntoView` aurait emmené la
   * fiche entière avec lui.
   */
  useEffect(() => {
    const bande = bandeRef.current;
    const vignette = bande?.children[activeIndex] as HTMLElement | undefined;
    if (!bande || !vignette) return;
    const gauche = vignette.offsetLeft;
    const droite = gauche + vignette.offsetWidth;
    const doux = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const aller = (left: number) => bande.scrollTo({ left, behavior: doux ? 'smooth' : 'auto' });
    if (gauche < bande.scrollLeft + 8) aller(gauche - 8);
    else if (droite > bande.scrollLeft + bande.clientWidth - 8)
      aller(droite - bande.clientWidth + 8);
  }, [activeIndex]);

  // La cliente fait défiler : on remonte le modèle atteint.
  const handleScroll = () => {
    const scroller = scrollerRef.current;
    if (!scroller || scroller.clientWidth === 0) return;
    if (pending.current !== null) {
      if (Math.abs(scroller.scrollLeft - pending.current) < 8) pending.current = null;
      return;
    }
    const index = Math.round(scroller.scrollLeft / scroller.clientWidth);
    if (index !== activeIndex && index >= 0 && index < list.length) onIndexChange(index);
  };

  // La cliente pose le doigt sur la galerie : elle reprend la main, même si une
  // animation était en cours.
  const handlePointerDown = () => {
    pending.current = null;
  };

  const single = list.length === 1;
  /*
   * Les points de position ne valent que tant qu'on peut les compter d'un
   * coup d'œil. Soixante-dix points déborderaient de la photo et ne diraient
   * plus rien : la ligne « Teinte n° 32 — 6 sur 70 », sous la galerie, est
   * alors le seul repère utile.
   */
  const points = !single && list.length <= 8;

  return (
    /*
     * `min-w-0` : sans lui, la galerie est un élément de grille dont la largeur
     * minimale est calculée sur son contenu. Passé un certain nombre de photos,
     * elle déborde de sa colonne, le téléphone dézoome pour tout faire tenir, et
     * toute la fiche produit rétrécit. Le défilement horizontal doit rester à
     * l'intérieur de la galerie, jamais sur la page.
     */
    /*
     * Le filet d'or entoure la galerie, pas chaque photo : on encadre la
     * pièce, pas le diaporama. Les 10 px de marge intérieure lui laissent
     * la place de déborder sans être coupé par la colonne.
     */
    <div className="min-w-0 px-2.5 pt-2.5">
      <CadreTrace decalage={9} className="relative">
      <div className="relative overflow-hidden rounded-[--radius-lg] bg-blush">
        <div
          ref={scrollerRef}
          onScroll={handleScroll}
          onPointerDown={handlePointerDown}
          className={cn(
            'no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain',
            single && 'overflow-x-hidden',
          )}
        >
          {list.map((image, index) => (
            <div
            key={`${image}-${index}`}
            /*
              Le format 4/5 est celui des photos. Sans plafond, il donne une
              image de 720 px de haut sur un ordinateur portable : la photo
              remplit l'écran, et les vignettes comme le bouton « Ajouter au
              panier » passent sous la ligne de flottaison.
            */
            className={cn(
              'w-full shrink-0 snap-center max-h-[56vh] sm:max-h-none lg:max-h-[min(68vh,600px)]',
              // Fond rose crème et fondu du blanc pour les packshots : même
              // traitement que sur les vignettes de la boutique.
              cadrage === 'carre' ? 'isolate aspect-square bg-white' : 'aspect-[4/5]',
            )}
          >
              {image ? (
                <img
                  src={image}
                  alt={labels?.[index] ? `${alt} — ${labels[index]}` : alt}
                  className={cn(
                    'size-full',
                    cadrage === 'carre' ? 'object-contain p-3 mix-blend-multiply' : 'object-cover',
                  )}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  draggable={false}
                />
              ) : (
                /* Même principe que sur la vignette : on ne s'excuse pas en
                   petit gris, on tient la place proprement. */
                <div className="grid size-full place-items-center bg-white px-6 text-center">
                  <span className="font-display text-[20px] leading-tight text-mauve">{alt}</span>
                </div>
              )}
            </div>
          ))}
        </div>

        {points && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
            <div className="flex items-center gap-1.5 rounded-full bg-ink/45 px-2.5 py-1.5 backdrop-blur-sm">
              {list.map((_, index) => (
                <span
                  key={index}
                  className={cn(
                    'block size-1.5 rounded-full transition-all duration-300',
                    index === activeIndex ? 'w-4 bg-ivory' : 'bg-ivory/55',
                  )}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {!single && (
        <>
          <p className="mt-2.5 text-center text-[12.5px] text-stone" aria-live="polite">
            {labels?.[activeIndex]
              ? `${labels[activeIndex]} — ${activeIndex + 1} sur ${list.length}`
              : `Photo ${activeIndex + 1} sur ${list.length}`}
          </p>

          <div ref={bandeRef} className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
            {list.map((image, index) => (
              <button
                key={`${image}-thumb-${index}`}
                type="button"
                onClick={() => onIndexChange(index)}
                aria-label={labels?.[index] ? `Voir ${labels[index]}` : `Voir la photo ${index + 1}`}
                aria-current={activeIndex === index}
                className={cn(
                  'press size-16 shrink-0 overflow-hidden rounded-[--radius-xs] border-2 transition-colors',
                  activeIndex === index ? 'border-mauve' : 'border-transparent',
                )}
              >
                <img
                  src={image}
                  alt=""
                  className={cn(
                    'size-full',
                    cadrage === 'carre' ? 'bg-white object-contain' : 'object-cover',
                  )}
                  loading="lazy"
                />
              </button>
            ))}
          </div>
        </>
      )}
      </CadreTrace>
    </div>
  );
}
