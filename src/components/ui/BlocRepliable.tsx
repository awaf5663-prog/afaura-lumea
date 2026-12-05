import { ChevronDown } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';

/**
 * ─────────────────────────────────────────────────────────────
 *  UN BLOC QU'ON OUVRE EN APPUYANT
 * ─────────────────────────────────────────────────────────────
 *  Le titre reste toujours visible, la flèche dit s'il y a autre chose
 *  dessous, et le détail ne prend de la place que quand on le demande.
 *
 *  POURQUOI. La page des services faisait 6 052 pixels sur un téléphone
 *  de 664, l'accueil 8 914 : neuf et treize écrans à traverser. Les
 *  explications sont justes, mais elles séparent la cliente de ce qu'elle
 *  est venue chercher. Pliées, elles restent à une pression.
 *
 *  CE QUI SE CACHE RESTE DANS LA PAGE. Le contenu replié n'est pas
 *  retiré du document : il porte l'attribut `hidden`. Trois conséquences,
 *  toutes voulues :
 *    • Google le lit — une explication tarifaire repliée reste indexée,
 *      ce qui ne serait pas vrai si on la retirait du document ;
 *    • la tabulation et les lecteurs d'écran l'ignorent tant qu'il est
 *      fermé : on ne tombe pas dans un champ invisible ;
 *    • il ne coûte aucune hauteur.
 *
 *  La classe `hidden` accompagne l'attribut : une classe d'affichage
 *  posée par ailleurs sur l'élément l'emporterait sinon sur la feuille de
 *  style du navigateur, et le bloc « caché » s'afficherait quand même.
 *
 *  L'ADMINISTRATION A SON PROPRE REPLI (`admin/CarteRepliable`), qui lui
 *  retire bel et bien le contenu du document : là-bas il n'y a rien à
 *  indexer, et un formulaire absent vaut mieux qu'un formulaire caché.
 */
export function BlocRepliable({
  titre,
  resume,
  icone,
  taille = 'rubrique',
  ouverteParDefaut = false,
  children,
}: {
  /** Toujours visible, même replié. */
  titre: ReactNode;
  /** Une ligne de contexte, visible elle aussi. Facultative. */
  resume?: ReactNode;
  /** Petit pictogramme devant le titre. Facultatif. */
  icone?: ReactNode;
  /** `rubrique` : une carte dans une grille. `section` : un pan de page. */
  taille?: 'rubrique' | 'section';
  ouverteParDefaut?: boolean;
  children: ReactNode;
}) {
  const [ouverte, setOuverte] = useState(ouverteParDefaut);
  const id = useId();

  const section = taille === 'section';
  const Titre = section ? 'h2' : 'h3';

  return (
    <div
      className={
        section
          ? 'border-t border-line pt-6'
          : 'rounded-[--radius-md] border border-mauve/20 bg-cream/70'
      }
    >
      <Titre className={section ? 'm-0' : 'm-0 text-[14px] font-medium'}>
        <button
          type="button"
          aria-expanded={ouverte}
          aria-controls={id}
          onClick={() => setOuverte((v) => !v)}
          className={[
            'press flex w-full cursor-pointer items-start gap-3 text-left',
            section ? 'py-1' : 'p-4',
          ].join(' ')}
        >
          <span className="min-w-0 flex-1">
            <span
              className={[
                'flex items-center gap-2',
                section
                  ? 'font-serif text-[23px] leading-tight text-ink sm:text-[30px]'
                  : 'text-[14px] font-medium text-rosedark',
              ].join(' ')}
            >
              {icone}
              <span className="min-w-0">{titre}</span>
            </span>
            {resume && (
              <span
                className={[
                  'mt-1 block font-sans leading-snug text-stone',
                  section ? 'text-[13px]' : 'text-[12px]',
                ].join(' ')}
              >
                {resume}
              </span>
            )}
          </span>
          <ChevronDown
            aria-hidden
            className={[
              'mt-0.5 shrink-0 text-mauve transition-transform duration-200 motion-reduce:transition-none',
              section ? 'size-6' : 'size-[18px]',
              ouverte ? 'rotate-180' : '',
            ].join(' ')}
            strokeWidth={2}
          />
        </button>
      </Titre>

      <div
        id={id}
        hidden={!ouverte}
        className={[
          ouverte ? '' : 'hidden',
          section ? 'mt-5' : 'border-t border-mauve/15 px-4 py-3.5',
        ].join(' ')}
      >
        {children}
      </div>
    </div>
  );
}
