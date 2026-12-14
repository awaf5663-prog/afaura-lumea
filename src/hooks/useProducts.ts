import { useCallback, useEffect, useRef, useState } from 'react';
import { apercusDePhotos } from '@/src/lib/image';
import { STORAGE_KEYS, readJson, removeKey } from '@/src/lib/storage';
import { db, modeDonnees, onDataChanged } from '@/src/services';
import { SEED_PRODUCTS } from '@/src/data/seed';
import type { Product } from '@/src/types';

/**
 * ─────────────────────────────────────────────────────────────
 *  LE CATALOGUE, AFFICHÉ SANS ATTENDRE
 * ─────────────────────────────────────────────────────────────
 *  À la première visite, il n'y a rien à montrer avant que la base réponde :
 *  la boutique affiche ses squelettes, et c'est honnête.
 *
 *  Aux visites suivantes, en revanche, faire patienter devant un écran gris
 *  alors qu'on connaît déjà le catalogue n'a aucun sens — surtout sur une
 *  connexion mobile. On garde donc le dernier catalogue reçu, on l'affiche
 *  immédiatement, et on va vérifier derrière : ce qui a changé se corrige
 *  tout seul en une fraction de seconde, sans écran d'attente.
 *
 *  CE CACHE N'EST PAS UNE SOURCE DE VÉRITÉ. Un prix qu'il afficherait le
 *  temps d'un battement de cil ne peut pas devenir un montant encaissé : les
 *  totaux d'une commande sont recalculés côté serveur, à partir des prix de
 *  la base, jamais de ce que le navigateur affiche.
 */

interface Cache {
  produits: Product[];
  lu: number;
}

const SIGNAL_KEY = 'lumea.changed.at';

function lireCache(): Cache | null {
  removeKey('lumea.catalogue.cache.v3');
  removeKey('lumea.catalogue.cache.v4');
  if (modeDonnees() === 'local') {
    removeKey(STORAGE_KEYS.catalogueEnCache);
    return null;
  }
  const garde = readJson<Cache | Product[] | null>(STORAGE_KEYS.catalogueEnCache, null);
  const cache = Array.isArray(garde)
    ? garde.length > 0
      ? { produits: garde, lu: 0 }
      : null
    : garde && Array.isArray(garde.produits) && garde.produits.length > 0
      ? garde
      : null;
  if (!cache) return null;

  try {
    const changedAt = Number(localStorage.getItem(SIGNAL_KEY) ?? '0');
    if (changedAt > cache.lu) {
      removeKey(STORAGE_KEYS.catalogueEnCache);
      return null;
    }
  } catch {
    /* ignore */
  }

  const corrompu = cache.produits.some(
    (p) =>
      (p.imagesCount ?? 0) > 0 &&
      (p.images?.length ?? 0) === 0 &&
      (p.thumbnails?.length ?? 0) === 0,
  );
  if (corrompu) {
    removeKey(STORAGE_KEYS.catalogueEnCache);
    return null;
  }

  return cache;
}

const FRAICHEUR = 5 * 60 * 1000;

/**
 * Range un aperçu léger du catalogue pour la visite suivante (mode serveur uniquement).
 * En mode local, les fiches vivent déjà dans localStorage : dupliquer les photos
 * épuiserait le quota du navigateur et ferait perdre les images.
 */
async function garderEnCache(produits: Product[]): Promise<void> {
  if (modeDonnees() === 'local') {
    removeKey(STORAGE_KEYS.catalogueEnCache);
    return;
  }
  const alleges = await Promise.all(
    produits.map(async (p) => {
      const thumb = (p.thumbnails ?? []).find((s) => Boolean(s?.trim()));
      const imgs = (p.images ?? []).filter((s) => Boolean(s?.trim()));
      let cover = thumb;
      if (!cover && imgs[0]) {
        if (imgs[0].startsWith('data:')) {
          const [compact] = await apercusDePhotos([imgs[0]], 320, 0.55);
          cover = compact;
        } else {
          cover = imgs[0];
        }
      }
      const urlsDistante = imgs.filter((s) => !s.startsWith('data:'));
      return {
        ...p,
        thumbnails: cover ? [cover] : [],
        images: urlsDistante,
        imagesCount: p.imagesCount ?? imgs.length,
      };
    }),
  );
  try {
    localStorage.setItem(
      STORAGE_KEYS.catalogueEnCache,
      JSON.stringify({ produits: alleges, lu: Date.now() } satisfies Cache),
    );
  } catch {
    // Stockage plein : mieux vaut ne rien mettre en cache que d'enregistrer des fiches sans photo.
    removeKey(STORAGE_KEYS.catalogueEnCache);
  }
}

/*
 * Un enregistrement périme immédiatement le cache, sans réécrire un gros JSON.
 */
onDataChanged(() => {
  removeKey(STORAGE_KEYS.catalogueEnCache);
});

/** Charge le catalogue depuis la source de données active (local, Supabase ou Cloudflare). */
export function useProducts(includeDrafts = false) {
  const cache = includeDrafts ? null : lireCache();
  const frais = cache !== null && Date.now() - cache.lu < FRAICHEUR;
  const [products, setProducts] = useState<Product[]>(cache?.produits ?? []);
  // Rien en cache : on annonce le chargement. Sinon on montre, et on vérifie.
  const [loading, setLoading] = useState(cache === null);
  const [error, setError] = useState<string | null>(null);
  /** Le catalogue affiché vient du site lui-même, la base n'ayant pas répondu. */
  const [deSecours, setDeSecours] = useState(false);
  const aDesProduits = useRef(cache !== null);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const all = await db.listProducts();
        const visibles = all.filter((p) => p.status !== 'draft');
        setProducts(includeDrafts ? all : visibles);
        aDesProduits.current = (includeDrafts ? all : visibles).length > 0;
        setDeSecours(false);
        if (!includeDrafts) void garderEnCache(visibles);
      } catch (e) {
        const message = e instanceof Error ? e.message : 'Chargement impossible.';
        if (!includeDrafts && !aDesProduits.current) {
          const secours = SEED_PRODUCTS.filter((p) => p.status !== 'draft');
          if (secours.length > 0) {
            setProducts(secours);
            aDesProduits.current = true;
            setDeSecours(true);
            setError(null);
            return;
          }
        }
        if (!silent && !aDesProduits.current) setError(message);
      } finally {
        setLoading(false);
      }
    },
    [includeDrafts],
  );

  useEffect(() => {
    // Sur Cloudflare, on revalide en silence même si un cache existe afin que
    // tout ajout ou modification dans l'admin apparaisse immédiatement.
    if (frais && modeDonnees() !== 'cloudflare') return;
    void load(cache !== null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  // L'admin enregistre : le catalogue affiché se met à jour tout seul.
  useEffect(() => onDataChanged(() => void load(true)), [load]);

  return { products, loading, error, deSecours, reload: () => load() };
}
