import { useEffect, useState } from 'react';
import { db } from '@/src/services';

/**
 * Une image de décor, demandée APRÈS le premier affichage.
 *
 * C'est tout l'intérêt de la ranger hors des réglages : la page s'affiche
 * d'abord — avec son dégradé, qui n'attend rien — puis la photo arrive et
 * se fond dedans. Une cliente sur un réseau lent voit donc la boutique
 * tout de suite, et la photo quand elle peut.
 *
 * Les autres pages ne la demandent jamais : elles n'appellent pas ce
 * crochet.
 */
export function useSiteImage(cle: string): string | null {
  const [image, setImage] = useState<string | null>(null);

  useEffect(() => {
    let vivant = true;
    db.getSiteImage(cle)
      .then((valeur) => {
        if (vivant) setImage(valeur);
      })
      .catch(() => {
        /* Pas de photo, ou serveur muet : la page garde son dégradé. Ce
           n'est pas une panne à signaler à une cliente. */
      });
    return () => {
      vivant = false;
    };
  }, [cle]);

  return image;
}

/** Le nom de la photo d'arrière-plan de l'accueil, écrit une seule fois. */
export const IMAGE_ACCUEIL = 'accueil';
