import { ChevronDown, Instagram, Mail, MapPin } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { IMAGE_LOGO, useSiteImage } from '@/src/hooks/useSiteImage';
import logoLivre from '@/src/assets/brand/logo-afaura.webp';
import { PinterestIcon } from '@/src/components/ui/PinterestIcon';
import { TikTokIcon } from '@/src/components/ui/TikTokIcon';
import {
  BRAND,
  CONTACT_EMAIL,
  INSTAGRAM_HANDLE,
  PINTEREST_URL,
  SERVICES_ET,
  TIKTOK_HANDLE,
} from '@/src/config/site';
import { useSettings, useWhatsapp } from '@/src/hooks/useSettings';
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
    <div className="rounded-[--radius-md] border border-line/80 bg-white/65">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="press flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left"
      >
        <span className="eyebrow">{title}</span>
        <ChevronDown
          className={`size-4 text-mauve transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>
      {open && <div className="border-t border-line/60 px-3.5 py-2.5">{children}</div>}
    </div>
  );
}

export function Footer() {
  const logo = useSiteImage(IMAGE_LOGO) ?? logoLivre;
  const { settings } = useSettings();
  const whatsapp = useWhatsapp();
  const contactHref = whatsapp.url('Bonjour, j’ai une question.');
  const groupLink = settings?.whatsappGroupLink?.trim() || '';
  const showGroupLink = Boolean(groupLink) && settings?.whatsappGroupActive !== false;

  return (
    <footer className="mt-10 border-t border-line bg-blush/35">
      <div className="container-page py-6 sm:py-7">
        {/* Marque & Réseaux sociaux immédiatement accessibles */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <img
              src={logo}
              alt={BRAND.name}
              width={720}
              height={720}
              className="h-12 w-auto object-contain drop-shadow-[0_4px_10px_rgba(23,17,15,0.14)] sm:h-14"
            />
            <div>
              <p className="font-serif text-lg font-bold tracking-[0.14em] text-[#581127]">
                AFAURA
              </p>
              <p className="flex items-center gap-1 text-xs text-stone">
                <MapPin className="size-3.5 shrink-0" /> {BRAND.city} · {BRAND.tagline}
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
                className="press inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3 text-xs font-medium text-graphite transition-colors hover:bg-cream"
              >
                <Instagram className="size-4 text-[#7E1E3C]" strokeWidth={1.8} />
                <span>@{INSTAGRAM_HANDLE}</span>
              </a>
            )}
            {TIKTOK_HANDLE && (
              <a
                href={`https://www.tiktok.com/@${TIKTOK_HANDLE}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`TikTok @${TIKTOK_HANDLE}`}
                className="press inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3 text-xs font-medium text-graphite transition-colors hover:bg-cream"
              >
                <TikTokIcon className="size-4 text-[#581127]" />
                <span>TikTok</span>
              </a>
            )}
            {PINTEREST_URL && (
              <a
                href={PINTEREST_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Pinterest"
                className="press grid size-9 place-items-center rounded-full border border-line bg-white text-graphite transition-colors hover:bg-cream"
              >
                <PinterestIcon className="size-4 text-[#7E1E3C]" />
              </a>
            )}
          </div>
        </div>

        {/* Boutique, Services, Contact en format plié (compact) */}
        <div className="mt-5 grid gap-2 sm:grid-cols-3 sm:items-start">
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
                      <Link to={link.to} className="link-underline text-[13px] text-graphite">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </FooterSectionPliee>
          ))}

          <FooterSectionPliee title="Contact">
            <ul className="space-y-1.5 text-[13px] text-graphite">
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

      {/* Signature créative : devise soulignée en zigzag montagne + Afaura fleuri */}
      <div className="container-page border-t border-line/70 py-4 text-center">
        <p className="font-serif text-[14px] font-semibold tracking-[0.06em] text-[#581127] sm:text-[15px]">
          AFAURA, l'élégance au sommet
        </p>

        {/* Ligne de montagne en zigzag */}
        <svg
          viewBox="0 0 260 18"
          className="mx-auto mt-1 h-4 w-52 text-[#7E1E3C]"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 15 L22 6 L38 14 L58 4 L76 14 L98 5 L118 14 L130 2 L142 14 L162 5 L184 14 L202 4 L222 14 L238 6 L256 15"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M52 8 L58 4 L64 8 M123 7 L130 2 L137 7 M196 8 L202 4 L208 8"
            stroke="#D68CA1"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* Afaura entouré de fleurs */}
        <div className="mt-1 inline-flex items-center gap-2.5">
          <BrancheFleurie className="h-5 w-8 text-[#7E1E3C]" />
          <span className="font-display text-[21px] italic tracking-[0.04em] text-[#581127] sm:text-[23px]">
            Afaura
          </span>
          <BrancheFleurie className="h-5 w-8 -scale-x-100 text-[#7E1E3C]" />
        </div>
      </div>

      <div className="container-page hairline flex flex-col items-center gap-1 py-3.5 text-center text-[11.5px] text-stone">
        <p>
          © {new Date().getFullYear()} {BRAND.name}. Tous droits réservés.
        </p>
        <p className="max-w-lg">
          {BRAND.name} est un service indépendant de commande groupée ({SERVICES_ET}) et n'est
          affilié à aucune de ces marques.
        </p>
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
        stroke="#4A6B53"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M27 13 C25 9, 21 8, 19 10 C22 12, 24 13, 27 13 Z"
        fill="#6D8F74"
        opacity="0.7"
      />
      <path
        d="M22 13 C20 17, 16 18, 14 16 C17 14, 19 13, 22 13 Z"
        fill="#6D8F74"
        opacity="0.7"
      />
      {/* Fleur principale */}
      <circle cx="9" cy="8.5" r="2.6" fill="#E296A9" />
      <circle cx="13" cy="11.5" r="2.6" fill="#F4C7D3" />
      <circle cx="11.5" cy="16" r="2.6" fill="#E296A9" />
      <circle cx="6.5" cy="16" r="2.6" fill="#F4C7D3" />
      <circle cx="5" cy="11.5" r="2.6" fill="#E296A9" />
      <circle cx="9" cy="12.5" r="2.1" fill="currentColor" />
      {/* Petit bouton rose */}
      <circle cx="32" cy="9" r="2" fill="#E296A9" />
      <circle cx="32" cy="9" r="0.9" fill="currentColor" />
    </svg>
  );
}
