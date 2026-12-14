import { WhatsAppCommunityCard } from '@/src/components/brand/WhatsAppCommunityCard';
import { FeaturedProducts } from '@/src/components/home/FeaturedProducts';
import { Hero } from '@/src/components/home/Hero';
import { InstagramFeedStrip } from '@/src/components/home/InstagramFeedStrip';
import { Reviews } from '@/src/components/home/Reviews';
import { SheinTeaser } from '@/src/components/home/SheinTeaser';
import { BRAND, SERVICES_ET, SITE_URL } from '@/src/config/site';
import { useProducts } from '@/src/hooks/useProducts';
import { useSeo } from '@/src/lib/seo';

export function HomePage() {
  const { products, loading } = useProducts();

  useSeo({
    title: `${BRAND.name} — Commandes groupées ${SERVICES_ET} & voiles choisis`,
    description: `Commandez sur ${SERVICES_ET} sans carte ni transitaire avec Espace AFAURA au Sénégal, et découvrez notre sélection discrète de voiles.`,
    image:
      products[0]?.images.find((s) => Boolean(s?.trim())) ??
      products[0]?.thumbnails?.find((s) => Boolean(s?.trim())),
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Store',
      name: BRAND.name,
      description: BRAND.pitch,
      url: SITE_URL,
      areaServed: 'Sénégal',
      currenciesAccepted: 'XOF',
    },
  });

  return (
    <div>
      <Hero />
      <InstagramFeedStrip />
      <SheinTeaser />
      <section className="container-page mt-8">
        <WhatsAppCommunityCard compact />
      </section>
      <FeaturedProducts products={products} loading={loading} />
      <Reviews />
    </div>
  );
}
