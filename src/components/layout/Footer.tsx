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
  const contactHref = whatsapp.url('Bonjour, j’ai une question.');
  const groupLink = settings?.whatsappGroupLink?.trim() || '';
  const showGroupLink = Boolean(groupLink) && settings?.whatsappGroupActive !== false;

  return (
    <footer className="mt-4 border-t border-[#F4C7D3]/65 bg-white sm:mt-6">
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
            {TIKTOK_HANDLE && (
              <a
                href={`https://www.tiktok.com/@${TIKTOK_HANDLE}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`TikTok @${TIKTOK_HANDLE}`}
                className="press inline-flex h-9 items-center gap-1.5 rounded-full border border-[#F4C7D3]/80 bg-[#FAF3F4] px-3.5 text-xs font-medium text-[#3D1220] transition-colors hover:border-[#E296A9] hover:bg-[#FCE8EE]"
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

          {/* Petit dessin festif : sapin & cadeaux posés sur une ligne en zigzag */}
          <SapinEtCadeaux className="mt-2 h-11 w-56 text-[#F4C7D3]" />
        </div>
      </div>
    </footer>
  );
}

/** Petit sapin décoré, cadeaux de Noël et ligne en zigzag au bas du site. */
function SapinEtCadeaux({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 48" className={className} fill="none" aria-hidden="true">
      {/* Ligne en zigzag douce au sol */}
      <path
        d="M8 42 L24 37 L40 42 L56 37 L72 42 L88 37 L104 42 L120 37 L136 42 L152 37 L168 42 L184 37 L200 42 L216 37 L232 42"
        stroke="#E296A9"
        strokeOpacity="0.45"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Petit sapin gauche */}
      <polygon points="88,18 79,32 97,32" fill="#6F9A7C" />
      <polygon points="88,24 77,37 99,37" fill="#5B8568" />
      <rect x="86.5" y="37" width="3" height="4" rx="0.6" fill="#C9A27A" />
      <circle cx="88" cy="17" r="1.4" fill="#FDE68A" />

      {/* Grand sapin central */}
      <polygon points="120,6 108,21 132,21" fill="#7EA88B" />
      <polygon points="120,13 105,29 135,29" fill="#6B9679" />
      <polygon points="120,21 102,38 138,38" fill="#588266" />
      <rect x="118" y="38" width="4" height="4.5" rx="0.8" fill="#C9A27A" />
      {/* Étoile & boules sur le sapin */}
      <path d="M120 2 L121.3 4.8 L124.2 5 L122 7 L122.6 9.8 L120 8.3 L117.4 9.8 L118 7 L115.8 5 L118.7 4.8 Z" fill="#FDE68A" />
      <circle cx="115" cy="24" r="1.3" fill="#F4C7D3" />
      <circle cx="124" cy="26" r="1.3" fill="#FDE68A" />
      <circle cx="113" cy="34" r="1.3" fill="#FCE8EE" />
      <circle cx="127" cy="33" r="1.3" fill="#F4C7D3" />

      {/* Cadeaux sous le sapin à droite */}
      <rect x="142" y="31" width="11" height="10" rx="1.6" fill="#F4C7D3" />
      <path d="M147.5 31 V41 M142 36 H153" stroke="#7E1E3C" strokeWidth="1.3" />
      <path d="M147.5 31 C145 28.5, 143.5 30, 147.5 31 C151.5 30, 150 28.5, 147.5 31 Z" stroke="#FCE8EE" strokeWidth="1.2" />

      <rect x="155.5" y="33.5" width="8.5" height="7.5" rx="1.4" fill="#FCE8EE" />
      <path d="M159.75 33.5 V41 M155.5 37.2 H164" stroke="#E296A9" strokeWidth="1.2" />

      {/* Petit cadeau à gauche */}
      <rect x="97" y="34" width="8" height="7" rx="1.2" fill="#E296A9" />
      <path d="M101 34 V41 M97 37.5 H105" stroke="#FFF7F9" strokeWidth="1.1" />

      {/* Petites étoiles discrètes */}
      <circle cx="66" cy="20" r="1" fill="#FCE8EE" opacity="0.65" />
      <circle cx="173" cy="18" r="1.1" fill="#FDE68A" opacity="0.7" />
      <circle cx="182" cy="27" r="0.9" fill="#FCE8EE" opacity="0.55" />
    </svg>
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
