import { ArrowRight, ExternalLink } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { Reveal } from '@/src/components/ui/Reveal';
import { PLATEFORMES } from '@/src/config/plateformes';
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
            Appuyez sur un logo pour ouvrir directement l’application ou le site officiel et faire
            votre sélection, puis revenez nous l’envoyer.
          </p>

          {/* Logos officiels : accès direct à chaque application + raccourci vers les infos AFAURA */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PLATEFORMES.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between overflow-hidden rounded-[18px] border border-white/25 bg-white text-[#1A1617] shadow-md transition-transform hover:-translate-y-0.5"
              >
                <a
                  href={p.appUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={p.appButtonLabel}
                  className="press group flex items-center gap-3 px-3.5 pt-3.5 pb-2.5 sm:px-4"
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
                  <span className="min-w-0 flex-1">
                    <span
                      className={`flex items-center gap-1 font-sans text-[15px] font-extrabold tracking-tight sm:text-[16px] ${p.couleursTexte}`}
                    >
                      <span className="truncate">{p.nom}</span>
                      <ExternalLink className="size-3 shrink-0 opacity-60 transition-opacity group-hover:opacity-100" />
                    </span>
                    <span className="block truncate text-[11px] text-[#6E5A60]">{p.sousTitre}</span>
                  </span>
                </a>

                <Link
                  to={`/shein?service=${p.id}`}
                  className="flex items-center justify-between border-t border-[#F4C7D3]/50 bg-[#FAF3F4] px-3.5 py-2 text-[11px] font-semibold text-[#581127] transition-colors hover:bg-[#FCE8EE] sm:px-4"
                >
                  <span className="truncate">Infos &amp; tarifs</span>
                  <ArrowRight className="size-3 shrink-0" />
                </Link>
              </div>
            ))}
          </div>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Button size="lg" variant="light" onClick={() => navigate('/shein')}>
              Accéder à l’espace Services
              <ArrowRight className="size-4" />
            </Button>
            <Button
              size="lg"
              variant="secondary"
              className="border-ivory/35 text-ivory hover:border-ivory hover:bg-ivory/10"
              onClick={() => navigate('/faq')}
            >
              Comment ça marche &amp; FAQ
            </Button>
          </div>
          <p className="mt-6 text-[11.5px] text-[#FCE8EE]/60">
            Service indépendant : nous ne sommes affiliés à aucune de ces plateformes (SHEIN,
            Alibaba, TEMU, 1688).
          </p>
        </div>
      </Reveal>
    </section>
  );
}
