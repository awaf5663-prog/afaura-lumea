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
 *  ── LES LOGOS ──
 *
 *  Ce sont les icônes officielles des quatre boutiques, détourées du
 *  fond sur lequel elles étaient prises et ramenées au même carré aux
 *  angles arrondis, pour qu'elles s'alignent au lieu de se bousculer.
 *  Celle de Temu portait la pastille rouge des notifications du
 *  téléphone : elle a été effacée, elle n'appartient pas au logo.
 *
 *  Le NOM reste écrit à côté du logo. À 40 px, un « S » blanc sur noir
 *  ou un idéogramme ne se reconnaissent pas d'un coup d'œil — et une
 *  cliente qui cherche sa boutique doit la trouver en une seconde.
 *  Le logo est donc décoratif (`aria-hidden`) : ce qui est lu, et ce
 *  qu'annonce un lecteur d'écran, c'est le nom.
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
                className="press group flex h-[64px] items-center justify-center gap-2.5 rounded-[14px] border border-blush bg-rosecreme px-3 transition-colors hover:border-brand hover:bg-cream sm:h-[72px]"
              >
                {marque.logo && (
                  <img
                    src={marque.logo}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    width={128}
                    height={128}
                    className="size-9 shrink-0 rounded-[10px] object-contain sm:size-10"
                  />
                )}
                <span className="truncate font-display text-[16px] leading-none text-brand sm:text-[18px]">
                  {marque.nom}
                </span>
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
