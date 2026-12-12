import groupage3dPhoto from '@/src/assets/images/groupage_3d_afaura_1797083898952.jpg';
import { Button } from '@/src/components/ui/Button';
import { Reveal } from '@/src/components/ui/Reveal';
import { useGroupings } from '@/src/hooks/useGroupings';
import { useSettings } from '@/src/hooks/useSettings';
import { IMAGE_GROUPAGE, useSiteImage } from '@/src/hooks/useSiteImage';
import { formatDate } from '@/src/lib/format';
import { groupingWindow } from '@/src/lib/groupingWindow';
import { Link, useRouter } from '@/src/lib/router';

/** Résumé essentiel du groupage sur l'accueil + visuel 3D (ou photo personnalisée en admin). */
export function GroupingSection() {
  const { settings } = useSettings();
  const { displayed } = useGroupings();
  const { navigate } = useRouter();
  const photo = useSiteImage(IMAGE_GROUPAGE) ?? groupage3dPhoto;
  const fenetre = groupingWindow(displayed, settings);

  const dateResume = (() => {
    if (fenetre.phase === 'avant' && fenetre.start) {
      return `Ouverture le ${formatDate(fenetre.start)}${fenetre.end ? ` · clôture le ${formatDate(fenetre.end)}` : ''}.`;
    }
    if (fenetre.phase === 'ouvert') {
      if (fenetre.end) {
        return `Groupage ouvert${fenetre.start ? ` depuis le ${formatDate(fenetre.start)}` : ''} · clôture le ${formatDate(fenetre.end)}.`;
      }
      if (fenetre.start) {
        return `Inscriptions ouvertes depuis le ${formatDate(fenetre.start)}.`;
      }
    }
    if (fenetre.phase === 'termine' && fenetre.end) {
      return `Dernier départ clôturé le ${formatDate(fenetre.end)}.`;
    }
    return 'Prochaine date annoncée dans la rubrique Groupages.';
  })();

  return (
    <section className="mt-12 bg-blush/40 py-7 sm:py-9">
      <div className="container-page grid items-center gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10">
        <Reveal>
          <p className="eyebrow">Le groupage, simplement</p>
          <h2 className="mt-1.5 text-[24px] leading-tight sm:text-[30px]">
            Plusieurs commandes, un seul voyage.
          </h2>
          <p className="mt-2 max-w-md text-[14px] leading-relaxed text-graphite">
            Vos paniers réunis dans un seul envoi, avec un total confirmé en FCFA avant paiement.
          </p>

          <p className="mt-3 text-[13.5px] font-medium text-ink">{dateResume}</p>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button onClick={() => navigate('/shein')}>Transmettre mon panier SHEIN</Button>
            <Link
              to="/shein"
              className="text-[13px] font-medium text-[#7E1E3C] underline-offset-4 hover:underline"
            >
              Dates &amp; places disponibles →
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
