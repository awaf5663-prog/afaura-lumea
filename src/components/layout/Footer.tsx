import { ChevronDown, Instagram, Mail, MapPin, Phone } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { IMAGE_LOGO, useSiteImage } from '@/src/hooks/useSiteImage';
import logoLivre from '@/src/assets/brand/logo-afaura.webp';
import atelierNoel3D from '@/src/assets/images/afaura_atelier_noel_1797194425554.jpg';
import { PinterestIcon } from '@/src/components/ui/PinterestIcon';
import {
  BRAND,
  CONTACT_EMAIL,
  INSTAGRAM_HANDLE,
  PINTEREST_URL,
  SERVICES_ET,
} from '@/src/config/site';
import { useSettings, useWhatsapp } from '@/src/hooks/useSettings';
import { useToast } from '@/src/hooks/useToast';
import { prettyPhone } from '@/src/lib/format';
import { Link } from '@/src/lib/router';

const COLUMNS = [
  {
    title: 'Boutique',
    links: [
      { to: '/boutique', label: 'Toutes les pièces' },
      { to: '/boutique?famille=voiles', label: 'Voiles' },
      { to: '/boutique?famille=abayas', label: 'Abayas & robes' },
      { to: '/boutique?famille=soins', label: 'Soins' },
      { to: '/boutique?famille=parfums', label: 'Parfums' },
      { to: '/boutique?famille=maquillage', label: 'Maquillage' },
      { to: '/boutique?famille=sacs', label: 'Sacs' },
      { to: '/boutique?famille=chaussures', label: 'Chaussures' },
      { to: '/boutique?famille=nuit', label: 'Nuit & sous-vêtements' },
    ],
  },
  {
    title: 'Services',
    links: [
      { to: '/shein', label: `Groupages ${SERVICES_ET}` },
      { to: '/comment-ca-marche', label: 'Comment ça marche' },
      { to: '/guide-des-tailles', label: 'Guide des tailles' },
      { to: '/suivi', label: 'Suivre ma commande' },
      { to: '/faq', label: 'Questions fréquentes' },
      { to: '/a-propos', label: 'À propos' },
    ],
  },
];

function FooterSectionPliee({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-2xl border border-[#F4C7D3]/75 bg-[#FAF3F4]/65 transition-colors hover:border-[#E296A9]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="press flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-3 text-left"
      >
        <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#581127]">
          {title}
        </span>
        <ChevronDown
          className={`size-4 text-[#7E1E3C] transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>
      {open && (
        <div className="border-t border-[#F4C7D3]/50 bg-white/75 px-4 py-3 rounded-b-2xl">
          {children}
        </div>
      )}
    </div>
  );
}

export function Footer() {
  const logo = useSiteImage(IMAGE_LOGO) ?? logoLivre;
  const { settings } = useSettings();
  const whatsapp = useWhatsapp();
  const { notify } = useToast();
  const contactHref = whatsapp.url('Bonjour, j’ai une question.');
  const groupLink = settings?.whatsappGroupLink?.trim() || '';
  const showGroupLink = Boolean(groupLink) && settings?.whatsappGroupActive !== false;
  const phoneDisplay = whatsapp.number ? prettyPhone(whatsapp.number) : '';
  const creatorHref =
    whatsapp.url(
      'Bonjour Missy Shine, j’ai vu votre site Afaura Luméa et je souhaite faire créer un site pour mon activité.',
    ) || (whatsapp.number ? `tel:+${whatsapp.number}` : '');

  return (
    <footer className="mt-4 w-full overflow-x-clip border-t border-[#F4C7D3]/65 bg-white sm:mt-6">
      {/* Bloc principal propre sur fond blanc — zéro cassure entre la page et le pied de page */}
      <div className="container-page py-6 sm:py-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <img
              src={logo}
              alt={BRAND.name}
              width={720}
              height={720}
              className="h-12 w-auto object-contain sm:h-14"
            />
            <div>
              <p className="font-serif text-lg font-bold tracking-[0.14em] text-[#581127]">
                AFAURA
              </p>
              <p className="flex items-center gap-1.5 text-xs text-[#8A6470]">
                <MapPin className="size-3.5 shrink-0 text-[#7E1E3C]" />
                <span>{BRAND.city}</span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#581127]">Beyond Shopping</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {INSTAGRAM_HANDLE && (
              <a
                href={`https://www.instagram.com/${INSTAGRAM_HANDLE}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Instagram @${INSTAGRAM_HANDLE}`}
                className="press inline-flex h-9 items-center gap-1.5 rounded-full border border-[#F4C7D3]/80 bg-[#FAF3F4] px-3.5 text-xs font-medium text-[#3D1220] transition-colors hover:border-[#E296A9] hover:bg-[#FCE8EE]"
              >
                <Instagram className="size-4 text-[#7E1E3C]" strokeWidth={1.8} />
                <span>@{INSTAGRAM_HANDLE}</span>
              </a>
            )}
            {PINTEREST_URL && (
              <a
                href={PINTEREST_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Pinterest"
                className="press grid size-9 place-items-center rounded-full border border-[#F4C7D3]/80 bg-[#FAF3F4] text-[#3D1220] transition-colors hover:border-[#E296A9] hover:bg-[#FCE8EE]"
              >
                <PinterestIcon className="size-4 text-[#7E1E3C]" />
              </a>
            )}
          </div>
        </div>

        {/* Boutique, Services, Contact en format plié */}
        <div className="mt-6 grid gap-2.5 sm:grid-cols-3 sm:items-start">
          {COLUMNS.map((column, idx) => (
            <FooterSectionPliee key={column.title} title={column.title}>
              <nav aria-label={column.title}>
                <ul
                  className={
                    idx === 0
                      ? 'grid grid-cols-2 gap-x-4 gap-y-1.5'
                      : 'space-y-1.5'
                  }
                >
                  {column.links.map((link) => (
                    <li key={link.to}>
                      <Link to={link.to} className="link-underline text-[13px] text-[#3D1220]">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </FooterSectionPliee>
          ))}

          <FooterSectionPliee title="Contact">
            <ul className="space-y-1.5 text-[13px] text-[#3D1220]">
              {contactHref && (
                <li>
                  <a
                    href={contactHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-underline"
                  >
                    {whatsapp.prefill ? `WhatsApp ${prettyPhone(whatsapp.number)}` : 'Nous écrire sur WhatsApp'}
                  </a>
                </li>
              )}
              {showGroupLink && (
                <li>
                  <a
                    href={groupLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-underline font-medium text-emerald-800"
                  >
                    Communauté Privée VIP →
                  </a>
                </li>
              )}
              {CONTACT_EMAIL && (
                <li>
                  <a href={`mailto:${CONTACT_EMAIL}`} className="link-underline inline-flex items-center gap-1.5">
                    <Mail className="size-3.5 shrink-0" /> {CONTACT_EMAIL}
                  </a>
                </li>
              )}
            </ul>
          </FooterSectionPliee>
        </div>
      </div>

      {/* Bande signature bordeaux — unité visuelle nette + petit décor festif en pied */}
      <div className="bg-[#581127] text-white pb-[calc(4.35rem+env(safe-area-inset-bottom))] lg:pb-0">
        <div className="container-page flex flex-col items-center gap-2 pt-5 pb-3 text-center sm:py-6">
          <div className="inline-flex items-center gap-2.5">
            <BrancheFleurie className="h-5 w-8 text-[#F4C7D3]" />
            <span className="font-display text-[21px] italic tracking-[0.04em] text-white sm:text-[23px]">
              Afaura
            </span>
            <BrancheFleurie className="h-5 w-8 -scale-x-100 text-[#F4C7D3]" />
          </div>

          <p className="font-serif text-[12px] font-semibold uppercase tracking-[0.22em] text-[#FCE8EE] sm:text-[13px]">
            Beyond Shopping
          </p>

          <div className="mt-1.5 flex flex-col items-center gap-1 border-t border-white/15 pt-3 text-[11.5px] text-[#F4C7D3]/85">
            <p className="text-center font-medium text-white/90">
              © {new Date().getFullYear()} {BRAND.name}. Tous droits réservés.
            </p>
            <p className="max-w-lg text-center">
              {BRAND.name} est un service indépendant de commande groupée ({SERVICES_ET}) et n’est
              affilié à aucune de ces marques.
            </p>
          </div>

          {/* Signature de création du site (Missy Shine) */}
          <div className="mt-2.5 w-full max-w-lg rounded-2xl border border-[#F4C7D3]/25 bg-white/8 px-4 py-3 text-center backdrop-blur-xs">
            <p className="text-[12px] font-semibold text-white">
              Site conçu et développé sur mesure par{' '}
              <span className="text-[#F4C7D3]">Missy Shine</span>
            </p>
            <p className="mt-0.5 text-[11px] text-[#FCE8EE]/80">
              Vous souhaitez un site web professionnel et élégant pour votre boutique ou projet&nbsp;?
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              {creatorHref && phoneDisplay && (
                <a
                  href={creatorHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/12 px-3 py-1 text-[11.5px] font-semibold text-white transition-colors hover:bg-white/22"
                >
                  <Phone className="size-3 text-[#F4C7D3]" />
                  <span>{phoneDisplay}</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard
                    ?.writeText('Missy Shine')
                    .then(() => notify('Compte Instagram « Missy Shine » copié !'))
                    .catch(() => notify('Instagram : Missy Shine'));
                }}
                className="press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-white/12 px-3 py-1 text-[11.5px] font-semibold text-white transition-colors hover:bg-white/22"
              >
                <Instagram className="size-3 text-[#F4C7D3]" />
                <span>Instagram : Missy Shine</span>
              </button>
            </div>
          </div>

          {/* Scène festive réaliste 3D : rassemblement des boîtes AFAURA à côté du sapin */}
          <div className="mt-3 flex w-full max-w-xs flex-col items-center sm:max-w-sm">
            <div className="relative w-full overflow-hidden rounded-2xl border border-[#F4C7D3]/25 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.45)]">
              <img
                src={atelierNoel3D}
                alt="Conseillère AFAURA en 3D préparant les colis devant le sapin de Noël"
                referrerPolicy="no-referrer"
                loading="lazy"
                className="aspect-[4/3] w-full object-cover object-center"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 shadow-[inset_0_0_24px_rgba(88,17,39,0.55)]"
              />
            </div>

            {/* Ligne en zigzag douce sous l'atelier */}
            <svg viewBox="0 0 300 14" className="mt-2 h-3 w-52 text-[#F4C7D3] sm:w-64" fill="none" aria-hidden="true">
              <path
                d="M6 9 L24 4 L42 9 L60 4 L78 9 L96 4 L114 9 L132 4 L150 9 L168 4 L186 9 L204 4 L222 9 L240 4 L258 9 L276 4 L294 9"
                stroke="#E296A9"
                strokeOpacity="0.55"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      </div>
    </footer>
  );
}

/** Petit rameau floral SVG encadrant la signature Afaura. */
function BrancheFleurie({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 24" className={className} fill="none" aria-hidden="true">
      <path
        d="M36 14 C28 14, 21 12, 13 13"
        stroke="#86B494"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M27 13 C25 9, 21 8, 19 10 C22 12, 24 13, 27 13 Z"
        fill="#A4CBAF"
        opacity="0.8"
      />
      <path
        d="M22 13 C20 17, 16 18, 14 16 C17 14, 19 13, 22 13 Z"
        fill="#A4CBAF"
        opacity="0.8"
      />
      <circle cx="9" cy="8.5" r="2.6" fill="#F4C7D3" />
      <circle cx="13" cy="11.5" r="2.6" fill="#FCE8EE" />
      <circle cx="11.5" cy="16" r="2.6" fill="#F4C7D3" />
      <circle cx="6.5" cy="16" r="2.6" fill="#FCE8EE" />
      <circle cx="5" cy="11.5" r="2.6" fill="#F4C7D3" />
      <circle cx="9" cy="12.5" r="2.1" fill="currentColor" />
      <circle cx="32" cy="9" r="2" fill="#F4C7D3" />
      <circle cx="32" cy="9" r="0.9" fill="currentColor" />
    </svg>
  );
}
