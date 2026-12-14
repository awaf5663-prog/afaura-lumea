import {
  Camera,
  Check,
  ChevronDown,
  Crop,
  ImagePlus,
  Images,
  Layers,
  Package,
  Palette,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { cn } from '@/src/lib/cn';
import { Button } from '@/src/components/ui/Button';
import { FormRow, Input, Label, Select, Textarea } from '@/src/components/ui/Field';
import { COLOR_CHARTS } from '@/src/config/colorCharts';
import { CATEGORIES } from '@/src/data/seed';
import { useToast } from '@/src/hooks/useToast';
import { formatFcfa } from '@/src/lib/format';
import { apercusDePhotos, compressImage, rognerCapture } from '@/src/lib/image';
import { uid } from '@/src/lib/orderNumber';
import { findPhotoGroup, photoOptionsOf } from '@/src/lib/variants';
import { ecrireVariantes, lireVariantes } from '@/src/lib/variantText';
import { db, modeDonnees } from '@/src/services';
import type { Product, ProductStatus } from '@/src/types';

const MESURES_ABAYA = ['Épaules', 'Poitrine', 'Longueur', 'Longueur de manche'];

const slugify = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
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

const CATEGORY_MAP = new Map(CATEGORIES.map((c) => [c.id, c.name]));

const SWATCH_COLORS: Array<[RegExp, string]> = [
  [/noir|ébène|ebene/i, '#231F20'],
  [/blanc|ivoire|perle|écru|ecru/i, '#F5EFEA'],
  [/rose|poudre|fleur|framboise|fuchsia/i, '#E99EB4'],
  [/mauve|prune|lilas|violet/i, '#A67BB1'],
  [/bleu|ciel|marine|indigo|denim/i, '#7CB9E8'],
  [/vert|sauge|kaki|olive|menthe|emeraude/i, '#6B8E72'],
  [/beige|nude|taupe|sable|camel|champagne/i, '#D6C1AA'],
  [/marron|moka|chocolat|café|brun/i, '#7B4F3A'],
  [/bordeaux|grenat|rouge|cerise/i, '#7E1E3C'],
  [/doré|or|jaune|moutarde/i, '#D4AF37'],
  [/gris|argent/i, '#A9A9B0'],
];

function guessColorHex(name: string): string {
  for (const [pattern, hex] of SWATCH_COLORS) {
    if (pattern.test(name)) return hex;
  }
  return '#E296A9';
}

export function AdminProducts({
  products,
  reload,
  onOpenNuanciers,
}: {
  products: Product[];
  reload: () => Promise<void>;
  onOpenNuanciers?: () => void;
}) {
  const { notify } = useToast();
  const [editing, setEditing] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [variantText, setVariantText] = useState('');
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [newColorName, setNewColorName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#D69EA9');
  const [newColorDegrade, setNewColorDegrade] = useState(false);
  const [newColorInStock, setNewColorInStock] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [customColors, setCustomColors] = useState<Record<string, string>>({});

  const [ouverture, setOuverture] = useState<string | null>(null);
  const openEditor = async (product: Product) => {
    setPhotoUrlInput('');
    setNewColorName('');
    setShowAdvanced(false);
    const neuf =
      product.images.length === 0 &&
      (product.thumbnails ?? []).length === 0 &&
      (product.imagesCount ?? 0) === 0;
    if (neuf) {
      setEditing({ ...product });
      setVariantText(ecrireVariantes(product.variants, product.optionPrices));
      return;
    }
    setOuverture(product.id);
    try {
      const images =
        product.images.length > 0 ? product.images : await db.getProductImages(product.id);
      setEditing({ ...product, images });
      setVariantText(ecrireVariantes(product.variants, product.optionPrices));
    } catch {
      notify("Les photos de cette fiche n'ont pas pu être chargées. Réessayez.", 'error');
    } finally {
      setOuverture(null);
    }
  };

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

  // Helpers pour manipuler directement les teintes dans la modale
  const parsedGroups = useMemo(() => lireVariantes(variantText).groups, [variantText]);
  const colorGroupIndex = useMemo(() => {
    if (parsedGroups.length === 0) return -1;
    const idx = parsedGroups.findIndex((g) => /couleur|teinte|coloris|modèle/i.test(g.name));
    return idx >= 0 ? idx : 0;
  }, [parsedGroups]);
  const activeColorGroup = colorGroupIndex >= 0 ? parsedGroups[colorGroupIndex] : null;

  const syncVariantGroups = (nextGroups: typeof parsedGroups) => {
    const parsed = lireVariantes(variantText);
    const nextText = ecrireVariantes(nextGroups, parsed.optionPrices);
    setVariantText(nextText);
    if (editing) {
      setEditing({ ...editing, variants: nextGroups });
    }
  };

  const toggleColorStock = (option: string) => {
    if (!activeColorGroup || colorGroupIndex < 0) return;
    const sold = activeColorGroup.soldOutOptions ?? [];
    const nextSold = sold.includes(option) ? sold.filter((x) => x !== option) : [...sold, option];
    const nextGroups = parsedGroups.map((g, i) =>
      i === colorGroupIndex ? { ...g, soldOutOptions: nextSold } : g,
    );
    syncVariantGroups(nextGroups);
  };

  const removeColorOption = (option: string) => {
    if (!activeColorGroup || colorGroupIndex < 0) return;
    const nextGroups = parsedGroups
      .map((g, i) =>
        i === colorGroupIndex
          ? {
              ...g,
              options: g.options.filter((o) => o !== option),
              soldOutOptions: (g.soldOutOptions ?? []).filter((o) => o !== option),
            }
          : g,
      )
      .filter((g) => g.options.length > 0);
    syncVariantGroups(nextGroups);
  };

  const addColorOption = () => {
    const raw = newColorName.trim();
    if (!raw) return;
    const label = newColorDegrade && !/dégradé/i.test(raw) ? `${raw} (Dégradé)` : raw;
    setCustomColors((m) => ({ ...m, [label]: newColorHex }));
    if (colorGroupIndex >= 0 && activeColorGroup) {
      if (activeColorGroup.options.includes(label)) {
        notify(`« ${label} » existe déjà.`, 'error');
        return;
      }
      const nextGroups = parsedGroups.map((g, i) =>
        i === colorGroupIndex
          ? {
              ...g,
              options: [...g.options, label],
              soldOutOptions: newColorInStock
                ? g.soldOutOptions
                : [...(g.soldOutOptions ?? []), label],
            }
          : g,
      );
      syncVariantGroups(nextGroups);
    } else {
      syncVariantGroups([
        {
          name: 'Couleur',
          options: [label],
          soldOutOptions: newColorInStock ? [] : [label],
        },
      ]);
    }
    setNewColorName('');
    setNewColorDegrade(false);
    setNewColorInStock(true);
  };

  const save = async () => {
    if (!editing) return;
    if (!editing.name.trim()) return notify('Le nom est obligatoire.', 'error');
    if (!Number.isFinite(editing.price) || editing.price <= 0)
      return notify('Le prix doit être supérieur à 0.', 'error');

    const { groups, optionPrices } = lireVariantes(variantText);

    const variants = groups.map((group) => {
      const previous = editing.variants.find((g) => g.name === group.name)?.photoOptions;
      if (!previous || previous.length !== editing.images.length) return group;
      const cleaned = previous.map((option) => (group.options.includes(option) ? option : ''));
      const hasAny = cleaned.some(Boolean);
      return hasAny ? { ...group, photoOptions: cleaned } : group;
    });

    setSaving(true);
    try {
      const cleanImages = editing.images.filter((s) => Boolean(s?.trim()));
      const thumbnails = (await apercusDePhotos(cleanImages)).filter((s) => Boolean(s?.trim()));
      await db.saveProduct({
        ...editing,
        name: editing.name.trim(),
        slug: editing.slug.trim() || slugify(editing.name),
        images: cleanImages,
        variants,
        optionPrices,
        thumbnails,
      });
      await reload();
      setEditing(null);
      notify('Modèle enregistré et publié !');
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
      notify('Modèle supprimé');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Suppression impossible.', 'error');
    }
  };

  const addImages = async (files: FileList | null) => {
    if (!files || !files.length || !editing) return;
    try {
      const compressed = await Promise.all(
        Array.from(files).map((file) => compressImage(file, 900, 0.72)),
      );
      setEditing({ ...editing, images: [...editing.images, ...compressed] });
    } catch {
      notify("Une ou plusieurs images n'ont pas pu être lues.", 'error');
    }
  };

  const addImageUrl = () => {
    const url = photoUrlInput.trim();
    if (!url || !editing) return;
    if (!/^https?:\/\/|^data:image\//i.test(url)) {
      notify('Collez un lien image valide (https://...).', 'error');
      return;
    }
    setEditing({ ...editing, images: [...editing.images, url] });
    setPhotoUrlInput('');
  };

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

  const [recherche, setRecherche] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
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
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!terme) return true;
      return sansAccent(`${p.name} ${CATEGORY_MAP.get(p.category) ?? p.category}`).includes(terme);
    });
  }, [products, recherche, categoryFilter, filtre]);

  const sansApercu =
    modeDonnees() === 'cloudflare'
      ? []
      : products.filter(
          (p) => (p.imagesCount ?? p.images.length) > 0 && (p.thumbnails ?? []).length === 0,
        );
  const [rattrapage, setRattrapage] = useState<{ fait: number; total: number } | null>(null);
  const genererLesApercus = async () => {
    if (sansApercu.length === 0) return;
    setRattrapage({ fait: 0, total: sansApercu.length });
    let echecs = 0;
    for (const [index, produit] of sansApercu.entries()) {
      try {
        const images =
          produit.images.length > 0 ? produit.images : await db.getProductImages(produit.id);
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
    <div className="space-y-5">
      {/* En-tête Gestion des Modèles */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-[26px] font-bold text-[#3D1220] sm:text-[30px]">
            Gestion des Modèles ({products.length})
          </h2>
          <p className="mt-0.5 text-[13.5px] text-[#8a6470]">
            Ajoutez de nouvelles créations avec photos réelles, ajustez les prix, stocks et promotions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onOpenNuanciers && (
            <button
              type="button"
              onClick={onOpenNuanciers}
              className="press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#F4C7D3] bg-white px-4 py-2 text-[12.5px] font-semibold text-[#581127] shadow-2xs transition-colors hover:bg-[#FCE8EE]"
            >
              <Palette className="size-3.5 text-[#7E1E3C]" />
              <span>Nuanciers &amp; Disponibilités</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void openEditor(blank())}
            className="button-3d-rose-fonce press inline-flex cursor-pointer items-center gap-1.5 rounded-full px-5 py-2.5 text-[12.5px] font-semibold text-white"
          >
            <Plus className="size-4" />
            <span>Ajouter un Nouveau Modèle</span>
          </button>
        </div>
      </div>

      {sansApercu.length > 0 && (
        <div className="rounded-[20px] border border-[#F4C7D3] bg-[#FFF8FA] p-4 shadow-xs">
          <p className="text-[13.5px] font-semibold text-[#3D1220]">
            {sansApercu.length} fiche{sansApercu.length > 1 ? 's' : ''} ralentissent la boutique
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-[#8a6470]">
            Générez leurs aperçus légers pour accélérer le chargement mobile sans perdre les photos d'origine.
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

      {/* Barre Recherche + Catégories + Statut */}
      <div className="space-y-2.5">
        <div className="flex flex-col gap-2.5 rounded-[22px] border border-[#F4C7D3]/80 bg-white p-3 shadow-2xs sm:flex-row sm:items-center">
          <label className="relative block flex-1">
            <span className="sr-only">Rechercher un modèle</span>
            <Search
              aria-hidden
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8a6470]"
            />
            <input
              type="search"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              placeholder="Rechercher un modèle par nom..."
              className="h-10 w-full rounded-full border border-[#F4C7D3]/70 bg-[#FAF3F4]/70 pl-10 pr-4 text-[13.5px] text-[#3D1220] outline-none transition-colors placeholder:text-[#8a6470] focus:border-[#7E1E3C] focus:bg-white"
            />
          </label>

          <select
            aria-label="Filtrer par catégorie"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-10 cursor-pointer rounded-full border border-[#F4C7D3] bg-[#FFF8FA] px-4 text-[13px] font-semibold text-[#581127] outline-none focus:border-[#7E1E3C]"
          >
            <option value="all">Toutes les catégories</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap">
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
                'press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-all',
                filtre === id
                  ? 'bg-[#581127] text-white shadow-xs'
                  : 'border border-[#F4C7D3]/80 bg-white text-[#541225] hover:bg-[#FCE8EE]',
              )}
            >
              <span>{intitule}</span>
              <span className="text-[11px] tabular-nums opacity-75">{comptes[id]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Grille 4 colonnes des Modèles */}
      {visibles.length === 0 ? (
        <div className="rounded-[24px] border border-[#F4C7D3]/85 bg-white p-10 text-center text-[13.5px] text-[#8a6470]">
          Aucun modèle ne correspond à votre recherche.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {visibles.map((product) => {
            const thumb =
              product.thumbnails?.find((s) => Boolean(s?.trim())) ??
              product.images.find((s) => Boolean(s?.trim()));
            const photoCount = product.imagesCount ?? product.images.length;
            const hasWholesale = Boolean(product.priceDizaine || product.wholesaleLot?.price);
            const topBadge = product.isNew
              ? 'Nouveau'
              : product.isPopular
                ? 'Top Vente'
                : hasWholesale
                  ? 'Lot Dispo'
                  : null;
            const catName = CATEGORY_MAP.get(product.category) ?? product.category;

            return (
              <article
                key={product.id}
                className="flex flex-col justify-between rounded-[22px] border border-[#F4C7D3]/85 bg-white p-2.5 shadow-[0_12px_28px_-18px_rgba(126,30,60,0.14)] transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-16px_rgba(126,30,60,0.2)]"
              >
                <div>
                  <div className="relative aspect-[3/4] overflow-hidden rounded-[16px] bg-[#FAF3F4]">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={product.name}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="size-full object-cover"
                      />
                    ) : (
                      <div className="grid size-full place-items-center text-[#E296A9]">
                        <Package className="size-8" />
                      </div>
                    )}

                    {topBadge && (
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-[#3D1220]/90 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
                        {topBadge}
                      </span>
                    )}

                    <span className="absolute bottom-2.5 right-2.5 rounded-full bg-[#2D0D18]/80 px-2.5 py-0.5 text-[10px] font-semibold tabular-nums text-white backdrop-blur-xs">
                      {photoCount} photo(s)
                    </span>
                  </div>

                  <div className="px-1 pt-3">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="truncate font-serif text-[13.5px] font-bold uppercase tracking-wide text-[#3D1220]">
                        {product.name}
                      </h3>
                      <span
                        className={cn(
                          'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold',
                          product.status === 'active'
                            ? product.readyToShip
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-emerald-50 text-emerald-700'
                            : product.status === 'draft'
                              ? 'bg-[#FAF3F4] text-[#8a6470]'
                              : 'bg-rose-100 text-[#8a2f2f]',
                        )}
                      >
                        {product.status === 'active'
                          ? product.readyToShip
                            ? 'En boutique'
                            : 'Disponible'
                          : product.status === 'draft'
                            ? 'Brouillon'
                            : 'Épuisé'}
                      </span>
                    </div>

                    <p className="mt-1 truncate text-[11.5px] text-[#8a6470]">
                      {catName} ·{' '}
                      {product.stock !== null ? `Stock: ${product.stock} pcs` : 'Sur commande'}
                    </p>

                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-[14.5px] font-bold tabular-nums text-[#581127]">
                        {formatFcfa(product.price)}
                      </span>
                      {product.compareAtPrice && product.compareAtPrice > product.price && (
                        <span className="text-[11.5px] tabular-nums text-[#8a6470] line-through">
                          {formatFcfa(product.compareAtPrice)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-2 px-1 pb-0.5">
                  <button
                    type="button"
                    disabled={ouverture !== null}
                    onClick={() => void openEditor(product)}
                    className="press flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#F4C7D3]/70 bg-[#FAF3F4] text-[12.5px] font-semibold text-[#581127] transition-colors hover:bg-[#FCE8EE] disabled:opacity-50"
                  >
                    <Pencil className="size-3.5" />
                    <span>{ouverture === product.id ? 'Ouverture…' : 'Modifier'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void remove(product)}
                    aria-label={`Supprimer ${product.name}`}
                    className="press grid size-9 shrink-0 cursor-pointer place-items-center rounded-xl border border-[#F4C7D3]/70 bg-[#FFF8FA] text-[#c23b5a] transition-colors hover:bg-rose-50"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modale d'édition complète du Modèle */}
      {editing && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label={editing.name ? `Modifier "${editing.name}"` : 'Nouveau Modèle'}
        >
          <div className="animate-fade flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] border border-[#F4C7D3] bg-white shadow-2xl">
            {/* En-tête modale */}
            <header className="flex items-center justify-between gap-3 border-b border-[#F4C7D3]/50 px-5 py-4 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[#581127] text-white shadow-xs">
                  <Package className="size-5" />
                </span>
                <div className="min-w-0">
                  <h3 className="truncate font-serif text-[20px] font-bold text-[#3D1220]">
                    {editing.name ? `Modifier "${editing.name}"` : 'Nouveau Modèle'}
                  </h3>
                  <p className="truncate text-[12px] text-[#8a6470]">
                    Insérez les photos de la création, fixez le prix et configurez la promotion.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Fermer"
                className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full bg-[#FAF3F4] text-[#581127] hover:bg-[#FCE8EE]"
              >
                <X className="size-4" />
              </button>
            </header>

            {/* Corps scrollable */}
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
              {/* Bloc Photos du Modèle */}
              <section className="rounded-[22px] border border-[#F4C7D3] bg-[#FFF8FA] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#3D1220]">
                    <Images className="size-4 text-[#7E1E3C]" />
                    Photos du Modèle ({editing.images.length})
                  </span>

                  <label className="button-3d-rose-fonce press inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-semibold text-white">
                    <Camera className="size-3.5" />
                    <span>Importer depuis l'appareil / mobile</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="sr-only"
                      onChange={(e) => {
                        void addImages(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                <div className="mt-3.5 flex flex-wrap gap-2.5">
                  {editing.images.map((image, index) => (
                    <div key={index} className="w-24">
                      <div className="relative h-32 w-24 overflow-hidden rounded-2xl border border-[#F4C7D3] bg-white">
                        <img src={image} alt="" className="size-full object-cover" />
                        {index === 0 && (
                          <span className="absolute left-1.5 top-1.5 rounded-full bg-[#581127]/90 px-2 py-0.5 text-[9.5px] font-bold text-white">
                            Principale
                          </span>
                        )}
                        <button
                          type="button"
                          aria-label="Retirer la photo"
                          onClick={() =>
                            setEditing({
                              ...editing,
                              images: editing.images.filter((_, i) => i !== index),
                            })
                          }
                          className="absolute right-1.5 top-1.5 grid size-5 cursor-pointer place-items-center rounded-full bg-[#2D0D18]/80 text-white hover:bg-[#581127]"
                        >
                          <X className="size-3" />
                        </button>
                      </div>

                      {groupePhotos && (
                        <select
                          aria-label={`Coloris de la photo ${index + 1}`}
                          value={correspondance[index] ?? ''}
                          onChange={(e) => nommerPhoto(index, e.target.value)}
                          className="mt-1 w-full rounded-lg border border-[#F4C7D3] bg-white px-1.5 py-1 text-[10.5px] text-[#3D1220]"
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

                  <label className="press flex h-32 w-24 shrink-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-[#E296A9] bg-white text-[11px] font-medium text-[#8a6470] transition-colors hover:border-[#7E1E3C] hover:text-[#581127]">
                    <Plus className="size-5" />
                    <span>Ajouter photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="sr-only"
                      onChange={(e) => {
                        void addImages(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                <div className="mt-3.5 flex gap-2">
                  <input
                    type="url"
                    value={photoUrlInput}
                    onChange={(e) => setPhotoUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addImageUrl();
                      }
                    }}
                    placeholder="Ou coller un lien d'image web..."
                    className="h-10 flex-1 rounded-full border border-[#F4C7D3] bg-white px-4 text-[13px] text-[#3D1220] outline-none focus:border-[#7E1E3C]"
                  />
                  {photoUrlInput.trim() && (
                    <button
                      type="button"
                      onClick={addImageUrl}
                      className="press rounded-full bg-[#581127] px-4 text-[12px] font-semibold text-white"
                    >
                      Ajouter
                    </button>
                  )}
                </div>

                {editing.images.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={recadrage}
                      onClick={() => void recadrerPhotos()}
                      className="press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#F4C7D3] bg-white px-3 py-1.5 text-[11.5px] font-medium text-[#581127] hover:bg-[#FCE8EE] disabled:opacity-50"
                    >
                      <Crop className="size-3.5" />
                      <span>{recadrage ? 'Recadrage…' : 'Retirer les bandes de capture'}</span>
                    </button>
                    {groupePhotos && aNommer > 0 && (
                      <span className="text-[11px] font-semibold text-[#8a2f2f]">
                        {aNommer} photo(s) sans nom de teinte
                      </span>
                    )}
                  </div>
                )}
              </section>

              {/* Champs principaux */}
              <div className="grid gap-3.5 sm:grid-cols-2">
                <label className="block">
                  <span className="text-[12.5px] font-semibold text-[#541225]">Nom du modèle *</span>
                  <input
                    type="text"
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    className="mt-1 h-11 w-full rounded-2xl border border-[#F4C7D3] bg-[#FFF8FA] px-3.5 text-[14px] font-semibold text-[#3D1220] outline-none focus:border-[#7E1E3C] focus:bg-white"
                  />
                </label>

                <label className="block">
                  <span className="text-[12.5px] font-semibold text-[#541225]">Catégorie</span>
                  <select
                    value={editing.category}
                    onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                    className="mt-1 h-11 w-full rounded-2xl border border-[#F4C7D3] bg-[#FFF8FA] px-3.5 text-[14px] text-[#3D1220] outline-none focus:border-[#7E1E3C] focus:bg-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-[12.5px] font-semibold text-[#541225]">
                    Prix de vente unitaire (FCFA) *
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={editing.price || ''}
                    onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                    className="mt-1 h-11 w-full rounded-2xl border border-[#F4C7D3] bg-[#FFF8FA] px-3.5 text-[14px] font-semibold tabular-nums text-[#3D1220] outline-none focus:border-[#7E1E3C] focus:bg-white"
                  />
                </label>

                <label className="block">
                  <span className="text-[12.5px] font-semibold text-[#541225]">
                    Ancien prix barré (Si promo individuelle)
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    placeholder="Optionnel (ex: 7000)"
                    value={editing.compareAtPrice ?? ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        compareAtPrice: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="mt-1 h-11 w-full rounded-2xl border border-[#F4C7D3] bg-[#FFF8FA] px-3.5 text-[14px] tabular-nums text-[#3D1220] outline-none focus:border-[#7E1E3C] focus:bg-white"
                  />
                </label>

                <label className="block">
                  <span className="text-[12.5px] font-semibold text-[#541225]">Quantité en stock</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    placeholder="Vide = illimité / sur commande"
                    value={editing.stock ?? ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        stock: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    className="mt-1 h-11 w-full rounded-2xl border border-[#F4C7D3] bg-[#FFF8FA] px-3.5 text-[14px] tabular-nums text-[#3D1220] outline-none focus:border-[#7E1E3C] focus:bg-white"
                  />
                </label>

                <label className="block">
                  <span className="text-[12.5px] font-semibold text-[#541225]">Disponibilité</span>
                  <select
                    value={editing.status}
                    onChange={(e) =>
                      setEditing({ ...editing, status: e.target.value as Product['status'] })
                    }
                    className="mt-1 h-11 w-full rounded-2xl border border-[#F4C7D3] bg-[#FFF8FA] px-3.5 text-[14px] font-semibold text-[#3D1220] outline-none focus:border-[#7E1E3C] focus:bg-white"
                  >
                    <option value="active">Disponible (En vente)</option>
                    <option value="draft">Brouillon (masqué)</option>
                    <option value="sold_out">Épuisé</option>
                  </select>
                </label>
              </div>

              {/* Encart TARIFS GROSSISTE EN VOILES & ACCESSOIRES */}
              <section className="rounded-[22px] border border-[#E296A9]/75 bg-[#FFF6F8] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-wider text-[#581127]">
                    <Layers className="size-4 text-[#7E1E3C]" />
                    TARIFS GROSSISTE EN VOILES &amp; ACCESSOIRES (PRIX LIBRE)
                  </span>
                  <span className="rounded-full bg-[#FCE8EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#7E1E3C]">
                    Grossistes &amp; Revendeurs
                  </span>
                </div>
                <p className="mt-1.5 text-[12px] text-[#8a6470]">
                  Saisie entièrement libre : vous pouvez fixer n'importe quel montant (ex : 37 200 FCFA,
                  30 000 FCFA, etc.). Laissez vide ou à 0 si non vendu en gros.
                </p>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-[#F4C7D3] bg-white p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-bold text-[#3D1220]">
                        📦 Prix Dizaine (10 pièces)
                      </span>
                      <span className="rounded-full border border-[#F4C7D3] bg-[#FFF8FA] px-2 py-0.5 text-[10.5px] font-semibold text-[#7E1E3C]">
                        Pack de 10
                      </span>
                    </div>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={100}
                      placeholder="Entrez librement le prix (ex: 37200)"
                      value={editing.priceDizaine ?? ''}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          priceDizaine: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      className="mt-2 h-10 w-full rounded-xl border border-[#F4C7D3]/80 bg-[#FAF3F4]/70 px-3 text-[13px] text-[#3D1220] outline-none focus:border-[#7E1E3C]"
                    />
                    <p className="mt-1.5 text-[11px] text-[#8a6470]">
                      {editing.priceDizaine && editing.priceDizaine > 0
                        ? `Soit ${formatFcfa(Math.round(editing.priceDizaine / 10))} / pièce`
                        : 'Aucun tarif dizaine défini'}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#F4C7D3] bg-white p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-bold text-[#3D1220]">
                        📦 Prix Douzaine (12 pièces)
                      </span>
                      <span className="rounded-full border border-[#F4C7D3] bg-[#FFF8FA] px-2 py-0.5 text-[10.5px] font-semibold text-[#7E1E3C]">
                        Pack de 12
                      </span>
                    </div>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={100}
                      placeholder="Entrez librement le prix (ex: 45000)"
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
                      className="mt-2 h-10 w-full rounded-xl border border-[#F4C7D3]/80 bg-[#FAF3F4]/70 px-3 text-[13px] text-[#3D1220] outline-none focus:border-[#7E1E3C]"
                    />
                    <p className="mt-1.5 text-[11px] text-[#8a6470]">
                      {editing.wholesaleLot?.price && editing.wholesaleLot.price > 0
                        ? `Soit ${formatFcfa(Math.round(editing.wholesaleLot.price / (editing.wholesaleLot.quantity || 12)))} / pièce`
                        : 'Aucun tarif douzaine défini'}
                    </p>
                  </div>
                </div>
              </section>

              {/* Badge d'affichage + Vedette + Description */}
              <div className="grid items-center gap-3.5 sm:grid-cols-2">
                <label className="block">
                  <span className="text-[12.5px] font-semibold text-[#541225]">Badge d'affichage</span>
                  <select
                    value={editing.isNew ? 'new' : editing.isPopular ? 'popular' : 'none'}
                    onChange={(e) => {
                      const v = e.target.value;
                      setEditing({
                        ...editing,
                        isNew: v === 'new',
                        isPopular: v === 'popular' ? true : v === 'none' ? false : editing.isPopular,
                      });
                    }}
                    className="mt-1 h-11 w-full rounded-2xl border border-[#F4C7D3] bg-[#FFF8FA] px-3.5 text-[13.5px] text-[#3D1220] outline-none focus:border-[#7E1E3C]"
                  >
                    <option value="none">Aucun badge</option>
                    <option value="new">Nouveau</option>
                    <option value="popular">Top Vente / Populaire</option>
                  </select>
                </label>

                <div className="space-y-2 pt-4 sm:pt-5">
                  <label className="flex cursor-pointer items-center gap-2 text-[13.5px] font-semibold text-[#3D1220]">
                    <input
                      type="checkbox"
                      checked={editing.isPopular ?? false}
                      onChange={(e) => setEditing({ ...editing, isPopular: e.target.checked })}
                      className="size-4 rounded accent-[#2563EB]"
                    />
                    <span>Mettre en vedette (Accueil)</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-[12.5px] text-[#541225]">
                    <input
                      type="checkbox"
                      checked={editing.readyToShip ?? false}
                      onChange={(e) => setEditing({ ...editing, readyToShip: e.target.checked })}
                      className="size-4 accent-[#7E1E3C]"
                    />
                    <span>En stock immédiatement à Saint-Louis</span>
                  </label>
                </div>
              </div>

              <label className="block">
                <span className="text-[12.5px] font-semibold text-[#541225]">
                  Description de la pièce
                </span>
                <textarea
                  rows={3}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="mt-1 w-full rounded-2xl border border-[#F4C7D3] bg-[#FFF8FA] p-3.5 text-[13.5px] text-[#3D1220] outline-none focus:border-[#7E1E3C] focus:bg-white"
                />
              </label>

              {/* Nuancier & Disponibilités inline */}
              <section className="rounded-[22px] border border-[#F4C7D3] bg-[#FFF8FA] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#3D1220]">
                    <Palette className="size-4 text-[#7E1E3C]" />
                    Nuancier &amp; Disponibilités ({activeColorGroup?.options.length ?? 0} teintes)
                  </span>
                  <span className="text-[11.5px] text-[#8a6470]">
                    Basculez chaque teinte entre « En stock » et « Épuisée »
                  </span>
                </div>

                {activeColorGroup && activeColorGroup.options.length > 0 && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {activeColorGroup.options.map((option) => {
                      const sold = (activeColorGroup.soldOutOptions ?? []).includes(option);
                      const dotColor = customColors[option] ?? guessColorHex(option);
                      return (
                        <div
                          key={option}
                          className={cn(
                            'flex items-center justify-between gap-2 rounded-2xl border bg-white px-3 py-2',
                            sold ? 'border-[#E296A9]' : 'border-emerald-300/80',
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className="size-5 shrink-0 rounded-full border border-black/10"
                              style={{ backgroundColor: dotColor }}
                            />
                            <span
                              className={cn(
                                'truncate text-[13px] font-semibold',
                                sold ? 'text-[#8a6470] line-through' : 'text-[#3D1220]',
                              )}
                            >
                              {option}
                            </span>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => toggleColorStock(option)}
                              className={cn(
                                'press inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                                sold
                                  ? 'bg-rose-50 text-[#8a2f2f]'
                                  : 'bg-emerald-50 text-emerald-700',
                              )}
                            >
                              {sold ? <X className="size-3" /> : <Check className="size-3" />}
                              <span>{sold ? 'Épuisée' : 'En stock'}</span>
                            </button>
                            <button
                              type="button"
                              aria-label={`Supprimer ${option}`}
                              onClick={() => removeColorOption(option)}
                              className="grid size-6 cursor-pointer place-items-center rounded-full text-[#8a6470] hover:bg-[#FAF3F4] hover:text-[#8a2f2f]"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="mt-3.5 border-t border-[#F4C7D3]/50 pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-[#541225]">
                      Ajouter une teinte ou un dégradé au modèle :
                    </span>
                    <select
                      aria-label="Nuancier & Dégradé Photo"
                      value={editing.colorChartId ?? ''}
                      onChange={(e) =>
                        setEditing({ ...editing, colorChartId: e.target.value || null })
                      }
                      className="rounded-full border border-[#F4C7D3] bg-white px-3 py-1 text-[11.5px] font-semibold text-[#581127] outline-none"
                    >
                      <option value="">Aucun nuancier photo</option>
                      {COLOR_CHARTS.map((chart) => (
                        <option key={chart.id} value={chart.id}>
                          {chart.label} ({chart.swatches.length})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={newColorName}
                      onChange={(e) => setNewColorName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addColorOption();
                        }
                      }}
                      placeholder="Nom de la couleur (ex: Moka, Sauge...)"
                      className="h-9 min-w-[180px] flex-1 rounded-full border border-[#F4C7D3] bg-white px-3.5 text-[12.5px] text-[#3D1220] outline-none focus:border-[#7E1E3C]"
                    />
                    <input
                      type="color"
                      aria-label="Pastille couleur"
                      value={newColorHex}
                      onChange={(e) => setNewColorHex(e.target.value)}
                      className="size-8 cursor-pointer rounded-lg border border-[#F4C7D3] bg-white p-0.5"
                    />
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-medium text-[#541225]">
                      <input
                        type="checkbox"
                        checked={newColorDegrade}
                        onChange={(e) => setNewColorDegrade(e.target.checked)}
                        className="size-3.5 accent-[#7E1E3C]"
                      />
                      <span>Dégradé</span>
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-medium text-[#541225]">
                      <input
                        type="checkbox"
                        checked={newColorInStock}
                        onChange={(e) => setNewColorInStock(e.target.checked)}
                        className="size-3.5 accent-[#2563EB]"
                      />
                      <span>En stock</span>
                    </label>
                    <button
                      type="button"
                      onClick={addColorOption}
                      className="press inline-flex h-9 cursor-pointer items-center gap-1 rounded-full bg-[#581127] px-4 text-[12px] font-semibold text-white hover:bg-[#7E1E3C]"
                    >
                      <Plus className="size-3.5" />
                      <span>Ajouter</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* Section avancée repliable : Variantes texte, Slug, Mesures */}
              <div className="rounded-[20px] border border-[#F4C7D3]/80 bg-white p-4">
                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  className="flex w-full cursor-pointer items-center justify-between text-left"
                >
                  <span className="text-[13px] font-semibold text-[#581127]">
                    Options avancées (Variantes détaillées, mesures, slug URL)
                  </span>
                  <ChevronDown
                    className={cn(
                      'size-4 text-[#7E1E3C] transition-transform',
                      showAdvanced && 'rotate-180',
                    )}
                  />
                </button>

                {showAdvanced && (
                  <div className="mt-4 space-y-4 border-t border-[#F4C7D3]/50 pt-4">
                    <FormRow>
                      <Label htmlFor="p-variants" hint="une ligne par groupe">
                        Variantes (texte complet)
                      </Label>
                      <Textarea
                        id="p-variants"
                        value={variantText}
                        onChange={(e) => setVariantText(e.target.value)}
                        placeholder={'Modèle: Noir fleuri, Fauve (épuisé)\nFormat: Lot de 4 (550), Lot de 12 (1200)'}
                      />
                    </FormRow>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <FormRow>
                        <Label htmlFor="p-slug" hint="(URL)">
                          Identifiant (Slug)
                        </Label>
                        <Input
                          id="p-slug"
                          value={editing.slug}
                          placeholder={slugify(editing.name)}
                          onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                        />
                      </FormRow>
                      <div className="flex items-center pt-5">
                        <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] text-[#3D1220]">
                          <input
                            type="checkbox"
                            className="size-4 accent-[#7E1E3C]"
                            checked={editing.otherColorsAvailable ?? false}
                            onChange={(e) =>
                              setEditing({ ...editing, otherColorsAvailable: e.target.checked })
                            }
                          />
                          <span>Autres coloris possibles sur demande</span>
                        </label>
                      </div>
                    </div>

                    <div>
                      <p className="text-[13.5px] font-semibold text-[#3D1220]">Mesures de la pièce</p>
                      <div className="mt-2 grid gap-2">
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
                                  measurements: (editing.measurements ?? []).filter(
                                    (_, i) => i !== index,
                                  ),
                                })
                              }
                              className="press shrink-0 rounded-xl border border-[#F4C7D3] px-3 text-[#8a6470]"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-2">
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
              </div>
            </div>

            {/* Pied de modale */}
            <footer className="flex items-center justify-end gap-3 border-t border-[#F4C7D3]/50 bg-white px-5 py-4 sm:px-6">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="press cursor-pointer rounded-full px-5 py-2.5 text-[13px] font-semibold text-[#541225] hover:bg-[#FAF3F4]"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void save()}
                className="button-3d-rose-fonce press cursor-pointer rounded-full px-6 py-2.5 text-[13px] font-semibold text-white disabled:opacity-50"
              >
                {saving ? 'Enregistrement…' : 'Enregistrer les modifications'}
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
