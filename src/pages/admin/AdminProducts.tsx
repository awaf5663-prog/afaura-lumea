import { Crop, ImagePlus, Images, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/src/components/ui/Badge';
import { cn } from '@/src/lib/cn';
import { Button } from '@/src/components/ui/Button';
import { FormRow, Input, Label, Select, Textarea } from '@/src/components/ui/Field';
import { Sheet } from '@/src/components/ui/Sheet';
import { COLOR_CHARTS } from '@/src/config/colorCharts';

/**
 * Lignes à remplir pour une abaya.
 *
 * Les intitulés reprennent exactement ceux du tableau « Product Chart » de
 * SHEIN (Shoulder, Bust, Length, Sleeve Length) : les chiffres se recopient
 * un pour un, sans conversion ni interprétation. Seuls les intitulés sont
 * fournis — les valeurs viennent de la fiche de l'article ou du mètre ruban
 * de la boutique, jamais d'une estimation.
 */
const MESURES_ABAYA = [
  'Épaules',
  'Poitrine',
  'Longueur',
  'Longueur de manche',
];
import { CATEGORIES } from '@/src/data/seed';
import { useToast } from '@/src/hooks/useToast';
import { formatFcfa } from '@/src/lib/format';
import { apercusDePhotos, compressImage, rognerCapture } from '@/src/lib/image';
import { uid } from '@/src/lib/orderNumber';
import { findPhotoGroup, photoOptionsOf } from '@/src/lib/variants';
import { ecrireVariantes, lireVariantes } from '@/src/lib/variantText';
import { db } from '@/src/services';
import type { Product, ProductStatus } from '@/src/types';

const slugify = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const blank = (): Product => ({
  id: uid(),
  slug: '',
  name: '',
  description: '',
  price: 0,
  compareAtPrice: null,
  category: CATEGORIES[0].id,
  images: [],
  variants: [],
  stock: null,
  status: 'active',
  isNew: false,
  isPopular: false,
  otherColorsAvailable: false,
  colorChartId: null,
  measurements: [],
  createdAt: new Date().toISOString(),
});

export function AdminProducts({ products, reload }: { products: Product[]; reload: () => Promise<void> }) {
  const { notify } = useToast();
  const [editing, setEditing] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [variantText, setVariantText] = useState('');

  /*
   * ─────────────────────────────────────────────────────────────
   *  LES GRANDES PHOTOS N'ARRIVENT QU'À L'OUVERTURE D'UNE FICHE
   * ─────────────────────────────────────────────────────────────
   *  Cette liste chargeait les soixante-dix fiches AVEC leurs photos en
   *  taille réelle, à chaque ouverture de l'administration. C'est ce qui a
   *  consommé l'essentiel du quota mensuel de la base — la boutique compte
   *  trois utilisatrices, et l'une d'elles est la vendeuse elle-même.
   *
   *  La liste se contente donc des aperçus, comme la boutique. Les vraies
   *  photos sont demandées pour LA fiche qu'on ouvre, et pour elle seule.
   *
   *  Elles sont attendues avant d'ouvrir l'éditeur : une fiche modifiée
   *  sans ses photos serait enregistrée sans elles, et les effacerait.
   */
  const [ouverture, setOuverture] = useState<string | null>(null);
  const openEditor = async (product: Product) => {
    const neuf = product.images.length === 0 && (product.thumbnails ?? []).length === 0;
    if (neuf) {
      setEditing({ ...product });
      setVariantText(ecrireVariantes(product.variants, product.optionPrices));
      return;
    }
    setOuverture(product.id);
    try {
      const images = product.images.length > 0 ? product.images : await db.getProductImages(product.id);
      setEditing({ ...product, images });
      setVariantText(ecrireVariantes(product.variants, product.optionPrices));
    } catch {
      notify("Les photos de cette fiche n'ont pas pu être chargées. Réessayez.", 'error');
    } finally {
      setOuverture(null);
    }
  };

  /*
   * Ce que le site comprendra du champ « Variantes », relu à chaque frappe.
   *
   * L'accord photo ↔ modèle est la seule chose qu'on ne peut pas deviner en
   * lisant le texte : il dépend du nombre de photos. Autant le dire ici, au
   * moment où elle tape, plutôt que de la laisser découvrir sur la fiche que
   * la galerie ne suit pas.
   */
  const apercu = useMemo(() => {
    if (!editing) return null;
    const { groups, optionPrices } = lireVariantes(variantText);
    if (groups.length === 0) return null;
    const groupePhoto = findPhotoGroup({ ...editing, variants: groups });
    return {
      groups,
      optionPrices,
      photos: editing.images.length,
      groupePhoto,
      correspondance: groupePhoto ? photoOptionsOf(groupePhoto) : [],
    };
  }, [editing, variantText]);

  /*
   * ─────────────────────────────────────────────────────────────
   *  QUELLE PHOTO MONTRE QUEL COLORIS
   * ─────────────────────────────────────────────────────────────
   *  Cette correspondance existait depuis toujours dans les données
   *  (`photoOptions`) mais ne se saisissait NULLE PART : elle était
   *  conservée si elle existait déjà, et c'est tout. Résultat, elle
   *  n'apparaissait que par accident — le jour où il y avait autant de
   *  photos que d'options. La planche de coloris de la fiche en dépend,
   *  et la galerie qui suit le modèle choisi aussi.
   *
   *  Elle se range dans `editing.variants`, pas dans un état à part :
   *  c'est précisément là que `save()` va la rechercher, et elle y passe
   *  le même contrôle que si elle venait de la base.
   */
  const groupesNommables = useMemo(() => {
    const groupes = apercu?.groups ?? editing?.variants ?? [];
    return groupes.filter((g) => g.options.length >= 2);
  }, [apercu, editing]);

  const groupePhotos = useMemo(() => {
    if (!editing || groupesNommables.length === 0) return undefined;
    const dejaNomme = groupesNommables.find(
      (g) => editing.variants.find((v) => v.name === g.name)?.photoOptions?.length,
    );
    return dejaNomme ?? groupesNommables[0];
  }, [editing, groupesNommables]);

  /** Le coloris de chaque photo, « » quand il reste à nommer. */
  const correspondance: string[] = (() => {
    if (!editing || !groupePhotos) return [];
    const enregistre = editing.variants.find((v) => v.name === groupePhotos.name)?.photoOptions ?? [];
    return editing.images.map((_, i) => {
      const valeur = enregistre[i] ?? '';
      return groupePhotos.options.includes(valeur) ? valeur : '';
    });
  })();

  const nommerPhoto = (index: number, option: string) => {
    if (!editing || !groupePhotos) return;
    const suite = [...correspondance];
    suite[index] = option;
    const autres = editing.variants.filter((v) => v.name !== groupePhotos.name);
    const actuel = editing.variants.find((v) => v.name === groupePhotos.name) ?? groupePhotos;
    setEditing({
      ...editing,
      variants: [...autres, { ...actuel, options: groupePhotos.options, photoOptions: suite }],
    });
  };

  const aNommer = correspondance.filter((c) => !c).length;

  const save = async () => {
    if (!editing) return;
    if (!editing.name.trim()) return notify('Le nom est obligatoire.', 'error');
    if (!Number.isFinite(editing.price) || editing.price <= 0)
      return notify('Le prix doit être supérieur à 0.', 'error');

    /*
     * Un article peut se vendre en plusieurs conditionnements : « Lot de 4 »
     * et « Lot de 12 » n'ont pas le même prix. On les saisit dans le même
     * champ, entre parenthèses, plutôt que d'ajouter un deuxième tableau à
     * remplir. Le montant retenu à la commande reste celui que la base relit.
     *
     * Même lecture que l'aperçu affiché sous le champ : c'est la même
     * fonction, donc ce qu'elle montre est exactement ce qui sera enregistré.
     */
    const { groups, optionPrices } = lireVariantes(variantText);

    const variants = groups.map((group) => {
      const previous = editing.variants.find((g) => g.name === group.name)?.photoOptions;
      if (!previous || previous.length !== editing.images.length) return group;
      // On garde chaque association encore valide au lieu de tout effacer si une seule option a changé
      const cleaned = previous.map((option) => (group.options.includes(option) ? option : ''));
      const hasAny = cleaned.some(Boolean);
      return hasAny ? { ...group, photoOptions: cleaned } : group;
    });

    setSaving(true);
    try {
      /*
       * Les aperçus sont recalculés à chaque enregistrement, à partir des
       * photos telles qu'elles sont à cet instant. C'est plus simple —
       * et surtout plus sûr — que de les suivre à chaque ajout, retrait ou
       * recadrage : ils ne peuvent pas se désaligner des photos.
       */
      const thumbnails = await apercusDePhotos(editing.images);
      await db.saveProduct({
        ...editing,
        name: editing.name.trim(),
        slug: editing.slug.trim() || slugify(editing.name),
        variants,
        optionPrices,
        thumbnails,
      });
      await reload();
      setEditing(null);
      notify('Produit enregistré');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Enregistrement impossible.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (product: Product) => {
    if (!window.confirm(`Supprimer définitivement « ${product.name} » ?`)) return;
    try {
      await db.deleteProduct(product.id);
      await reload();
      notify('Produit supprimé');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Suppression impossible.', 'error');
    }
  };

  const addImage = async (file: File | undefined) => {
    if (!file || !editing) return;
    try {
      const data = await compressImage(file, 1200, 0.78);
      setEditing({ ...editing, images: [...editing.images, data] });
    } catch {
      notify("Cette image n'a pas pu être lue.", 'error');
    }
  };

  /*
   * Les captures téléversées avant que le rognage existe gardent leurs bandes
   * noires et le bandeau de l'application. Ce bouton les reprend sur place,
   * sans rien re-téléverser. Rien n'est enregistré tant qu'on n'a pas cliqué
   * sur « Enregistrer » : la boutique voit d'abord le résultat.
   */
  const [recadrage, setRecadrage] = useState(false);
  const recadrerPhotos = async () => {
    if (!editing) return;
    setRecadrage(true);
    try {
      const avant = editing.images;
      const apres = await Promise.all(avant.map((src) => rognerCapture(src)));
      const changees = apres.filter((src, i) => src !== avant[i]).length;
      setEditing({ ...editing, images: apres });
      notify(
        changees === 0
          ? 'Aucune bande à retirer sur ces photos.'
          : `${changees} photo${changees > 1 ? 's' : ''} recadrée${changees > 1 ? 's' : ''}. Vérifiez, puis enregistrez.`,
      );
    } catch {
      notify("Le recadrage n'a pas abouti.", 'error');
    } finally {
      setRecadrage(false);
    }
  };

  /*
   * ─────────────────────────────────────────────────────────────
   *  RATTRAPAGE DES APERÇUS
   * ─────────────────────────────────────────────────────────────
   *  Les fiches enregistrées avant cette mise à jour n'ont que leur
   *  grande photo. Tant qu'un aperçu leur manque, la boutique doit aller
   *  chercher la photo entière pour remplir sa vignette : 300 Ko au lieu
   *  de 40.
   *
   *  Ce bouton les reprend une par une, sans rien re-téléverser : la
   *  photo est déjà là, elle est simplement réduite puis enregistrée à
   *  côté. À faire une fois ; ensuite chaque enregistrement s'en occupe.
   */
  /*
   * Les fiches sans aperçu. La liste ne portant plus les photos, on les
   * reconnaît à ce que la base en dit : elle a des photos (`imagesCount`)
   * mais pas d'aperçu.
   */
  /*
   * Chercher une fiche plutôt que la retrouver.
   *
   * Le catalogue compte 83 fiches : la liste faisait onze mille pixels de
   * haut sur un téléphone, soit treize écrans pour atteindre la dernière.
   * Le filtre ne change rien aux fiches — il décide seulement lesquelles
   * s'affichent.
   *
   * La recherche ignore les accents : « voile leopard » trouve « Voile
   * léopard ». Personne ne tape les accents sur un clavier de téléphone
   * quand il cherche vite.
   */
  const [recherche, setRecherche] = useState('');
  const [filtre, setFiltre] = useState<'tous' | ProductStatus>('tous');

  const sansAccent = (texte: string) =>
    texte
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

  const comptes = {
    tous: products.length,
    active: products.filter((p) => p.status === 'active').length,
    draft: products.filter((p) => p.status === 'draft').length,
    sold_out: products.filter((p) => p.status === 'sold_out').length,
  };

  const visibles = useMemo(() => {
    const terme = sansAccent(recherche.trim());
    return products.filter((p) => {
      if (filtre !== 'tous' && p.status !== filtre) return false;
      if (!terme) return true;
      return sansAccent(`${p.name} ${p.category}`).includes(terme);
    });
  }, [products, recherche, filtre]);

  const sansApercu = products.filter(
    (p) => (p.imagesCount ?? p.images.length) > 0 && (p.thumbnails ?? []).length === 0,
  );
  const [rattrapage, setRattrapage] = useState<{ fait: number; total: number } | null>(null);
  const genererLesApercus = async () => {
    if (sansApercu.length === 0) return;
    setRattrapage({ fait: 0, total: sansApercu.length });
    let echecs = 0;
    for (const [index, produit] of sansApercu.entries()) {
      try {
        // Les photos ne sont plus dans la liste : on va chercher celles de
        // cette fiche, on en tire l'aperçu, et on les réenregistre telles quelles.
        const images = produit.images.length > 0 ? produit.images : await db.getProductImages(produit.id);
        const thumbnails = await apercusDePhotos(images);
        await db.saveProduct({ ...produit, images, thumbnails });
      } catch {
        echecs += 1;
      }
      setRattrapage({ fait: index + 1, total: sansApercu.length });
    }
    await reload();
    setRattrapage(null);
    notify(
      echecs === 0
        ? `${sansApercu.length} fiche${sansApercu.length > 1 ? 's' : ''} allégée${sansApercu.length > 1 ? 's' : ''}.`
        : `${sansApercu.length - echecs} sur ${sansApercu.length} — ${echecs} n'ont pas abouti.`,
      echecs === 0 ? undefined : 'error',
    );
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">Boutique · Articles &amp; Voiles</p>
          <h2 className="mt-0.5 font-serif text-[26px] font-bold text-[#3D1220]">
            Produits ({products.length})
          </h2>
        </div>
        <Button size="sm" icon={<Plus className="size-4" />} onClick={() => void openEditor(blank())}>
          Ajouter
        </Button>
      </div>

      {sansApercu.length > 0 && (
        <div className="mt-5 rounded-[--radius-md] border border-line bg-cream/60 p-4">
          <p className="text-[13.5px] font-medium">
            {sansApercu.length} fiche{sansApercu.length > 1 ? 's' : ''} ralentissent la boutique
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-stone">
            Leurs photos sont envoyées en taille réelle pour remplir une vignette de 167 px. En
            générant leurs aperçus, la boutique n'en télécharge plus qu'un dixième — et rien n'est
            perdu : la grande photo reste sur la fiche.
          </p>
          <Button
            size="sm"
            variant="secondary"
            className="mt-3"
            icon={<Images className="size-4" />}
            disabled={rattrapage !== null}
            onClick={() => void genererLesApercus()}
          >
            {rattrapage
              ? `Génération… ${rattrapage.fait} / ${rattrapage.total}`
              : 'Générer les aperçus'}
          </Button>
        </div>
      )}

      <div className="mt-5">
        <label className="relative block">
          <span className="sr-only">Chercher une fiche</span>
          <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#7E1E3C]/70" />
          <input
            type="search"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Chercher un nom, un rayon…"
            className="h-11 w-full rounded-full border border-[#F4C7D3] bg-white pl-10 pr-4 text-[15px] text-[#3D1220] shadow-2xs outline-none transition-colors placeholder:text-[#8a6470] focus:border-[#7E1E3C] focus:ring-2 focus:ring-[#FCE8EE]"
          />
        </label>

        <div className="no-scrollbar -mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {(
            [
              ['tous', 'Tous'],
              ['active', 'En vente'],
              ['draft', 'Brouillons'],
              ['sold_out', 'Épuisés'],
            ] as const
          ).map(([id, intitule]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFiltre(id)}
              aria-pressed={filtre === id}
              className={cn(
                'press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium transition-all',
                filtre === id
                  ? 'bg-[#7E1E3C] text-white shadow-[0_6px_14px_-4px_rgba(126,30,60,0.45)]'
                  : 'border border-[#F4C7D3]/80 bg-white text-[#541225] hover:bg-[#FCE8EE]',
              )}
            >
              {intitule}
              <span className="text-[11px] tabular-nums opacity-75">{comptes[id]}</span>
            </button>
          ))}
        </div>

        {(recherche.trim() || filtre !== 'tous') && (
          <p className="mt-3 text-[12.5px] font-medium text-[#7E1E3C]">
            {visibles.length} fiche{visibles.length > 1 ? 's' : ''} sur {products.length}
          </p>
        )}
      </div>

      {visibles.length === 0 ? (
        <p className="mt-6 rounded-[22px] border border-[#F4C7D3]/85 bg-white p-6 text-center text-[13.5px] text-[#8a6470] shadow-xs">
          Aucune fiche ne correspond. Effacez la recherche ou changez de filtre.
        </p>
      ) : (
      <ul className="mt-4 divide-y divide-[#F4C7D3]/50 rounded-[22px] border border-[#F4C7D3]/85 bg-white shadow-[0_14px_34px_-18px_rgba(126,30,60,0.12)]">
        {visibles.map((product) => (
          <li key={product.id} className="flex items-center gap-4 p-4 transition-colors first:rounded-t-[22px] last:rounded-b-[22px] hover:bg-[#FFF9FA]">
            <div className="size-14 shrink-0 overflow-hidden rounded-[12px] border border-[#F4C7D3]/60 bg-[#FCE8EE]">
              {(product.thumbnails?.[0] ?? product.images[0]) && (
                <img
                  src={product.thumbnails?.[0] ?? product.images[0]}
                  alt=""
                  className="size-full object-cover"
                  loading="lazy"
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold text-[#3D1220]">{product.name}</p>
              <p className="mt-0.5 text-[12.5px] text-[#8a6470]">
                {formatFcfa(product.price)} ·{' '}
                {product.stock === null ? 'stock non suivi' : `${product.stock} en stock`}
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {product.status === 'draft' && <Badge tone="neutral">Brouillon</Badge>}
                {product.status === 'sold_out' && <Badge tone="soldout">Épuisé</Badge>}
                {product.isNew && <Badge tone="new">Nouveau</Badge>}
                {product.isPopular && <Badge tone="popular">Populaire</Badge>}
              </div>
            </div>
            <div className="flex shrink-0 gap-1.5">
              <button
                type="button"
                onClick={() => void openEditor(product)}
                disabled={ouverture !== null}
                aria-label={`Modifier ${product.name}`}
                className="press grid size-9 cursor-pointer place-items-center rounded-full border border-[#F4C7D3]/80 bg-[#FFF8FA] text-[#581127] transition-colors hover:bg-[#FCE8EE] disabled:opacity-50"
              >
                <Pencil className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => void remove(product)}
                aria-label={`Supprimer ${product.name}`}
                className="press grid size-9 cursor-pointer place-items-center rounded-full border border-[#F4C7D3]/80 bg-[#FFF8FA] text-[#8a2f2f] transition-colors hover:bg-[#FCE8EE]"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>
      )}

      <Sheet
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.name ? 'Modifier le produit' : 'Nouveau produit'}
        footer={
          <div className="flex gap-3">
            <Button variant="secondary" full onClick={() => setEditing(null)}>
              Annuler
            </Button>
            <Button full loading={saving} onClick={() => void save()}>
              Enregistrer
            </Button>
          </div>
        }
      >
        {editing && (
          <div>
            <FormRow>
              <Label htmlFor="p-name">Nom</Label>
              <Input
                id="p-name"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              />
            </FormRow>
            <FormRow>
              <Label htmlFor="p-desc">Description</Label>
              <Textarea
                id="p-desc"
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              />
            </FormRow>
            <div className="grid gap-x-4 sm:grid-cols-2">
              <FormRow>
                <Label htmlFor="p-price">Prix (FCFA)</Label>
                <Input
                  id="p-price"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  value={editing.price || ''}
                  onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                />
              </FormRow>
              <FormRow>
                <Label htmlFor="p-compare" hint="(prix barré, facultatif)">
                  Ancien prix
                </Label>
                <Input
                  id="p-compare"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  value={editing.compareAtPrice ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      compareAtPrice: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                />
              </FormRow>
              <FormRow>
                <Label htmlFor="p-dizaine" hint="(10 pièces, facultatif)">
                  Prix gros (dizaine)
                </Label>
                <Input
                  id="p-dizaine"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={100}
                  placeholder="Ex : 25000"
                  value={editing.priceDizaine ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      priceDizaine: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                />
              </FormRow>
              <FormRow>
                <Label htmlFor="p-douzaine" hint="(lot 12 pièces, facultatif)">
                  Prix gros (douzaine)
                </Label>
                <Input
                  id="p-douzaine"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={100}
                  placeholder="Ex : 28000"
                  value={editing.wholesaleLot?.price ?? ''}
                  onChange={(e) => {
                    const price = e.target.value ? Number(e.target.value) : 0;
                    setEditing({
                      ...editing,
                      wholesaleLot:
                        price > 0
                          ? { quantity: editing.wholesaleLot?.quantity || 12, price }
                          : null,
                    });
                  }}
                />
              </FormRow>
              <FormRow>
                <Label htmlFor="p-cat">Catégorie</Label>
                <Select
                  id="p-cat"
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                >
                  {CATEGORIES.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </Select>
              </FormRow>
              <FormRow>
                <Label htmlFor="p-status">Statut</Label>
                <Select
                  id="p-status"
                  value={editing.status}
                  onChange={(e) =>
                    setEditing({ ...editing, status: e.target.value as Product['status'] })
                  }
                >
                  <option value="active">En vente</option>
                  <option value="draft">Brouillon (masqué)</option>
                  <option value="sold_out">Épuisé</option>
                </Select>
              </FormRow>
              <FormRow>
                <Label htmlFor="p-stock" hint="(vide = non suivi)">
                  Stock
                </Label>
                <Input
                  id="p-stock"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={editing.stock ?? ''}
                  onChange={(e) =>
                    setEditing({ ...editing, stock: e.target.value === '' ? null : Number(e.target.value) })
                  }
                />
              </FormRow>
              <FormRow>
                <Label htmlFor="p-chart" hint="(numéros de teintes)">
                  Nuancier
                </Label>
                <Select
                  id="p-chart"
                  value={editing.colorChartId ?? ''}
                  onChange={(e) =>
                    setEditing({ ...editing, colorChartId: e.target.value || null })
                  }
                >
                  <option value="">Aucun</option>
                  {COLOR_CHARTS.map((chart) => (
                    <option key={chart.id} value={chart.id}>
                      {chart.label} ({chart.swatches.length})
                    </option>
                  ))}
                </Select>
              </FormRow>
              <FormRow>
                <Label htmlFor="p-slug" hint="(URL)">
                  Identifiant
                </Label>
                <Input
                  id="p-slug"
                  value={editing.slug}
                  placeholder={slugify(editing.name)}
                  onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                />
              </FormRow>
            </div>

            <FormRow>
              <Label htmlFor="p-variants" hint="une ligne par groupe">
                Variantes
              </Label>
              <Textarea
                id="p-variants"
                value={variantText}
                onChange={(e) => setVariantText(e.target.value)}
                placeholder={
                  'Modèle: Noir fleuri, Fauve (épuisé)\nFormat: Lot de 4 (550), Lot de 12 (1200)'
                }
              />
              <p className="mt-1.5 text-[12px] leading-relaxed text-stone">
                Ajoutez <span className="font-medium">(épuisé)</span> après un modèle vendu : il
                reste visible, barré, mais ne peut plus être commandé.
                <br />
                Un <span className="font-medium">nombre entre parenthèses</span> donne son propre
                prix à l'option : <span className="font-medium">Lot de 12 (1200)</span>. Les autres
                gardent le prix de l'article. La vignette affiche alors « dès… ».
              </p>

              {apercu && (
                <div className="mt-3 rounded-[--radius-md] border border-line bg-cream/70 p-3.5">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-stone">
                    Ce que la fiche fera
                  </p>

                  {/* L'accord photo ↔ modèle, dit dans les deux sens. */}
                  {apercu.groupePhoto ? (
                    <>
                      <p className="mt-2 text-[12.5px] leading-relaxed text-graphite">
                        <span className="font-medium text-mauve">
                          Chaque photo choisit son modèle.
                        </span>{' '}
                        La cliente fait défiler la galerie ou appuie sur une photo, et le modèle —
                        donc son prix — suit.
                      </p>
                      <ul className="mt-2 space-y-1">
                        {apercu.correspondance.map((option, index) => {
                          const prix = apercu.optionPrices[apercu.groupePhoto!.name]?.[option];
                          return (
                            <li
                              key={`${option}-${index}`}
                              className="flex items-center gap-2.5 text-[12.5px] text-graphite"
                            >
                              {editing.images[index] ? (
                                <img
                                  src={editing.images[index]}
                                  alt=""
                                  className="size-9 shrink-0 rounded-[--radius-xs] bg-white object-cover"
                                />
                              ) : (
                                <span className="size-9 shrink-0 rounded-[--radius-xs] bg-white" />
                              )}
                              <span className="min-w-0 flex-1">{option}</span>
                              <span className="shrink-0 text-right tabular-nums">
                                {formatFcfa(typeof prix === 'number' ? prix : editing.price)}
                                {typeof prix !== 'number' && (
                                  <span className="block text-[11px] text-stone">
                                    prix de l'article
                                  </span>
                                )}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </>
                  ) : (
                    <p className="mt-2 text-[12.5px] leading-relaxed text-graphite">
                      {apercu.photos === 0
                        ? "Ajoutez des photos : avec autant de photos que de modèles dans un groupe, appuyer sur une photo choisira le modèle."
                        : `Les photos ne choisissent pas le modèle : ${apercu.photos} photo${
                            apercu.photos > 1 ? 's' : ''
                          } pour ${apercu.groups
                            .map((g) => `${g.options.length} dans « ${g.name} »`)
                            .join(', ')}. Il en faut autant des deux côtés.`}
                    </p>
                  )}

                  {/* Les prix des autres groupes, ceux qui ne suivent pas les photos. */}
                  {apercu.groups
                    .filter((group) => group.name !== apercu.groupePhoto?.name)
                    .filter((group) => apercu.optionPrices[group.name])
                    .map((group) => (
                      <p
                        key={group.name}
                        className="mt-2 text-[12.5px] leading-relaxed text-graphite"
                      >
                        <span className="font-medium">{group.name}</span> :{' '}
                        {group.options
                          .map((option) => {
                            const prix = apercu.optionPrices[group.name]?.[option];
                            return typeof prix === 'number'
                              ? `${option} ${formatFcfa(prix)}`
                              : `${option} ${formatFcfa(editing.price)}`;
                          })
                          .join(' · ')}
                      </p>
                    ))}
                </div>
              )}
            </FormRow>

            <FormRow>
              <Label>Photos</Label>
              <div className="flex flex-wrap gap-2">
                {editing.images.map((image, index) => (
                  <div key={index} className="w-20">
                    <div className="relative size-20 overflow-hidden rounded-[--radius-xs] bg-cream">
                      <img src={image} alt="" className="size-full object-cover" />
                      <button
                        type="button"
                        aria-label="Retirer la photo"
                        onClick={() =>
                          setEditing({
                            ...editing,
                            images: editing.images.filter((_, i) => i !== index),
                          })
                        }
                        className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-ink/80 text-ivory"
                      >
                        <X className="size-3" />
                      </button>
                    </div>

                    {/* Le coloris que cette photo montre. Voir plus haut :
                        c'est cette ligne qui fait exister la planche. */}
                    {groupePhotos && (
                      <select
                        aria-label={`Coloris de la photo ${index + 1}`}
                        value={correspondance[index] ?? ''}
                        onChange={(e) => nommerPhoto(index, e.target.value)}
                        className="mt-1 w-full rounded-[--radius-xs] border border-line bg-white px-1 py-1 text-[11px] text-graphite"
                      >
                        <option value="">— à nommer</option>
                        {groupePhotos.options.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ))}
                <label className="press grid size-20 shrink-0 cursor-pointer place-items-center self-start rounded-[--radius-xs] border border-dashed border-line bg-white text-stone">
                  <ImagePlus className="size-5" />
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => void addImage(e.target.files?.[0])}
                  />
                </label>
              </div>

              {groupePhotos && editing.images.length > 0 && (
                <p className="mt-2.5 rounded-[--radius-md] bg-cream px-3.5 py-3 text-[12px] leading-relaxed text-stone">
                  <strong className="font-medium text-ink">
                    Nommez le coloris de chaque photo
                  </strong>{' '}
                  (groupe « {groupePhotos.name} ») et la fiche affichera la planche des coloris :
                  une vignette par teinte, avec son nom dessous, comme une planche envoyée en
                  message privé.{' '}
                  {aNommer > 0 ? (
                    <strong className="font-medium text-[#8a2f2f]">
                      Il reste {aNommer} photo{aNommer > 1 ? 's' : ''} à nommer — tant qu'il en
                      reste une, la planche ne s'affiche pas.
                    </strong>
                  ) : (
                    <strong className="font-medium text-emerald-800">
                      Toutes les photos sont nommées : la planche s'affichera.
                    </strong>
                  )}
                </p>
              )}

              {editing.images.length > 0 && (
                <div className="mt-2.5">
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Crop className="size-4" />}
                    disabled={recadrage}
                    onClick={() => void recadrerPhotos()}
                  >
                    {recadrage ? 'Recadrage…' : 'Retirer les bandes de capture'}
                  </Button>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-stone">
                    Une capture d'écran garde la barre d'état, les bandes noires et le bouton de
                    l'application autour de la photo. Ce bouton ne garde que la photo. Les nouvelles
                    photos sont recadrées toutes seules ; celui-ci sert à reprendre les anciennes.
                    Vérifiez le résultat avant d'enregistrer.
                  </p>
                </div>
              )}
            </FormRow>

            <div className="flex flex-wrap gap-5 pt-1">
              <label className="inline-flex items-center gap-2 text-[14px]">
                <input
                  type="checkbox"
                  className="size-4 accent-[#7E1E3C]"
                  checked={editing.isNew ?? false}
                  onChange={(e) => setEditing({ ...editing, isNew: e.target.checked })}
                />
                Badge « Nouveau »
              </label>
              <label className="inline-flex items-center gap-2 text-[14px]">
                <input
                  type="checkbox"
                  className="size-4 accent-[#7E1E3C]"
                  checked={editing.isPopular ?? false}
                  onChange={(e) => setEditing({ ...editing, isPopular: e.target.checked })}
                />
                Badge « Populaire »
              </label>
              <label className="inline-flex items-start gap-2 text-[14px]">
                <input
                  type="checkbox"
                  className="mt-1 size-4 accent-[#7E1E3C]"
                  checked={editing.otherColorsAvailable ?? false}
                  onChange={(e) =>
                    setEditing({ ...editing, otherColorsAvailable: e.target.checked })
                  }
                />
                <span>
                  Autres coloris sur demande
                  <span className="mt-0.5 block text-[12px] leading-snug text-stone">
                    La fiche invite la cliente à préciser le coloris qu'elle cherche.
                  </span>
                </span>
              </label>
            </div>

            {/* ── Mesures de la pièce ───────────────────────── */}
            <div className="mt-8 border-t border-line pt-6">
              <h3 className="text-[16px]">Mesures de la pièce</h3>
              <p className="mt-1 text-[12px] leading-relaxed text-stone">
                Mesurez l'article à plat, en centimètres. Tant que rien n'est saisi, la fiche
                n'affiche aucun tableau — mieux vaut pas de mesure qu'une mesure approximative
                sur laquelle une cliente choisirait sa taille.
              </p>

              <div className="mt-4 grid gap-2">
                {(editing.measurements ?? []).map((m, index) => (
                  <div key={index} className="flex gap-2">
                    <Input
                      aria-label="Mesure"
                      placeholder="Longueur totale"
                      value={m.label}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          measurements: (editing.measurements ?? []).map((x, i) =>
                            i === index ? { ...x, label: e.target.value } : x,
                          ),
                        })
                      }
                    />
                    <Input
                      aria-label="Valeur"
                      placeholder="140 cm"
                      value={m.value}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          measurements: (editing.measurements ?? []).map((x, i) =>
                            i === index ? { ...x, value: e.target.value } : x,
                          ),
                        })
                      }
                    />
                    <button
                      type="button"
                      aria-label="Retirer cette mesure"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          measurements: (editing.measurements ?? []).filter((_, i) => i !== index),
                        })
                      }
                      className="press shrink-0 rounded-[--radius-sm] border border-line px-3 text-stone"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<Plus className="size-4" />}
                  onClick={() =>
                    setEditing({
                      ...editing,
                      measurements: [...(editing.measurements ?? []), { label: '', value: '' }],
                    })
                  }
                >
                  Ajouter une mesure
                </Button>
                {(editing.measurements ?? []).length === 0 && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        measurements: MESURES_ABAYA.map((label) => ({ label, value: '' })),
                      })
                    }
                  >
                    Modèle abaya
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}
