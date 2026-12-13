import { cn } from '@/src/lib/cn';
import type { ProductVariantGroup } from '@/src/types';

interface Props {
  groups: ProductVariantGroup[];
  value: Record<string, string>;
  onChange: (next: Record<string, string>) => void;
  size?: 'sm' | 'md';
  layout?: 'grid' | 'wrap';
}

export function VariantPicker({ groups, value, onChange, size = 'md', layout }: Props) {
  if (groups.length === 0) return null;

  const useGrid = layout ? layout === 'grid' : size === 'md';

  return (
    <div className="min-w-0 space-y-5">
      {groups.map((group) => (
        <fieldset key={group.name} className="min-w-0">
          <legend className="mb-2.5 flex flex-wrap items-center gap-2 text-[13px] font-medium text-[#541225]">
            <span>{group.name}</span>
            {value[group.name] ? (
              <span className="font-semibold text-[#581127]">· {value[group.name]}</span>
            ) : null}
          </legend>
          <div className={cn(useGrid ? 'grid grid-cols-2 gap-2.5' : 'flex flex-wrap gap-2')}>
            {group.options.map((option) => {
              const selected = value[group.name] === option;
              const soldOut = (group.soldOutOptions ?? []).includes(option);
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={selected}
                  disabled={soldOut}
                  onClick={() => onChange({ ...value, [group.name]: option })}
                  className={cn(
                    'press min-w-0 max-w-full cursor-pointer rounded-full border font-medium transition-all text-center',
                    size === 'sm' ? 'px-3 py-1.5 text-[12.5px]' : 'min-h-[42px] px-4 py-2 text-[13px]',
                    useGrid && 'truncate',
                    soldOut
                      ? 'cursor-not-allowed border-[#E8DCE0] bg-[#FAF3F4] text-[#8A6470]/60 line-through'
                      : selected
                        ? 'border-[#581127] bg-[#581127] text-white shadow-xs'
                        : 'border-[#E8DCE0] bg-white text-[#2D0D18] hover:border-[#7E1E3C]/50',
                  )}
                >
                  {option}
                  {soldOut && <span className="ml-1.5 no-underline">· épuisé</span>}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
