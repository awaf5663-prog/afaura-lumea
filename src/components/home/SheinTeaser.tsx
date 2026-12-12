import { ArrowRight } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { Reveal } from '@/src/components/ui/Reveal';
import { Link, useRouter } from '@/src/lib/router';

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

          {/* Logos des 4 plateformes dont nous validons les paniers */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Link
              to="/shein/demande?plateforme=shein"
              className="press group flex items-center gap-3 rounded-[18px] border border-white/25 bg-white px-4 py-3 text-[#1A1617] shadow-md transition-transform hover:-translate-y-0.5"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-[#111111] font-sans text-[13px] font-black tracking-tighter text-white">
                S
              </span>
              <span className="min-w-0">
                <span className="block font-sans text-[16px] font-extrabold tracking-[0.14em] text-[#111111]">
                  SHEIN
                </span>
                <span className="block truncate text-[11px] text-[#6E5A60]">Mode &amp; beauté</span>
              </span>
            </Link>

            <Link
              to="/shein/demande?plateforme=alibaba"
              className="press group flex items-center gap-3 rounded-[18px] border border-white/25 bg-white px-4 py-3 text-[#1A1617] shadow-md transition-transform hover:-translate-y-0.5"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-[#FFF2E8]">
                <svg viewBox="0 0 32 32" className="size-7" fill="none" aria-hidden="true">
                  <path
                    d="M23.5 21.8c-1.4 0-2.4-.7-2.9-1.7-1.2 1.2-3 1.9-5 1.9-3.9 0-6.6-2.4-6.6-6 0-3.8 3-6.4 7.4-6.4 2.1 0 3.9.5 5.2 1.4v-.6c0-1.1.8-1.9 1.9-1.9s1.9.8 1.9 1.9v9.3c0 .4.2.6.6.6.6 0 1 .4 1 1s-.5 1.1-1.5 1.1c-.8 0-1.5-.2-2-.6zm-7.5-9.1c-2.2 0-3.7 1.4-3.7 3.3 0 2 1.5 3.3 3.7 3.3s3.7-1.3 3.7-3.3c0-1.9-1.5-3.3-3.7-3.3z"
                    fill="#FF6A00"
                  />
                  <path
                    d="M6.5 24.4c5.5 2.4 13.3 2.5 19.2-.2"
                    stroke="#FF6A00"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span className="min-w-0">
                <span className="block font-sans text-[15px] font-bold tracking-tight text-[#E85B00]">
                  Alibaba
                </span>
                <span className="block truncate text-[11px] text-[#6E5A60]">Lots &amp; gros</span>
              </span>
            </Link>

            <Link
              to="/shein/demande?plateforme=temu"
              className="press group flex items-center gap-3 rounded-[18px] border border-white/25 bg-white px-4 py-3 text-[#1A1617] shadow-md transition-transform hover:-translate-y-0.5"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-[#FB7701] text-white">
                <svg viewBox="0 0 32 32" className="size-6" fill="none" aria-hidden="true">
                  <path
                    d="M11 10.5c0-2.8 2.2-4.5 5-4.5s5 1.7 5 4.5"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <rect
                    x="6"
                    y="10.5"
                    width="20"
                    height="15"
                    rx="4"
                    stroke="currentColor"
                    strokeWidth="2.2"
                  />
                  <path
                    d="M11.5 16h9M16 16v5.5"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span className="min-w-0">
                <span className="block font-sans text-[16px] font-black tracking-[0.06em] text-[#FB7701]">
                  TEMU
                </span>
                <span className="block truncate text-[11px] text-[#6E5A60]">Tendances &amp; maison</span>
              </span>
            </Link>

            <Link
              to="/shein/demande?plateforme=alibaba"
              className="press group flex items-center gap-3 rounded-[18px] border border-white/25 bg-white px-4 py-3 text-[#1A1617] shadow-md transition-transform hover:-translate-y-0.5"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-gradient-to-br from-[#FF6A00] to-[#EE3D00] font-sans text-[12px] font-black tracking-tight text-white">
                1688
              </span>
              <span className="min-w-0">
                <span className="block font-sans text-[16px] font-extrabold tracking-tight text-[#EE3D00]">
                  1688.com
                </span>
                <span className="block truncate text-[11px] text-[#6E5A60]">Fournisseurs Chine</span>
              </span>
            </Link>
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
