import { cn } from '@/src/lib/cn';

/**
 * Le bord ondulé qui sépare deux bandes de couleur.
 *
 * Purement décoratif : `aria-hidden`, aucune hauteur de texte, rien à
 * lire. La couleur est celle de la bande qui vient APRÈS les bosses —
 * c'est elle qui vient mordre dans l'autre.
 */
export function Feston({
  couleur = '#FAF3F4',
  sens = 'bas',
  className,
}: {
  couleur?: string;
  /** `bas` : les bosses pointent vers le bas. `haut` : vers le haut. */
  sens?: 'bas' | 'haut';
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn('feston w-full', sens === 'haut' && 'feston-haut', className)}
      style={{ ['--feston-couleur' as string]: couleur }}
    />
  );
}
