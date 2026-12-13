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
    <section className="overflow-hidden rounded-[22px] border border-[#F4C7D3]/85 bg-white shadow-[0_12px_30px_-18px_rgba(126,30,60,0.12)] transition-colors hover:border-[#E296A9]">
      <h3>
        <button
          type="button"
          onClick={() => setOuverte((v) => !v)}
          aria-expanded={ouverte}
          aria-controls={id}
          className="press flex w-full cursor-pointer items-center gap-3 p-5 text-left transition-colors hover:bg-[#FFF9FA]"
        >
          <span className="min-w-0 flex-1">
            <span className="block font-serif text-[18px] font-semibold leading-tight text-[#3D1220]">
              {titre}
            </span>
            {resume && (
              <span className="mt-1 block font-sans text-[12.5px] leading-snug text-[#8a6470]">
                {resume}
              </span>
            )}
          </span>
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#FCE8EE] text-[#7E1E3C]">
            <ChevronDown
              aria-hidden
              className={cn(
                'size-4 transition-transform duration-200',
                ouverte && 'rotate-180',
              )}
            />
          </span>
        </button>
      </h3>
      {/* Le contenu n'est pas seulement masqué : il est retiré du document.
          Une section fermée ne doit pas garder un champ atteignable à la
          tabulation, ni être lue par un lecteur d'écran. */}
      {ouverte && (
        <div id={id} className="border-t border-[#F4C7D3]/60 bg-[#FFFCFD] p-5">
          {children}
        </div>
      )}
    </section>
  );
}
