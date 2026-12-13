import { Check, Palette, Plus, Save, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { FiltreListe, sansAccent } from '@/src/components/admin/FiltreListe';
import { Button } from '@/src/components/ui/Button';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { Input, Select } from '@/src/components/ui/Field';
import { COLOR_CHARTS } from '@/src/config/colorCharts';
import { useToast } from '@/src/hooks/useToast';
import { cn } from '@/src/lib/cn';
import { formatFcfa } from '@/src/lib/format';
import { db } from '@/src/services';
import type { Product, ProductVariantGroup } from '@/src/types';

type Filtre = 'tous' | 'avec' | 'sans' | 'epuises';

const FILTRES = [
  { id: 'tous' as const, label: 'Toutes les pièces' },
  { id: 'avec' as const, label: 'Avec nuancier' },
  { id: 'sans' as const, label: 'Sans nuancier' },
  { id: 'epuises' as const, label: 'Avec épuisées' },
];

const options = (p: Product) => p.variants.flatMap((g) => g.options);
const epuisees = (p: Product) =>
  p.variants.flatMap((g) => (g.soldOutOptions ?? []).filter((o) => g.options.includes(o)));

/** Une retouche en attente : ce qui a changé, et ce qu'il faut enregistrer. */
type Brouillon = {
  variants?: ProductVariantGroup[];
  colorChartId?: string | null;
};

/**
 * ─────────────────────────────────────────────────────────────
 *  NUANCIERS & DISPONIBILITÉS
 * ─────────────────────────────────────────────────────────────
 *  Tout ce qui touche aux teintes d'une pièce, sur un seul écran :
 *  ajouter un nuancier, écrire ses couleurs, les renommer, en retirer,
 *  dire lesquelles sont épuisées, et rattacher le nuancier photo du
 *  fournisseur.
 *
 *  TOUTES les pièces sont listées, pas seulement celles qui ont déjà des
 *  couleurs : sans cela, on ne pouvait pas en ajouter à une pièce qui
 *  n'en avait pas. Et aucune n'est obligée d'en avoir — un flacon de
 *  parfum n'a pas de nuancier, et le lui imposer n'aiderait personne.
 *
 *  L'enregistrement ne touche QUE les variantes et le nuancier
 *  rattaché. La liste du catalogue ne porte pas les photos : passer par
 *  l'enregistrement complet d'une fiche les effacerait toutes.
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
  const [brouillon, setBrouillon] = useState<Record<string, Brouillon>>({});
  const [occupe, setOccupe] = useState<string | null>(null);
  /** Saisie en cours d'une nouvelle couleur, par pièce et par groupe. */
  const [ajouts, setAjouts] = useState<Record<string, string>>({});

  const actifs = useMemo(() => products.filter((p) => p.status !== 'draft'), [products]);

  /** La fiche telle qu'elle est en ce moment : retouchée si elle l'a été. */
  const etat = (p: Product): Product => {
    const b = brouillon[p.id];
    if (!b) return p;
    return {
      ...p,
      variants: b.variants ?? p.variants,
      colorChartId: b.colorChartId !== undefined ? b.colorChartId : p.colorChartId,
    };
  };

  const comptes = useMemo(() => {
    const c = { tous: actifs.length, avec: 0, sans: 0, epuises: 0 };
    for (const p of actifs) {
      const e = etat(p);
      if (options(e).length > 0) c.avec += 1;
      else c.sans += 1;
      if (epuisees(e).length > 0) c.epuises += 1;
    }
    return c;
  }, [actifs, brouillon]);

  const totaux = useMemo(() => {
    let suivies = 0;
    let parties = 0;
    for (const p of actifs) {
      const e = etat(p);
      suivies += options(e).length;
      parties += epuisees(e).length;
    }
    return { suivies, parties, enStock: suivies - parties };
  }, [actifs, brouillon]);

  const visibles = useMemo(() => {
    const terme = sansAccent(recherche.trim());
    return actifs.filter((p) => {
      const e = etat(p);
      const n = options(e).length;
      if (filtre === 'avec' && n === 0) return false;
      if (filtre === 'sans' && n > 0) return false;
      if (filtre === 'epuises' && epuisees(e).length === 0) return false;
      if (!terme) return true;
      return sansAccent(`${p.name} ${p.category} ${options(e).join(' ')}`).includes(terme);
    });
  }, [actifs, recherche, filtre, brouillon]);

  /* ── Les retouches ────────────────────────────────────────────── */

  const poser = (p: Product, champs: Brouillon) =>
    setBrouillon((b) => ({ ...b, [p.id]: { ...b[p.id], ...champs } }));

  const changerGroupes = (p: Product, suite: ProductVariantGroup[]) =>
    poser(p, { variants: suite });

  const basculer = (p: Product, index: number, option: string) => {
    const groupes = etat(p).variants.map((g, i) => {
      if (i !== index) return g;
      const parties = g.soldOutOptions ?? [];
      return {
        ...g,
        soldOutOptions: parties.includes(option)
          ? parties.filter((o) => o !== option)
          : [...parties, option],
      };
    });
    changerGroupes(p, groupes);
  };

  const ajouterCouleur = (p: Product, index: number) => {
    const cle = `${p.id}:${index}`;
    const nom = (ajouts[cle] ?? '').trim();
    if (!nom) return;
    const groupes = etat(p).variants;
    if (groupes[index].options.some((o) => sansAccent(o) === sansAccent(nom))) {
      notify(`« ${nom} » est déjà dans la liste.`, 'error');
      return;
    }
    changerGroupes(
      p,
      groupes.map((g, i) => (i === index ? { ...g, options: [...g.options, nom] } : g)),
    );
    setAjouts((a) => ({ ...a, [cle]: '' }));
  };

  const renommer = (p: Product, index: number, ancien: string, nouveau: string) => {
    const propre = nouveau.trim();
    if (!propre || propre === ancien) return;
    changerGroupes(
      p,
      etat(p).variants.map((g, i) =>
        i === index
          ? {
              ...g,
              options: g.options.map((o) => (o === ancien ? propre : o)),
              soldOutOptions: (g.soldOutOptions ?? []).map((o) => (o === ancien ? propre : o)),
              /* Le modèle montré par chaque photo suit le renommage :
                 sans cela, la galerie ne retrouverait plus sa teinte. */
              photoOptions: g.photoOptions?.map((o) => (o === ancien ? propre : o)),
            }
          : g,
      ),
    );
  };

  const retirerCouleur = (p: Product, index: number, option: string) =>
    changerGroupes(
      p,
      etat(p).variants.map((g, i) =>
        i === index
          ? {
              ...g,
              options: g.options.filter((o) => o !== option),
              soldOutOptions: (g.soldOutOptions ?? []).filter((o) => o !== option),
              photoOptions: g.photoOptions?.filter((o) => o !== option),
            }
          : g,
      ),
    );

  const ajouterGroupe = (p: Product) =>
    changerGroupes(p, [...etat(p).variants, { name: 'Couleur', options: [] }]);

  const retirerGroupe = (p: Product, index: number) =>
    changerGroupes(p, etat(p).variants.filter((_, i) => i !== index));

  const renommerGroupe = (p: Product, index: number, nom: string) =>
    changerGroupes(
      p,
      etat(p).variants.map((g, i) => (i === index ? { ...g, name: nom } : g)),
    );

  /* ── L'enregistrement ─────────────────────────────────────────── */

  const enregistrer = async (p: Product) => {
    const b = brouillon[p.id];
    if (!b) return;
    setOccupe(p.id);
    try {
      if (b.variants) await db.updateProductVariants(p.id, b.variants);
      if (b.colorChartId !== undefined) await db.updateProductColorChart(p.id, b.colorChartId);
      await reload();
      setBrouillon((reste) => {
        const suite = { ...reste };
        delete suite[p.id];
        return suite;
      });
      notify(`${p.name} — enregistré.`);
    } catch (erreur) {
      notify(erreur instanceof Error ? erreur.message : 'Enregistrement impossible.', 'error');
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
      const b = brouillon[id];
      try {
        if (b.variants) await db.updateProductVariants(id, b.variants);
        if (b.colorChartId !== undefined) await db.updateProductColorChart(id, b.colorChartId);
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

  if (actifs.length === 0) {
    return (
      <EmptyState
        title="Aucune pièce au catalogue"
        description="Ajoutez une pièce dans l'onglet Catalogue, ses couleurs se règlent ensuite ici."
      />
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Coloris &amp; Stocks</p>
          <h2 className="mt-0.5 font-serif text-[26px] font-bold text-[#3D1220]">
            Nuanciers &amp; disponibilités
          </h2>
          <p className="mt-1.5 max-w-xl text-[13px] text-[#8a6470]">
            Écrivez les couleurs d'une pièce, renommez-les, retirez-en. Touchez une pastille pour
            la faire passer de « en stock » à « épuisée » : le site l'affiche barrée et la rend
            impossible à commander, sans rien supprimer. Une pièce peut très bien n'avoir aucune
            couleur.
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
        <Tuile label="Pièces à nuancier" valeur={comptes.avec} />
        <Tuile label="Nuances suivies" valeur={totaux.suivies} />
        <Tuile label="En stock" valeur={totaux.enStock} ton="vert" />
        <Tuile label="Épuisées" valeur={totaux.parties} ton="rouge" />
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
            ? `${visibles.length} pièce${visibles.length > 1 ? 's' : ''} sur ${actifs.length}`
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
            const parties = epuisees(p).length;
            const total = options(p).length;
            return (
              <li
                key={produit.id}
                className={cn(
                  'rounded-[22px] border bg-white p-4 shadow-[0_12px_30px_-18px_rgba(126,30,60,0.12)] sm:p-5',
                  modifiee ? 'border-[#7E1E3C]' : 'border-[#F4C7D3]/85',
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
                        {formatFcfa(produit.price)}
                        {total > 0
                          ? ` · ${total} nuance${total > 1 ? 's' : ''}${parties > 0 ? ` · ${parties} épuisée${parties > 1 ? 's' : ''}` : ''}`
                          : ' · aucune couleur'}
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

                {p.variants.map((groupe, indexGroupe) => (
                  <div key={indexGroupe} className="mt-4 rounded-[--radius-md] bg-cream/50 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Palette aria-hidden className="size-3.5 shrink-0 text-stone" />
                      <Input
                        aria-label="Nom de la liste"
                        value={groupe.name}
                        placeholder="Couleur"
                        className="h-9 max-w-[12rem] text-[13px]"
                        onChange={(e) => renommerGroupe(produit, indexGroupe, e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => retirerGroupe(produit, indexGroupe)}
                        className="press ml-auto inline-flex items-center gap-1.5 text-[12px] text-stone"
                      >
                        <Trash2 className="size-3.5" /> Retirer la liste
                      </button>
                    </div>

                    {groupe.options.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {groupe.options.map((option) => {
                          const partie = (groupe.soldOutOptions ?? []).includes(option);
                          return (
                            <span
                              key={option}
                              className={cn(
                                'inline-flex items-center gap-1 rounded-full border py-1 pl-2 pr-1',
                                partie
                                  ? 'border-[#e3b4bd] bg-[#fdeff2]'
                                  : 'border-[#a8d8bd] bg-[#eefaf3]',
                              )}
                            >
                              <button
                                type="button"
                                onClick={() => basculer(produit, indexGroupe, option)}
                                aria-pressed={!partie}
                                aria-label={`${option} — ${partie ? 'épuisée' : 'en stock'}`}
                                className={cn(
                                  'press shrink-0',
                                  partie ? 'text-[#8a2f2f]' : 'text-[#1e6b43]',
                                )}
                              >
                                {partie ? <X className="size-3.5" /> : <Check className="size-3.5" />}
                              </button>
                              {/* Le nom se retouche sur place : renommer une
                                  teinte ne doit pas demander de la retirer
                                  puis de la réécrire. */}
                              <input
                                defaultValue={option}
                                aria-label={`Nom de la teinte ${option}`}
                                onBlur={(e) => renommer(produit, indexGroupe, option, e.target.value)}
                                className={cn(
                                  'w-[7.5rem] bg-transparent text-[12.5px] outline-none',
                                  partie ? 'text-[#8a2f2f] line-through' : 'text-[#1e6b43]',
                                )}
                              />
                              <button
                                type="button"
                                onClick={() => retirerCouleur(produit, indexGroupe, option)}
                                aria-label={`Retirer ${option}`}
                                className="press grid size-5 shrink-0 place-items-center rounded-full text-stone hover:bg-white"
                              >
                                <Trash2 className="size-3" />
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}

                    <div className="mt-3 flex gap-2">
                      <Input
                        aria-label="Nouvelle teinte"
                        value={ajouts[`${produit.id}:${indexGroupe}`] ?? ''}
                        placeholder="Ajouter une teinte (ex : Rose poudré)"
                        className="h-9 text-[13px]"
                        onChange={(e) =>
                          setAjouts((a) => ({ ...a, [`${produit.id}:${indexGroupe}`]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            ajouterCouleur(produit, indexGroupe);
                          }
                        }}
                      />
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<Plus className="size-4" />}
                        onClick={() => ajouterCouleur(produit, indexGroupe)}
                      >
                        Ajouter
                      </Button>
                    </div>
                  </div>
                ))}

                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Plus className="size-4" />}
                    onClick={() => ajouterGroupe(produit)}
                  >
                    {p.variants.length === 0 ? 'Ajouter des couleurs' : 'Ajouter une autre liste'}
                  </Button>

                  {/* Le nuancier photo du fournisseur, facultatif : il
                      n'y en a pas pour toutes les matières, et une pièce
                      n'est pas obligée d'en porter un. */}
                  {/* L'intitulé au-dessus et non à côté : en ligne, le
                      menu déroulant se retrouvait écrasé sur un téléphone
                      et son texte coupé en deux. */}
                  <label className="block min-w-[13rem] flex-1 text-[12.5px] text-stone">
                    Nuancier photo
                    <Select
                      aria-label="Nuancier photo du fournisseur"
                      value={p.colorChartId ?? ''}
                      className="mt-1 text-[13px]"
                      onChange={(e) => poser(produit, { colorChartId: e.target.value || null })}
                    >
                      <option value="">Aucun</option>
                      {COLOR_CHARTS.map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.label}
                        </option>
                      ))}
                    </Select>
                  </label>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Tuile({ label, valeur, ton }: { label: string; valeur: number; ton?: 'vert' | 'rouge' }) {
  return (
    <div className="rounded-[20px] border border-[#F4C7D3]/85 bg-white p-4 shadow-[0_12px_28px_-18px_rgba(126,30,60,0.12)]">
      <p className="eyebrow">{label}</p>
      <p
        className={cn(
          'mt-2 font-serif text-[26px] font-bold leading-none tabular-nums text-[#3D1220]',
          ton === 'vert' && 'text-[#1e6b43]',
          ton === 'rouge' && 'text-[#8a2f2f]',
        )}
      >
        {valeur}
      </p>
    </div>
  );
}
