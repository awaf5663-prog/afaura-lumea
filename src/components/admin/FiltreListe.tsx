import { Search } from 'lucide-react';
import { cn } from '@/src/lib/cn';

/** Cherche sans se soucier des accents ni de la casse. */
export const sansAccent = (texte: string) =>
  texte
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/**
 * Une barre « chercher + filtrer », partagée par les listes de
 * l'administration.
 *
 * Elle ne change rien aux données : elle décide seulement de ce qui
 * s'affiche. Les accents sont ignorés — personne ne les tape sur un
 * clavier de téléphone quand il cherche vite.
 */
export function FiltreListe<T extends string>({
  recherche,
  onRecherche,
  placeholder,
  filtres,
  filtre,
  onFiltre,
  comptes,
  resultat,
}: {
  recherche: string;
  onRecherche: (valeur: string) => void;
  placeholder: string;
  filtres: readonly { readonly id: T; readonly label: string }[];
  filtre: T;
  onFiltre: (valeur: T) => void;
  comptes: Record<string, number>;
  /** « 3 sur 17 », affiché seulement quand un filtre est posé. */
  resultat?: string;
}) {
  return (
    <div className="mt-5">
      <label className="relative block">
        <span className="sr-only">{placeholder}</span>
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#7E1E3C]/70"
        />
        <input
          type="search"
          value={recherche}
          onChange={(e) => onRecherche(e.target.value)}
          placeholder={placeholder}
          className="h-11 w-full rounded-full border border-[#F4C7D3] bg-white pl-10 pr-4 text-[15px] text-[#3D1220] shadow-2xs outline-none transition-colors placeholder:text-[#8a6470] focus:border-[#7E1E3C] focus:ring-2 focus:ring-[#FCE8EE]"
        />
      </label>

      <div className="no-scrollbar -mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        {filtres.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onFiltre(item.id)}
            aria-pressed={filtre === item.id}
            className={cn(
              'press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium transition-all',
              filtre === item.id
                ? 'bg-[#7E1E3C] text-white shadow-[0_6px_14px_-4px_rgba(126,30,60,0.45)]'
                : 'border border-[#F4C7D3]/80 bg-white text-[#541225] hover:bg-[#FCE8EE]',
            )}
          >
            {item.label}
            <span className="text-[11px] tabular-nums opacity-75">{comptes[item.id] ?? 0}</span>
          </button>
        ))}
      </div>

      {resultat && <p className="mt-3 text-[12.5px] font-medium text-[#7E1E3C]">{resultat}</p>}
    </div>
  );
}
