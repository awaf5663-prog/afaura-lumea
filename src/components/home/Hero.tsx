import { ArrowRight, MessageCircle, Package } from 'lucide-react';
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
 * En-tête d'accueil motivant et convaincant sur l'accompagnement international,
 * avec une évocation discrète des voiles disponibles en boutique.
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
    <section className="container-page pt-4 sm:pt-7">
      <div className="cadre-3d-bordeaux relative isolate overflow-hidden rounded-[26px] p-6 text-white sm:rounded-[36px] sm:p-10 lg:px-12 lg:py-12">
        {fond ? (
          <>
            <img
              src={fond}
              alt=""
              aria-hidden
              className="animate-fade absolute inset-0 -z-10 size-full object-cover object-center brightness-[0.76] contrast-[1.03]"
            />
            <div
              aria-hidden
              className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgba(32,7,16,0.82)_0%,rgba(32,7,16,0.60)_55%,rgba(32,7,16,0.44)_100%)] lg:bg-[linear-gradient(to_right,rgba(32,7,16,0.86)_0%,rgba(32,7,16,0.58)_54%,rgba(32,7,16,0.34)_100%)]"
            />
          </>
        ) : (
          <>
            <div
              aria-hidden
              className="pointer-events-none absolute -top-20 -right-20 -z-10 size-80 rounded-full bg-white/10 blur-3xl"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-24 -left-20 -z-10 size-80 rounded-full bg-[#E296A9]/20 blur-3xl"
            />
          </>
        )}

        {/* Ligne supérieure sobre */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F4C7D3]">
            Saint-Louis · Dakar · Thiès · Louga
          </p>
          <div className="flex items-center gap-2">
            <img
              src={logo}
              alt=""
              className="size-7 rounded-full bg-white/10 object-contain p-0.5 sm:size-8"
            />
            <span className="font-serif text-[11px] font-semibold uppercase tracking-[0.22em] text-[#FCE8EE]">
              AFAURA
            </span>
          </div>
        </div>

        {/* Corps motivant et convaincant */}
        <div className="relative z-10 mt-6 grid grid-cols-1 items-center gap-8 lg:mt-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="max-w-2xl text-balance font-serif text-[31px] font-medium leading-[1.1] tracking-tight text-white drop-shadow-md sm:text-[48px]">
              Commandez sans frontières.{' '}
              <span className="text-[#FCE8EE]">Nous gérons tout jusqu’à chez vous.</span>
            </h1>

            <p className="mt-4 max-w-xl text-[14.5px] font-light leading-relaxed text-[#FCE8EE]/95 sm:text-[16px]">
              Choisissez vos coups de cœur sur {SERVICES_OU} et transmettez-nous votre panier en deux minutes : zéro carte internationale, zéro transitaire, tarifs transparents en FCFA et suivi garanti.
            </p>

            <p className="mt-2.5 max-w-xl text-[13px] font-normal text-[#F4C7D3]/90">
              Retrouvez également en toute discrétion notre sélection de voiles choisis au catalogue.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/shein/demande')}
                className="button-3d-rose-poudre flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-6 py-3.5 text-[12px] font-bold uppercase tracking-wider text-[#581127] shadow-xl sm:px-7"
              >
                <Package className="size-4 text-[#581127]" strokeWidth={2.3} />
                <span>Valider mon panier</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/boutique')}
                className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-white/25 bg-white/10 px-5 py-3.5 text-[12px] font-semibold text-[#FCE8EE] backdrop-blur-md transition-all hover:bg-white/20 sm:px-6"
              >
                <span>Découvrir le catalogue</span>
                <ArrowRight className="size-4 text-[#F4C7D3]" />
              </button>
            </div>

            {contactHref && (
              <a
                href={contactHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-[#F4C7D3] underline underline-offset-4 hover:text-white"
              >
                <MessageCircle className="size-3.5" />
                <span>
                  {whatsapp.prefill
                    ? `WhatsApp direct (${prettyPhone(whatsapp.number)})`
                    : 'Nous écrire sur WhatsApp'}
                </span>
              </a>
            )}
          </div>

          <div className="flex items-center justify-center gap-4 lg:col-span-5 lg:justify-end">
            <VitrineCarte
              image={apercuDe(productA?.thumbnails?.[0] ?? productA?.images[0]) || heroImage}
              nom={productA?.name || 'Voiles d’Exception'}
              prix={productA ? formatFcfa(productA.price) : 'Catalogue'}
              onClick={() => (productA ? navigate(`/produit/${productA.slug}`) : navigate('/boutique'))}
            />
            <VitrineCarte
              image={apercuDe(productB?.thumbnails?.[0] ?? productB?.images[0]) || secondHeroImage}
              nom={productB?.name || 'Collection Soie'}
              prix={productB ? formatFcfa(productB.price) : 'Catalogue'}
              decalee
              onClick={() => (productB ? navigate(`/produit/${productB.slug}`) : navigate('/boutique'))}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function VitrineCarte({
  image,
  nom,
  prix,
  decalee = false,
  onClick,
}: {
  image: string;
  nom: string;
  prix: string;
  decalee?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={nom}
      className={[
        'group relative aspect-[3/4] w-[8rem] shrink-0 cursor-pointer select-none overflow-hidden text-left',
        'rounded-[20px] border border-white/45 bg-white sm:w-40 sm:rounded-[24px]',
        'shadow-[0_18px_36px_-14px_rgba(0,0,0,0.5)]',
        'transition-transform duration-300 hover:-translate-y-1',
        decalee ? 'mt-5 sm:mt-8' : '',
        'motion-reduce:transform-none motion-reduce:transition-none',
      ].join(' ')}
    >
      <img
        src={image}
        alt={nom}
        className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
      <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-black/20 to-transparent p-2.5 sm:p-3">
        <span className="line-clamp-1 text-[10.5px] font-semibold leading-tight text-white sm:text-[11.5px]">
          {nom}
        </span>
        <span className="mt-0.5 text-[10.5px] font-bold tabular-nums text-[#F4C7D3]">
          {prix}
        </span>
      </div>
    </button>
  );
}
