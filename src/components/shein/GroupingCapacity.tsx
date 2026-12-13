import { CalendarClock, CheckCircle2, Users } from 'lucide-react';
import { groupingCount, groupingFillRate } from '@/src/hooks/useGroupings';
import { cn } from '@/src/lib/cn';
import { formatDate } from '@/src/lib/format';
import { groupingWindow } from '@/src/lib/groupingWindow';
import type { Grouping, StoreSettings } from '@/src/types';

/**
 * Bloc « prochain groupage » côté cliente.
 * N'affiche que ce qui la concerne : places, date, disponibilité.
 * Jamais les coûts, les marges ni le seuil de rentabilité.
 */
export function GroupingCapacity({
  grouping,
  settings,
  compact,
}: {
  grouping: Grouping | null;
  /** Sert de repli quand aucun groupage n'est ouvert. */
  settings?: StoreSettings | null;
  compact?: boolean;
}) {
  if (!grouping) {
    // Aucun groupage ouvert : la boutique peut tout de même avoir annoncé les
    // dates du prochain dans ses réglages. Autant les dire.
    const repli = groupingWindow(null, settings);
    if (repli.phase === 'avant' || repli.phase === 'ouvert') {
      return (
        <div className="card-3d p-5">
          <p className="eyebrow inline-flex items-center gap-1.5">
            <CalendarClock className="size-3.5" /> Prochain groupage
          </p>
          <p className="mt-2 text-[14px] leading-relaxed text-graphite">
            {repli.start && repli.end ? (
              <>
                Inscriptions du <strong className="font-medium">{formatDate(repli.start)}</strong> au{' '}
                <strong className="font-medium">{formatDate(repli.end)}</strong>.
              </>
            ) : repli.end ? (
              <>
                Inscriptions ouvertes jusqu'au{' '}
                <strong className="font-medium">{formatDate(repli.end)}</strong>.
              </>
            ) : (
              <>
                Les inscriptions ouvrent le{' '}
                <strong className="font-medium">{formatDate(repli.start)}</strong>.
              </>
            )}{' '}
            Envoyez votre demande : elle sera rattachée à ce départ.
          </p>
        </div>
      );
    }
  }

  if (!grouping) {
    return (
      <div className="card-3d p-5">
        <p className="eyebrow">Prochain groupage</p>
        <p className="mt-2 text-[14px] leading-relaxed text-graphite">
          Aucun départ n'est ouvert pour le moment. Envoyez votre demande : elle sera intégrée au
          prochain groupage et vous recevrez la date dès qu'elle est fixée.
        </p>
      </div>
    );
  }

  const count = groupingCount(grouping);
  const rate = groupingFillRate(grouping);
  const remaining = Math.max(0, grouping.maxOrders - count);
  const isFull = remaining === 0 || grouping.status === 'full';
  const segments = Math.min(grouping.maxOrders, 20);
  const filledSegments = Math.round((rate / 100) * segments);

  return (
    <div className="card-3d overflow-hidden">
      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-white',
          isFull
            ? 'bg-gradient-to-r from-[#3D1220] to-[#581127]'
            : 'bg-gradient-to-r from-[#581127] via-[#7E1E3C] to-[#D67A96]',
        )}
      >
        <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#FCE8EE]">
          <Users className="size-3.5" />
          {isFull ? 'Groupage complet' : 'Groupage ouvert'}
        </p>
        {grouping.destination && (
          <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-white">
            {grouping.destination}
          </span>
        )}
      </div>

      <div className="p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <p className="font-display text-[26px] leading-none text-[#2D0D18]">
            {count} / {grouping.maxOrders}
            <span className="ml-2 font-sans text-[14px] text-[#8A6470]">commandes</span>
          </p>
        </div>

      <div className="mt-4" role="img" aria-label={`Groupage rempli à ${rate} %`}>
        <div className="flex gap-[3px]">
          {Array.from({ length: segments }).map((_, index) => (
            <span
              key={index}
              className={cn(
                'h-2.5 flex-1 rounded-[2px] transition-colors duration-500',
                index < filledSegments ? (isFull ? 'bg-rosedark' : 'bg-mauve') : 'bg-sand',
              )}
            />
          ))}
        </div>
      </div>

      <p className="mt-3 text-[13.5px]">
        {isFull ? (
          <span className="inline-flex items-center gap-2 font-medium text-mauve">
            <CheckCircle2 className="size-4" /> Groupage complet
          </span>
        ) : (
          <span className="text-graphite">
            <span className="font-medium">
              {remaining} place{remaining > 1 ? 's' : ''} restante{remaining > 1 ? 's' : ''}
            </span>{' '}
            sur ce départ.
          </span>
        )}
      </p>

      {isFull && (
        <p className="mt-1.5 text-[12.5px] text-stone">
          Les nouvelles demandes sont enregistrées pour le départ suivant, dont la date vous est
          communiquée sur WhatsApp.
        </p>
      )}

      {!compact && !isFull && (grouping.openingDate || grouping.closingDate) && (
        <p className="mt-3 inline-flex items-center gap-2 text-[12.5px] text-stone">
          <CalendarClock className="size-3.5" />
          {grouping.openingDate && grouping.closingDate
            ? `Inscriptions du ${formatDate(grouping.openingDate)} au ${formatDate(grouping.closingDate)}`
            : grouping.closingDate
              ? `Clôture des inscriptions le ${formatDate(grouping.closingDate)}`
              : `Inscriptions ouvertes depuis le ${formatDate(grouping.openingDate)}`}
        </p>
      )}

      {grouping.minOrders > 0 && count < grouping.minOrders && !isFull && (
        <p className="mt-3 rounded-[--radius-sm] bg-cream/70 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-graphite">
          Ce départ part à partir de {grouping.minOrders} commandes. En dessous, nous vous prévenons
          et votre demande bascule sur le groupage suivant — sans rien payer entre-temps.
        </p>
      )}
      </div>
    </div>
  );
}
