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
/*
 * Une demande par clé et par visite, pas une par écran.
 *
 * Le logo est réclamé par l'en-tête ET par la pastille de l'accueil.
 * Sans ce répertoire, deux composants affichés en même temps feraient
 * deux appels pour la même image.
 */
const enCours = new Map<string, Promise<string | null>>();

const demander = (cle: string): Promise<string | null> => {
  const dejaDemande = enCours.get(cle);
  if (dejaDemande) return dejaDemande;
  const promesse = db.getSiteImage(cle).catch(() => null);
  enCours.set(cle, promesse);
  return promesse;
};

export function useSiteImage(cle: string): string | null {
  const [image, setImage] = useState<string | null>(null);

  useEffect(() => {
    let vivant = true;
    demander(cle).then((valeur) => {
      if (vivant) setImage(valeur);
    });
    return () => {
      vivant = false;
    };
  }, [cle]);

  return image;
}

/**
 * Les emplacements d'images du site, nommés une seule fois.
 *
 * Une faute de frappe sur l'une de ces clés ne casse rien et ne se voit
 * pas : l'administration déposerait l'image sous un nom que la page ne
 * demande jamais. D'où la constante.
 */
export const IMAGE_ACCUEIL = 'accueil';
export const IMAGE_LOGO = 'logo';
export const IMAGE_HISTOIRE = 'histoire';
export const IMAGE_FOND_SITE = 'fond-site';
