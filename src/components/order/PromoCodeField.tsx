import { useMemo, useState } from 'react';
import { BadgePercent, Check, X } from 'lucide-react';
import { describeEffect, explainCode, type PromotionContext } from '@/src/lib/pricing/promotions';
import { useSettings } from '@/src/hooks/useSettings';
import { cn } from '@/src/lib/cn';

/**
 * Saisie d'un code promo — restylée aux couleurs Espace AFAURA.
 */
export function PromoCodeField({
  value,
  onChange,
  context,
}: {
  value: string;
  onChange: (next: string) => void;
  context: Omit<PromotionContext, 'code'>;
}) {
  const { settings } = useSettings();
  const [touched, setTouched] = useState(false);

  const result = useMemo(
    () => explainCode(settings?.promotions ?? [], { ...context, code: value }),
    [settings?.promotions, context, value],
  );

  const applied = result && 'promotion' in result ? result.promotion : null;
  const problem = touched && result && 'reason' in result ? result.reason : null;

  return (
    <div className="rounded-2xl border border-[#F4C7D3]/80 bg-[#FAF3F4]/75 p-4">
      <label
        htmlFor="promo-code"
        className="flex items-center justify-between gap-2 text-[13px] font-semibold text-[#2D0D18]"
      >
        <span className="inline-flex items-center gap-2">
          <BadgePercent className="size-4 text-[#7E1E3C]" />
          <span>Code promotionnel</span>
        </span>
        <span className="text-[11.5px] font-normal text-[#6E4956]">Facultatif</span>
      </label>

      <div className="relative mt-2.5">
        <input
          id="promo-code"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={() => setTouched(true)}
          placeholder="Ex. RENTREE"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          className={cn(
            'w-full rounded-xl border bg-white py-2.5 pl-4 pr-10 text-[14.5px] font-semibold uppercase tracking-[0.08em] text-[#2D0D18] placeholder:font-normal placeholder:tracking-normal placeholder:text-[#8A6470]/70 focus:outline-none focus:ring-2',
            applied
              ? 'border-emerald-600 focus:border-emerald-600 focus:ring-emerald-600/15'
              : problem
                ? 'border-[#8a2f2f] focus:border-[#8a2f2f] focus:ring-[#8a2f2f]/15'
                : 'border-[#F4C7D3] focus:border-[#7E1E3C] focus:ring-[#7E1E3C]/15',
          )}
        />
        {value.trim() !== '' && (
          <span className="absolute right-3.5 top-1/2 -translate-y-1/2">
            {applied ? (
              <Check className="size-4 text-emerald-700" />
            ) : touched ? (
              <X className="size-4 text-[#8a2f2f]" />
            ) : null}
          </span>
        )}
      </div>

      {applied && (
        <p className="mt-2 flex items-center gap-1.5 text-[12.5px] font-medium text-emerald-700">
          <Check className="size-3.5 shrink-0" />
          <span>
            {applied.label} — {describeEffect(applied.effect)}.
          </span>
        </p>
      )}
      {problem && <p className="mt-2 text-[12.5px] text-[#8a2f2f]">{problem}</p>}
    </div>
  );
}
