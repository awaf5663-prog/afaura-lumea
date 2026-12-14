import { ArrowRight, MessageCircle, Package } from 'lucide-react';
import { useState } from 'react';
import symbole from '@/src/assets/brand/logo-afaura.webp';
import heroImage from '@/src/assets/products/dentelle-noir-blanc.webp';
import secondHeroImage from '@/src/assets/products/abaya-leopard-fauve.webp';
import { SERVICES_OU } from '@/src/config/site';
import { useProducts } from '@/src/hooks/useProducts';
import { useWhatsapp } from '@/src/hooks/useSettings';
import { IMAGE_ACCUEIL, IMAGE_LOGO, useSiteImage } from '@/src/hooks/useSiteImage';
import { apercuDe } from '@/src/lib/apercu';
import { formatFcfa, prettyPhone } from '@/src/lib/format';
import { useRouter } from '@/src/lib/router';

/**
 * En-tête d'accueil compact au format rectangle horizontal,
 * mettant en valeur l'accompagnement international et une sélection discrète de voiles.
 */
export function Hero() {
  const { navigate } = useRouter();
  const { products } = useProducts();
  const whatsapp = useWhatsapp();
  const contactHref = whatsapp.url(
    'Bonjour Espace AFAURA, je souhaite valider une commande !',
  );
  const fond = useSiteImage(IMAGE_ACCUEIL);
  const logo = useSiteImage(IMAGE_LOGO) ?? symbole;

  const activeProducts = products.filter((p) => p.status === 'active');
  const productA = activeProducts[0] ?? products[0] ?? null;
  const productB =
    activeProducts.find((p) => p.id !== productA?.id && (p.isPopular || p.isNew)) ??
    activeProducts[1] ??
    products[1] ??
    null;

  return (
    <section className="container-page pt-3 sm:pt-5">
      <div className="relative isolate overflow-hidden rounded-[24px] border border-[#F4C7D3] bg-[linear-gradient(128deg,#FFF8FA_0%,#FCE8EE_42%,#F2B8C9_76%,#8C2344_100%)] p-5 text-[#2D0D18] shadow-[0_24px_54px_-22px_rgba(126,30,60,0.28),inset_0_1px_0_rgba(255,255,255,0.92)] sm:rounded-[32px] sm:px-8 sm:py-6 lg:px-10 lg:py-7">
        {fond ? (
          <>
            <img
              src={fond}
              alt=""
              aria-hidden
              className="animate-fade absolute inset-0 -z-10 size-full object-cover object-center brightness-[0.58] contrast-[1.04]"
            />
            <div
              aria-hidden
              className="absolute inset-0 -z-10 bg-[linear-gradient(105deg,rgba(24,5,12,0.72)_0%,rgba(24,5,12,0.48)_55%,rgba(24,5,12,0.26)_100%)]"
            />
          </>
        ) : (
          <>
            <div
              aria-hidden
              className="pointer-events-none absolute -top-20 -right-20 -z-10 size-72 rounded-full bg-white/55 blur-3xl"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-24 -left-20 -z-10 size-72 rounded-full bg-[#FCE8EE]/50 blur-3xl"
            />
          </>
        )}

        {/* Ligne supérieure discrète */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <p
            className={
              fond
                ? 'text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#FCE8EE] drop-shadow-[0_1px_6px_rgba(0,0,0,0.5)]'
                : 'text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#7E1E3C]'
            }
          >
            Saint-Louis · Dakar · Thiès · Louga
          </p>
          <div className="flex items-center gap-2">
            <img
              src={logo}
              alt=""
              className="size-6 rounded-full bg-white/90 object-contain p-0.5 sm:size-7"
            />
            <span
              className={
                fond
                  ? 'font-serif text-[11px] font-semibold uppercase tracking-[0.22em] text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.5)]'
                  : 'font-serif text-[11px] font-semibold uppercase tracking-[0.22em] text-white sm:text-[#FCE8EE]'
              }
            >
              AFAURA
            </span>
          </div>
        </div>

        {/* Disposition horizontale compacte */}
        <div className="relative z-10 mt-4 grid grid-cols-1 items-center gap-5 lg:mt-5 lg:grid-cols-12 lg:gap-7">
          <div className="lg:col-span-7">
            <h1
              className={
                fond
                  ? 'max-w-2xl text-balance font-serif text-[27px] font-bold leading-[1.1] tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)] sm:text-[38px] lg:text-[42px]'
                  : 'max-w-2xl text-balance font-serif text-[27px] font-bold leading-[1.1] tracking-tight text-[#3D1220] sm:text-[38px] lg:text-[42px]'
              }
            >
              Commandez sans frontières.{' '}
              <span className={fond ? 'text-[#FCE8EE]' : 'text-[#7E1E3C]'}>
                Nous gérons tout jusqu’à chez vous.
              </span>
            </h1>

            <p
              className={
                fond
                  ? 'mt-3 max-w-xl text-[15px] font-normal leading-relaxed text-[#FFF8FA] drop-shadow-[0_1px_6px_rgba(0,0,0,0.5)] sm:text-[16.5px]'
                  : 'mt-3 max-w-xl text-[15px] font-normal leading-relaxed text-[#2D0D18] sm:text-[16.5px]'
              }
            >
              Choisissez vos coups de cœur sur {SERVICES_OU} et transmettez-nous votre panier en deux
              minutes : zéro carte internationale, zéro transitaire, tarifs transparents en FCFA et
              suivi garanti.
            </p>

            <p
              className={
                fond
                  ? 'mt-2 max-w-xl text-[13.5px] font-medium text-[#FCE8EE]/95 drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)] sm:text-[14px]'
                  : 'mt-2 max-w-xl text-[13.5px] font-medium text-[#581127] sm:text-[14px]'
              }
            >
              Retrouvez également en toute discrétion notre sélection de voiles choisis au catalogue.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/shein/demande')}
                className="button-3d-rose-fonce flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-[12px] font-bold uppercase tracking-wider text-white shadow-lg sm:px-6 sm:py-3"
              >
                <Package className="size-4 text-white" strokeWidth={2.3} />
                <span>Valider mon panier</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/boutique')}
                className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-[#E296A9] bg-white/95 px-4.5 py-2.5 text-[12px] font-semibold text-[#581127] shadow-xs transition-all hover:border-[#7E1E3C] hover:bg-white sm:px-5 sm:py-3"
              >
                <span>Découvrir le catalogue</span>
                <ArrowRight className="size-4 text-[#7E1E3C]" />
              </button>

              {contactHref && (
                <a
                  href={contactHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={
                    fond
                      ? 'inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-semibold text-[#FCE8EE] underline underline-offset-4 drop-shadow-[0_1px_6px_rgba(0,0,0,0.5)] transition-colors hover:text-white'
                      : 'inline-flex items-center gap-1.5 rounded-full bg-white/75 px-3 py-1.5 text-[12px] font-semibold text-[#581127] underline underline-offset-4 transition-colors hover:bg-white'
                  }
                >
                  <MessageCircle className="size-3.5" />
                  <span>
                    {whatsapp.prefill
                      ? prettyPhone(whatsapp.number)
                      : 'WhatsApp direct'}
                  </span>
                </a>
              )}
            </div>
          </div>

          {/* Vitrine photo au format rectangle horizontal réduit */}
          <div className="grid grid-cols-2 gap-3 lg:col-span-5">
            <VitrineCarteHorizontale
              image={
                apercuDe(
                  productA?.thumbnails?.find((s) => Boolean(s?.trim())) ??
                    productA?.images.find((s) => Boolean(s?.trim())),
                ) || heroImage
              }
              fallback={heroImage}
              nom={productA?.name || 'Voiles d’Exception'}
              prix={productA ? formatFcfa(productA.price) : 'Catalogue'}
              onClick={() => (productA ? navigate(`/produit/${productA.slug}`) : navigate('/boutique'))}
            />
            <VitrineCarteHorizontale
              image={
                apercuDe(
                  productB?.thumbnails?.find((s) => Boolean(s?.trim())) ??
                    productB?.images.find((s) => Boolean(s?.trim())),
                ) || secondHeroImage
              }
              fallback={secondHeroImage}
              nom={productB?.name || 'Collection Soie'}
              prix={productB ? formatFcfa(productB.price) : 'Catalogue'}
              onClick={() => (productB ? navigate(`/produit/${productB.slug}`) : navigate('/boutique'))}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function VitrineCarteHorizontale({
  image,
  fallback,
  nom,
  prix,
  onClick,
}: {
  image: string;
  fallback: string;
  nom: string;
  prix: string;
  onClick: () => void;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = failedSrc === image ? fallback : image;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={nom}
      className="group relative aspect-[16/10] w-full cursor-pointer select-none overflow-hidden rounded-[16px] border border-white/40 bg-white text-left shadow-[0_14px_28px_-12px_rgba(0,0,0,0.45)] transition-transform duration-300 hover:-translate-y-0.5 sm:rounded-[20px] motion-reduce:transform-none"
    >
      <img
        src={src}
        alt={nom}
        referrerPolicy="no-referrer"
        onError={() => {
          if (src !== fallback) setFailedSrc(image);
        }}
        className="size-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
      />
      <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-black/20 to-transparent p-2.5 sm:p-3">
        <span className="line-clamp-1 text-[10.5px] font-semibold leading-tight text-white sm:text-[11.5px]">
          {nom}
        </span>
        <span className="mt-0.5 text-[10px] font-bold tabular-nums text-[#F4C7D3] sm:text-[10.5px]">
          {prix}
        </span>
      </div>
    </button>
  );
}
