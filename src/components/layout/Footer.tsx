import { Paraphe } from '@/src/components/brand/Encre';
import { Instagram, Mail, MapPin } from 'lucide-react';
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
import { useWhatsapp } from '@/src/hooks/useSettings';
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

export function Footer() {
  const logo = useSiteImage(IMAGE_LOGO) ?? logoLivre;
  const whatsapp = useWhatsapp();
  const contactHref = whatsapp.url('Bonjour, j’ai une question.');

  return (
    <footer className="mt-16 border-t border-line bg-blush/35">
      {/*
         * LE BAS DE PAGE TIENT EN DEUX COLONNES, MÊME SUR TÉLÉPHONE.
         *
         * Empilé, il faisait trois écrans et demi à traverser avant
         * d'atteindre la signature : seize liens les uns sous les
         * autres. En deux colonnes il en fait un peu plus d'un.
         *
         * Le bloc de présentation garde toute la largeur (col-span-2) :
         * c'est une phrase, elle ne se lit pas en colonne étroite.
         */}
      <div className="container-page grid grid-cols-2 gap-x-5 gap-y-8 py-10 sm:gap-10 sm:py-14 lg:grid-cols-4">
        <div className="col-span-2 lg:col-span-1">
          {/*
            Le même logo que l'en-tête, et celui déposé depuis
            l'administration s'il y en a un. Le bas de page gardait encore
            l'ancien symbole sombre : la boutique se présentait donc avec
            deux marques différentes sur la même page.
          */}
          <img
            src={logo}
            alt={BRAND.name}
            width={720}
            height={720}
            className="h-28 w-auto object-contain drop-shadow-[0_6px_14px_rgba(23,17,15,0.16)]"
          />
          <p className="mt-3 max-w-xs text-[13.5px] leading-relaxed text-stone">{BRAND.tagline}</p>
          <p className="mt-4 flex items-center gap-2 text-sm text-stone">
            <MapPin className="size-4" /> {BRAND.city}
          </p>
        </div>

        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <p className="eyebrow mb-4">{column.title}</p>
            <ul className="space-y-2">
              {column.links.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="link-underline text-sm text-graphite">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div>
          <p className="eyebrow mb-4">Contact</p>
          <ul className="space-y-2 text-[13.5px] text-graphite">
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
            <li>
              <a
                href="https://chat.whatsapp.com/G5JvK1y2yY9K3x6wQzAfaura"
                target="_blank"
                rel="noopener noreferrer"
                className="link-underline font-medium text-emerald-800"
              >
                Communauté Privée VIP →
              </a>
            </li>
            {CONTACT_EMAIL && (
              <li>
                <a href={`mailto:${CONTACT_EMAIL}`} className="link-underline inline-flex items-center gap-2">
                  <Mail className="size-4" /> {CONTACT_EMAIL}
                </a>
              </li>
            )}
          </ul>

          {/*
            Les réseaux, en gros et côte à côte.

            Ils vivaient en fin de liste, en petits caractères, entre l'e-mail
            et les mentions : personne ne les voyait — la boutique elle-même
            croyait son TikTok disparu. Une rangée de boutons ronds, au pouce,
            se remarque et se touche.
          */}
          <p className="eyebrow mb-3 mt-7">Suivez-nous</p>
          <ul className="flex flex-wrap items-center gap-2.5">
            {INSTAGRAM_HANDLE && (
              <li>
                <a
                  href={`https://www.instagram.com/${INSTAGRAM_HANDLE}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Instagram @${INSTAGRAM_HANDLE}`}
                  className="press grid size-10 place-items-center rounded-full border border-line bg-white text-graphite transition-colors hover:bg-cream"
                >
                  <Instagram className="size-[19px]" strokeWidth={1.7} />
                </a>
              </li>
            )}
            {/*
              Le TikTok n'apparaît que le jour où le compte est renseigné dans
              la configuration : mieux vaut pas de lien qu'un lien inventé.
            */}
            {TIKTOK_HANDLE && (
              <li>
                <a
                  href={`https://www.tiktok.com/@${TIKTOK_HANDLE}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`TikTok @${TIKTOK_HANDLE}`}
                  className="press grid size-10 place-items-center rounded-full border border-line bg-white text-graphite transition-colors hover:bg-cream"
                >
                  <TikTokIcon className="size-[19px]" />
                </a>
              </li>
            )}
            {PINTEREST_URL && (
              <li>
                <a
                  href={PINTEREST_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Pinterest"
                  className="press grid size-10 place-items-center rounded-full border border-line bg-white text-graphite transition-colors hover:bg-cream"
                >
                  <PinterestIcon className="size-[19px]" />
                </a>
              </li>
            )}
          </ul>

          <p className="mt-3 text-[12.5px] text-stone">
            {[INSTAGRAM_HANDLE && `@${INSTAGRAM_HANDLE}`, TIKTOK_HANDLE && `@${TIKTOK_HANDLE}`]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
      </div>

      {/*
       * LA MAISON SIGNE.
       *
       * Le bas de page se terminait sur une mention légale et un trait
       * gris — la même fin que n'importe quel site. L'Encre veut que le
       * dernier geste soit le même que le premier : le nom, écrit.
       * Le paraphe doré referme la page comme on referme une lettre.
       */}
      <div className="container-page pb-2 pt-8">
        <Paraphe />
        <p className="mt-5 text-center font-plume text-[30px] leading-none text-brand sm:text-[36px]">
          {BRAND.name}
        </p>
        <p className="mt-2.5 text-center text-[11px] uppercase tracking-[0.3em] text-stone">
          Saint-Louis, Sénégal
        </p>
      </div>

      <div className="container-page mt-6">
        {/* Un filet d'or qui s'efface à ses deux bouts, à la place du
            trait gris pleine largeur. */}
        <hr className="filet-or" />
      </div>

      <div className="container-page flex flex-col gap-2 py-6 text-[12px] text-stone sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {new Date().getFullYear()} {BRAND.name}. Tous droits réservés.
        </p>
        <p className="max-w-lg sm:text-right">
          {BRAND.name} est un service indépendant de commande groupée. Nous ne sommes ni SHEIN ni un
          revendeur officiel de SHEIN.
        </p>
      </div>
    </footer>
  );
}
