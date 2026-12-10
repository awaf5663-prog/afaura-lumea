import { MARQUES } from '@/src/config/site';
import { Link } from '@/src/lib/router';
import { Reveal } from '@/src/components/ui/Reveal';

/**
 * ─────────────────────────────────────────────────────────────
 *  LES BOUTIQUES D'ORIGINE
 * ─────────────────────────────────────────────────────────────
 *  Une cliente arrive avec un panier déjà rempli quelque part. La
 *  première chose qu'elle cherche, c'est SA boutique dans la liste.
 *  Elle était réduite à trois petites pastilles de texte perdues sous
 *  l'accueil ; c'en est maintenant une bande à part entière.
 *
 *  ── POURQUOI PAS LES LOGOS D'ORIGINE, POUR L'INSTANT ──
 *
 *  Les logos de ces boutiques sont orange vif et rouge. Posés sur du
 *  bordeaux et du rose poudré, ils feraient exactement ce que la
 *  bulle WhatsApp verte faisait à l'accueil : une tache. Quand les
 *  fichiers seront là, ils seront affichés en UNE SEULE ENCRE, comme
 *  une page « ils en parlent » — c'est la façon propre de montrer des
 *  marques tierces sans casser la sienne.
 *
 *  En attendant, le nom est écrit dans la typographie de la maison.
 *  Un carré vide aurait été pire que pas de logo du tout.
 *
 *  ── CE QUE ÇA NE DIT PAS ──
 *
 *  Aucun partenariat. La mention « service indépendant, ni SHEIN ni
 *  revendeur officiel » reste au bas de chaque page : montrer où l'on
 *  fait les courses n'est pas prétendre y être affilié.
 */
export function BandeMarques() {
  return (
    <section className="container-page mt-12">
      <Reveal>
        <p className="text-center text-[11px] uppercase tracking-[0.26em] text-stone">
          Tu as déjà rempli ton panier ici ?
        </p>

        <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          {MARQUES.map((marque) => (
            <li key={marque.id}>
              <Link
                to="/shein"
                aria-label={`Faire valider un panier ${marque.nom}`}
                className="press group flex h-[72px] items-center justify-center rounded-[14px] border border-blush bg-rosecreme px-3 transition-colors hover:border-brand hover:bg-cream sm:h-[84px]"
              >
                {marque.logo ? (
                  <img
                    src={marque.logo}
                    alt={marque.nom}
                    loading="lazy"
                    className="max-h-8 w-auto object-contain opacity-80 transition-opacity group-hover:opacity-100"
                  />
                ) : (
                  <span className="font-display text-[19px] leading-none text-brand sm:text-[22px]">
                    {marque.nom}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-4 text-center text-[12.5px] text-stone">
          Une autre boutique ?{' '}
          <Link
            to="/shein"
            className="font-medium text-brand underline decoration-blush decoration-2 underline-offset-4 hover:decoration-brand"
          >
            Envoie quand même ton lien
          </Link>
          .
        </p>
      </Reveal>
    </section>
  );
}
