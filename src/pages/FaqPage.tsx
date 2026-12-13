import {
  ArrowUpRight,
  Banknote,
  ChevronDown,
  Copy,
  Folder,
  HelpCircle,
  Instagram,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import symbole from '@/src/assets/brand/logo-afaura.webp';
import { HowItWorks } from '@/src/components/home/HowItWorks';
import { MoyenPaiementIcone } from '@/src/components/order/MoyenPaiementIcone';
import { FAQ_PAR_DEFAUT } from '@/src/config/faq';
import { BRAND, INSTAGRAM_HANDLE, SERVICES_ET } from '@/src/config/site';
import { useSettings, useWhatsapp } from '@/src/hooks/useSettings';
import { IMAGE_HISTOIRE, IMAGE_LOGO, useSiteImage } from '@/src/hooks/useSiteImage';
import { useToast } from '@/src/hooks/useToast';
import { cn } from '@/src/lib/cn';
import { prettyPhone } from '@/src/lib/format';
import { lienPaiement } from '@/src/lib/paiement';
import { Link } from '@/src/lib/router';
import { useSeo } from '@/src/lib/seo';

function normaliserRecherche(valeur: string): string {
  return valeur
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function FaqPage() {
  const [openId, setOpenId] = useState<string | null>(null);
  const [rubrique, setRubrique] = useState<string | null>(null);
  const [recherche, setRecherche] = useState('');

  const { settings } = useSettings();
  const whatsapp = useWhatsapp();
  const { notify } = useToast();

  const photoHistoire = useSiteImage(IMAGE_HISTOIRE);
  const logo = useSiteImage(IMAGE_LOGO) ?? symbole;

  const instagramHandle = INSTAGRAM_HANDLE.replace(/^@/, '').trim();
  const contactHref = whatsapp.url('Bonjour Espace AFAURA, j’ai une question concernant une commande ou un article.');
  const numeroAffiche = whatsapp.number ? prettyPhone(whatsapp.number) : '';

  const waveNumber = (settings?.waveNumber ?? '').trim();
  const orangeMoneyNumber = (settings?.orangeMoneyNumber ?? '').trim();
  const waveLink = lienPaiement(settings, 'wave');
  const orangeMoneyLink = lienPaiement(settings, 'orange_money');

  const copier = (valeur: string, libelle: string) => {
    void navigator.clipboard
      ?.writeText(valeur)
      .then(() => notify(`${libelle} copié`))
      .catch(() => notify('Copie impossible', 'error'));
  };

  /*
   * Les questions viennent de l'administration dès qu'elle en a enregistré ;
   * sinon ce sont celles livrées avec le site.
   */
  const questions = useMemo(() => {
    const enregistrees = settings?.faq ?? [];
    if (enregistrees.length === 0) return FAQ_PAR_DEFAUT;
    return enregistrees.filter((q) => q.active && q.question.trim() && q.answer.trim());
  }, [settings]);

  const AUTRES = 'Autres questions';
  const rubriques = useMemo(() => {
    const vues: string[] = [];
    for (const q of questions) {
      const r = (q.category ?? '').trim() || AUTRES;
      if (!vues.includes(r)) vues.push(r);
    }
    return vues;
  }, [questions]);

  const affichees = useMemo(() => {
    const terme = normaliserRecherche(recherche);
    return questions.filter((q) => {
      const categorie = (q.category ?? '').trim() || AUTRES;
      if (rubrique !== null && categorie !== rubrique) return false;
      if (!terme) return true;
      const cible = normaliserRecherche(`${q.question} ${q.answer} ${categorie}`);
      return cible.includes(terme);
    });
  }, [questions, rubrique, recherche]);

  const activeOpenId = useMemo(() => {
    if (openId === null) {
      return affichees.length > 0 && !recherche && rubrique === null ? affichees[0].id : null;
    }
    return affichees.some((q) => q.id === openId) ? openId : null;
  }, [openId, affichees, recherche, rubrique]);

  useSeo({
    title: 'À propos & FAQ',
    description:
      'Présentation d’Afaura Luméa à Saint-Louis, modes de paiement Wave & Orange Money, suivi de commande et questions fréquentes.',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: questions.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
      })),
    },
  });

  return (
    <div className="container-page py-8 sm:py-12">
      {/* ── 1. Présentation About AFAURA ── */}
      <section className="mx-auto max-w-5xl rounded-[28px] sm:rounded-[34px] border border-[#F4C7D3]/75 bg-white p-5 sm:p-8 lg:p-10 shadow-[0_24px_60px_-22px_rgba(88,17,39,0.14)]">
        <div className="grid gap-7 lg:grid-cols-12 lg:items-center lg:gap-10">
          {/* Visuel À propos (modifiable depuis /admin → Réglages) */}
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[22px] border border-[#F4C7D3]/70 bg-gradient-to-br from-[#FAF3F4] via-[#FCE8EE] to-[#F4C7D3]/45 shadow-[0_18px_40px_-14px_rgba(88,17,39,0.20)]">
              {photoHistoire ? (
                <img
                  src={photoHistoire}
                  alt="À propos d'Afaura Luméa"
                  className="size-full object-cover object-center"
                />
              ) : (
                <div className="flex size-full flex-col justify-between p-6 text-[#581127]">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#8A6470]">
                      Mode · Beauté · Vous
                    </p>
                    <p className="mt-2 font-serif text-[34px] font-bold leading-none tracking-tight text-[#581127]">
                      about <span className="italic font-normal text-[#7E1E3C]">afaura.</span>
                    </p>
                  </div>

                  <div className="space-y-3 rounded-2xl border border-[#F4C7D3]/80 bg-white/80 p-4 backdrop-blur-xs">
                    <p className="font-serif text-[20px] font-semibold text-[#581127]">{BRAND.name}</p>
                    <p className="text-[13px] leading-relaxed text-[#6E4956]">
                      Voiles de soie de Médine, abayas, soins &amp; commandes groupées {SERVICES_ET}. Une sélection
                      pensée pour vous accompagner avec douceur et transparence.
                    </p>
                  </div>

                  <div className="pb-12">
                    <p className="font-serif text-[20px] italic text-[#7E1E3C]">shop your desires !</p>
                    <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8A6470]">
                      Maison de création · {BRAND.city}
                    </p>
                  </div>
                </div>
              )}

              {/* Pastille boutique posée en bas à droite */}
              <div className="absolute bottom-3 right-3 flex items-center gap-2.5 rounded-2xl border border-[#F4C7D3]/80 bg-white/95 px-3.5 py-2 shadow-lg backdrop-blur-md">
                <img src={logo} alt="" className="size-8 rounded-full bg-[#FAF3F4] object-contain p-0.5" />
                <div className="text-left leading-tight">
                  <span className="block text-[12px] font-bold text-[#3D1220]">{BRAND.shortName}</span>
                  <span className="block text-[10.5px] text-[#8A6470]">Boutique &amp; Atelier</span>
                </div>
              </div>
            </div>
          </div>

          {/* Histoire & Coordonnées */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.18em] text-[#7E1E3C]">
              <Sparkles className="size-3.5 text-[#E296A9]" />
              <span>L’Histoire &amp; La Vision</span>
            </div>

            <h1 className="mt-2.5 font-serif text-[28px] font-medium leading-[1.15] tracking-tight text-[#2D0D18] sm:text-[38px]">
              Comment est née Afaura Luméa.
            </h1>

            <blockquote className="mt-4 space-y-2.5 rounded-2xl border border-[#F4C7D3]/70 bg-[#FAF3F4]/85 p-4 text-[14px] leading-relaxed text-[#581127] sm:text-[14.5px]">
              <p>
                «&nbsp;Tout a commencé par ma propre expérience de cliente. À mes débuts, je commandais en ligne
                comme tout le monde, en confiant mes achats à des intermédiaires. J’ai connu les attentes
                interminables, le manque de nouvelles, et la déception de commandes qui n’arrivaient jamais. Plutôt
                que de baisser les bras, j’ai transformé cette épreuve en force : j’ai appris toute la chaîne d’achat
                et d’importation par moi-même pour créer le service sérieux que j’aurais voulu trouver.&nbsp;»
              </p>
              <p>
                «&nbsp;Parce que je suis passée par là, je sais exactement ce que vous ressentez quand vous confiez vos
                pagnes, vos voiles, vos abayas ou vos paniers SHEIN, Alibaba, TEMU et 1688 depuis la France, les
                États-Unis ou la Chine. Aujourd’hui, que vous commandiez une pièce coup de cœur ou en masse en tant que
                grossiste,{' '}
                <strong className="font-semibold not-italic text-[#3D1220]">Afaura Luméa</strong> vous garantit un
                suivi transparent et une parole tenue jusqu’à la remise de votre colis. C’est tout le sens de notre
                signature : <strong className="font-semibold not-italic text-[#3D1220]">Beyond Shopping</strong>.&nbsp;»
              </p>
            </blockquote>

            {/* Localisation & WhatsApp */}
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-2xl border border-[#F4C7D3]/60 bg-[#FFFDFD] px-4 py-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#FAF3F4] text-[#7E1E3C]">
                  <MapPin className="size-4" />
                </span>
                <div className="min-w-0">
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8A6470]">
                    Localisation
                  </span>
                  <span className="block truncate text-[13.5px] font-semibold text-[#2D0D18]">{BRAND.city}</span>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-[#F4C7D3]/60 bg-[#FFFDFD] px-4 py-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Phone className="size-4" />
                </span>
                <div className="min-w-0">
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8A6470]">
                    Service Client WhatsApp
                  </span>
                  <span className="block truncate text-[13.5px] font-semibold text-[#2D0D18]">
                    {numeroAffiche || 'Disponible sur WhatsApp'}
                  </span>
                </div>
              </div>
            </div>

            {/* Suivi de commande client */}
            <Link
              to="/suivi"
              className="group mt-3.5 flex items-center justify-between gap-3 rounded-2xl border border-[#F4C7D3]/80 bg-[#FAF3F4]/70 px-4 py-3.5 transition-colors hover:border-[#7E1E3C]/50 hover:bg-[#FAF3F4]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#581127] text-white shadow-xs">
                  <Package className="size-5" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[13.5px] font-bold text-[#2D0D18]">Suivi de Commande Client</span>
                    <span className="rounded bg-[#581127] px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-white">
                      En direct
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12px] leading-snug text-[#6E4956]">
                    Vérifiez le statut de votre colis (En attente, Confirmée, Expédiée) avec votre numéro de téléphone.
                  </p>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-bold text-[#7E1E3C] transition-transform group-hover:translate-x-0.5">
                Vérifier
                <ArrowUpRight className="size-3.5" />
              </span>
            </Link>

            {/* Boutons d'action */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {contactHref && (
                <a
                  href={contactHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press inline-flex items-center gap-2 rounded-full bg-[#10B981] px-5 py-2.5 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-[#059669]"
                >
                  <MessageCircle className="size-4" />
                  <span>Écrire sur WhatsApp</span>
                </a>
              )}

              {instagramHandle && (
                <a
                  href={`https://instagram.com/${instagramHandle}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press inline-flex items-center gap-2 rounded-full border border-[#F4C7D3] bg-white px-5 py-2.5 text-[13px] font-semibold text-[#581127] transition-colors hover:border-[#7E1E3C] hover:bg-[#FAF3F4]"
                >
                  <Instagram className="size-4 text-[#7E1E3C]" />
                  <span>Instagram @{instagramHandle}</span>
                </a>
              )}

              <Link
                to="/a-propos"
                className="text-[12.5px] font-medium text-[#7E1E3C] underline underline-offset-4 hover:text-[#581127]"
              >
                Lire nos 5 engagements →
              </Link>
            </div>

            {/* Signature création du site (Missy Shine) */}
            <div className="mt-5 rounded-2xl border border-[#F4C7D3]/80 bg-[linear-gradient(135deg,#FFF8FA_0%,#FCE8EE_100%)] px-4 py-3.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7E1E3C]">
                Création du site · Missy Shine
              </p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[#541225]">
                Ce site a été conçu sur mesure par <strong className="font-semibold text-[#3D1220]">Missy Shine</strong>.
                Vous souhaitez un site web sur mesure pour votre boutique ou votre projet&nbsp;? Contactez-moi :
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {numeroAffiche && (
                  <a
                    href={whatsapp.url(
                      'Bonjour Missy Shine, j’ai vu votre site Afaura Luméa et j’aimerais créer un site similaire.',
                    ) || `tel:+${whatsapp.number}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press inline-flex items-center gap-1.5 rounded-full border border-[#F4C7D3] bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#3D1220] transition-colors hover:border-[#7E1E3C]"
                  >
                    <Phone className="size-3.5 text-[#7E1E3C]" />
                    <span>{numeroAffiche}</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => copier('Missy Shine', 'Compte Instagram « Missy Shine »')}
                  className="press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#F4C7D3] bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#581127] transition-colors hover:border-[#7E1E3C]"
                >
                  <Instagram className="size-3.5 text-[#7E1E3C]" />
                  <span>Instagram : Missy Shine</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. Modes de paiement acceptés (Wave & Orange Money) ── */}
      <section className="mx-auto mt-8 max-w-5xl rounded-[26px] border border-[#F4C7D3]/75 bg-white p-5 sm:p-7 shadow-[0_18px_44px_-24px_rgba(88,17,39,0.12)]">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7E1E3C]">
              Règlement simple &amp; sécurisé
            </p>
            <h2 className="mt-1 font-serif text-[24px] font-medium text-[#2D0D18] sm:text-[28px]">
              Modes de paiement acceptés
            </h2>
          </div>
          <p className="text-[13px] text-[#6E4956]">
            Aucun montant n’est demandé avant confirmation de votre commande sur WhatsApp.
          </p>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {/* Wave */}
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#F4C7D3]/70 bg-[#FAF3F4]/55 p-4">
            <div className="flex items-start gap-3.5">
              <MoyenPaiementIcone id="wave" className="size-11 rounded-xl" />
              <div className="min-w-0 flex-1">
                <h3 className="text-[15px] font-bold text-[#2D0D18]">Wave Sénégal</h3>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#6E4956]">
                  À chaque paiement Wave, faites une capture d’écran du reçu et envoyez-la nous sur WhatsApp.
                </p>
              </div>
            </div>

            {waveLink ? (
              <a
                href={waveLink}
                target="_blank"
                rel="noopener noreferrer"
                className="press inline-flex items-center justify-center gap-2 rounded-full bg-sky-600 px-4 py-2 text-[12.5px] font-semibold text-white transition-colors hover:bg-sky-700"
              >
                <span>Ouvrir le lien Wave</span>
                <ArrowUpRight className="size-3.5" />
              </a>
            ) : waveNumber ? (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#F4C7D3]/60 bg-white px-3.5 py-2">
                <span className="text-[13.5px] font-semibold tabular-nums text-[#2D0D18]">
                  {prettyPhone(waveNumber)}
                </span>
                <button
                  type="button"
                  onClick={() => copier(prettyPhone(waveNumber), 'Numéro Wave')}
                  className="press inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-[11.5px] font-medium text-[#581127] hover:bg-[#FAF3F4]"
                >
                  <Copy className="size-3" />
                  Copier
                </button>
              </div>
            ) : (
              <p className="text-[12px] text-[#8A6470]">
                Les coordonnées Wave vous sont envoyées sur WhatsApp dès la validation.
              </p>
            )}
          </div>

          {/* Orange Money */}
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#F4C7D3]/70 bg-[#FAF3F4]/55 p-4">
            <div className="flex items-start gap-3.5">
              <MoyenPaiementIcone id="orange_money" className="size-11 rounded-xl" />
              <div className="min-w-0 flex-1">
                <h3 className="text-[15px] font-bold text-[#2D0D18]">Orange Money</h3>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#6E4956]">
                  À chaque transfert Orange Money (ou #144#), faites une capture d’écran et envoyez-la sur WhatsApp.
                </p>
              </div>
            </div>

            {orangeMoneyLink ? (
              <a
                href={orangeMoneyLink}
                target="_blank"
                rel="noopener noreferrer"
                className="press inline-flex items-center justify-center gap-2 rounded-full bg-orange-600 px-4 py-2 text-[12.5px] font-semibold text-white transition-colors hover:bg-orange-700"
              >
                <span>Ouvrir le lien Orange Money</span>
                <ArrowUpRight className="size-3.5" />
              </a>
            ) : orangeMoneyNumber ? (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#F4C7D3]/60 bg-white px-3.5 py-2">
                <span className="text-[13.5px] font-semibold tabular-nums text-[#2D0D18]">
                  {prettyPhone(orangeMoneyNumber)}
                </span>
                <div className="flex items-center gap-1.5">
                  <a
                    href="tel:%23144%23"
                    className="press rounded-full bg-orange-500/10 px-2.5 py-1 text-[11.5px] font-semibold text-orange-700 hover:bg-orange-500/20"
                  >
                    #144#
                  </a>
                  <button
                    type="button"
                    onClick={() => copier(prettyPhone(orangeMoneyNumber), 'Numéro Orange Money')}
                    className="press inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-[11.5px] font-medium text-[#581127] hover:bg-[#FAF3F4]"
                  >
                    <Copy className="size-3" />
                    Copier
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-[12px] text-[#8A6470]">
                Les coordonnées Orange Money vous sont envoyées sur WhatsApp dès la validation.
              </p>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#E296A9]/60 bg-[#FCE8EE]/65 px-4 py-3 text-[13px] text-[#3D1220]">
          <MessageCircle className="mt-0.5 size-4 shrink-0 text-[#581127]" />
          <p className="leading-relaxed">
            <strong className="font-semibold text-[#581127]">Règle importante :</strong> à chaque fois que vous
            envoyez de l’argent par Wave ou Orange Money, prenez une{' '}
            <strong className="font-semibold text-[#581127]">capture d’écran du reçu</strong> et envoyez-la directement
            sur notre WhatsApp pour confirmer votre paiement.
          </p>
        </div>

        <p className="mt-3.5 flex items-center gap-2 text-[12.5px] text-[#6E4956]">
          <Banknote className="size-4 shrink-0 text-[#7E1E3C]" />
          <span>
            Le paiement en espèces à la livraison est également disponible à Saint-Louis et dans ses environs.
          </span>
        </p>
      </section>

      {/* ── 3. Foire Aux Questions ── */}
      <section className="mx-auto mt-14 max-w-4xl">
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.18em] text-[#7E1E3C]">
            <HelpCircle className="size-4 text-[#7E1E3C]" />
            <span>Foire Aux Questions</span>
          </div>

          <h2 className="mt-2 font-serif text-[32px] font-medium leading-tight text-[#2D0D18] sm:text-[42px]">
            Questions Fréquentes &amp; Réponses
          </h2>

          <p className="mx-auto mt-3 max-w-2xl text-[14px] leading-relaxed text-[#6E4956] sm:text-[15px]">
            Découvrez tout ce qu’il faut savoir sur nos commandes {SERVICES_ET}, nos expéditions par groupage, la
            disponibilité des articles et nos modes de paiement.
          </p>
        </div>

        {/* Barre de recherche */}
        <div className="relative mt-7">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#8A6470]" />
          <input
            type="search"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Rechercher une question (délais, alibaba, voile, transitaire, wave)..."
            aria-label="Rechercher une question"
            className="w-full rounded-full border border-[#F4C7D3] bg-white py-3.5 pl-11 pr-11 text-[13.5px] text-[#2D0D18] placeholder:text-[#9D7B87] shadow-xs transition-colors focus:border-[#7E1E3C] focus:outline-none"
          />
          {recherche && (
            <button
              type="button"
              onClick={() => setRecherche('')}
              aria-label="Effacer la recherche"
              className="absolute right-3 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-[#8A6470] hover:bg-[#FAF3F4] hover:text-[#581127]"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        {/* Filtres par rubrique */}
        {rubriques.length > 1 && (
          <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0">
            {[null, ...rubriques].map((r) => (
              <button
                key={r ?? 'toutes'}
                type="button"
                onClick={() => {
                  setRubrique(r);
                  setOpenId(null);
                }}
                aria-pressed={rubrique === r}
                className={cn(
                  'press shrink-0 cursor-pointer rounded-full border px-4 py-2 text-[12.5px] font-semibold transition-all',
                  rubrique === r
                    ? 'border-[#581127] bg-[#581127] text-white shadow-xs'
                    : 'border-[#F4C7D3]/80 bg-white text-[#581127] hover:border-[#7E1E3C] hover:bg-[#FAF3F4]',
                )}
              >
                {r ?? 'Toutes'}
              </button>
            ))}
          </div>
        )}

        {/* Liste numérotée des questions */}
        {affichees.length > 0 ? (
          <ul className="mt-7 space-y-3">
            {affichees.map((item, index) => {
              const isOpen = activeOpenId === item.id;
              const categorie = (item.category ?? '').trim() || AUTRES;
              return (
                <li
                  key={item.id}
                  className={cn(
                    'rounded-2xl border bg-white transition-all',
                    isOpen
                      ? 'border-[#7E1E3C]/65 shadow-[0_14px_34px_-18px_rgba(88,17,39,0.22)]'
                      : 'border-[#F4C7D3]/70 hover:border-[#E296A9]',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? '__none__' : item.id)}
                    aria-expanded={isOpen}
                    className="flex w-full cursor-pointer items-center justify-between gap-3.5 px-4 py-4 text-left sm:px-6 sm:py-5"
                  >
                    <div className="flex min-w-0 items-start gap-3.5">
                      <span
                        className={cn(
                          'mt-0.5 grid size-7 shrink-0 place-items-center rounded-full text-[12px] font-bold transition-colors',
                          isOpen ? 'bg-[#581127] text-white' : 'bg-[#FAF3F4] text-[#7E1E3C]',
                        )}
                      >
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <span className="block text-[15px] font-semibold leading-snug text-[#2D0D18] sm:text-[16px]">
                          {item.question}
                        </span>
                        <span className="mt-1 inline-flex items-center gap-1.5 text-[11.5px] text-[#8A6470]">
                          <Folder className="size-3 text-[#C27289]" />
                          <span>{categorie}</span>
                        </span>
                      </div>
                    </div>

                    <span
                      className={cn(
                        'grid size-8 shrink-0 place-items-center rounded-full transition-all duration-300',
                        isOpen ? 'bg-[#581127] text-white' : 'bg-[#FAF3F4] text-[#7E1E3C]',
                      )}
                    >
                      <ChevronDown className={cn('size-4 transition-transform duration-300', isOpen && 'rotate-180')} />
                    </span>
                  </button>

                  {isOpen && (
                    <div className="animate-fade border-t border-[#F4C7D3]/50 px-5 pb-5 pt-4 sm:px-6">
                      <p className="whitespace-pre-line text-[14px] leading-relaxed text-[#4A2030]">
                        {item.answer}
                      </p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="mt-7 rounded-2xl border border-[#F4C7D3]/70 bg-white p-8 text-center">
            <p className="text-[15px] font-semibold text-[#2D0D18]">
              Aucune question ne correspond à «&nbsp;{recherche}&nbsp;».
            </p>
            <p className="mt-1.5 text-[13px] text-[#6E4956]">
              Essayez un autre mot-clé ou posez-nous directement votre question sur WhatsApp.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setRecherche('');
                  setRubrique(null);
                }}
                className="press rounded-full border border-[#F4C7D3] bg-[#FAF3F4] px-4 py-2 text-[12.5px] font-semibold text-[#581127] hover:bg-[#FCE8EE]"
              >
                Afficher toutes les questions
              </button>
              {contactHref && (
                <a
                  href={contactHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press inline-flex items-center gap-1.5 rounded-full bg-[#10B981] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#059669]"
                >
                  <MessageCircle className="size-3.5" />
                  <span>Demander sur WhatsApp</span>
                </a>
              )}
            </div>
          </div>
        )}
      </section>

      {/* ── 4. Comment ça marche (déplacé ici depuis l'accueil) ── */}
      <HowItWorks repliable />

      {/* ── 5. Encart de contact direct en bas de page ── */}
      <section className="mx-auto mt-10 max-w-4xl rounded-2xl border border-[#F4C7D3]/75 bg-white p-5 sm:p-6 shadow-[0_14px_34px_-22px_rgba(88,17,39,0.16)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5 sm:items-center">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#581127] text-white">
              <ShieldCheck className="size-5" />
            </span>
            <div>
              <h2 className="font-serif text-[19px] font-medium text-[#2D0D18] sm:text-[21px]">
                Une autre question sur une commande ou un lot&nbsp;?
              </h2>
              <p className="mt-0.5 text-[13px] text-[#6E4956]">
                Notre équipe à Saint-Louis vous répond directement sur WhatsApp.
              </p>
            </div>
          </div>

          {contactHref && (
            <a
              href={contactHref}
              target="_blank"
              rel="noopener noreferrer"
              className="press inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#10B981] px-5 py-3 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-[#059669]"
            >
              <MessageCircle className="size-4" />
              <span>
                {numeroAffiche ? `Poser ma question (${numeroAffiche})` : 'Poser ma question sur WhatsApp'}
              </span>
            </a>
          )}
        </div>
      </section>
    </div>
  );
}
