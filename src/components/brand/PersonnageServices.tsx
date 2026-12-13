import { useEffect, useRef, useState } from 'react';
import services3D from '@/src/assets/images/afaura_services_3d_1797194783872.jpg';
import { cn } from '@/src/lib/cn';

const MESSAGES_SERVICES = [
  'Choisissez sur SHEIN, Alibaba, TEMU ou 1688 !',
  'Zéro carte bancaire, zéro transitaire à chercher ✨',
  'Envoyez vos liens : devis complet en FCFA avant paiement.',
];

function peutAnimer(): boolean {
  try {
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return true;
  }
}

/**
 * Conseillère 3D réaliste dédiée à la page Services (/shein) :
 * apparaît en mouvement sans cadre photo, explique comment commander,
 * puis disparaît et revient au fil de la lecture.
 */
export function PersonnageServices() {
  const [actif] = useState(() => peutAnimer());
  const [visible, setVisible] = useState(false);
  const [topPct, setTopPct] = useState(48);
  const [msgIdx, setMsgIdx] = useState(0);
  const lastScrollTrigger = useRef(0);

  useEffect(() => {
    if (!actif) return;

    let tShow: number | undefined;
    let tHide: number | undefined;
    let tNext: number | undefined;

    const cycle = (delai = 0) => {
      window.clearTimeout(tShow);
      window.clearTimeout(tHide);
      window.clearTimeout(tNext);

      tShow = window.setTimeout(() => {
        setVisible(true);
        tHide = window.setTimeout(() => {
          setVisible(false);
          tNext = window.setTimeout(() => {
            setMsgIdx((prev) => (prev + 1) % MESSAGES_SERVICES.length);
            cycle(0);
          }, 6800);
        }, 5800);
      }, delai);
    };

    cycle(1200);

    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const y = window.scrollY;
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const ratio = Math.min(1, Math.max(0, y / max));
        setTopPct(26 + ratio * 40);

        if (Math.abs(y - lastScrollTrigger.current) > 440) {
          lastScrollTrigger.current = y;
          setMsgIdx((prev) => (prev + 1) % MESSAGES_SERVICES.length);
          cycle(140);
        }
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(tShow);
      window.clearTimeout(tHide);
      window.clearTimeout(tNext);
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, [actif]);

  if (!actif) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[104] overflow-hidden"
    >
      <div
        style={{ top: `${topPct}%` }}
        className={cn(
          'absolute left-0 -translate-y-1/2 transition-[transform,opacity,top] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]',
          visible
            ? 'translate-x-1 opacity-100 sm:translate-x-2.5'
            : '-translate-x-full opacity-0',
        )}
      >
        <div className="coureur-foule flex flex-col items-start">
          <div className="ml-2 mb-1 max-w-[175px] rounded-2xl rounded-bl-sm border border-[#F4C7D3] bg-white/95 px-2.5 py-1.5 text-[10px] font-semibold leading-snug text-[#581127] shadow-[0_8px_18px_-6px_rgba(88,17,39,0.28)] backdrop-blur-xs sm:max-w-[205px] sm:text-[11px]">
            {MESSAGES_SERVICES[msgIdx]}
          </div>

          {/* Silhouette 3D en mouvement sans cadre rectangulaire */}
          <div className="relative flex size-[82px] items-center justify-center rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,0.95)_62%,transparent_100%)] sm:size-[106px] md:size-[122px]">
            <img
              src={services3D}
              alt=""
              referrerPolicy="no-referrer"
              className="size-[92%] object-contain mix-blend-multiply drop-shadow-[0_10px_14px_rgba(88,17,39,0.20)]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
