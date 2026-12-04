import { ChevronDown } from 'lucide-react';
import { useId, useState } from 'react';
import { cn } from '@/src/lib/cn';

/**
 * Une section d'administration qui se replie.
 *
 * Les Réglages tenaient sur près de 3 800 pixels de haut sur un téléphone :
 * six sections à la suite, qu'il fallait traverser en entier pour atteindre
 * la dernière. Repliées, les mêmes six tiennent sur un écran.
 *
 * Le résumé est ce qui rend le repli acceptable : une section fermée dit
 * déjà ce qu'elle contient — le numéro enregistré, le nombre d'avis, les
 * tarifs fixés. On n'ouvre que pour changer quelque chose, pas pour
 * vérifier.
 *
 * Fermées par défaut, et de la même façon sur téléphone, tablette et
 * ordinateur : une interface qui se réorganise selon la taille de l'écran
 * s'apprend deux fois.
 */
export function CarteRepliable({
  titre,
  resume,
  ouverteParDefaut = false,
  children,
}: {
  titre: string;
  /** Une ligne qui dit l'essentiel sans ouvrir. */
  resume?: string;
  ouverteParDefaut?: boolean;
  children: React.ReactNode;
}) {
  const [ouverte, setOuverte] = useState(ouverteParDefaut);
  const id = useId();

  return (
    <section className="overflow-hidden rounded-[--radius-lg] border border-line bg-white">
      <h3>
        <button
          type="button"
          onClick={() => setOuverte((v) => !v)}
          aria-expanded={ouverte}
          aria-controls={id}
          className="press flex w-full items-center gap-3 p-5 text-left"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-[18px] leading-tight">{titre}</span>
            {resume && (
              <span className="mt-1 block font-sans text-[12.5px] leading-snug text-stone">{resume}</span>
            )}
          </span>
          <ChevronDown
            aria-hidden
            className={cn(
              'size-5 shrink-0 text-stone transition-transform duration-200',
              ouverte && 'rotate-180',
            )}
          />
        </button>
      </h3>
      {/* Le contenu n'est pas seulement masqué : il est retiré du document.
          Une section fermée ne doit pas garder un champ atteignable à la
          tabulation, ni être lue par un lecteur d'écran. */}
      {ouverte && (
        <div id={id} className="border-t border-line p-5">
          {children}
        </div>
      )}
    </section>
  );
}
