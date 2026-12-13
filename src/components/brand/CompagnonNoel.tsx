import { useEffect, useRef, useState } from 'react';
import { cn } from '@/src/lib/cn';

function peutAnimer(): boolean {
  try {
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return true;
  }
}

/**
 * Petit sapin de Noël en relief 3D qui apparaît par surprise sur le bord de l'écran,
 * suit en douceur le défilement de la visiteuse, fait un signe de la main pour dire
 * bonjour, disparaît puis revient un peu plus tard.
 *
 * Non bloquant (`pointer-events-none`) pour ne gêner aucun clic ni bouton.
 */
export function CompagnonNoel() {
  const [actif] = useState(() => peutAnimer());
  const [visible, setVisible] = useState(false);
  const [topPct, setTopPct] = useState(54);
  const lastTriggerScroll = useRef(0);

  useEffect(() => {
    if (!actif) return;

    let timerApparition: number | undefined;
    let timerDisparition: number | undefined;
    let timerRetour: number | undefined;

    const lancerCycle = (delaiInitial = 0) => {
      window.clearTimeout(timerApparition);
      window.clearTimeout(timerDisparition);
      window.clearTimeout(timerRetour);

      timerApparition = window.setTimeout(() => {
        setVisible(true);
        timerDisparition = window.setTimeout(() => {
          setVisible(false);
          timerRetour = window.setTimeout(() => {
            lancerCycle(0);
          }, 8500);
        }, 5200);
      }, delaiInitial);
    };

    lancerCycle(2000);

    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const y = window.scrollY;
        const docMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const ratio = Math.min(1, Math.max(0, y / docMax));
        // Suit doucement la visiteuse verticalement entre 26 % et 68 % de la hauteur d'écran
        setTopPct(26 + ratio * 42);

        // Si la visiteuse descend ou remonte franchement, le petit sapin refait coucou
        if (Math.abs(y - lastTriggerScroll.current) > 520) {
          lastTriggerScroll.current = y;
          lancerCycle(180);
        }
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(timerApparition);
      window.clearTimeout(timerDisparition);
      window.clearTimeout(timerRetour);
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
            ? 'translate-x-1.5 opacity-100 sm:translate-x-3'
            : '-translate-x-full opacity-0',
        )}
      >
        <div className="noel-respire relative flex flex-col items-start">
          {/* Petite bulle de salutation au-dessus du sapin */}
          <div className="ml-2 mb-1 rounded-2xl rounded-bl-sm border border-[#F4C7D3] bg-white/95 px-2.5 py-1 text-[10.5px] font-semibold tracking-tight text-[#581127] shadow-[0_8px_18px_-6px_rgba(88,17,39,0.28)] backdrop-blur-xs sm:text-[11px]">
            Coucou ! Joyeux Noël ✨
          </div>

          {/* Sapin personnage sculpté façon 3D */}
          <svg
            viewBox="0 0 116 132"
            className="h-[88px] w-[78px] drop-shadow-[0_14px_18px_rgba(61,18,32,0.24)] sm:h-[106px] sm:w-[94px]"
            fill="none"
          >
            <defs>
              <radialGradient id="sapinStarGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFF7CC" stopOpacity="0.95" />
                <stop offset="55%" stopColor="#FDE68A" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="sapinStarFill" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFF6B3" />
                <stop offset="50%" stopColor="#F7C948" />
                <stop offset="100%" stopColor="#D6921A" />
              </linearGradient>
              <linearGradient id="sapinTierTop" x1="25%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#8CC79F" />
                <stop offset="52%" stopColor="#43865B" />
                <stop offset="100%" stopColor="#205234" />
              </linearGradient>
              <linearGradient id="sapinTierMid" x1="20%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#7DBE93" />
                <stop offset="50%" stopColor="#377950" />
                <stop offset="100%" stopColor="#1A472C" />
              </linearGradient>
              <linearGradient id="sapinTierBase" x1="18%" y1="0%" x2="88%" y2="100%">
                <stop offset="0%" stopColor="#6DB285" />
                <stop offset="50%" stopColor="#2D6B45" />
                <stop offset="100%" stopColor="#153B24" />
              </linearGradient>
              <linearGradient id="sapinTrunk" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#B8835B" />
                <stop offset="55%" stopColor="#8B5836" />
                <stop offset="100%" stopColor="#5C361E" />
              </linearGradient>
              <linearGradient id="sapinScarf" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#9E2E51" />
                <stop offset="100%" stopColor="#581127" />
              </linearGradient>
              <radialGradient id="bouleRose" cx="32%" cy="30%" r="68%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="40%" stopColor="#F4C7D3" />
                <stop offset="100%" stopColor="#B84B6E" />
              </radialGradient>
              <radialGradient id="bouleOr" cx="32%" cy="30%" r="68%">
                <stop offset="0%" stopColor="#FFF9DA" />
                <stop offset="48%" stopColor="#F8D26A" />
                <stop offset="100%" stopColor="#B97B19" />
              </radialGradient>
            </defs>

            {/* Ombre douce au sol */}
            <ellipse cx="52" cy="123" rx="28" ry="5.5" fill="#3D1220" fillOpacity="0.18" />

            {/* Halo étoile */}
            <circle cx="52" cy="18" r="15" fill="url(#sapinStarGlow)" className="noel-eclat" />

            {/* Bras / main droite qui dit bonjour */}
            <g className="noel-coucou">
              <path
                d="M74 69 C86 64, 94 56, 97 47"
                stroke="#2D6B45"
                strokeWidth="7.5"
                strokeLinecap="round"
              />
              <path
                d="M75 68 C86 63, 93 56, 96 47"
                stroke="#6DB285"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              {/* Manchette fourrure rose crème */}
              <ellipse
                cx="96"
                cy="48"
                rx="5.2"
                ry="3.8"
                transform="rotate(-24 96 48)"
                fill="#FFF5F7"
                stroke="#E296A9"
                strokeWidth="0.9"
              />
              {/* Moufle bordeaux 3D qui salue */}
              <path
                d="M93 44 C91 37, 96 33, 101 35 C106 37, 106 43, 101 47 Z"
                fill="url(#sapinScarf)"
              />
              <ellipse cx="93.5" cy="41.5" rx="2.3" ry="3.2" transform="rotate(-32 93.5 41.5)" fill="#8C2344" />
              <circle cx="98.5" cy="38.5" r="1.3" fill="#FCE8EE" fillOpacity="0.65" />
            </g>

            {/* Tronc 3D */}
            <rect x="44" y="101" width="16" height="19" rx="5" fill="url(#sapinTrunk)" />
            {/* Petits pieds */}
            <ellipse cx="44" cy="120" rx="7.5" ry="4" fill="#581127" />
            <ellipse cx="60" cy="120" rx="7.5" ry="4" fill="#581127" />
            <ellipse cx="43" cy="118.8" rx="4" ry="1.5" fill="#9E2E51" fillOpacity="0.6" />
            <ellipse cx="59" cy="118.8" rx="4" ry="1.5" fill="#9E2E51" fillOpacity="0.6" />

            {/* Étage bas du sapin */}
            <path
              d="M52 54 C33 69, 17 85, 16 96 C15 103, 31 107, 52 107 C73 107, 89 103, 88 96 C87 85, 71 69, 52 54 Z"
              fill="url(#sapinTierBase)"
            />
            {/* Reflet neige givrée bas */}
            <path
              d="M20 97 C28 102, 42 103, 52 103"
              stroke="#FCE8EE"
              strokeOpacity="0.45"
              strokeWidth="2.2"
              strokeLinecap="round"
            />

            {/* Bras gauche posé doucement */}
            <path
              d="M27 72 C19 76, 16 83, 19 88"
              stroke="#2A6541"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            <circle cx="19" cy="88.5" r="4.8" fill="url(#sapinScarf)" />
            <circle cx="17.8" cy="87.2" r="1.4" fill="#FCE8EE" fillOpacity="0.55" />

            {/* Étage milieu du sapin */}
            <path
              d="M52 36 C36 49, 23 63, 22 74 C21 80, 35 84, 52 84 C69 84, 83 80, 82 74 C81 63, 68 49, 52 36 Z"
              fill="url(#sapinTierMid)"
            />

            {/* Étage sommet du sapin */}
            <path
              d="M52 19 C40 31, 29 44, 29 53 C29 58, 39 62, 52 62 C65 62, 75 58, 75 53 C75 44, 64 31, 52 19 Z"
              fill="url(#sapinTierTop)"
            />

            {/* Petit reflet 3D lumineux à gauche des étages */}
            <path
              d="M49 23 C42 32, 36 42, 35 49"
              stroke="#C8ECCF"
              strokeOpacity="0.48"
              strokeWidth="2.2"
              strokeLinecap="round"
            />

            {/* Étoile 3D au sommet */}
            <path
              d="M52 7 L54.9 13 L61.5 13.8 L56.6 18.3 L57.9 24.8 L52 21.6 L46.1 24.8 L47.4 18.3 L42.5 13.8 L49.1 13 Z"
              fill="url(#sapinStarFill)"
              stroke="#FFF8DC"
              strokeWidth="0.9"
              strokeLinejoin="round"
            />

            {/* Visage joyeux */}
            {/* Joues rosées */}
            <ellipse cx="41" cy="52" rx="4.2" ry="2.4" fill="#F4A6B8" fillOpacity="0.72" />
            <ellipse cx="63" cy="52" rx="4.2" ry="2.4" fill="#F4A6B8" fillOpacity="0.72" />
            {/* Yeux brillants */}
            <circle cx="44" cy="46.5" r="3.1" fill="#231218" />
            <circle cx="60" cy="46.5" r="3.1" fill="#231218" />
            <circle cx="45" cy="45.3" r="1.1" fill="#FFFFFF" />
            <circle cx="61" cy="45.3" r="1.1" fill="#FFFFFF" />
            {/* Sourire doux */}
            <path
              d="M47.5 52.5 Q52 56.5 56.5 52.5"
              stroke="#1E0E14"
              strokeWidth="2.1"
              strokeLinecap="round"
            />

            {/* Écharpe AFAURA */}
            <path
              d="M32 61 Q52 68 72 61"
              stroke="url(#sapinScarf)"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            <path
              d="M35 61.5 Q52 67.5 69 61.5"
              stroke="#F4C7D3"
              strokeOpacity="0.6"
              strokeWidth="1.3"
              strokeDasharray="3 3"
              strokeLinecap="round"
            />
            <path
              d="M60 63 L64 76 L57 77 L55 64 Z"
              fill="#7E1E3C"
              stroke="#F4C7D3"
              strokeOpacity="0.45"
              strokeWidth="0.8"
            />

            {/* Boules de Noël 3D */}
            <circle cx="35" cy="73" r="4.3" fill="url(#bouleRose)" />
            <circle cx="68" cy="76" r="4.1" fill="url(#bouleOr)" />
            <circle cx="32" cy="94" r="4.8" fill="url(#bouleOr)" />
            <circle cx="52" cy="91" r="4.6" fill="url(#bouleRose)" />
            <circle cx="72" cy="95" r="4.4" fill="url(#bouleRose)" />
          </svg>
        </div>
      </div>
    </div>
  );
}
