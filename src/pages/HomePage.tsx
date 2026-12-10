import { BandeMarques } from '@/src/components/home/BandeMarques';
import { FeaturedProducts } from '@/src/components/home/FeaturedProducts';
import { GroupingSection } from '@/src/components/home/GroupingSection';
import { Hero } from '@/src/components/home/Hero';
import { Rayons } from '@/src/components/home/Rayons';
import { Reviews } from '@/src/components/home/Reviews';
import { InstallerApp } from '@/src/components/pwa/InstallerApp';
import { HowItWorks } from '@/src/components/home/HowItWorks';
import { PremierGroupage } from '@/src/components/home/PremierGroupage';
import { SheinTeaser } from '@/src/components/home/SheinTeaser';
import { WhatsAppCommunityCard } from '@/src/components/brand/WhatsAppCommunityCard';
import { TrustRow } from '@/src/components/home/TrustRow';
import { Paraphe, TraitEcrit } from '@/src/components/brand/Encre';
import { Bandeau } from '@/src/components/ui/Bandeau';
import { Feston } from '@/src/components/ui/Feston';
import { BRAND, SERVICES, SITE_URL } from '@/src/config/site';
import { useProducts } from '@/src/hooks/useProducts';
import { useSeo } from '@/src/lib/seo';

export function HomePage() {
  const { products, loading } = useProducts();

  useSeo({
    title: `${BRAND.name} — Mode, beauté et commandes groupées à Saint-Louis`,
    description:
      'Voiles et abayas, parfums, soins du corps, sacs, chaussures, maquillage et tenues de nuit, commandés pour vous à Saint-Louis. Et le service de commande groupée SHEIN quand vous cherchez autre chose : montant confirmé en FCFA avant tout paiement.',
    image: products[0]?.images[0],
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
    <>
      <Hero />
      <BandeMarques />

      {/*
       * L'ORDRE DE LA PAGE SUIT L'ORDRE DU MÉTIER.
       *
       * Awa valide des paniers SHEIN, ALIBABA et TEMU ; le catalogue est
       * une seconde activité, pour qui veut acheter directement. La page
       * disait l'inverse : le catalogue d'abord, le service de validation
       * en dernière position, après les avis. Une visiteuse venue faire
       * valider son panier traversait dix écrans avant de trouver où le
       * déposer.
       *
       * Ici : ce que c'est, comment ça marche, puis — et seulement
       * ensuite, derrière un séparateur qui se voit — le catalogue.
       */}
      <Bandeau mots={[...SERVICES, 'Afaura Luméa', 'Saint-Louis']} className="mt-14" />

      <SheinTeaser />
      <HowItWorks repliable />
      <PremierGroupage />
      <GroupingSection />

      {/* ── La bascule vers l'autre activité ── */}
      <div className="mt-20">
        <Feston couleur="#FCE8EE" />
        <div className="bg-cream pb-16 pt-12">
          <header className="container-page text-center">
            <Paraphe className="mb-5" />
            <p className="text-[11px] uppercase tracking-[0.26em] text-stone">
              L'autre côté de la maison
            </p>
            <h2 className="mt-3 text-[30px] leading-tight text-ink sm:text-[38px]">
              Le{' '}
              <span className="font-plume text-[1.2em] font-semibold text-brand">catalogue</span>
            </h2>
            <TraitEcrit className="mx-auto mt-2" largeur="w-[150px]" />
            <p className="mx-auto mt-4 max-w-md text-[14.5px] leading-relaxed text-graphite">
              Les pièces déjà choisies et déjà tarifées : voiles, abayas, beauté. Rien à faire
              valider — tu commandes directement.
            </p>
          </header>

          <div className="mt-10">
            <Rayons products={products} />
            <FeaturedProducts products={products} loading={loading} />
          </div>
        </div>
        <Feston couleur="#FCE8EE" sens="haut" />
      </div>

      <TrustRow />
      <section className="container-page mt-20">
        <WhatsAppCommunityCard />
      </section>
      <Reviews />
      <InstallerApp />
    </>
  );
}
