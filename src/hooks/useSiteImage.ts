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
const cache = new Map<string, string | null>();
const ecouteurs = new Map<string, Set<(valeur: string | null) => void>>();

const demander = (cle: string): Promise<string | null> => {
  if (cache.has(cle)) return Promise.resolve(cache.get(cle) ?? null);
  const dejaDemande = enCours.get(cle);
  if (dejaDemande) return dejaDemande;
  const promesse = db
    .getSiteImage(cle)
    .then((valeur) => {
      cache.set(cle, valeur);
      return valeur;
    })
    .catch(() => null);
  enCours.set(cle, promesse);
  return promesse;
};

/** Met à jour le cache et prévient tous les composants qui affichent cette image. */
export function majSiteImage(cle: string, valeur: string | null): void {
  cache.set(cle, valeur);
  enCours.set(cle, Promise.resolve(valeur));
  ecouteurs.get(cle)?.forEach((cb) => cb(valeur));
}

export function useSiteImage(cle: string): string | null {
  const [image, setImage] = useState<string | null>(() => cache.get(cle) ?? null);

  useEffect(() => {
    let vivant = true;
    const set = ecouteurs.get(cle) ?? new Set<(valeur: string | null) => void>();
    const onUpdate = (valeur: string | null) => {
      if (vivant) setImage(valeur);
    };
    set.add(onUpdate);
    ecouteurs.set(cle, set);

    demander(cle).then((valeur) => {
      if (vivant) setImage(valeur);
    });

    return () => {
      vivant = false;
      set.delete(onUpdate);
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
export const IMAGE_SERVICES = 'services';
export const IMAGE_LOGO = 'logo';
export const IMAGE_HISTOIRE = 'histoire';
export const IMAGE_GROUPAGE = 'groupage';
export const IMAGE_INSTA_1 = 'insta_1';
export const IMAGE_INSTA_2 = 'insta_2';
export const IMAGE_INSTA_3 = 'insta_3';
export const IMAGE_INSTA_4 = 'insta_4';
