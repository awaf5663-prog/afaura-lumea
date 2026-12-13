import {
  ArrowLeft,
  Check,
  Clock,
  Heart,
  Loader2,
  Minus,
  Palette,
  Plus,
  Ruler,
  ShoppingBag,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { WhatsAppLink } from '@/src/components/whatsapp/WhatsAppLink';
import { Gallery } from '@/src/components/product/Gallery';
import { ProductCard } from '@/src/components/product/ProductCard';
import { VariantPicker } from '@/src/components/product/VariantPicker';
import { GrilleColoris, type Coloris } from '@/src/components/product/GrilleColoris';
import { WholesalePricingCard } from '@/src/components/product/WholesalePricingCard';
import { Button } from '@/src/components/ui/Button';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { Input, Label } from '@/src/components/ui/Field';
import { Price } from '@/src/components/ui/Price';
import { QuantityStepper } from '@/src/components/ui/QuantityStepper';
import { ShareButton } from '@/src/components/ui/ShareButton';
import { BRAND, SITE_URL } from '@/src/config/site';
import { CATEGORIES } from '@/src/data/seed';
import { findColorChart } from '@/src/config/colorCharts';
import { ColorChartPicker } from '@/src/components/product/ColorChartPicker';
import { ReviewCard, usePublishedReviews } from '@/src/components/home/Reviews';
import { useCart } from '@/src/hooks/useCart';
import { useFavoris } from '@/src/hooks/useFavoris';
import { useProducts } from '@/src/hooks/useProducts';
import { useToast } from '@/src/hooks/useToast';
import { formatFcfa } from '@/src/lib/format';
import { cn } from '@/src/lib/cn';
import { cadragePhoto, prixUnitaire } from '@/src/lib/optionPrice';
import { Link, useRouter } from '@/src/lib/router';
import { useSeo } from '@/src/lib/seo';
import { findPhotoGroup, photoOfOption, photoOptionsOf } from '@/src/lib/variants';
import { buildProductMessage } from '@/src/lib/whatsapp';
import { db } from '@/src/services';

function InfoRowAccordion({
  title,
  defaultOpen = false,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-[#E8DCE0]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-4 py-3.5 text-left text-[13.5px] font-medium text-[#2D0D18] transition-colors hover:text-[#7E1E3C]"
      >
        <span>{title}</span>
        {open ? (
          <Minus className="size-4 shrink-0 text-[#581127]" />
        ) : (
          <Plus className="size-4 shrink-0 text-[#8A6470]" />
        )}
      </button>
      {open && (
        <div className="pb-4 text-[13px] leading-relaxed text-[#541225]/85">
          {children}
        </div>
      )}
    </div>
  );
}

export function ProductPage({ slug }: { slug: string }) {
  const { products, loading } = useProducts();
  const { add } = useCart();
  const { estFavori, basculer: basculerFavori } = useFavoris();
  const { notify } = useToast();
  const { navigate } = useRouter();

  const product = products.find((p) => p.slug === slug || p.id === slug);
  const favori = product ? estFavori(product.id) : false;

  const [grandesPhotos, setGrandesPhotos] = useState<string[] | null>(null);
  const idProduit = product?.id;
  const manqueLesPhotos = Boolean(product && product.images.length === 0 && product.thumbnails?.length);

  useEffect(() => {
    if (!idProduit || !manqueLesPhotos) return;
    let vivant = true;
    void db
      .getProductImages(idProduit)
      .then((photos) => {
        if (vivant && photos.length > 0) setGrandesPhotos(photos);
      })
      .catch(() => {
        // Fallback thumbnail remains displayed
      });
    return () => {
      vivant = false;
      setGrandesPhotos(null);
    };
  }, [idProduit, manqueLesPhotos]);

  const photos =
    grandesPhotos ?? (product ? (product.images.length ? product.images : product.thumbnails ?? []) : []);

  const [options, setOptions] = useState<Record<string, string>>({});
  const [colorWish, setColorWish] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [colorCode, setColorCode] = useState<string | undefined>(undefined);
  const [colorError, setColorError] = useState(false);

  const colorChart = findColorChart(product?.colorChartId);
  const teintesEnPhoto = colorChart?.swatches.filter((t) => t.photo) ?? [];
  const photoGroup = product ? findPhotoGroup(product) : undefined;
  const optionAtPhoto = (index: number) =>
    photoGroup ? photoOptionsOf(photoGroup)[index] : undefined;
  const photoAtOption = (option: string) => (photoGroup ? photoOfOption(photoGroup, option) : -1);

  const photosGalerie = [...photos, ...teintesEnPhoto.map((t) => t.photo as string)];
  const legendes = photoGroup ? photoOptionsOf(photoGroup) : photos.map(() => '');
  const labelsGalerie = teintesEnPhoto.length
    ? [...legendes, ...teintesEnPhoto.map((t) => `Teinte n° ${t.code}`)]
    : photoGroup && photoOptionsOf(photoGroup);

  const vueDeLaTeinte = (code: string) => {
    const rang = teintesEnPhoto.findIndex((t) => t.code === code);
    return rang < 0 ? -1 : photos.length + rang;
  };
  const teinteDeLaVue = (index: number) => teintesEnPhoto[index - photos.length]?.code;

  useEffect(() => {
    if (!colorCode) return;
    const rang = vueDeLaTeinte(colorCode);
    if (rang >= 0) setPhotoIndex(rang);
  }, [colorCode, photos.length, teintesEnPhoto.length]);

  const coloris: Coloris[] = (() => {
    if (!photoGroup) return [];
    return photoGroup.options
      .map((option) => {
        const rang = photoAtOption(option);
        return {
          cle: option,
          nom: option,
          photo: rang >= 0 ? photos[rang] : undefined,
          epuise: (photoGroup.soldOutOptions ?? []).includes(option),
        };
      })
      .filter((c) => c.photo);
  })();

  const enPlanche = coloris.length >= 2;

  const titrePlanche = (() => {
    const nom = photoGroup?.name ?? '';
    if (/couleur|coloris|teinte|nuance/i.test(nom)) return 'Coloris disponibles';
    const sansS = nom.replace(/s$/i, '');
    return sansS ? `${sansS}s disponibles` : 'Disponibles';
  })();

  const groupesEnPastilles = product
    ? product.variants.filter((g) => !(enPlanche && g.name === photoGroup?.name))
    : [];

  const isSoldOutOption = (group: { soldOutOptions?: string[] }, option: string) =>
    (group.soldOutOptions ?? []).includes(option);

  useEffect(() => {
    if (!photoGroup) return;
    const first = photoGroup.options.find((option) => !isSoldOutOption(photoGroup, option));
    if (first === undefined) return;
    setPhotoIndex(Math.max(0, photoAtOption(first)));
    setOptions((current) =>
      current[photoGroup.name] ? current : { ...current, [photoGroup.name]: first },
    );
  }, [product?.id]);

  const handlePhotoIndex = (index: number) => {
    setPhotoIndex(index);
    const option = optionAtPhoto(index);
    if (photoGroup && option) {
      setOptions((current) => ({ ...current, [photoGroup.name]: option }));
    }
    const teinte = teinteDeLaVue(index);
    if (teinte && teinte !== colorCode) {
      setColorCode(teinte);
      setColorError(false);
    }
  };

  const handleOptions = (next: Record<string, string>) => {
    setOptions(next);
    if (photoGroup) {
      const index = photoAtOption(next[photoGroup.name]);
      if (index >= 0 && optionAtPhoto(photoIndex) !== next[photoGroup.name]) setPhotoIndex(index);
    }
  };

  const everyOptionSoldOut = Boolean(
    product?.variants.some(
      (group) =>
        group.options.length > 0 &&
        group.options.every((option) => (group.soldOutOptions ?? []).includes(option)),
    ),
  );
  const soldOut = product?.status === 'sold_out' || product?.stock === 0 || everyOptionSoldOut;
  const missingOption = product?.variants.find((group) => !options[group.name]);

  useSeo({
    title: product ? `${product.name} — ${formatFcfa(product.price)}` : 'Article',
    description: product?.description ?? 'Article de la boutique.',
    image: product?.images[0],
    jsonLd: product
      ? {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          description: product.description,
          image: product.images.map((i) => (i.startsWith('http') ? i : `${SITE_URL}${i}`)),
          brand: { '@type': 'Brand', name: BRAND.name },
          offers: {
            '@type': 'Offer',
            price: product.price,
            priceCurrency: 'XOF',
            availability: soldOut
              ? 'https://schema.org/OutOfStock'
              : 'https://schema.org/InStock',
          },
        }
      : undefined,
  });

  const related = useMemo(
    () =>
      products
        .filter((p) => p.id !== product?.id && p.category === product?.category && p.status === 'active')
        .slice(0, 4),
    [products, product],
  );

  const avis = usePublishedReviews(product?.id);
  const mesures = (product?.measurements ?? []).filter(
    (m) => m.label.trim() && m.value.trim(),
  );

  if (loading) {
    return (
      <div className="container-page grid place-items-center py-32 text-[#8A6470]">
        <Loader2 className="size-6 animate-spin" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container-page py-16">
        <EmptyState
          title="Cet article n'existe plus"
          description="Il a peut-être été retiré du catalogue. Le reste de la boutique vous attend."
          action={<Button onClick={() => navigate('/boutique')}>Retour à la boutique</Button>}
        />
      </div>
    );
  }

  const prixAffiche = prixUnitaire(product, options);
  const productUrl = `${SITE_URL}/produit/${product.slug}`;
  const productMessage = buildProductMessage(product.name, formatFcfa(prixAffiche), productUrl);
  const categoryName = CATEGORIES.find((c) => c.id === product.category)?.name ?? 'Boutique';

  const handleAdd = () => {
    if (missingOption) {
      notify(`Choisissez : ${missingOption.name}`, 'error');
      return;
    }
    if (colorChart && !colorCode) {
      setColorError(true);
      notify('Choisissez un numéro de couleur.', 'error');
      document.getElementById('nuancier')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    const finalOptions = { ...options };
    if (colorChart && colorCode) finalOptions['Couleur'] = `n° ${colorCode}`;
    if (colorWish.trim()) finalOptions['Coloris souhaité'] = colorWish.trim();
    add(product, finalOptions, quantity);
    notify(`${product.name} ajouté au panier`);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  return (
    <div className="container-page pt-5 pb-10 sm:pt-7">
      {/* Fil d'Ariane minimaliste */}
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/boutique"
          className="inline-flex items-center gap-2 text-[13px] font-medium text-[#541225] transition-colors hover:text-[#7E1E3C]"
        >
          <ArrowLeft className="size-4" />
          <span>Boutique</span>
          <span aria-hidden="true" className="text-[#8A6470]">·</span>
          <span className="text-[#8A6470]">{categoryName}</span>
        </Link>

        <ShareButton
          url={productUrl}
          title={`${product.name} — ${BRAND.name}`}
          text={`${product.name} à ${formatFcfa(product.price)} chez ${BRAND.name}`}
          label="Partager"
        />
      </div>

      {/* Module principal deux colonnes sur tablette (md) et ordinateur (lg) */}
      <div className="mt-5 grid gap-8 md:grid-cols-2 md:items-start md:gap-8 lg:gap-14">
        {/* Colonne gauche : Galerie + bande de vignettes */}
        <div className="md:sticky md:top-20">
          <Gallery
            images={photosGalerie}
            alt={product.name}
            labels={labelsGalerie || undefined}
            activeIndex={photoIndex}
            onIndexChange={handlePhotoIndex}
            cadrage={cadragePhoto(product)}
          />
        </div>

        {/* Colonne droite : Panneau d'achat éditorial */}
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-[#8A6470]">
                {categoryName}
                {product.isNew ? ' · Nouveau' : product.isPopular ? ' · Populaire' : ''}
              </p>
              <h1 className="mt-1.5 text-balance font-serif text-[26px] font-medium leading-tight text-[#2D0D18] sm:text-[34px]">
                {product.name}
              </h1>
            </div>

            <button
              type="button"
              aria-pressed={favori}
              aria-label={
                favori ? `Retirer ${product.name} des favoris` : `Mettre ${product.name} de côté`
              }
              onClick={() => {
                const ajoute = basculerFavori(product.id);
                notify(ajoute ? `${product.name} mis de côté` : `${product.name} retiré des favoris`);
              }}
              className={cn(
                'press mt-1 grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border transition-colors',
                favori
                  ? 'border-[#581127] bg-[#581127] text-white'
                  : 'border-[#E8DCE0] bg-white text-[#541225] hover:border-[#7E1E3C]/50',
              )}
            >
              <Heart className={cn('size-4', favori && 'fill-white text-white')} strokeWidth={1.8} />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-baseline gap-3">
            <Price
              amount={prixAffiche}
              compareAt={product.compareAtPrice}
              className="text-[20px] font-semibold tabular-nums text-[#581127] sm:text-[22px]"
            />
            <span className="text-[12.5px] text-[#8A6470]">
              {soldOut ? (
                <span className="font-medium text-[#8a2f2f]">Momentanément indisponible</span>
              ) : product.readyToShip ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-[#2D5A37]">
                  <Check className="size-3.5" /> En stock à Saint-Louis
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="size-3.5" aria-hidden />
                  Sur commande
                  {product.stock !== null ? ` · ${product.stock} disponible(s)` : ''}
                </span>
              )}
            </span>
          </div>

          {/* Variantes / Coloris */}
          <div className="mt-6 space-y-5">
            {enPlanche && photoGroup && (
              <GrilleColoris
                titre={titrePlanche}
                coloris={coloris}
                valeur={options[photoGroup.name]}
                onChange={(cle) => handleOptions({ ...options, [photoGroup.name]: cle })}
              />
            )}

            {groupesEnPastilles.length > 0 && (
              <VariantPicker
                groups={groupesEnPastilles}
                value={options}
                onChange={handleOptions}
                layout="grid"
              />
            )}

            {colorChart && (
              <div id="nuancier">
                <ColorChartPicker
                  chart={colorChart}
                  value={colorCode}
                  error={colorError}
                  onChange={(code) => {
                    setColorCode(code);
                    setColorError(false);
                  }}
                />
              </div>
            )}

            {product.otherColorsAvailable && (
              <div className="rounded-2xl border border-[#E8DCE0] bg-white p-4">
                <p className="flex gap-2 text-[13px] leading-relaxed text-[#541225]">
                  <Palette className="mt-0.5 size-4 shrink-0 text-[#7E1E3C]" strokeWidth={1.6} />
                  <span>
                    <strong className="font-semibold">D'autres coloris existent</strong>
                    {product.variants.length > 0 ? ' hors photos.' : '.'} Précisez celui que vous souhaitez :
                  </span>
                </p>
                <div className="mt-2.5 max-w-xs">
                  <Label htmlFor="couleur" hint="(facultatif)">
                    Coloris souhaité
                  </Label>
                  <Input
                    id="couleur"
                    value={colorWish}
                    onChange={(e) => setColorWish(e.target.value)}
                    placeholder="Ex : noir, taupe, bordeaux…"
                  />
                </div>
              </div>
            )}

            {/* Ligne Quantité + Ajouter au panier côte à côte + Commander maintenant dessous (style NÛMA) */}
            <div className="hidden space-y-2.5 pt-1 md:block">
              <div className="flex items-center gap-3">
                <QuantityStepper
                  value={quantity}
                  onChange={setQuantity}
                  max={product.stock ?? 99}
                  label={product.name}
                />
                <button
                  type="button"
                  onClick={handleAdd}
                  disabled={soldOut}
                  className={cn(
                    'press flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#581127] px-6 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#7E1E3C] disabled:cursor-not-allowed disabled:opacity-50',
                  )}
                >
                  {added ? (
                    <>
                      <Check className="size-4" />
                      <span>Ajouté au panier</span>
                    </>
                  ) : soldOut ? (
                    <span>Indisponible</span>
                  ) : (
                    <>
                      <ShoppingBag className="size-4" />
                      <span className="tabular-nums">
                        Ajouter au panier · {formatFcfa(prixAffiche * quantity)}
                      </span>
                    </>
                  )}
                </button>
              </div>

              <WhatsAppLink
                message={productMessage}
                variant="plain"
                className="press flex h-11 w-full items-center justify-center rounded-full border border-[#581127] bg-white px-6 text-[13.5px] font-semibold text-[#581127] no-underline transition-colors hover:bg-[#FCE8EE]/70"
              >
                Commander maintenant sur WhatsApp
              </WhatsAppLink>
            </div>

            {/* Sur téléphone : sélecteur de quantité visible, CTA fixe en bas */}
            <div className="flex items-center justify-between md:hidden">
              <span className="text-[13px] font-medium text-[#541225]">Quantité</span>
              <QuantityStepper
                value={quantity}
                onChange={setQuantity}
                max={product.stock ?? 99}
                label={product.name}
              />
            </div>

            <WholesalePricingCard product={product} selectedOptions={options} />
          </div>

          {/* Description éditoriale claire */}
          <p className="mt-6 text-[14.5px] leading-relaxed text-[#541225]/90">
            {product.description}
          </p>

          {/* Accordéons minimalistes avec filets horizontaux */}
          <div className="mt-6 border-t border-[#E8DCE0]">
            <InfoRowAccordion title="Livraison">
              {product.readyToShip
                ? 'Article en stock à Saint-Louis : remise rapide sur Saint-Louis ou expédition vers Dakar, Thiès, Louga et régions.'
                : 'Pièce commandée pour vous sur groupage AFAURA. Livraison à Saint-Louis, Dakar, Thiès, Louga et toutes régions du Sénégal.'}
            </InfoRowAccordion>

            <InfoRowAccordion title="Confirmation & échanges">
              Le délai exact, la disponibilité des teintes et le montant total vous sont confirmés sur
              WhatsApp avant tout règlement.
            </InfoRowAccordion>

            <InfoRowAccordion title="Besoin d'aide ?">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>Une question sur le tissu ou la teinte ?</span>
                <WhatsAppLink message={productMessage} variant="plain" className="font-semibold text-[#581127] underline underline-offset-2">
                  Écrire sur WhatsApp
                </WhatsAppLink>
              </div>
            </InfoRowAccordion>
          </div>

          {/* Mesures réelles si renseignées */}
          {mesures.length > 0 && (
            <div className="mt-6 rounded-2xl border border-[#E8DCE0] bg-white p-5">
              <h2 className="flex items-center gap-2 text-[15px] font-semibold text-[#2D0D18]">
                <Ruler className="size-4 text-[#7E1E3C]" strokeWidth={1.6} /> Mesures de la pièce
              </h2>
              <dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
                {mesures.map((m) => (
                  <div key={m.label} className="flex justify-between gap-4 text-[13px]">
                    <dt className="text-[#8A6470]">{m.label}</dt>
                    <dd className="font-medium tabular-nums text-[#2D0D18]">{m.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-[12px] text-[#8A6470]">
                Mesures du vêtement à plat.{' '}
                <Link to="/guide-des-tailles" className="text-[#581127] underline underline-offset-2">
                  Guide des tailles
                </Link>
              </p>
            </div>
          )}
        </div>
      </div>

      {avis.length > 0 && (
        <section className="mt-16 border-t border-[#F4C7D3]/50 pt-10">
          <h2 className="font-serif text-[24px] font-medium text-[#2D0D18] sm:text-[28px]">
            Avis sur cette pièce
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {avis.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-16 border-t border-[#F4C7D3]/50 pt-10">
          <h2 className="font-serif text-[24px] font-medium text-[#2D0D18] sm:text-[28px]">
            Complétez le look
          </h2>
          <div className="mt-5 grid grid-cols-2 gap-3.5 md:grid-cols-4 md:gap-5">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Barre d'action mobile compacte */}
      <div className="safe-bottom fixed inset-x-0 bottom-[62px] z-[60] border-t border-[#F4C7D3] bg-white/95 px-4 py-2.5 backdrop-blur-md md:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleAdd}
            disabled={soldOut}
            className="press flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#581127] px-5 text-[13.5px] font-semibold text-white disabled:opacity-50"
          >
            {added ? (
              <>
                <Check className="size-4" /> Ajouté au panier
              </>
            ) : soldOut ? (
              'Indisponible'
            ) : (
              <>
                <ShoppingBag className="size-4" />
                <span className="tabular-nums">Ajouter · {formatFcfa(prixAffiche * quantity)}</span>
              </>
            )}
          </button>
          <WhatsAppLink
            message={productMessage}
            variant="plain"
            className="press flex h-11 shrink-0 items-center justify-center rounded-full border border-[#581127] px-4 text-[12.5px] font-semibold text-[#581127] no-underline"
          >
            WhatsApp
          </WhatsAppLink>
        </div>
      </div>
      <div className="h-20 md:hidden" aria-hidden />
    </div>
  );
}
