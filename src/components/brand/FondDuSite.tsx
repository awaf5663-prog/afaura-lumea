import { IMAGE_FOND_SITE, useSiteImage } from '@/src/hooks/useSiteImage';

/**
 * ─────────────────────────────────────────────────────────────
 *  LE FOND D'ÉCRAN DU SITE
 * ─────────────────────────────────────────────────────────────
 *  Le motif rose qui habille toute la boutique, derrière les pages.
 *
 *  Trois précautions, qui sont la différence entre un fond et une gêne :
 *
 *    • il est FIXE : il ne défile pas avec la page, sans quoi un motif
 *      marqué donne le tournis au bout de deux écrans ;
 *    • il est ADOUCI — luminosité baissée et voile ivoire par-dessus.
 *      Un motif rose vif à pleine force avale les pétales blancs qui
 *      tombent devant, et fait lutter chaque texte contre lui ;
 *    • il ne reçoit AUCUN clic et reste derrière tout le reste.
 *
 *  Sans image déposée, rien n'est rendu : la boutique garde son ivoire,
 *  exactement comme avant. La page ne dépend donc jamais de lui pour
 *  s'afficher.
 */
export function FondDuSite() {
  const image = useSiteImage(IMAGE_FOND_SITE);
  if (!image) return null;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <img
        src={image}
        alt=""
        className="animate-fade size-full object-cover brightness-[0.97] saturate-[0.72]"
      />
      {/* Le voile ivoire : il garde le motif lisible comme une texture,
          et rend aux cartes d'articles le contraste dont elles ont
          besoin pour se détacher. */}
      <div className="absolute inset-0 bg-ivory/72" />
    </div>
  );
}
