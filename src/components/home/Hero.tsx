import { ArrowRight, MessageCircle } from 'lucide-react';
import symbole from '@/src/assets/brand/logo-afaura.webp';
import heroImage from '@/src/assets/products/dentelle-noir-blanc.webp';
import { SERVICES, SERVICES_OU, WHATSAPP_NUMBER } from '@/src/config/site';
import { useOuvertureGroupage } from '@/src/hooks/useOuvertureGroupage';
import { useSettings } from '@/src/hooks/useSettings';
import { IMAGE_ACCUEIL, IMAGE_LOGO, useSiteImage } from '@/src/hooks/useSiteImage';
import { Link, useRouter } from '@/src/lib/router';
import { CadreTrace } from '@/src/components/brand/Encre';
import { Convertisseur } from './Convertisseur';
import { GroupingBadge } from './GroupingBadge';

/**
 * ─────────────────────────────────────────────────────────────
 *  L'ACCUEIL
 * ─────────────────────────────────────────────────────────────
 *  Ce que fait Afaura Luméa, dans l'ordre où Awa le fait : on valide
 *  des paniers SHEIN, ALIBABA et TEMU, et il y a À CÔTÉ un catalogue
 *  pour qui veut acheter directement.
 *
 *  L'accueil disait l'inverse : « Explorer le catalogue » en gros
 *  bouton rose, le service de validation relégué tout en bas de la
 *  page, après les avis. Le premier geste proposé n'était pas le
 *  métier.
 *
 *  LA PHOTO NE PORTE PLUS LE TEXTE. Elle était étendue derrière les
 *  mots et assombrie pour qu'ils restent lisibles : on y perdait la
 *  photo ET la fraîcheur du rose. Elle a maintenant son propre cadre,
 *  en pleine lumière, à côté du texte. Celle de l'administration passe
 *  devant celle livrée avec le site, et arrive après le premier
 *  affichage : la page ne l'attend jamais pour s'ouvrir.
 */
export function Hero() {
  const { navigate } = useRouter();
  const { bandeau } = useOuvertureGroupage();
  const { settings } = useSettings();
  const photo = useSiteImage(IMAGE_ACCUEIL) ?? heroImage;
  const logo = useSiteImage(IMAGE_LOGO) ?? symbole;

  /*
   * Le taux vient des réglages, jamais du code : annoncer un taux et
   * facturer avec un autre, c'est la seule faute qu'une cliente ne
   * pardonne pas. Sans taux enregistré, la ligne disparaît — mieux
   * vaut ne rien annoncer qu'annoncer faux.
   */
  const taux = settings?.pricing?.conversionRates?.USD ?? null;

  return (
    <section className="relative overflow-hidden pt-4 sm:pt-8">
      <div className="container-page">
        <div className="grid items-center gap-7 lg:grid-cols-12 lg:gap-12">
          {/* ── Le texte ── */}
          <div className="lg:col-span-6">
            <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.26em] text-stone">
              <img src={logo} alt="" aria-hidden="true" className="size-6 rounded-full" />
              Saint-Louis, Sénégal
            </p>

            <h1 className="mt-3.5 text-[30px] leading-[1.08] text-ink sm:text-[46px] lg:text-[52px]">
              Ton panier {SERVICES_OU},
              <br />
              <span className="font-plume text-[1.22em] font-semibold leading-[1] text-brand">
                payé en FCFA
              </span>
            </h1>

            <p className="mt-4 max-w-md text-[14.5px] leading-relaxed text-graphite sm:text-base">
              Tu envoies tes liens. On vérifie, on te donne le montant total en francs avant
              que tu paies quoi que ce soit, et ta commande part avec notre groupage. Pas de
              transitaire à chercher.
            </p>

            {taux !== null && (
              <p className="mt-3 text-[12.5px] text-stone">
                Taux appliqué aujourd'hui :{' '}
                <span className="font-medium tabular-nums text-brand">
                  {taux.toLocaleString('fr-FR')} FCFA
                </span>{' '}
                pour 1 $.
              </p>
            )}

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => navigate('/shein')}
                className="press inline-flex items-center justify-center gap-2 rounded-full bg-rosedark px-7 py-3.5 text-[14px] font-medium text-ivory transition-colors hover:bg-brand"
              >
                Faire valider mon panier
                <ArrowRight className="size-4" />
              </button>

              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noreferrer noopener"
                className="press inline-flex items-center justify-center gap-2 rounded-full border border-blush px-6 py-3.5 text-[14px] font-medium text-brand transition-colors hover:border-brand hover:bg-cream"
              >
                <MessageCircle className="size-4" />
                En parler sur WhatsApp
              </a>
            </div>

            {bandeau && (
              <div className="mt-6">
                <GroupingBadge />
              </div>
            )}

            {/*
             * Le catalogue est annoncé ici comme ce qu'il est : l'autre
             * porte, pas la principale. Un lien, pas un bouton — la
             * hiérarchie se lit à la forme avant de se lire aux mots.
             */}
            <p className="mt-7 text-[13.5px] text-graphite">
              Tu cherches plutôt un voile, une abaya, un parfum ?{' '}
              <Link
                to="/boutique"
                className="font-medium text-brand underline decoration-blush decoration-2 underline-offset-4 hover:decoration-brand"
              >
                Le catalogue est par ici
              </Link>
              .
            </p>
          </div>

          {/* ── LA RÉPONSE, PAS UNE PHOTO ──
              Une belle boutique met ici une image. Mais une cliente qui
              arrive avec un panier SHEIN ne cherche pas une image : elle
              cherche un chiffre. On lui donne le chiffre, et la photo
              passe juste en dessous — plus petite, mais toujours là. */}
          <div className="lg:col-span-6">
            <div className="mx-auto max-w-[460px] lg:max-w-none">
              <Convertisseur />
              {/* px-4 pour 9 px de débord : sans marge, le filet sort du
                  cadre de la section, qui le coupe net à droite. */}
              <div className="mt-7 hidden px-4 sm:block">
                <CadreTrace decalage={9}>
                  <img
                    src={photo}
                    alt=""
                    aria-hidden="true"
                    className="aspect-[16/7] w-full rounded-[3px] object-cover"
                  />
                </CadreTrace>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Les trois services, nommés. Une cliente doit voir le sien. */}
      <ul className="container-page mt-10 flex flex-wrap items-center gap-x-3 gap-y-2">
        {SERVICES.map((service) => (
          <li key={service}>
            <Link
              to="/shein"
              className="inline-flex rounded-full border border-blush px-4 py-1.5 text-[12px] font-medium uppercase tracking-[0.14em] text-brand transition-colors hover:border-brand hover:bg-cream"
            >
              {service}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
