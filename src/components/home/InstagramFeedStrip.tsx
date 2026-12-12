import { ArrowUpRight, Instagram, Sparkles } from 'lucide-react';
import groupageColisPhoto from '@/src/assets/images/groupage_colis_afaura_v2_1797083422323.jpg';
import instaAbayaFestive from '@/src/assets/images/insta_abaya_festive_1797083394602.jpg';
import instaCoffretNoel from '@/src/assets/images/insta_coffret_noel_1797083396128.jpg';
import instaVoilesSoie from '@/src/assets/images/insta_voiles_soie_v2_1797083422943.jpg';
import { PinterestIcon } from '@/src/components/ui/PinterestIcon';
import { TikTokIcon } from '@/src/components/ui/TikTokIcon';
import { INSTAGRAM_HANDLE, PINTEREST_URL, TIKTOK_HANDLE } from '@/src/config/site';
import {
  IMAGE_INSTA_1,
  IMAGE_INSTA_2,
  IMAGE_INSTA_3,
  IMAGE_INSTA_4,
  useSiteImage,
} from '@/src/hooks/useSiteImage';
import { Link } from '@/src/lib/router';

/**
 * Rubrique compacte : annonce saisonnière (Décembre · Joyeux Noël · Black Friday)
 * + aperçu en une rangée des publications Instagram de la boutique (@afau.ra).
 *
 * Conçue pour tenir en peu de hauteur sur téléphone comme sur ordinateur, tout en
 * renvoyant directement vers les réseaux sociaux et la boutique.
 */
export function InstagramFeedStrip() {
  const insta1 = useSiteImage(IMAGE_INSTA_1) ?? instaVoilesSoie;
  const insta2 = useSiteImage(IMAGE_INSTA_2) ?? instaAbayaFestive;
  const insta3 = useSiteImage(IMAGE_INSTA_3) ?? instaCoffretNoel;
  const insta4 = useSiteImage(IMAGE_INSTA_4) ?? groupageColisPhoto;

  const instagramUrl = INSTAGRAM_HANDLE
    ? `https://www.instagram.com/${INSTAGRAM_HANDLE}/`
    : 'https://www.instagram.com/';

  const publications = [
    { src: insta1, label: 'Voiles soie de Médine · Arrivage décembre' },
    { src: insta2, label: 'Abayas & silhouettes de fête' },
    { src: insta3, label: 'Coffrets & idées cadeaux de Noël' },
    { src: insta4, label: 'Préparation des groupages de décembre' },
  ];

  return (
    <section className="container-page mt-6 sm:mt-8" aria-label="Actualités de décembre et Instagram">
      <div className="overflow-hidden rounded-[22px] border border-[#E296A9]/45 bg-gradient-to-br from-[#FFF9FA] via-[#FAF3F4] to-[#FCE8EE]/70 shadow-xs">
        {/* Bandeau d'information saisonnière : Décembre · Joyeux Noël · Black Friday */}
        <div className="flex flex-col gap-2.5 border-b border-[#E296A9]/30 bg-[#581127] px-4 py-3 text-white sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-start gap-2.5 sm:items-center">
            <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-white/15 text-[#FCE8EE] sm:mt-0">
              <Sparkles className="size-3.5" aria-hidden />
            </span>
            <p className="text-[12.5px] leading-snug sm:text-[13px]">
              <strong className="font-semibold text-[#FCE8EE]">
                Joyeux Noël · Décembre &amp; Black Friday en cours :
              </strong>{' '}
              <span className="text-white/90">
                les offres ont déjà commencé en boutique — faites vite pour commander avant les fêtes.
              </span>
            </p>
          </div>
          <Link
            to="/boutique"
            className="inline-flex shrink-0 items-center gap-1 self-start rounded-full bg-[#FCE8EE] px-3.5 py-1.5 text-[11.5px] font-bold text-[#581127] transition-colors hover:bg-white sm:self-auto"
          >
            <span>Profiter maintenant</span>
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>

        {/* Ligne compacte des publications Instagram + liens réseaux */}
        <div className="p-3.5 sm:px-6 sm:py-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Instagram className="size-4 text-[#7E1E3C]" aria-hidden />
              <h2 className="font-serif text-[16px] font-semibold tracking-tight text-[#3D1220] sm:text-[18px]">
                En direct sur @{INSTAGRAM_HANDLE || 'afau.ra'}
              </h2>
              <span className="hidden text-[12px] text-stone md:inline">
                — Infos boutique &amp; dernières publications Instagram
              </span>
            </div>

            <div className="flex items-center gap-2 text-[12px]">
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#7E1E3C] underline-offset-4 hover:underline"
              >
                <span>Instagram</span>
                <ArrowUpRight className="size-3" />
              </a>
              {TIKTOK_HANDLE && (
                <>
                  <span className="text-line">·</span>
                  <a
                    href={`https://www.tiktok.com/@${TIKTOK_HANDLE}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-graphite hover:text-[#7E1E3C]"
                    aria-label={`TikTok @${TIKTOK_HANDLE}`}
                  >
                    <TikTokIcon className="size-3.5" />
                    <span>TikTok</span>
                  </a>
                </>
              )}
              {PINTEREST_URL && (
                <>
                  <span className="text-line">·</span>
                  <a
                    href={PINTEREST_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-graphite hover:text-[#7E1E3C]"
                    aria-label="Pinterest AFAURA"
                  >
                    <PinterestIcon className="size-3.5" />
                    <span className="hidden sm:inline">Pinterest</span>
                  </a>
                </>
              )}
            </div>
          </div>

          {/* 4 vignettes en une seule ligne compacte */}
          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {publications.map((pub, idx) => (
              <a
                key={`${pub.label}-${idx}`}
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${pub.label} — Voir sur Instagram @${INSTAGRAM_HANDLE}`}
                className="group relative aspect-square overflow-hidden rounded-[14px] border border-line bg-cream"
              >
                <img
                  src={pub.src}
                  alt={pub.label}
                  loading="lazy"
                  className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="pointer-events-none absolute inset-x-0 bottom-0 hidden bg-gradient-to-t from-black/75 via-black/35 to-transparent px-2.5 pb-2 pt-5 text-[10.5px] leading-tight text-white sm:block sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
                  {pub.label}
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
