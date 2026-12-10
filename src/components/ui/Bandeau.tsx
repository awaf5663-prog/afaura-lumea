import { cn } from '@/src/lib/cn';

/**
 * ─────────────────────────────────────────────────────────────
 *  LE BANDEAU DÉFILANT
 * ─────────────────────────────────────────────────────────────
 *  Une bande étroite qui fait glisser quelques mots sans fin.
 *
 *  Ce qu'elle dit doit être VRAI et stable : le nom de la maison, les
 *  services proposés, la ville. Jamais une promesse de délai, de stock
 *  ou de promotion — une bande qui tourne en boucle est le dernier
 *  endroit où l'on pense à corriger une information périmée.
 *
 *  La suite est écrite deux fois : la piste recule de la moitié de sa
 *  largeur, donc la seconde copie arrive pile où la première part. La
 *  copie en double est masquée aux lecteurs d'écran, qui n'entendent
 *  la liste qu'une fois.
 */
export function Bandeau({
  mots,
  ton = 'fonce',
  className,
}: {
  mots: string[];
  /** `fonce` : bande bordeaux sur la page. `clair` : l'inverse. */
  ton?: 'fonce' | 'clair';
  className?: string;
}) {
  if (mots.length === 0) return null;

  const suite = (cache: boolean) => (
    <ul
      aria-hidden={cache || undefined}
      className="flex shrink-0 items-center gap-0"
    >
      {mots.map((mot, i) => (
        <li key={`${mot}-${i}`} className="flex items-center">
          <span className="whitespace-nowrap px-5 text-[11px] uppercase tracking-[0.26em]">
            {mot}
          </span>
          <span
            aria-hidden="true"
            className={cn(
              'size-[3px] rounded-full',
              ton === 'fonce' ? 'bg-ivory/40' : 'bg-brand/30',
            )}
          />
        </li>
      ))}
    </ul>
  );

  return (
    <div
      className={cn(
        'overflow-hidden py-2.5',
        ton === 'fonce' ? 'bg-rosedark text-ivory/85' : 'bg-cream text-brand',
        className,
      )}
    >
      <div className="bandeau-piste">
        {suite(false)}
        {suite(true)}
      </div>
    </div>
  );
}
