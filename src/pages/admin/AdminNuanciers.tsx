import { Check, Palette, Save, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { FiltreListe, sansAccent } from '@/src/components/admin/FiltreListe';
import { Button } from '@/src/components/ui/Button';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { useToast } from '@/src/hooks/useToast';
import { cn } from '@/src/lib/cn';
import { formatFcfa } from '@/src/lib/format';
import { db } from '@/src/services';
import type { Product, ProductVariantGroup } from '@/src/types';

type Filtre = 'tous' | 'epuises' | 'complets';

const FILTRES = [
  { id: 'tous' as const, label: 'Toutes les pièces' },
  { id: 'epuises' as const, label: 'Avec épuisées' },
  { id: 'complets' as const, label: '100 % en stock' },
];

/** Les options d'une fiche, toutes variantes confondues. */
const toutesLesOptions = (p: Product) => p.variants.flatMap((g) => g.options);
const toutesLesEpuisees = (p: Product) =>
  p.variants.flatMap((g) => (g.soldOutOptions ?? []).filter((o) => g.options.includes(o)));

/**
 * ─────────────────────────────────────────────────────────────
 *  NUANCIERS & DISPONIBILITÉS
 * ─────────────────────────────────────────────────────────────
 *  Un seul écran pour dire ce qui est en stock et ce qui est épuisé,
 *  sur toutes les pièces à la fois.
 *
 *  C'était déjà possible — fiche par fiche, en ouvrant l'éditeur de
 *  chaque article et en modifiant son texte de variantes. Pour une
 *  boutique qui suit des dizaines de teintes, cela voulait dire ouvrir
 *  des dizaines de fiches pour signaler qu'une seule couleur est partie.
 *
 *  Toutes les variantes sont montrées, pas seulement les couleurs : une
 *  taille s'épuise aussi, et deviner laquelle des listes est « la bonne »
 *  reviendrait à cacher le reste.
 *
 *  L'enregistrement ne touche QUE les variantes. La liste du catalogue ne
 *  porte pas les photos — passer par l'enregistrement complet d'une fiche
 *  les effacerait toutes.
 */
export function AdminNuanciers({
  products,
  reload,
}: {
  products: Product[];
  reload: () => Promise<void>;
}) {
  const { notify } = useToast();
  const [recherche, setRecherche] = useState('');
  const [filtre, setFiltre] = useState<Filtre>('tous');
  /** Les fiches retouchées mais pas encore enregistrées. */
  const [brouillon, setBrouillon] = useState<Record<string, ProductVariantGroup[]>>({});
  const [occupe, setOccupe] = useState<string | null>(null);

  /* Seules les fiches qui ont des variantes ont un nuancier. Une fiche
     sans option n'a rien à régler ici, et l'afficher vide ferait croire à
     un oubli. */
  const avecVariantes = useMemo(
    () => products.filter((p) => p.variants.some((g) => g.options.length > 0)),
    [products],
  );

  /** La fiche telle qu'elle est en ce moment : retouchée si elle l'a été. */
  const etat = (p: Product): Product =>
    brouillon[p.id] ? { ...p, variants: brouillon[p.id] } : p;

  const comptes = useMemo(() => {
    const c = { tous: avecVariantes.length, epuises: 0, complets: 0 };
    for (const p of avecVariantes) {
      if (toutesLesEpuisees(etat(p)).length > 0) c.epuises += 1;
      else c.complets += 1;
    }
    return c;
  }, [avecVariantes, brouillon]);

  const totaux = useMemo(() => {
    let suivies = 0;
    let epuisees = 0;
    for (const p of avecVariantes) {
      const e = etat(p);
      suivies += toutesLesOptions(e).length;
      epuisees += toutesLesEpuisees(e).length;
    }
    return { suivies, epuisees, enStock: suivies - epuisees };
  }, [avecVariantes, brouillon]);

  const visibles = useMemo(() => {
    const terme = sansAccent(recherche.trim());
    return avecVariantes.filter((p) => {
      const e = etat(p);
      const epuisees = toutesLesEpuisees(e).length;
      if (filtre === 'epuises' && epuisees === 0) return false;
      if (filtre === 'complets' && epuisees > 0) return false;
      if (!terme) return true;
      return sansAccent(`${p.name} ${p.category} ${toutesLesOptions(e).join(' ')}`).includes(terme);
    });
  }, [avecVariantes, recherche, filtre, brouillon]);

  /** Bascule une option entre « en stock » et « épuisée ». */
  const basculer = (p: Product, indexGroupe: number, option: string) => {
    const groupes = (brouillon[p.id] ?? p.variants).map((g, i) => {
      if (i !== indexGroupe) return g;
      const epuisees = g.soldOutOptions ?? [];
      return {
        ...g,
        soldOutOptions: epuisees.includes(option)
          ? epuisees.filter((o) => o !== option)
          : [...epuisees, option],
      };
    });
    setBrouillon((b) => ({ ...b, [p.id]: groupes }));
  };

  const enregistrer = async (p: Product) => {
    const groupes = brouillon[p.id];
    if (!groupes) return;
    setOccupe(p.id);
    try {
      await db.updateProductVariants(p.id, groupes);
      await reload();
      setBrouillon((b) => {
        const suite = { ...b };
        delete suite[p.id];
        return suite;
      });
      notify(`${p.name} — disponibilités enregistrées.`);
    } catch (erreur) {
      notify(erreur instanceof Error ? erreur.message : "Enregistrement impossible.", 'error');
    } finally {
      setOccupe(null);
    }
  };

  const enregistrerTout = async () => {
    const ids = Object.keys(brouillon);
    if (ids.length === 0) return;
    setOccupe('tout');
    let echecs = 0;
    for (const id of ids) {
      try {
        await db.updateProductVariants(id, brouillon[id]);
      } catch {
        echecs += 1;
      }
    }
    await reload();
    setBrouillon({});
    setOccupe(null);
    notify(
      echecs === 0
        ? `${ids.length} fiche${ids.length > 1 ? 's' : ''} enregistrée${ids.length > 1 ? 's' : ''}.`
        : `${ids.length - echecs} sur ${ids.length} — ${echecs} n'ont pas abouti.`,
      echecs === 0 ? undefined : 'error',
    );
  };

  const enAttente = Object.keys(brouillon).length;

  if (avecVariantes.length === 0) {
    return (
      <EmptyState
        title="Aucune pièce à nuancier"
        description="Dès qu'une fiche porte des couleurs, des tailles ou des modèles, ils se règlent ici."
      />
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[24px]">Nuanciers & disponibilités</h2>
          <p className="mt-1.5 max-w-xl text-[13px] text-stone">
            Touchez une pastille pour la faire passer de « en stock » à « épuisée ». Le site
            l'affiche barrée et la rend impossible à commander — rien n'est supprimé.
          </p>
        </div>
        {enAttente > 0 && (
          <Button
            size="sm"
            icon={<Save className="size-4" />}
            loading={occupe === 'tout'}
            onClick={() => void enregistrerTout()}
          >
            Enregistrer les {enAttente} fiche{enAttente > 1 ? 's' : ''} modifiée{enAttente > 1 ? 's' : ''}
          </Button>
        )}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Tuile label="Pièces à nuancier" valeur={avecVariantes.length} />
        <Tuile label="Nuances suivies" valeur={totaux.suivies} />
        <Tuile label="En stock" valeur={totaux.enStock} ton="vert" />
        <Tuile label="Épuisées" valeur={totaux.epuisees} ton="rouge" />
      </div>

      <FiltreListe
        recherche={recherche}
        onRecherche={setRecherche}
        placeholder="Chercher une pièce, un rayon, une teinte…"
        filtres={FILTRES}
        filtre={filtre}
        onFiltre={setFiltre}
        comptes={comptes}
        resultat={
          recherche.trim() || filtre !== 'tous'
            ? `${visibles.length} pièce${visibles.length > 1 ? 's' : ''} sur ${avecVariantes.length}`
            : undefined
        }
      />

      {visibles.length === 0 ? (
        <p className="mt-6 rounded-[--radius-lg] border border-line bg-white p-6 text-center text-[13.5px] text-stone">
          Aucune pièce ne correspond. Effacez la recherche ou changez de filtre.
        </p>
      ) : (
        <ul className="mt-5 space-y-4">
          {visibles.map((produit) => {
            const p = etat(produit);
            const modifiee = Boolean(brouillon[produit.id]);
            const epuisees = toutesLesEpuisees(p).length;
            const total = toutesLesOptions(p).length;
            return (
              <li
                key={produit.id}
                className={cn(
                  'rounded-[--radius-lg] border bg-white p-4 sm:p-5',
                  modifiee ? 'border-mauve' : 'border-line',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="size-12 shrink-0 overflow-hidden rounded-[--radius-xs] bg-cream">
                      {(produit.thumbnails?.[0] ?? produit.images[0]) && (
                        <img
                          src={produit.thumbnails?.[0] ?? produit.images[0]}
                          alt=""
                          className="size-full object-cover"
                          loading="lazy"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-medium">{produit.name}</p>
                      <p className="mt-0.5 text-[12.5px] text-stone">
                        {formatFcfa(produit.price)} · {total} nuance{total > 1 ? 's' : ''}
                        {epuisees > 0 && ` · ${epuisees} épuisée${epuisees > 1 ? 's' : ''}`}
                      </p>
                    </div>
                  </div>

                  {modifiee && (
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<Save className="size-4" />}
                      loading={occupe === produit.id}
                      onClick={() => void enregistrer(produit)}
                    >
                      Enregistrer
                    </Button>
                  )}
                </div>

                {p.variants.map((groupe, indexGroupe) =>
                  groupe.options.length === 0 ? null : (
                    <div key={groupe.name} className="mt-4">
                      <p className="eyebrow flex items-center gap-1.5">
                        <Palette aria-hidden className="size-3.5" />
                        {groupe.name}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {groupe.options.map((option) => {
                          const epuisee = (groupe.soldOutOptions ?? []).includes(option);
                          return (
                            <button
                              key={option}
                              type="button"
                              onClick={() => basculer(produit, indexGroupe, option)}
                              aria-pressed={!epuisee}
                              className={cn(
                                'press inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] transition-colors',
                                epuisee
                                  ? 'border-[#e3b4bd] bg-[#fdeff2] text-[#8a2f2f] line-through'
                                  : 'border-[#a8d8bd] bg-[#eefaf3] text-[#1e6b43]',
                              )}
                            >
                              {epuisee ? (
                                <X aria-hidden className="size-3.5 shrink-0" />
                              ) : (
                                <Check aria-hidden className="size-3.5 shrink-0" />
                              )}
                              <span className="max-w-[12rem] truncate">{option}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ),
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Tuile({
  label,
  valeur,
  ton,
}: {
  label: string;
  valeur: number;
  ton?: 'vert' | 'rouge';
}) {
  return (
    <div className="rounded-[--radius-lg] border border-line bg-white p-4">
      <p className="eyebrow">{label}</p>
      <p
        className={cn(
          'mt-2 font-display text-[26px] leading-none',
          ton === 'vert' && 'text-[#1e6b43]',
          ton === 'rouge' && 'text-[#8a2f2f]',
        )}
      >
        {valeur}
      </p>
    </div>
  );
}
