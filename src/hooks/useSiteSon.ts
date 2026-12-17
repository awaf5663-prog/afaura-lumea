import { useEffect, useState } from 'react';
import { db } from '@/src/services';

/**
 * ─────────────────────────────────────────────────────────────
 *  LES SONS DU SITE
 * ─────────────────────────────────────────────────────────────
 *  Aujourd'hui, un seul : la voix qui accueille sur l'écran d'entrée.
 *  Elle est déposée depuis l'administration, comme le logo.
 *
 *  POURQUOI UNE COPIE DANS LE NAVIGATEUR. L'écran d'entrée dure une
 *  seconde. Une voix demandée au serveur à ce moment-là arrive souvent
 *  trop tard, et parler par-dessus la boutique déjà ouverte serait pire
 *  que se taire. La voix est donc gardée dans le navigateur après la
 *  première visite : dès la deuxième, elle est là avant même que le nom
 *  ne s'écrive.
 *
 *  Le stockage peut être plein, bloqué ou refusé (navigation privée) :
 *  chaque lecture et chaque écriture est protégée, et le site se
 *  comporte exactement comme si de rien n'était.
 */
const PREFIXE = 'lumea.son.cache.';

export function lireCacheSon(cle: string): string | null {
  try {
    return localStorage.getItem(PREFIXE + cle);
  } catch {
    return null;
  }
}

function ecrireCache(cle: string, valeur: string): void {
  try {
    localStorage.setItem(PREFIXE + cle, valeur);
  } catch {
    /* Stockage plein ou bloqué : tant pis, on redemandera. */
  }
}

/*
 * Une demande par clé et par visite, comme pour les images : deux
 * composants affichés en même temps ne doivent pas faire deux appels.
 */
const enCours = new Map<string, Promise<string | null>>();

export function demanderSon(cle: string): Promise<string | null> {
  const deja = enCours.get(cle);
  if (deja) return deja;
  const promesse = db
    .getSiteSon(cle)
    .then((valeur) => {
      if (valeur) ecrireCache(cle, valeur);
      return valeur;
    })
    .catch(() => null);
  enCours.set(cle, promesse);
  return promesse;
}

/**
 * Le son, tout de suite s'il est déjà dans le navigateur, sinon dès que
 * le serveur répond.
 */
export function useSiteSon(cle: string): string | null {
  const [son, setSon] = useState<string | null>(() => lireCacheSon(cle));

  useEffect(() => {
    if (son) {
      /* Déjà en cache : on redemande quand même, en silence, pour que la
         boutique puisse changer sa voix sans que personne ne reste avec
         l'ancienne. Le changement prend effet à la visite suivante. */
      void demanderSon(cle);
      return;
    }
    let vivant = true;
    demanderSon(cle).then((valeur) => {
      if (vivant && valeur) setSon(valeur);
    });
    return () => {
      vivant = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle]);

  return son;
}

/** L'unique son du site, nommé une seule fois — voir useSiteImage. */
export const SON_BIENVENUE = 'bienvenue';

/* ── Le choix de la visiteuse ──────────────────────────────────────── */

const CLE_COUPE = 'lumea.son.coupe';

export function sonCoupe(): boolean {
  try {
    return localStorage.getItem(CLE_COUPE) === '1';
  } catch {
    /* Sans stockage, on ne peut pas retenir le choix. On ne parle pas :
       une voix qu'on ne peut pas faire taire pour de bon est pire que
       pas de voix du tout. */
    return true;
  }
}

export function couperLeSon(coupe: boolean): void {
  try {
    localStorage.setItem(CLE_COUPE, coupe ? '1' : '0');
  } catch {
    /* rien à faire */
  }
}
