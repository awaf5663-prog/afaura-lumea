import { Home, PackageSearch, Sparkles, Store } from 'lucide-react';
import { Link, useIsActive } from '@/src/lib/router';

/*
 * Quatre destinations, pas six.
 *
 * Favoris et panier vivaient ici ET dans l'en-tête, en double. Six
 * pastilles sur une barre de 390 px, c'est 55 px chacune : on touche la
 * voisine une fois sur trois. Ils restent en haut, où ils portent déjà
 * leur compteur et où la main les trouve sans réfléchir.
 */
const ITEMS = [
  { to: '/', label: 'Accueil', icon: Home, exact: true },
  { to: '/boutique', label: 'Catalogue', icon: Store },
  { to: '/shein', label: 'Services', icon: Sparkles },
  { to: '/suivi', label: 'Suivi', icon: PackageSearch },
];

/** Navigation basse : floating dock raffiné style Espace AFAURA */
export function BottomNav() {

  return (
    <div className="fixed bottom-3 inset-x-0 z-[70] flex justify-center px-3 sm:px-4 pointer-events-none lg:hidden pb-[env(safe-area-inset-bottom,0px)]">
      <nav
        aria-label="Navigation principale"
        className="pointer-events-auto floating-dock rounded-full px-2 sm:px-2.5 py-1.5 flex items-center justify-around gap-1 shadow-[0_20px_40px_-8px_rgba(88,17,39,0.55)] border border-[#E296A9]/35 max-w-full"
      >
        {ITEMS.map(({ to, label, icon: Icon, exact }) => {
          const active = useIsActive(to, exact);
          return (
            <Link
              key={to}
              to={to}
              aria-current={active ? 'page' : undefined}
              className={`press relative flex items-center gap-1.5 rounded-full px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition-all ${
                active
                  ? 'bg-[#E296A9] text-[#581127] shadow-sm'
                  : 'text-[#FAF3F4]/80 hover:text-white'
              }`}
            >
              <Icon className="size-4" strokeWidth={active ? 2.4 : 1.8} />
              {active && <span className="text-[11.5px]">{label}</span>}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
