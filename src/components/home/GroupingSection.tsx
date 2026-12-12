import { CalendarClock, Flame, Sparkles } from 'lucide-react';
import groupage3dPhoto from '@/src/assets/images/groupage_3d_afaura_1797083898952.jpg';
import { Button } from '@/src/components/ui/Button';
import { Reveal } from '@/src/components/ui/Reveal';
import { groupingCount, isGroupingOpen } from '@/src/hooks/useGroupings';
import { useOuvertureGroupage } from '@/src/hooks/useOuvertureGroupage';
import { IMAGE_GROUPAGE, useSiteImage } from '@/src/hooks/useSiteImage';
import { formatDate } from '@/src/lib/format';
import { Link, useRouter } from '@/src/lib/router';

/** Résumé essentiel du groupage sur l'accueil + statut en direct coordonné avec l'Admin. */
export function GroupingSection() {
  const { fenetre, displayed } = useOuvertureGroupage();
  const { navigate } = useRouter();
  const photo = useSiteImage(IMAGE_GROUPAGE) ?? groupage3dPhoto;

  const ouvertSansDate =
    fenetre.phase === 'aucune' && displayed !== null && isGroupingOpen(displayed);
  const estOuvert = fenetre.phase === 'ouvert' || ouvertSansDate;
  const estAvant = fenetre.phase === 'avant' && Boolean(fenetre.start);

  const restantes =
    displayed && displayed.maxOrders > 0
      ? Math.max(0, displayed.maxOrders - groupingCount(displayed))
      : null;

  return (
    <section className="mt-10 bg-blush/40 py-7 sm:py-9">
      <div className="container-page grid items-center gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10">
        <Reveal>
          <p className="eyebrow">Le groupage, simplement</p>
          <h2 className="mt-1.5 text-[24px] leading-tight sm:text-[30px]">
            Plusieurs commandes, un seul voyage.
          </h2>
          <p className="mt-2 max-w-md text-[14px] leading-relaxed text-graphite">
            Le groupage réunit vos commandes de services (SHEIN, Alibaba, TEMU, 1688) et vos pièces
            sur commande dans un seul voyage, avec total confirmé en FCFA avant paiement.
          </p>

          {/* Bannière de statut coordonnée avec l'Admin */}
          {estOuvert ? (
            <div className="mt-4 rounded-2xl border border-[#7E1E3C]/25 bg-gradient-to-r from-[#581127] to-[#8C2446] p-3.5 text-white shadow-sm">
              <div className="flex items-start gap-2.5">
                <Flame className="mt-0.5 size-4 shrink-0 text-[#F4C7D3]" />
                <div className="min-w-0">
                  <p className="text-[13.5px] font-bold leading-snug sm:text-[14px]">
                    Groupage ouvert — Venez vite valider vos paniers !
                  </p>
                  <p className="mt-1 text-[12px] text-[#FCE8EE]/90">
                    {fenetre.end
                      ? `Clôture des demandes le ${formatDate(fenetre.end)}`
                      : fenetre.start
                        ? `Inscriptions ouvertes depuis le ${formatDate(fenetre.start)}`
                        : 'Les envois sont activés en ce moment — envoyez votre panier maintenant.'}
                    {restantes !== null && restantes > 0
                      ? ` · ${restantes} place${restantes > 1 ? 's' : ''} restante${restantes > 1 ? 's' : ''}`
                      : ''}
                  </p>
                </div>
              </div>
            </div>
          ) : estAvant ? (
            <div className="mt-4 rounded-2xl border border-[#E296A9] bg-white px-4 py-3 text-ink shadow-xs">
              <div className="flex items-start gap-2.5">
                <CalendarClock className="mt-0.5 size-4 shrink-0 text-[#7E1E3C]" />
                <div>
                  <p className="text-[13.5px] font-bold text-[#581127]">
                    Prochaine ouverture le {formatDate(fenetre.start)}
                  </p>
                  {fenetre.end && (
                    <p className="mt-0.5 text-[12px] text-stone">
                      Clôture prévue le {formatDate(fenetre.end)} — préparez déjà vos articles.
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-line bg-white/80 px-4 py-3 text-[13px] text-graphite">
              <div className="flex items-start gap-2">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-[#7E1E3C]" />
                <span>
                  {fenetre.phase === 'termine' && fenetre.end
                    ? `Dernier départ clôturé le ${formatDate(fenetre.end)} · Prochaine date bientôt annoncée.`
                    : 'Prochaine ouverture bientôt annoncée dans la rubrique Groupages.'}
                </span>
              </div>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button onClick={() => navigate('/shein')}>
              {estOuvert ? 'Envoyer mon panier vite →' : 'Accéder aux services groupés'}
            </Button>
            <Link
              to="/shein"
              className="text-[13px] font-medium text-[#7E1E3C] underline-offset-4 hover:underline"
            >
              Voir les 4 plateformes &amp; places →
            </Link>
          </div>
        </Reveal>

        <Reveal delay={80}>
          <div className="card-3d overflow-hidden p-2 sm:p-2.5">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-[20px] bg-cream">
              <img
                src={photo}
                alt="Illustration 3D des colis et commandes groupées AFAURA"
                loading="lazy"
                referrerPolicy="no-referrer"
                className="size-full object-cover"
              />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
