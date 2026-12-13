import { Check } from 'lucide-react';
import { cn } from '@/src/lib/cn';

interface Step {
  id: string;
  label: string;
  hint: string;
}

/** Timeline verticale : passé / étape en cours / à venir. */
export function StatusTimeline({
  steps,
  currentId,
  cancelled,
}: {
  steps: Step[];
  currentId: string;
  cancelled?: boolean;
}) {
  const currentIndex = steps.findIndex((s) => s.id === currentId);

  if (cancelled) {
    return (
      <div className="rounded-2xl border border-[#F4C7D3] bg-[#FAF3F4] p-5 text-[14px] text-[#3D1220]">
        Cette commande a été annulée. Écrivez-nous sur WhatsApp si c'est une erreur.
      </div>
    );
  }

  return (
    <ol className="relative">
      {steps.map((step, index) => {
        const done = index < currentIndex;
        const active = index === currentIndex;
        return (
          <li key={step.id} className="flex gap-4">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  'grid size-8 shrink-0 place-items-center rounded-full border text-[12px] font-semibold tabular-nums transition-colors',
                  done && 'border-[#581127] bg-[#581127] text-white',
                  active && 'border-[#7E1E3C] bg-[#FCE8EE] text-[#581127] shadow-xs',
                  !done && !active && 'border-[#E8DCE0] bg-white text-[#8A6470]',
                )}
              >
                {done ? <Check className="size-4" /> : index + 1}
              </span>
              {index < steps.length - 1 && (
                <span
                  className={cn('w-px flex-1', done ? 'bg-[#581127]/45' : 'bg-[#E8DCE0]')}
                  aria-hidden
                />
              )}
            </div>
            <div className={cn('pb-6', index === steps.length - 1 && 'pb-0')}>
              <p
                className={cn(
                  'text-[15px] leading-tight',
                  active
                    ? 'font-semibold text-[#581127]'
                    : done
                      ? 'font-medium text-[#2D0D18]'
                      : 'text-[#8A6470]',
                )}
              >
                {step.label}
              </p>
              {(active || done) && (
                <p className="mt-1 text-[12.5px] leading-relaxed text-[#541225]/80">{step.hint}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
