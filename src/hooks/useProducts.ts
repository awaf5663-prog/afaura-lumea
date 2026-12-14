import { useCallback, useEffect, useRef, useState } from 'react';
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

/**
 * Le cache ne sert qu'au catalogue public : l'administration lit toujours la base.
 *
 * Il porte l'heure de sa dernière lecture, pour savoir s'il est encore frais
 * (voir FRAICHEUR). L'ancien format, un simple tableau, reste accepté : une
 * cliente qui revient avec l'ancien cache ne doit pas retrouver une grille vide.
 */
interface Cache {
  produits: Product[];
  lu: number;
}

function lireCache(): Cache | null {
  removeKey('lumea.catalogue.cache.v3');
  if (modeDonnees() === 'local') {
    removeKey(STORAGE_KEYS.catalogueEnCache);
    return null;
  }
  const garde = readJson<Cache | Product[] | null>(STORAGE_KEYS.catalogueEnCache, null);
  if (Array.isArray(garde)) return garde.length > 0 ? { produits: garde, lu: 0 } : null;
  if (garde && Array.isArray(garde.produits) && garde.produits.length > 0) return garde;
  return null;
}

const FRAICHEUR = 5 * 60 * 1000;

/**
 * Range un aperçu léger du catalogue pour la visite suivante (mode serveur uniquement).
 * En mode local, les fiches vivent déjà dans localStorage : dupliquer les photos
 * épuiserait le quota du navigateur et ferait perdre les images.
 */
function garderEnCache(produits: Product[]): void {
  if (modeDonnees() === 'local') {
    removeKey(STORAGE_KEYS.catalogueEnCache);
    return;
  }
  const alleges = produits.map((p) => {
    const thumb = (p.thumbnails ?? []).find((s) => Boolean(s?.trim()));
    const img = (p.images ?? []).find((s) => Boolean(s?.trim()));
    return {
      ...p,
      thumbnails: thumb ? [thumb] : [],
      images: !thumb && img && !img.startsWith('data:') ? [img] : [],
    };
  });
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
  /*
   * Y a-t-il déjà quelque chose à l'écran ? `products` lu dans le `catch`
   * serait celui de la fermeture, figé au premier rendu — une référence,
   * elle, dit la vérité au moment où la lecture échoue.
   */
  const aDesProduits = useRef(cache !== null);

  /**
   * `silent` : relecture déclenchée par un changement enregistré ailleurs, ou
   * vérification d'un catalogue déjà affiché depuis le cache. On ne repasse
   * pas en « chargement », sinon le catalogue clignoterait en squelettes.
   */
  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        /*
         * Jamais les grandes photos dans une liste — ni pour la boutique,
         * ni pour l'administration. Elles ne sont demandées que pour la
         * fiche qu'on ouvre (voir getProductImages).
         */
        const all = await db.listProducts();
        const visibles = all.filter((p) => p.status !== 'draft');
        setProducts(includeDrafts ? all : visibles);
        aDesProduits.current = (includeDrafts ? all : visibles).length > 0;
        setDeSecours(false);
        // Seul le catalogue public est gardé : les brouillons n'ont rien à
        // faire dans le navigateur d'une cliente.
        if (!includeDrafts) garderEnCache(visibles);
      } catch (e) {
        /*
         * ─────────────────────────────────────────────────────────────
         *  LA BOUTIQUE NE RESTE JAMAIS VIDE
         * ─────────────────────────────────────────────────────────────
         *  Base injoignable et rien en cache : la cliente tombait sur une
         *  page vide. Une boutique vide, c'est une boutique fermée — et le
         *  jour où la base ne répond pas est justement celui où il faut
         *  pouvoir montrer ce qu'on vend.
         *
         *  Le site embarque son propre catalogue : ce sont les fiches et les
         *  photos livrées avec lui, celles-là mêmes qui ont servi à remplir
         *  la base. On les affiche, en le disant, et la commande passe par
         *  WhatsApp — où le prix et la disponibilité sont de toute façon
         *  confirmés avant tout paiement.
         *
         *  Jamais dans l'administration : elle doit voir la panne, pas un
         *  catalogue de secours qu'elle ne pourrait pas modifier.
         */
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
        /*
         * Un message d'erreur ne remplace JAMAIS un catalogue déjà à
         * l'écran — qu'il vienne du cache ou du site lui-même. Sans cette
         * condition, une seconde tentative (le bouton « Réessayer », ou
         * simplement le double montage de React) effaçait la boutique de
         * secours qu'on venait d'afficher.
         */
        if (!silent && !aDesProduits.current) setError(message);
      } finally {
        setLoading(false);
      }
    },
    [includeDrafts],
  );

  useEffect(() => {
    // Un catalogue lu il y a moins de cinq minutes est déjà à l'écran et n'a
    // pas à être redemandé : c'est autant de trafic que la base n'aura pas à
    // servir. Au-delà, il se vérifie en silence, sans écran d'attente.
    if (frais) return;
    void load(cache !== null);
    // `cache` et `frais` sont lus une seule fois, au montage : les relire ici
    // relancerait la vérification à chaque rendu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  // L'admin enregistre : le catalogue affiché se met à jour tout seul.
  useEffect(() => onDataChanged(() => void load(true)), [load]);

  return { products, loading, error, deSecours, reload: () => load() };
}
