import { Heart, Lock, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import symbole from '@/src/assets/brand/logo-afaura.webp';
import { NoeudFleur } from '@/src/components/brand/NoeudFleur';
import { BlueVerifiedMark } from '@/src/components/brand/VerifiedBadge';
import { IMAGE_LOGO, useSiteImage } from '@/src/hooks/useSiteImage';
import { AnnouncementTicker } from '@/src/components/layout/AnnouncementTicker';
import { BRAND } from '@/src/config/site';
import { useCart } from '@/src/hooks/useCart';
import { useFavoris } from '@/src/hooks/useFavoris';
import { useSettings } from '@/src/hooks/useSettings';
import { Link, useIsActive, useRouter } from '@/src/lib/router';
import { cn } from '@/src/lib/cn';

const NAV = [
  { to: '/', label: 'Accueil', exact: true },
  { to: '/boutique', label: 'Boutique' },
  { to: '/boutique?categorie=piece_unique', label: 'Pièce unique' },
  /* Le menu nommait une seule boutique — « Commande SHEIN » — alors que
     la page en propose trois. Un intitulé qui vaut pour toutes. */
  { to: '/shein', label: 'Commandes groupées' },
  { to: '/comment-ca-marche', label: 'Comment ça marche' },
  { to: '/guide-des-tailles', label: 'Guide des tailles' },
  { to: '/favoris', label: 'Mes favoris' },
  { to: '/suivi', label: 'Suivi' },
  { to: '/faq', label: 'FAQ' },
  { to: '/a-propos', label: 'À propos' },
];

function NavLink({ to, label, exact }: { to: string; label: string; exact?: boolean }) {
  const active = useIsActive(to.split('?')[0], exact);
  return (
    <Link
      to={to}
      className={cn(
        'link-underline whitespace-nowrap py-1 text-[12px] 2xl:text-[13.5px] transition-colors',
        active ? 'text-ink' : 'text-stone hover:text-ink',
      )}
    >
      {label}
    </Link>
  );
}

export function Header({ onOpenCart }: { onOpenCart: () => void }) {
  const { count, pulse } = useCart();
  const { count: favoris } = useFavoris();
  const { settings } = useSettings();
  const { navigate } = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  /* Le logo déposé depuis l'administration, s'il y en a un. Sinon celui
     livré avec le site : l'en-tête ne reste jamais sans marque, même le
     temps que la demande revienne. */
  const logo = useSiteImage(IMAGE_LOGO) ?? symbole;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  return (
    <>
      <AnnouncementTicker message={settings?.announcement ?? ''} />

      <header
        className={cn(
          'sticky top-0 z-50 transition-all duration-300',
          scrolled ? 'border-b border-[#F4C7D3]/60 bg-[#FAF3F4]/95 backdrop-blur-xl shadow-xs' : 'bg-[#FAF3F4]/90 backdrop-blur-md',
        )}
      >
        {/*
          LA RANGÉE NE DÉPASSE PLUS.

          Trois groupes se partagent la barre : la marque, le menu du
          milieu, et les touches de droite. Aucun n'acceptait de rétrécir,
          et la barre dépassait de onze pixels à 320 px comme de dix à
          1 280 — assez pour donner au site entier une barre de défilement
          horizontale, sur toutes les pages.

          Les touches de droite ne rétrécissent pas (`shrink-0`) : ce sont
          des cibles pour le pouce, les rogner les rendrait inatteignables.
          C'est donc la marque qui cède, et son sous-titre qui se coupe —
          le mot « AFAURA » reste entier.
        */}
        <div className="container-page flex h-16 sm:h-20 items-center justify-between gap-2 2xl:gap-4">
          <div className="flex min-w-0 xl:shrink-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              className="press -ml-2 grid size-10 place-items-center rounded-full text-[#3D1220] xl:hidden hover:bg-[#FCE8EE]/50"
              aria-label="Ouvrir le menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <Menu className="size-5" />
            </button>

            <Link to="/" className="relative flex min-w-0 shrink-0 items-center gap-2 sm:gap-2.5 group select-none" aria-label={`${BRAND.name} — accueil`}>
              <img
                src={logo}
                alt=""
                className="size-8 sm:size-9 shrink-0 object-contain drop-shadow-sm transition-transform duration-300 group-hover:scale-105"
              />
              <span className="flex min-w-0 flex-col items-start text-left">
                <span className="inline-flex items-center gap-1.5 text-xl sm:text-2xl font-serif tracking-[0.14em] 2xl:tracking-[0.16em] text-[#581127] font-bold leading-none">
                  <span>AFAURA</span>
                  <BlueVerifiedMark className="size-4 sm:size-[18px]" />
                </span>
                <span className="mt-0.5 max-w-full whitespace-nowrap text-[8.5px] sm:text-[9px] font-sans font-medium uppercase tracking-[0.18em] 2xl:tracking-[0.25em] text-[#8A6470]">
                  Espace Catalogue
                </span>
              </span>
              <NoeudFleur className="pointer-events-none absolute -bottom-2.5 left-10 h-3.5 w-8 drop-shadow-xs sm:left-12" />
            </Link>

            {/*
              Les deux pastilles doublent la navigation du milieu, qui
              n'apparaît qu'à partir de xl. Les garder au-delà faisait
              trois groupes à loger sur une rangée qui n'en contient que
              deux : à 1440 px la barre dépassait de cent pixels, et tout
              le site gagnait une barre de défilement horizontale. Elles
              ne servent donc que dans l'intervalle où le menu du milieu
              est absent.
            */}
            <div className="ml-4 hidden items-center gap-2 lg:flex xl:hidden">
              <Link
                to="/boutique"
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-semibold cursor-pointer transition-all bg-white/80 border-[#F4C7D3]/60 text-[#7E1E3C] shadow-xs hover:bg-white hover:border-[#E296A9]"
              >
                <span>Catalogue</span>
              </Link>
              <Link
                to="/shein"
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-semibold cursor-pointer transition-all shadow-xs bg-gradient-to-r from-[#FAF3F4] to-[#FCE8EE] border-[#E296A9]/70 text-[#581127] hover:border-[#7E1E3C]"
              >
                <span>Services Exclusifs</span>
              </Link>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden min-w-0 xl:flex items-center gap-2.5 2xl:gap-4" aria-label="Navigation principale">
            {NAV.map((item) => (
              <NavLink key={item.to} {...item} />
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5 2xl:gap-2">
            {/* Quick Tracking Button */}
            <Link
              to="/suivi"
              className="hidden sm:flex items-center gap-1.5 whitespace-nowrap px-2.5 2xl:px-3 py-1.5 rounded-full bg-gradient-to-r from-[#FAF3F4] via-[#FFF8F9] to-[#FCE8EE] shadow-xs border border-[#E296A9] hover:border-[#7E1E3C] text-[#581127] text-[11px] 2xl:text-xs font-bold transition-all"
              title="Suivre et consulter mes commandes"
            >
              <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Suivi Colis</span>
            </Link>

            <button
              type="button"
              onClick={() => navigate('/boutique?focus=recherche')}
              className="press grid size-9 sm:size-10 place-items-center rounded-full text-[#3D1220] hover:bg-white/80 transition-colors"
              aria-label="Rechercher un article"
            >
              <Search className="size-5 text-[#581127]" />
            </button>

            <Link
              to="/favoris"
              className="press relative grid size-9 sm:size-10 place-items-center rounded-full text-[#3D1220] hover:bg-white/80 transition-colors"
              aria-label={`Mes favoris, ${favoris} article${favoris > 1 ? 's' : ''}`}
            >
              <Heart className="size-5 text-[#581127]" strokeWidth={1.8} />
              {favoris > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid size-[18px] place-items-center rounded-full bg-[#7E1E3C] text-[10px] font-semibold text-white shadow-xs">
                  {favoris > 99 ? '99+' : favoris}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={onOpenCart}
              className="press relative grid size-9 sm:size-10 place-items-center rounded-full text-[#3D1220] hover:bg-white/80 transition-colors"
              aria-label={`Panier, ${count} article${count > 1 ? 's' : ''}`}
            >
              <ShoppingBag className="size-5 text-[#581127]" />
              {count > 0 && (
                <span
                  key={pulse}
                  className="animate-pop absolute -right-0.5 -top-0.5 grid size-[18px] place-items-center rounded-full bg-[#581127] text-[10px] font-bold text-white shadow-sm"
                >
                  {count > 99 ? '99+' : count}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-[85] xl:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="animate-fade absolute inset-0 bg-ink/35" onClick={() => setMenuOpen(false)} />
          {/*
            Le menu défile.

            Il compte une dizaine d'entrées, et « Espace boutique » ferme la
            marche. Sur un écran de 640 px, le panneau mesurait 796 px : le
            lien de l'administration tombait sous le bord de l'écran, sans
            aucun moyen d'y accéder depuis un téléphone. La hauteur est donc
            bornée à l'écran, et ce qui dépasse se fait défiler.
          */}
          <nav className="animate-sheet absolute inset-x-0 top-0 max-h-[92dvh] overflow-y-auto overscroll-contain rounded-b-[--radius-xl] bg-ivory px-6 pb-8 pt-5">
            <div className="mb-6 flex items-center justify-between">
              <span className="flex items-center gap-2.5">
                <img src={logo} alt="" className="size-8 object-contain" />
                <span className="font-display text-lg">{BRAND.name}</span>
              </span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Fermer le menu"
                className="press grid size-9 place-items-center rounded-full bg-cream"
              >
                <X className="size-4" />
              </button>
            </div>
            <ul className="flex flex-col">
              {NAV.map((item, index) => (
                <li key={item.to} className={index > 0 ? 'hairline' : undefined}>
                  <Link
                    to={item.to}
                    onClick={() => setMenuOpen(false)}
                    className="block py-3.5 font-display text-[22px]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>

            {/*
              L'espace boutique vit ici, dans le menu, et nulle part ailleurs :
              une cliente n'a rien à y faire, et il reste protégé par un code.
              Le placer dans la barre du haut le mettrait sous les yeux de tout
              le monde à chaque page.
            */}
            <Link
              to="/admin"
              onClick={() => setMenuOpen(false)}
              className="hairline mt-1 flex items-center gap-2 py-3.5 text-[13.5px] text-stone"
            >
              <Lock className="size-3.5" />
              Espace boutique
            </Link>
          </nav>
        </div>
      )}
    </>
  );
}
