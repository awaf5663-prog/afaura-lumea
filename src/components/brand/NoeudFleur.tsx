/** Petit nœud satiné rose crème couronné d'une fleur à 5 pétales. */
export function NoeudFleur({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 34" className={className} fill="none" aria-hidden="true">
      {/* Petits pans du ruban */}
      <path
        d="M36 18 C32 24, 27 28, 22 30 C25 26, 28 21, 32 17 Z"
        fill="#F4C7D3"
        stroke="#DF92A6"
        strokeWidth="0.9"
      />
      <path
        d="M44 18 C48 24, 53 28, 58 30 C55 26, 52 21, 48 17 Z"
        fill="#F4C7D3"
        stroke="#DF92A6"
        strokeWidth="0.9"
      />
      {/* Boucles du nœud */}
      <path
        d="M35 16 C25 8, 12 10, 14 18 C16 24, 28 22, 35 18 Z"
        fill="#FCE8EE"
        stroke="#DF92A6"
        strokeWidth="1"
      />
      <path
        d="M45 16 C55 8, 68 10, 66 18 C64 24, 52 22, 45 18 Z"
        fill="#FCE8EE"
        stroke="#DF92A6"
        strokeWidth="1"
      />
      {/* Plis intérieurs des boucles */}
      <path d="M33 17 C27 14, 22 15, 20 17" stroke="#DF92A6" strokeWidth="0.9" strokeLinecap="round" />
      <path d="M47 17 C53 14, 58 15, 60 17" stroke="#DF92A6" strokeWidth="0.9" strokeLinecap="round" />
      {/* Petites feuilles discrètes */}
      <path d="M34 12 C30 7, 26 7, 25 10 C28 11, 31 12, 34 12 Z" fill="#9BBFA5" />
      <path d="M46 12 C50 7, 54 7, 55 10 C52 11, 49 12, 46 12 Z" fill="#9BBFA5" />
      {/* Fleur unique centrale à 5 pétales */}
      <circle cx="40" cy="9.5" r="3.4" fill="#FFF7F9" stroke="#DF92A6" strokeWidth="0.8" />
      <circle cx="45.2" cy="13.2" r="3.4" fill="#FCE8EE" stroke="#DF92A6" strokeWidth="0.8" />
      <circle cx="43.2" cy="19.2" r="3.4" fill="#FFF7F9" stroke="#DF92A6" strokeWidth="0.8" />
      <circle cx="36.8" cy="19.2" r="3.4" fill="#FCE8EE" stroke="#DF92A6" strokeWidth="0.8" />
      <circle cx="34.8" cy="13.2" r="3.4" fill="#FFF7F9" stroke="#DF92A6" strokeWidth="0.8" />
      {/* Cœur de la fleur */}
      <circle cx="40" cy="15" r="2.7" fill="#7E1E3C" />
      <circle cx="39.3" cy="14.3" r="0.9" fill="#FFF7F9" />
    </svg>
  );
}
