import { useEffect, useRef, type ReactNode } from 'react';
import { useReveal } from '@/src/hooks/useReveal';
import { cn } from '@/src/lib/cn';

/**
 * ═════════════════════════════════════════════════════════════
 *  L'ENCRE — la signature visuelle d'Afaura Luméa
 * ═════════════════════════════════════════════════════════════
 *
 *  D'OÙ ÇA VIENT. La seule chose du site qu'Awa aime sans réserve,
 *  c'est l'entrée : son nom qui S'ÉCRIT, lettre après lettre, pendant
 *  qu'une voix l'accueille. Tout le reste était emprunté à d'autres
 *  boutiques.
 *
 *  LA RÈGLE QU'ON EN TIRE. Chez Afaura, rien n'apparaît : tout se
 *  trace. Les titres sont soulignés d'un trait qui se dessine, les
 *  photos sont encadrées d'un filet qu'une main vient poser autour
 *  d'elles. La maison écrit — c'est sa manière, et elle n'appartient
 *  qu'à elle.
 *
 *  POURQUOI ÇA NE SE COPIE PAS. Ce n'est pas un effet acheté : les
 *  tracés sont des courbes dessinées à la main, volontairement
 *  irrégulières, et l'animation est la longueur du trait qui se
 *  remplit. Une autre boutique qui reprendrait l'idée n'aurait pas
 *  CES courbes-là.
 *
 *  CE QUE ÇA COÛTE. Rien à télécharger : des chemins SVG de quelques
 *  centaines d'octets, animés par le navigateur, une seule fois, puis
 *  l'observateur se libère. Qui a demandé moins d'animations voit le
 *  trait déjà tracé — le dessin reste, c'est le geste qui disparaît.
 */

/* ───────────────────────────────────────────────────────────────
   LE TRAIT QUI S'ÉCRIT
   Sous un titre. Une ondulation et un petit rappel en dessous,
   comme un paraphe. Les deux se tracent l'un après l'autre.
   ─────────────────────────────────────────────────────────────── */
export function TraitEcrit({
  largeur = 'w-[190px]',
  couleur = 'text-brand',
  className,
}: {
  largeur?: string;
  couleur?: string;
  className?: string;
}) {
  const ref = useReveal<HTMLSpanElement>(140);

  return (
    <span ref={ref} aria-hidden="true" className={cn('encre-trait block', largeur, couleur, className)}>
      <svg viewBox="0 0 240 18" fill="none" className="w-full">
        <path
          d="M3 11C46 4.2 92 13.4 134 7.6c28-3.9 72-5.1 103-0.4"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          className="encre-trait-second"
          d="M150 16c22-2.2 50-3.1 84-1.4"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
          opacity="0.55"
        />
      </svg>
    </span>
  );
}

/* ───────────────────────────────────────────────────────────────
   LE CADRE TRACÉ
   Un filet qu'une main pose autour d'une photo : les côtés ne sont
   pas droits et les angles ne sont pas carrés. Le trait garde son
   épaisseur quelle que soit la taille du cadre — sans quoi il
   s'épaissirait sur une grande photo et disparaîtrait sur une
   petite (c'est à ça que sert `non-scaling-stroke`).
   ─────────────────────────────────────────────────────────────── */
export function CadreTrace({
  children,
  couleur = 'text-gold',
  decalage = 10,
  className,
}: {
  children: ReactNode;
  couleur?: string;
  /** Combien de pixels le cadre dépasse de la photo, de chaque côté. */
  decalage?: number;
  className?: string;
}) {
  const ref = useReveal<HTMLDivElement>(260);
  const trace = useRef<SVGPathElement | null>(null);

  /*
   * LA LONGUEUR DU TRAIT SE MESURE, ELLE NE SE DEVINE PAS.
   *
   * Le trait garde une épaisseur constante quelle que soit la taille du
   * cadre (`non-scaling-stroke`). Conséquence peu intuitive : le
   * pointillé qui sert à « dessiner » le trait se compte alors en
   * PIXELS D'ÉCRAN, pas dans le repère de 100 × 100 du dessin. Une
   * valeur écrite en dur dans la feuille de style couvrait 400 px là
   * où le tour d'une photo d'accueil en fait plus de trois mille : le
   * trait s'arrêtait au milieu du bord haut et les deux autres côtés
   * ne se dessinaient jamais.
   *
   * On mesure donc le tour réel après le rendu, et on le remesure si la
   * fenêtre change de taille — sinon un passage en paysage laisserait
   * un cadre incomplet.
   */
  useEffect(() => {
    const boite = ref.current;
    const path = trace.current;
    if (!boite || !path) return;

    const ajuster = () => {
      const r = boite.getBoundingClientRect();
      if (r.width === 0) return;
      const tour = Math.ceil(2 * (r.width + r.height + decalage * 4)) + 40;
      path.style.strokeDasharray = `${tour}`;
      // Tant que l'animation n'est pas lancée, le trait reste caché.
      if (!boite.classList.contains('is-visible')) {
        path.style.strokeDashoffset = `${tour}`;
      }
      path.style.setProperty('--encre-tour', `${tour}`);
    };

    ajuster();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(ajuster);
    ro.observe(boite);
    return () => ro.disconnect();
  }, [ref, decalage]);

  return (
    <div ref={ref} className={cn('encre-cadre relative', className)}>
      {children}
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className={cn('pointer-events-none absolute', couleur)}
        style={{
          top: -decalage,
          left: -decalage,
          width: `calc(100% + ${decalage * 2}px)`,
          height: `calc(100% + ${decalage * 2}px)`,
        }}
      >
        <path
          ref={trace}
          d="M2.4 3.1C25 1.5 61 2.6 97.3 2.1c1.5 23 0.6 61 0.9 95.4C70 98.9 34 97.7 2.8 98.2c-1.4-28-0.6-66-0.4-95.1Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}

/* ───────────────────────────────────────────────────────────────
   LE PARAPHE
   Une étoile à quatre branches, dessinée d'un trait, qui sert de
   ponctuation entre deux idées. Remplace les trois petits points
   ou la ligne grise qu'on met partout.
   ─────────────────────────────────────────────────────────────── */
export function Paraphe({ className }: { className?: string }) {
  const ref = useReveal<HTMLDivElement>(80);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn('encre-paraphe flex items-center justify-center gap-3', className)}
    >
      <span className="encre-paraphe-filet h-px w-14 bg-gold/45" />
      <svg viewBox="0 0 24 24" fill="none" className="size-3.5 text-gold">
        <path
          d="M12 1.6c1 5.6 3.4 8.6 10.4 10.4-7 1.8-9.4 4.8-10.4 10.4-1-5.6-3.4-8.6-10.4-10.4C8.6 10.2 11 7.2 12 1.6Z"
          fill="currentColor"
        />
      </svg>
      <span className="encre-paraphe-filet h-px w-14 bg-gold/45" />
    </div>
  );
}
