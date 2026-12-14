import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/src/lib/cn';

/**
 * Galerie produit grand format :
 * - Appuyer / toucher directement la grande photo fait défiler à la suivante.
 * - Glissement horizontal fluide + flèches gauche/droite + indicateurs visuels.
 * - Sans bande de petites miniatures encombrantes en bas sur mobile.
 */
export function Gallery({
  images,
  alt,
  labels,
  activeIndex,
  onIndexChange,
  cadrage = 'portrait',
}: {
  images: string[];
  alt: string;
  cadrage?: 'portrait' | 'carre';
  labels?: string[];
  activeIndex: number;
  onIndexChange: (index: number) => void;
}) {
  const list = images.length > 0 ? images : [''];
  const safeIndex = Math.min(Math.max(0, activeIndex), list.length - 1);
  const [failed, setFailed] = useState<Record<number, boolean>>({});
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const pending = useRef<number | null>(null);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setFailed({});
  }, [images]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const target = safeIndex * scroller.clientWidth;
    const distance = Math.abs(scroller.scrollLeft - target);
    if (distance < 8) {
      pending.current = null;
      return;
    }
    pending.current = target;
    const smooth = distance <= scroller.clientWidth * 2;
    scroller.scrollTo({ left: target, behavior: smooth ? 'smooth' : 'auto' });
    const timer = window.setTimeout(() => {
      pending.current = null;
    }, 900);
    return () => window.clearTimeout(timer);
  }, [safeIndex]);

  const handleScroll = () => {
    const scroller = scrollerRef.current;
    if (!scroller || scroller.clientWidth === 0) return;
    if (pending.current !== null) {
      if (Math.abs(scroller.scrollLeft - pending.current) < 8) pending.current = null;
      return;
    }
    const index = Math.round(scroller.scrollLeft / scroller.clientWidth);
    if (index !== safeIndex && index >= 0 && index < list.length) onIndexChange(index);
  };

  const single = list.length <= 1;

  const goTo = (index: number) => {
    const next = ((index % list.length) + list.length) % list.length;
    pending.current = null;
    onIndexChange(next);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    pending.current = null;
    pointerStart.current = { x: e.clientX, y: e.clientY };
  };

  const handleTapAdvance = (e: React.MouseEvent) => {
    if (single) return;
    if (e.detail !== 0 && pointerStart.current) {
      const dx = Math.abs(e.clientX - pointerStart.current.x);
      const dy = Math.abs(e.clientY - pointerStart.current.y);
      if (dx > 12 || dy > 12) return;
    }
    goTo(safeIndex + 1);
  };

  const currentLabel = labels?.[safeIndex];

  return (
    <div className="w-full min-w-0">
      <div
        onClick={handleTapAdvance}
        className={cn(
          'group relative w-full overflow-hidden rounded-[22px] border border-[#F4C7D3]/70 bg-white shadow-[0_14px_36px_-18px_rgba(88,17,39,0.16)]',
          !single && 'cursor-pointer select-none',
        )}
      >
        <div
          ref={scrollerRef}
          onScroll={handleScroll}
          onPointerDown={handlePointerDown}
          className={cn(
            'no-scrollbar flex w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain',
            single && 'overflow-x-hidden',
          )}
        >
          {list.map((image, index) => (
            <div
              key={`${image}-${index}`}
              className={cn(
                'w-full shrink-0 snap-center',
                cadrage === 'carre'
                  ? 'isolate aspect-square bg-white'
                  : 'aspect-[4/5] max-h-[66vh] bg-[#FAF3F4] sm:max-h-[min(70vh,580px)]',
              )}
            >
              {image && !failed[index] ? (
                <img
                  src={image}
                  alt={labels?.[index] ? `${alt} — ${labels[index]}` : alt}
                  onError={() => setFailed((prev) => ({ ...prev, [index]: true }))}
                  className={cn(
                    'size-full',
                    cadrage === 'carre' ? 'object-contain p-4 mix-blend-multiply' : 'object-cover',
                  )}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  draggable={false}
                />
              ) : (
                <div className="grid size-full place-items-center bg-[#FAF3F4] px-6 text-center">
                  <span className="font-display text-[20px] leading-tight text-[#581127]">{alt}</span>
                </div>
              )}
            </div>
          ))}
        </div>

        {!single && (
          <>
            {/* Flèches discrètes pour naviguer en un clic */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goTo(safeIndex - 1);
              }}
              aria-label="Photo précédente"
              className="press absolute left-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full border border-white/60 bg-white/85 text-[#581127] shadow-md backdrop-blur-xs transition-transform hover:scale-105"
            >
              <ChevronLeft className="size-4.5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goTo(safeIndex + 1);
              }}
              aria-label="Photo suivante"
              className="press absolute right-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full border border-white/60 bg-white/85 text-[#581127] shadow-md backdrop-blur-xs transition-transform hover:scale-105"
            >
              <ChevronRight className="size-4.5" />
            </button>

            {/* Compteur + modèle affiché directement sur la grande vue */}
            <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-col items-center gap-2">
              {currentLabel && (
                <div className="max-w-full truncate rounded-full bg-[#3D1220]/80 px-3.5 py-1 text-[12px] font-medium text-white shadow-sm backdrop-blur-xs">
                  {currentLabel} · {safeIndex + 1} / {list.length}
                </div>
              )}
              <div className="flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full bg-[#2D0D18]/50 px-3 py-1.5 backdrop-blur-xs">
                {list.map((_, index) => (
                  <span
                    key={index}
                    className={cn(
                      'block h-1.5 rounded-full transition-all duration-300',
                      index === safeIndex ? 'w-4 bg-white' : 'w-1.5 bg-white/55',
                    )}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {!single && (
        <p className="mt-2 text-center text-[12px] text-[#8A6470]" aria-live="polite">
          Appuyez sur la photo pour voir la suivante · {safeIndex + 1} / {list.length}
        </p>
      )}
    </div>
  );
}
