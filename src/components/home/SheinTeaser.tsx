import { ArrowRight, CalendarClock, ExternalLink } from 'lucide-react';
import { Reveal } from '@/src/components/ui/Reveal';
import { PLATEFORMES } from '@/src/config/plateformes';
import { groupingCount, isGroupingOpen } from '@/src/hooks/useGroupings';
import { useOuvertureGroupage } from '@/src/hooks/useOuvertureGroupage';
import { formatDate } from '@/src/lib/format';
import { Link } from '@/src/lib/router';

/**
 * Section claire et aérée présentant les 4 plateformes de validation
 * (SHEIN, Alibaba, TEMU, 1688) sur fond ivoire, avec un rappel en une ligne
 * uniquement si un groupage est ouvert ou annoncé.
 */
export function SheinTeaser() {
  const { fenetre, displayed } = useOuvertureGroupage();

  const ouvertSansDate =
    fenetre.phase === 'aucune' && displayed !== null && isGroupingOpen(displayed);
  const estOuvert = fenetre.phase === 'ouvert' || ouvertSansDate;
  const estAvant = fenetre.phase === 'avant' && Boolean(fenetre.start);
  const restantes =
    displayed && displayed.maxOrders > 0
      ? Math.max(0, displayed.maxOrders - groupingCount(displayed))
      : null;

  return (
    <section className="container-page mt-14 sm:mt-20">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Services · Sans transitaire</p>
            <h2 className="mt-1.5 font-serif text-[26px] font-medium text-[#2D0D18] sm:text-[34px]">
              Validation de paniers
            </h2>
            <p className="mt-1.5 max-w-xl text-[14px] text-[#6E4956]">
              Choisissez une plateforme pour ouvrir l’application ou consulter nos tarifs en FCFA.
            </p>
          </div>

          <Link
            to="/shein"
            className="link-underline inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold text-[#7E1E3C]"
          >
            <span>Voir tous les tarifs</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </div>

        {/* Bannière Groupage ouvert mise en avant (dégradé rose foncé → rose clair) */}
        {(estOuvert || estAvant) && (
          <div className="mt-5 overflow-hidden rounded-2xl bg-gradient-to-r from-[#581127] via-[#7E1E3C] to-[#D67A96] p-4 text-white shadow-md sm:px-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/20 text-white">
                  <CalendarClock className="size-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#FCE8EE]">
                    {estOuvert ? 'Groupage ouvert · Validation active' : 'Prochain départ annoncé'}
                  </p>
                  <p className="text-[14px] font-semibold leading-snug text-white">
                    {estOuvert && fenetre.end
                      ? `Clôture le ${formatDate(fenetre.end)}`
                      : estAvant && fenetre.start
                        ? `Ouverture prévue le ${formatDate(fenetre.start)}`
                        : 'Inscriptions en cours'}
                    {restantes !== null && restantes > 0
                      ? ` · ${restantes} place${restantes > 1 ? 's' : ''} restante${restantes > 1 ? 's' : ''}`
                      : ''}
                  </p>
                </div>
              </div>

              <Link
                to="/shein/demande"
                className="press inline-flex items-center justify-center gap-1.5 self-start whitespace-nowrap rounded-full bg-white px-4 py-2 text-[12.5px] font-bold text-[#581127] shadow-xs transition-colors hover:bg-[#FCE8EE] sm:self-auto"
              >
                <span>Transmettre mon panier</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>
        )}

        {/* 5 cartes épurées : logo officiel + accès appli ou tarifs */}
        <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
          {PLATEFORMES.map((p) => (
            <div
              key={p.id}
              className="group flex flex-col justify-between overflow-hidden rounded-[22px] border border-[#F4C7D3]/75 bg-white shadow-[0_12px_30px_-22px_rgba(88,17,39,0.22)] transition-transform duration-200 hover:-translate-y-0.5"
            >
              <a
                href={p.appUrl}
                target="_blank"
                rel="noopener noreferrer"
                title={p.appButtonLabel}
                className="flex items-center gap-3 p-4"
              >
                <span className="size-12 shrink-0 overflow-hidden rounded-[14px] border border-[#F4C7D3]/50 bg-white">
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
                    <ExternalLink className="size-3 shrink-0 opacity-50 transition-opacity group-hover:opacity-100" />
                  </span>
                  <span className="mt-0.5 block truncate text-[12px] text-[#6E4956]">
                    {p.sousTitre}
                  </span>
                </span>
              </a>

              <Link
                to={`/shein?service=${p.id}`}
                className="flex items-center justify-between border-t border-[#F4C7D3]/50 bg-[#FAF3F4]/70 px-4 py-2.5 text-[12px] font-semibold text-[#581127] transition-colors hover:bg-[#FCE8EE]"
              >
                <span>Infos &amp; tarifs</span>
                <ArrowRight className="size-3.5 shrink-0" />
              </Link>
            </div>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
