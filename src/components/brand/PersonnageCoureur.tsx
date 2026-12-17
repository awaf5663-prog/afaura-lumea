import { useEffect, useState } from 'react';
import coureur3D from '@/src/assets/images/afaura_coureur_3d_1797194422839.jpg';
import { Cutout3DImage } from '@/src/components/brand/Cutout3DImage';
import { cn } from '@/src/lib/cn';

function peutAnimer(): boolean {
  try {
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return true;
  }
}

/**
 * Personnage 3D réaliste (rendu studio) dédié à la page Suivi (/suivi) :
 * salue de la main avec un vrai colis AFAURA, reste affiché sur la page Suivi
 * et accompagne en douceur le défilement sur téléphone, tablette et ordinateur.
 */
export function PersonnageCoureur() {
  const [actif] = useState(() => peutAnimer());
  const [visible, setVisible] = useState(false);
  const [topPct, setTopPct] = useState(38);
  const [enMouvement, setEnMouvement] = useState(true);

  useEffect(() => {
    if (!actif) return;

    const timerInit = window.setTimeout(() => {
      setEnMouvement(true);
      setVisible(true);
    }, 250);

    const timerCalme = window.setTimeout(() => {
      setEnMouvement(false);
    }, 3200);

    let rafId = 0;
    let scrollPauseTimer: number | undefined;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const y = window.scrollY;
        const docMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const ratio = Math.min(1, Math.max(0, y / docMax));
        // Suit verticalement entre 22 % et 62 % (au-dessus du bouton WhatsApp)
        setTopPct(22 + ratio * 40);
        setEnMouvement(true);

        window.clearTimeout(scrollPauseTimer);
        scrollPauseTimer = window.setTimeout(() => setEnMouvement(false), 1100);
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(timerInit);
      window.clearTimeout(timerCalme);
      window.clearTimeout(scrollPauseTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, [actif]);

  if (!actif) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[103] overflow-hidden"
    >
      <div
        style={{ top: `${topPct}%` }}
        className={cn(
          'absolute right-0 -translate-y-1/2 transition-[transform,opacity,top] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]',
          visible
            ? '-translate-x-2 opacity-100 sm:-translate-x-3 md:-translate-x-4'
            : 'translate-x-full opacity-0',
        )}
      >
        <div className={cn('flex flex-col items-end', enMouvement && 'coureur-foule')}>
          <div className="mr-1 mb-1 rounded-2xl rounded-br-sm border border-[#F4C7D3] bg-white/95 px-2.5 py-1 text-[10px] font-semibold tracking-tight text-[#581127] shadow-[0_8px_18px_-6px_rgba(88,17,39,0.28)] backdrop-blur-xs sm:text-[11px]">
            {enMouvement ? 'Coucou ! Vos colis ✨' : 'À bientôt !'}
          </div>

          <div className="relative flex size-[78px] items-center justify-center sm:size-[102px] md:size-[116px]">
            <Cutout3DImage
              src={coureur3D}
              className="size-full object-contain drop-shadow-[0_10px_14px_rgba(88,17,39,0.22)]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
