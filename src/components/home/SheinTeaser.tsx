import { ArrowRight } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { Reveal } from '@/src/components/ui/Reveal';
import { Link, useRouter } from '@/src/lib/router';

const BASE = import.meta.env.BASE_URL;

const PLATEFORMES = [
  {
    id: 'shein',
    to: '/shein/demande?plateforme=shein',
    nom: 'SHEIN',
    sousTitre: 'Mode & beauté',
    couleursTexte: 'text-[#111111]',
    logo: `${BASE}assets/aistudio/___SHEIN_Trendy_Fashion___Affordable_Finds___Shop_Now___67234189.jpg`,
    recadre: 'scale-[1.28]',
  },
  {
    id: 'alibaba',
    to: '/shein/demande?plateforme=alibaba',
    nom: 'Alibaba',
    sousTitre: 'Lots & gros',
    couleursTexte: 'text-[#E85B00]',
    logo: `${BASE}assets/aistudio/1132373900038676064_b6cc997e.jpg`,
    recadre: 'scale-[1.26]',
  },
  {
    id: 'temu',
    to: '/shein/demande?plateforme=temu',
    nom: 'TEMU',
    sousTitre: 'Tendances & maison',
    couleursTexte: 'text-[#FB7701]',
    logo: `${BASE}assets/aistudio/9781324182824597_baaf7370.jpg`,
    recadre: 'scale-[1.06]',
  },
  {
    id: '1688',
    to: '/shein/demande?plateforme=alibaba',
    nom: '1688.com',
    sousTitre: 'Fournisseurs Chine',
    couleursTexte: 'text-[#EE3D00]',
    logo: `${BASE}assets/aistudio/1010706341374017931_b7122fbd.jpg`,
    recadre: 'scale-[1.06]',
  },
] as const;

export function SheinTeaser() {
  const { navigate } = useRouter();

  return (
    <section className="container-page mt-16">
      <Reveal>
        <div className="cadre-3d-bordeaux overflow-hidden rounded-[--radius-xl] px-6 py-10 text-ivory sm:px-10 sm:py-12">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#F4C7D3]">
            Validation de paniers · Commandes groupées
          </p>
          <h2 className="mt-3 max-w-2xl text-[28px] text-white sm:text-[36px]">
            Nous validons vos paniers sur ces services.
          </h2>
          <p className="mt-3 max-w-xl text-[14.5px] leading-relaxed text-[#FCE8EE]/85">
            Choisissez vos articles sur l'une de ces plateformes, envoyez-nous votre panier : nous
            confirmons le total en FCFA et gérons tout l'acheminement jusqu'à Saint-Louis, Dakar,
            Thiès et Louga.
          </p>

          {/* Logos officiels fournis des 4 plateformes dont nous validons les paniers */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PLATEFORMES.map((p) => (
              <Link
                key={p.id}
                to={p.to}
                className="press group flex items-center gap-3 rounded-[18px] border border-white/25 bg-white px-3.5 py-3 text-[#1A1617] shadow-md transition-transform hover:-translate-y-0.5 sm:px-4"
              >
                <span className="size-11 shrink-0 overflow-hidden rounded-[13px] bg-white shadow-xs">
                  <img
                    src={p.logo}
                    alt={`Logo ${p.nom}`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className={`size-full object-cover ${p.recadre}`}
                  />
                </span>
                <span className="min-w-0">
                  <span className={`block font-sans text-[15px] font-extrabold tracking-tight sm:text-[16px] ${p.couleursTexte}`}>
                    {p.nom}
                  </span>
                  <span className="block truncate text-[11px] text-[#6E5A60]">{p.sousTitre}</span>
                </span>
              </Link>
            ))}
          </div>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Button size="lg" variant="light" onClick={() => navigate('/shein')}>
              Transmettre mon panier
              <ArrowRight className="size-4" />
            </Button>
            <Button
              size="lg"
              variant="secondary"
              className="border-ivory/35 text-ivory hover:border-ivory hover:bg-ivory/10"
              onClick={() => navigate('/comment-ca-marche')}
            >
              Comprendre le service
            </Button>
          </div>
          <p className="mt-6 text-[11.5px] text-[#FCE8EE]/60">
            Service indépendant : nous ne sommes affiliés à aucune de ces plateformes (SHEIN, Alibaba, TEMU, 1688).
          </p>
        </div>
      </Reveal>
    </section>
  );
}
