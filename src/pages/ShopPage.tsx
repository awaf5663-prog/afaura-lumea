import {
  Instagram,
  MessageCircle,
  Phone,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ProductCard } from '@/src/components/product/ProductCard';
import { WhatsAppLink } from '@/src/components/whatsapp/WhatsAppLink';
import { Button } from '@/src/components/ui/Button';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { ProductCardSkeleton } from '@/src/components/ui/Skeleton';
import { Sheet } from '@/src/components/ui/Sheet';
import { INSTAGRAM_HANDLE, WHATSAPP_NUMBER } from '@/src/config/site';
import { famillesGarnies, familleDe } from '@/src/data/familles';
import { CATEGORIES } from '@/src/data/seed';
import { useProducts } from '@/src/hooks/useProducts';
import { useWhatsapp } from '@/src/hooks/useSettings';
import { cn } from '@/src/lib/cn';
import { formatFcfa, prettyPhone } from '@/src/lib/format';
import { useRouter } from '@/src/lib/router';
import { useSeo } from '@/src/lib/seo';
import type { Product } from '@/src/types';

const sansAccent = (texte: string) =>
  texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const CATEGORY_LABELS = new Map(CATEGORIES.map((c) => [c.id, sansAccent(c.name)]));

type Sort = 'nouveautes' | 'populaires' | 'prix-asc' | 'prix-desc';

const FAMILLES_GARNIES = famillesGarnies();

const SORTS: Array<{ id: Sort; label: string }> = [
  { id: 'nouveautes', label: 'Nouveautés' },
  { id: 'populaires', label: 'Populaires' },
  { id: 'prix-asc', label: 'Prix croissant' },
  { id: 'prix-desc', label: 'Prix décroissant' },
];

const MESSAGE_SECOURS =
  'Bonjour ! Je regarde votre boutique en ligne. Pouvez-vous me confirmer le prix et la disponibilité de ce qui m’intéresse ?';

const MESSAGE_PANNE =
  "Bonjour ! Le site n'affiche pas les articles en ce moment. Pouvez-vous m'envoyer ce que vous avez, avec les prix ?";

const MESSAGE_DM =
  "Bonjour Espace AFAURA ! J'aimerais commander un article vu dans votre catalogue.";

export function ShopPage() {
  const { products, loading, error, deSecours, reload } = useProducts();
  const whatsapp = useWhatsapp();
  const { search, navigate } = useRouter();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState(search.get('q') ?? '');
  const [category, setCategory] = useState(search.get('categorie') ?? 'all');
  const [famille, setFamille] = useState(
    () => search.get('famille') ?? familleDe(search.get('categorie') ?? '')?.id ?? 'all',
  );
  const [sort, setSort] = useState<Sort>((search.get('tri') as Sort) ?? 'nouveautes');
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useSeo({
    title: 'Boutique — voiles, beauté, sacs, chaussures et plus',
    description:
      'Voiles et abayas, parfums et soins du corps, sacs, chaussures, maquillage, tenues de nuit et fournitures de rentrée. Sur commande, ou disponible tout de suite quand la fiche le dit. Prix en FCFA, livraison à Saint-Louis ou retrait.',
  });

  useEffect(() => {
    const cat = search.get('categorie') ?? 'all';
    setCategory(cat);
    setFamille(search.get('famille') ?? familleDe(cat)?.id ?? 'all');
    if (search.get('focus') === 'recherche') searchInputRef.current?.focus();
  }, [search]);

  const ceiling = useMemo(
    () => products.reduce((max, p) => Math.max(max, p.price), 0),
    [products],
  );

  const effectiveMax = maxPrice ?? ceiling;

  const filtered = useMemo(() => {
    const needle = sansAccent(query.trim());
    const list = products.filter((product) => {
      if (product.status === 'draft') return false;
      if (category !== 'all' && product.category !== category) return false;
      if (category === 'all' && famille !== 'all') {
        const f = FAMILLES_GARNIES.find((x) => x.id === famille);
        if (f && !f.categories.includes(product.category)) return false;
      }
      if (ceiling > 0 && product.price > effectiveMax) return false;
      if (!needle) return true;
      const catLabel = CATEGORY_LABELS.get(product.category) ?? '';
      const famLabel = sansAccent(familleDe(product.category)?.name ?? '');
      return (
        sansAccent(product.name).includes(needle) ||
        sansAccent(product.description).includes(needle) ||
        catLabel.includes(needle) ||
        famLabel.includes(needle)
      );
    });
    return sortProducts(list, sort);
  }, [products, query, category, famille, effectiveMax, ceiling, sort]);

  const categoriesVisibles = useMemo(
    () =>
      new Set(
        products.filter((product) => product.status !== 'draft').map((product) => product.category),
      ),
    [products],
  );

  const famillesVisibles = useMemo(
    () =>
      FAMILLES_GARNIES.map((f) => ({
        ...f,
        rubriques: f.rubriques.filter((c) => categoriesVisibles.has(c.id)),
      })).filter((f) => f.rubriques.length > 0),
    [categoriesVisibles],
  );

  const rubriques = useMemo(() => {
    const f = famillesVisibles.find((x) => x.id === famille);
    return f && f.rubriques.length > 1 ? f.rubriques : [];
  }, [famillesVisibles, famille]);

  const updateCategory = (next: string) => {
    setCategory(next);
    const f = next === 'all' ? famille : (familleDe(next)?.id ?? 'all');
    setFamille(f);
    const params = new URLSearchParams();
    if (f !== 'all') params.set('famille', f);
    if (next !== 'all') params.set('categorie', next);
    const q = params.toString();
    navigate(q ? `/boutique?${q}` : '/boutique', { keepScroll: true });
  };

  const updateFamille = (next: string) => {
    setFamille(next);
    setCategory('all');
    navigate(next === 'all' ? '/boutique' : `/boutique?famille=${next}`, { keepScroll: true });
  };

  const activeFilters =
    (famille !== 'all' ? 1 : 0) + (category !== 'all' ? 1 : 0) + (maxPrice !== null ? 1 : 0);

  const rawPhone = whatsapp.number || WHATSAPP_NUMBER;
  const formattedPhone = rawPhone ? prettyPhone(rawPhone) : '';
  const dmWhatsappHref = whatsapp.url(MESSAGE_DM);
  const instagramUrl = INSTAGRAM_HANDLE ? `https://www.instagram.com/${INSTAGRAM_HANDLE}` : '';

  return (
    <div className="container-page pt-5 pb-4 sm:pt-7 sm:pb-6">
      {/* Bannière éditoriale du catalogue : mélange rose crème, rose clair et rose foncé */}
      <section className="relative isolate overflow-hidden rounded-[26px] border border-[#F4C7D3] bg-[linear-gradient(128deg,#FFF8FA_0%,#FCE8EE_38%,#F2B8C9_72%,#7E1E3C_100%)] p-5 text-[#2D0D18] shadow-[0_24px_54px_-22px_rgba(126,30,60,0.28),inset_0_1px_0_rgba(255,255,255,0.92)] sm:rounded-[34px] sm:p-8 lg:p-9">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-14 -top-16 -z-10 size-60 rounded-full bg-[#FCE8EE]/45 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-16 left-10 -z-10 size-56 rounded-full bg-white/60 blur-3xl"
        />

        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7E1E3C]">
              <Sparkles className="size-3.5 text-[#9E2E51]" />
              Catalogue · Afaura Luméa
            </p>
            <h1 className="mt-2 text-balance font-serif text-[30px] leading-[1.08] text-[#3D1220] sm:text-[42px]">
              Notre sélection
            </h1>
            <p className="mt-2.5 max-w-xl text-[14px] leading-relaxed text-[#541225] sm:text-[15px]">
              Voiles choisis, abayas, parfums, beauté et accessoires — sur commande ou{' '}
              <strong className="font-semibold text-[#3D1220]">en stock à Saint-Louis</strong> pour remise
              immédiate.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-[12.5px]">
            <span
              className="rounded-full border border-[#F4C7D3] bg-white/90 px-3.5 py-1.5 font-semibold text-[#581127] tabular-nums shadow-xs backdrop-blur-xs"
              aria-live="polite"
            >
              {loading ? 'Chargement…' : `${filtered.length} article${filtered.length > 1 ? 's' : ''}`}
            </span>
            <span className="rounded-full border border-white/30 bg-[#581127]/90 px-3.5 py-1.5 font-medium text-[#FCE8EE] shadow-xs">
              Saint-Louis · Dakar · Thiès · Louga
            </span>
          </div>
        </div>
      </section>

      {/* Barre de recherche, tri et rayons */}
      <div className="sticky top-16 z-30 mt-5 rounded-[22px] border border-[#F4C7D3]/75 bg-white/95 p-3 shadow-[0_12px_30px_-18px_rgba(88,17,39,0.16)] backdrop-blur-md sm:p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1 md:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8A6470]" />
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un voile, une teinte, un rayon…"
              aria-label="Rechercher un article, un tissu ou un rayon"
              className="h-10 w-full rounded-full border border-[#E8DCE0] bg-[#FAF3F4]/60 pl-10 pr-9 text-[13.5px] text-[#2D0D18] transition-colors placeholder:text-[#8A6470]/75 focus:border-[#581127] focus:bg-white focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Effacer la recherche"
                className="press absolute right-2.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full bg-[#FCE8EE] text-[#581127]"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="ml-auto flex items-center gap-2">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              aria-label="Trier les articles"
              className="h-10 cursor-pointer rounded-full border border-[#E8DCE0] bg-[#FAF3F4]/60 px-3.5 text-[13px] font-medium text-[#2D0D18] transition-colors focus:border-[#581127] focus:bg-white focus:outline-none"
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              className="press relative inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full border border-[#E8DCE0] bg-[#FAF3F4]/60 px-3.5 text-[13px] font-medium text-[#2D0D18] transition-colors hover:border-[#581127]/40 hover:bg-white"
            >
              <SlidersHorizontal className="size-3.5 text-[#7E1E3C]" />
              <span>Filtres</span>
              {activeFilters > 0 && (
                <span className="grid size-[18px] place-items-center rounded-full bg-[#581127] text-[10px] font-semibold text-white">
                  {activeFilters}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Rayons : barre épurée */}
        <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-0.5 md:flex-wrap md:overflow-x-visible">
          <FilterTab active={famille === 'all'} onClick={() => updateFamille('all')}>
            Tout voir
          </FilterTab>
          {famillesVisibles.map((f) => (
            <FilterTab key={f.id} active={famille === f.id} onClick={() => updateFamille(f.id)}>
              {f.name}
            </FilterTab>
          ))}
        </div>

        {/* Sous-rubriques quand un rayon avec plusieurs rubriques est ouvert */}
        {rubriques.length > 0 && (
          <div className="no-scrollbar mt-2.5 flex gap-1.5 overflow-x-auto border-t border-[#F4C7D3]/45 pt-2.5 md:flex-wrap md:overflow-x-visible">
            <FilterTab subtle active={category === 'all'} onClick={() => updateCategory('all')}>
              Tout {famillesVisibles.find((f) => f.id === famille)?.name.toLowerCase()}
            </FilterTab>
            {rubriques.map((c) => (
              <FilterTab key={c.id} subtle active={category === c.id} onClick={() => updateCategory(c.id)}>
                {c.name}
              </FilterTab>
            ))}
          </div>
        )}
      </div>

      {deSecours && (
        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-[#F4C7D3] bg-[#FCE8EE]/60 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] leading-relaxed text-[#3D1220]">
            <strong className="font-semibold text-[#581127]">Commande en ligne suspendue.</strong>{' '}
            Les prix et disponibilités sont confirmés directement sur WhatsApp.
          </p>
          <WhatsAppLink message={MESSAGE_SECOURS} className="shrink-0">
            Commander sur WhatsApp
          </WhatsAppLink>
        </div>
      )}

      {error ? (
        <div className="mt-8">
          <EmptyState
            title="La boutique est momentanément indisponible"
            description="Nos articles ne s'affichent pas en ce moment. Écrivez-nous sur WhatsApp : nous vous envoyons les photos, les prix et le délai directement."
            action={
              <div className="flex flex-col gap-3 sm:flex-row">
                <WhatsAppLink message={MESSAGE_PANNE}>Nous écrire sur WhatsApp</WhatsAppLink>
                <Button variant="secondary" onClick={() => void reload()}>
                  Réessayer
                </Button>
              </div>
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-x-2.5 gap-y-7 sm:gap-x-4 md:grid-cols-3 md:gap-x-5 md:gap-y-8 lg:grid-cols-3 lg:gap-x-6 lg:gap-y-9 xl:grid-cols-4">
          {loading
            ? Array.from({ length: 8 }).map((_, index) => <ProductCardSkeleton key={index} />)
            : filtered.map((product, index) => (
                <ProductCard key={product.id} product={product} priority={index < 4} />
              ))}
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="mt-8">
          <EmptyState
            title="Aucun article ne correspond"
            description="Essayez un autre mot-clé, ou retirez les filtres pour voir toute la boutique."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setQuery('');
                  setMaxPrice(null);
                  updateCategory('all');
                }}
              >
                Réinitialiser
              </Button>
            }
          />
        </div>
      )}

      {/* Encart bas de catalogue : Commander directement en DM (Téléphone & Instagram) */}
      <section
        aria-label="Commander en message privé"
        className="mt-12 overflow-hidden rounded-[26px] border border-[#F4C7D3]/80 bg-white p-6 shadow-[0_14px_34px_-16px_rgba(88,17,39,0.12)] sm:rounded-[32px] sm:p-8"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <p className="eyebrow">Commande directe</p>
            <h2 className="mt-1.5 text-balance font-serif text-[24px] font-medium text-[#2D0D18] sm:text-[28px]">
              Vous pouvez aussi commander en DM
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-[#541225]/85">
              Envoyez-nous directement le nom ou la capture de votre article préféré par message privé
              sur WhatsApp ou Instagram — notre équipe vous répond aussitôt pour finaliser votre commande.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            {dmWhatsappHref && (
              <a
                href={dmWhatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="button-3d-rose-fonce press flex items-center gap-3 rounded-2xl px-5 py-3.5 text-white no-underline shadow-md"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/15">
                  <MessageCircle className="size-4.5" />
                </span>
                <span className="text-left leading-tight">
                  <span className="block text-[10.5px] font-medium uppercase tracking-wider text-[#FCE8EE]">
                    WhatsApp &amp; Téléphone
                  </span>
                  <span className="mt-0.5 block text-[14px] font-bold tabular-nums">
                    {formattedPhone || 'Écrire sur WhatsApp'}
                  </span>
                </span>
              </a>
            )}

            {instagramUrl && (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="press flex items-center gap-3 rounded-2xl border border-[#E8DCE0] bg-[#FAF3F4] px-5 py-3.5 text-[#2D0D18] no-underline transition-colors hover:border-[#7E1E3C]/50 hover:bg-[#FCE8EE]/70"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#581127] text-white">
                  <Instagram className="size-4.5" />
                </span>
                <span className="text-left leading-tight">
                  <span className="block text-[10.5px] font-medium uppercase tracking-wider text-[#8A6470]">
                    DM Instagram
                  </span>
                  <span className="mt-0.5 block text-[14px] font-bold text-[#581127]">
                    @{INSTAGRAM_HANDLE}
                  </span>
                </span>
              </a>
            )}

            {rawPhone && (
              <a
                href={`tel:+${rawPhone.replace(/[^\d]/g, '')}`}
                className="press inline-flex items-center justify-center gap-2 rounded-2xl border border-[#E8DCE0] bg-white px-4 py-3.5 text-[13px] font-semibold tabular-nums text-[#581127] no-underline transition-colors hover:border-[#7E1E3C]/50 hover:bg-[#FAF3F4] sm:hidden"
              >
                <Phone className="size-4" />
                <span>Appeler · {formattedPhone}</span>
              </a>
            )}
          </div>
        </div>
      </section>

      <Sheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filtres"
        side="bottom"
        footer={
          <div className="flex gap-3">
            <Button
              variant="secondary"
              full
              onClick={() => {
                setMaxPrice(null);
                updateCategory('all');
              }}
            >
              Tout effacer
            </Button>
            <Button full onClick={() => setFiltersOpen(false)}>
              Voir {filtered.length} article{filtered.length > 1 ? 's' : ''}
            </Button>
          </div>
        }
      >
        <div className="space-y-7 pb-2">
          <div>
            <p className="eyebrow mb-3">Rayon</p>
            <div className="mb-3 flex flex-wrap gap-2">
              <FilterTab
                active={famille === 'all' && category === 'all'}
                onClick={() => updateFamille('all')}
              >
                Tout
              </FilterTab>
            </div>
            <div className="space-y-3">
              {famillesVisibles.map((f) => (
                <div key={f.id} className="flex flex-wrap gap-2">
                  <FilterTab
                    active={famille === f.id && category === 'all'}
                    onClick={() => updateFamille(f.id)}
                  >
                    {f.name}
                  </FilterTab>
                  {f.rubriques.length > 1 &&
                    f.rubriques.map((c) => (
                      <FilterTab
                        key={c.id}
                        subtle
                        active={category === c.id}
                        onClick={() => updateCategory(c.id)}
                      >
                        {c.name}
                      </FilterTab>
                    ))}
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="eyebrow mb-3">Prix maximum</p>
            <input
              type="range"
              min={0}
              max={ceiling || 10000}
              step={500}
              value={effectiveMax}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#581127]"
              aria-label="Prix maximum"
            />
            <p className="mt-2 text-[13px] tabular-nums text-[#8A6470]">
              Jusqu'à <span className="font-semibold text-[#2D0D18]">{formatFcfa(effectiveMax)}</span>
            </p>
          </div>

          <div>
            <p className="eyebrow mb-3">Trier par</p>
            <div className="flex flex-wrap gap-2">
              {SORTS.map((s) => (
                <FilterTab key={s.id} active={sort === s.id} onClick={() => setSort(s.id)}>
                  {s.label}
                </FilterTab>
              ))}
            </div>
          </div>
        </div>
      </Sheet>
    </div>
  );
}

function sortProducts(list: Product[], sort: Sort): Product[] {
  const copy = [...list];
  switch (sort) {
    case 'prix-asc':
      return copy.sort((a, b) => a.price - b.price);
    case 'prix-desc':
      return copy.sort((a, b) => b.price - a.price);
    case 'populaires':
      return copy.sort((a, b) => Number(b.isPopular ?? false) - Number(a.isPopular ?? false));
    default:
      return copy.sort(
        (a, b) =>
          Number(b.isNew ?? false) - Number(a.isNew ?? false) ||
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
  }
}

function FilterTab({
  active,
  onClick,
  children,
  subtle,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  subtle?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'press shrink-0 cursor-pointer whitespace-nowrap rounded-full border transition-colors',
        subtle ? 'px-3.5 py-1.5 text-[12px] font-medium' : 'px-4 py-2 text-[12.5px] font-medium',
        active
          ? subtle
            ? 'border-[#7E1E3C]/40 bg-[#FCE8EE] text-[#581127]'
            : 'border-[#581127] bg-[#581127] text-white'
          : 'border-[#E8DCE0] bg-white text-[#541225] hover:border-[#7E1E3C]/40',
      )}
    >
      {children}
    </button>
  );
}
