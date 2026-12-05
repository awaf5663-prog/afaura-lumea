import { ArrowRight, Sparkles, ShieldCheck, Truck, Package, MessageCircle, ExternalLink } from 'lucide-react';
import symbole from '@/src/assets/brand/logo-afaura.webp';
import heroImage from '@/src/assets/products/dentelle-noir-blanc.webp';
import secondHeroImage from '@/src/assets/products/abaya-leopard-fauve.webp';
import { SERVICES_ET, WHATSAPP_NUMBER } from '@/src/config/site';
import { useOuvertureGroupage } from '@/src/hooks/useOuvertureGroupage';
import { useProducts } from '@/src/hooks/useProducts';
import { useSettings } from '@/src/hooks/useSettings';
import { IMAGE_ACCUEIL, IMAGE_LOGO, useSiteImage } from '@/src/hooks/useSiteImage';
import { Link, useRouter } from '@/src/lib/router';
import { GroupingBadge } from './GroupingBadge';

/**
 * ─────────────────────────────────────────────────────────────
 *  LE CADRE D'ACCUEIL
 * ─────────────────────────────────────────────────────────────
 *  Il faisait 959 pixels de haut sur un téléphone de 664 : une écran et
 *  demi à traverser avant de voir le premier article. Un catalogue dont
 *  on ne voit aucun article en arrivant se referme.
 *
 *  Il tient maintenant sous la hauteur d'écran, et les premières pièces
 *  dépassent en bas — ce qui donne envie de faire défiler, au lieu d'y
 *  obliger. Rien n'est supprimé : ce qui comptait reste, plus serré, et
 *  les précisions passent en seconde ligne sur petit écran.
 *
 *  La photo d'arrière-plan vient de l'administration. Tant qu'il n'y en a
 *  pas, le dégradé seul — exactement ce qui s'affichait avant. Elle
 *  arrive après le premier affichage et se fond par-dessus : la page
 *  n'attend jamais une image pour s'ouvrir.
 */
export function Hero() {
  const { navigate } = useRouter();
  const { bandeau } = useOuvertureGroupage();
  const { products } = useProducts();
  const { settings } = useSettings();
  const fond = useSiteImage(IMAGE_ACCUEIL);
  const logo = useSiteImage(IMAGE_LOGO) ?? symbole;

  const productA = products[0] || null;
  const productB = products.find((p) => p.isPopular || p.id !== productA?.id) || products[1] || null;

  /*
   * Le taux affiché vient des réglages, jamais du code.
   *
   * Il était écrit « 650 FCFA » en dur ici alors que la boutique en
   * applique 600 : une cliente lisait un taux que sa commande ne
   * respectait pas.
   *
   * Il se lit dans `pricing.conversionRates`, là où la Tarification
   * l'enregistre et où le calcul des devis le prend — et non dans
   * `sheinUsdRate`, un ancien champ que rien ne remplit. Annoncer le
   * taux d'un endroit et facturer avec celui d'un autre, c'est le même
   * défaut sous une autre forme. Sans taux enregistré, la phrase
   * disparaît : mieux vaut ne rien annoncer qu'annoncer faux.
   */
  const taux = settings?.pricing?.conversionRates?.USD ?? null;

  return (
    <section className="container-page pt-3 sm:pt-6 pb-4">
      <div
        className={[
          'relative isolate overflow-hidden rounded-[26px] sm:rounded-[36px] text-white',
          'p-4 sm:p-8 lg:p-10',
          'border border-[#E296A9]/40',
          // Le relief : une ombre portée large, une ombre rapprochée, et
          // un filet clair en haut — la lumière tombe d'en haut, le cadre
          // se décolle de la page au lieu d'y être collé.
          'shadow-[0_30px_60px_-18px_rgba(88,17,39,0.45),0_10px_24px_-10px_rgba(61,18,32,0.35),inset_0_1px_0_rgba(255,255,255,0.18)]',
          'bg-gradient-to-br from-[#581127] via-[#7E1E3C] to-[#3D1220]',
        ].join(' ')}
      >
        {/* Photo d'arrière-plan, quand la boutique en a déposé une. */}
        {fond && (
          <>
            {/*
              La photo, légèrement floutée et assombrie.
              Trois raisons, pas une :
                • le texte reste lisible sur n'importe quelle photo, y
                  compris très claire, y compris en plein soleil ;
                • un motif net derrière un titre fatigue l'œil, qui
                  essaie de lire les deux ;
                • et surtout, les pétales qui tombent ne se voient pas
                  sur un fond aussi contrasté qu'eux. Assombrir le fond,
                  c'est ce qui les fait apparaître.
            */}
            <img
              src={fond}
              alt=""
              aria-hidden
              className="animate-fade absolute inset-0 -z-10 size-full scale-105 object-cover blur-[3px] brightness-[0.55]"
            />
            {/*
              La teinte de la maison, posée plus légèrement qu'avant du
              côté de la photo : elle était à 0,82 / 0,70 / 0,86 partout,
              ce qui noyait la photo sans garantir le texte pour autant.
            */}
            <div
              aria-hidden
              className="absolute inset-0 -z-10 bg-[linear-gradient(135deg,rgba(88,17,39,0.74),rgba(126,30,60,0.48)_55%,rgba(61,18,32,0.80))]"
            />
            {/*
              LE VOILE DU TEXTE — là où il y a de l'écriture, et seulement là.

              Un voile uniforme a un défaut : pour garantir le titre sur
              une photo claire, il faut l'épaissir partout, et la photo
              disparaît. Celui-ci est sombre à l'endroit exact où se tient
              le texte — en haut sur téléphone, à gauche dès l'ordinateur,
              là où la colonne de texte se range — et transparent du côté
              des deux pièces en vitrine. Le titre gagne en lisibilité, la
              photo se voit mieux : les deux à la fois, pas l'un contre
              l'autre.
            */}
            <div
              aria-hidden
              className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgba(28,8,15,0.58),rgba(28,8,15,0.34)_52%,rgba(28,8,15,0)_82%)] lg:bg-[linear-gradient(to_right,rgba(28,8,15,0.58),rgba(28,8,15,0.30)_55%,rgba(28,8,15,0)_78%)]"
            />
          </>
        )}

        {/* Halos d'ambiance */}
        <div aria-hidden className="pointer-events-none absolute -top-16 -right-16 size-72 rounded-full bg-white/10 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-20 -left-16 size-80 rounded-full bg-[#E296A9]/20 blur-3xl" />

        {/* ── Bandeau du haut ── */}
        <div className="relative z-10 mb-4 flex flex-wrap items-center justify-between gap-2 sm:mb-6 sm:gap-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/35 px-3 py-1.5 text-[11px] font-semibold text-[#FCE8EE] backdrop-blur-md sm:gap-2 sm:px-3.5 sm:text-xs">
            <Sparkles className="size-3.5 shrink-0 text-[#F4C7D3]" />
            <span>
              Catalogue Officiel
              {/* La liste des villes tient sur une ligne à partir de la
                  tablette ; sur téléphone elle en prenait deux à elle seule. */}
              <span className="hidden sm:inline"> · Saint-Louis, Dakar, Thiès &amp; Louga</span>
            </span>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-white/20 bg-black/35 py-1 pl-1.5 pr-3 shadow-md backdrop-blur-md">
            <img src={logo} alt="" className="size-6 rounded-full bg-white/10 object-contain p-0.5 sm:size-8" />
            <span className="font-serif text-[11px] font-bold uppercase tracking-[0.2em] text-[#FCE8EE] sm:text-xs">
              AFAURA
            </span>
          </div>
        </div>

        {/* ── Corps ── */}
        <div className="relative z-10 mb-4 grid grid-cols-1 items-center gap-5 sm:mb-6 sm:gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="mb-2.5 font-serif text-[27px] font-medium leading-[1.14] tracking-tight text-white drop-shadow-md sm:mb-3 sm:text-5xl">
              Bienvenue sur <br className="hidden sm:inline" />
              <span className="font-semibold text-[#FCE8EE]">l'Espace AFAURA</span>
            </h1>

            <p className="mb-5 max-w-lg text-[13.5px] font-light leading-relaxed text-[#FCE8EE] drop-shadow-sm sm:mb-7 sm:text-base">
              Maison de confection &amp; sélection modeste.
              {/* Le détail des rayons passe en seconde ligne sur téléphone :
                  la phrase reste vraie, elle tient en trois lignes au lieu de cinq. */}
              <span className="hidden sm:inline">
                {' '}
                Voiles de soie de Médine, abayas raffinées, parfums et soins du corps.
              </span>{' '}
              Commandez en FCFA ou confiez-nous vos commandes {SERVICES_ET}.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
              <button
                type="button"
                onClick={() => navigate('/boutique')}
                className="button-3d-rose-poudre flex cursor-pointer items-center gap-2 rounded-full px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-[#581127] shadow-xl sm:px-7 sm:py-3.5 sm:text-xs"
              >
                <span>Explorer le catalogue</span>
                <ArrowRight className="size-4 text-[#581127]" strokeWidth={2.5} />
              </button>

              <button
                type="button"
                onClick={() => navigate('/shein')}
                className="flex cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-3 text-[11px] font-semibold text-[#FCE8EE] backdrop-blur-md transition-all hover:bg-white/20 sm:px-5 sm:py-3.5 sm:text-xs"
              >
                <Package className="size-4 text-[#F4C7D3]" />
                <span>{SERVICES_ET}</span>
              </button>
            </div>

            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}?text=Bonjour%20Espace%20AFAURA%2C%20je%20souhaite%20des%20informations%20sur%20vos%20pi%C3%A8ces%20!`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-[11.5px] font-medium tracking-wide text-[#F4C7D3] underline underline-offset-4 drop-shadow-xs hover:text-white sm:text-xs"
            >
              <MessageCircle className="size-3.5" />
              <span>WhatsApp direct (+221 78 107 16 04)</span>
            </a>
          </div>

          {/* ── Les deux pièces en vitrine ── */}
          <div className="flex items-center justify-center gap-3 lg:col-span-5 sm:justify-end sm:gap-4">
            <VitrineCarte
              image={productA?.images[0] || heroImage}
              nom={productA?.name || 'Hijabs Dentelle'}
              rubrique="Pièce Iconique"
              prix={productA ? `${productA.price.toLocaleString('fr-FR')} FCFA` : 'Prix direct'}
              onClick={() => (productA ? navigate(`/produit/${productA.slug}`) : navigate('/boutique'))}
            />
            <VitrineCarte
              image={productB?.images[0] || secondHeroImage}
              nom={productB?.name || 'Abaya Soie & Mousseline'}
              rubrique="Haute Ligne"
              prix={productB ? `${productB.price.toLocaleString('fr-FR')} FCFA` : 'Sur mesure'}
              decalee
              onClick={() => (productB ? navigate(`/produit/${productB.slug}`) : navigate('/boutique'))}
            />
          </div>
        </div>

        {/* Le rappel de groupage ne s'affiche ici qu'à partir de la
            tablette : sur téléphone il coûtait cent pixels dans le cadre
            alors que la page le développe en entier quelques écrans plus
            bas. Rien n'est perdu, c'est le même groupage. */}
        {!bandeau && (
          <div className="relative z-10 mb-3 hidden max-w-sm sm:mb-4 sm:block">
            <GroupingBadge />
          </div>
        )}

        {/* ── Bandeau du bas ── */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-2xl border-t border-white/15 bg-black/25 px-3.5 py-2 text-xs backdrop-blur-md sm:gap-3 sm:px-4 sm:py-2.5">
          <div className="flex flex-wrap items-center gap-2 text-white/95">
            <span className="size-2 animate-pulse rounded-full bg-emerald-400" />
            <span className="text-[11.5px] font-semibold text-[#FCE8EE] sm:text-xs">
              Validation {SERVICES_ET} au Sénégal
            </span>
            <span className="hidden text-white/60 sm:inline">·</span>
            <span className="hidden text-[11px] text-[#F4C7D3] sm:inline">
              {taux ? `1 USD = ${taux.toLocaleString('fr-FR')} FCFA · ` : ''}
              Zéro transitaire à chercher · Suivi en direct
            </span>
          </div>

          <button
            type="button"
            onClick={() => navigate('/shein')}
            className="ml-auto inline-flex shrink-0 cursor-pointer items-center gap-1 text-[11.5px] font-bold text-[#F4C7D3] underline underline-offset-4 hover:text-white sm:text-xs"
          >
            <span>Accéder aux services</span>
            <ExternalLink className="size-3" />
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-2 text-[13px] text-stone">
        <div className="inline-flex items-center gap-2">
          <ShieldCheck className="size-4 text-brand" strokeWidth={1.8} />
          <span>Prix confirmés en FCFA avant tout paiement</span>
        </div>
        <div className="inline-flex items-center gap-2">
          <Truck className="size-4 text-brand" strokeWidth={1.8} />
          <span>Livraison Saint-Louis, Dakar, Thiès, Louga</span>
        </div>
        <Link to="/comment-ca-marche" className="link-underline font-medium text-brand hover:text-mauve">
          Première commande ? Voir comment ça marche en 4 étapes →
        </Link>
      </div>
    </section>
  );
}

/**
 * Une pièce en vitrine.
 *
 * Les deux cartes étaient écrites deux fois, à vingt lignes d'écart : une
 * correction sur l'une s'oubliait sur l'autre. Le léger basculement n'est
 * pas une coquetterie — il donne au couple une profondeur que deux
 * rectangles alignés n'ont pas, et il s'efface au survol.
 */
function VitrineCarte({
  image,
  nom,
  rubrique,
  prix,
  decalee = false,
  onClick,
}: {
  image: string;
  nom: string;
  rubrique: string;
  prix: string;
  decalee?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={nom}
      className={[
        'group relative aspect-[3/4] w-[7rem] shrink-0 select-none overflow-hidden text-left',
        'rounded-[20px] border-2 border-white/60 bg-white sm:w-44 sm:rounded-[26px]',
        'shadow-[0_18px_34px_-12px_rgba(0,0,0,0.55)]',
        'transition-transform duration-300 hover:-translate-y-1.5 hover:rotate-0',
        decalee ? 'mt-4 rotate-[2deg] sm:mt-8' : 'rotate-[-2deg]',
        'motion-reduce:transform-none motion-reduce:transition-none',
      ].join(' ')}
    >
      <img
        src={image}
        alt=""
        className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
      <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/85 via-black/25 to-transparent p-2.5 sm:p-3">
        <span className="text-[8px] font-bold uppercase tracking-wider text-[#F4C7D3] sm:text-[9px]">
          {rubrique}
        </span>
        <span className="line-clamp-1 text-[10px] font-semibold leading-tight text-white sm:text-[11px]">
          {nom}
        </span>
        <span className="mt-0.5 text-[10px] font-bold text-[#F4C7D3] sm:text-[11px]">{prix}</span>
      </div>
    </button>
  );
}
