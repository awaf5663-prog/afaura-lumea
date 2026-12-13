import { useEffect, useRef } from 'react';
import { cn } from '@/src/lib/cn';

/**
 * Galerie produit : grande vue propre + bande de vignettes horizontale dessous.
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
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const pending = useRef<number | null>(null);
  const bandeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const target = activeIndex * scroller.clientWidth;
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
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [activeIndex]);

  useEffect(() => {
    const bande = bandeRef.current;
    const vignette = bande?.children[activeIndex] as HTMLElement | undefined;
    if (!bande || !vignette) return;
    const gauche = vignette.offsetLeft;
    const droite = gauche + vignette.offsetWidth;
    const doux = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const aller = (left: number) => bande.scrollTo({ left, behavior: doux ? 'smooth' : 'auto' });
    if (gauche < bande.scrollLeft + 8) aller(gauche - 8);
    else if (droite > bande.scrollLeft + bande.clientWidth - 8)
      aller(droite - bande.clientWidth + 8);
  }, [activeIndex]);

  const handleScroll = () => {
    const scroller = scrollerRef.current;
    if (!scroller || scroller.clientWidth === 0) return;
    if (pending.current !== null) {
      if (Math.abs(scroller.scrollLeft - pending.current) < 8) pending.current = null;
      return;
    }
    const index = Math.round(scroller.scrollLeft / scroller.clientWidth);
    if (index !== activeIndex && index >= 0 && index < list.length) onIndexChange(index);
  };

  const handlePointerDown = () => {
    pending.current = null;
  };

  const single = list.length === 1;
  const points = !single && list.length <= 8;

  return (
    <div className="min-w-0">
      <div className="relative overflow-hidden rounded-[20px] border border-[#F4C7D3]/60 bg-white shadow-[0_12px_34px_-18px_rgba(88,17,39,0.14)]">
        <div
          ref={scrollerRef}
          onScroll={handleScroll}
          onPointerDown={handlePointerDown}
          className={cn(
            'no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain',
            single && 'overflow-x-hidden',
          )}
        >
          {list.map((image, index) => (
            <div
              key={`${image}-${index}`}
              className={cn(
                'w-full shrink-0 snap-center max-h-[58vh] sm:max-h-none md:max-h-[min(68vh,560px)]',
                cadrage === 'carre' ? 'isolate aspect-square bg-white' : 'aspect-[4/5] bg-[#FAF3F4]',
              )}
            >
              {image ? (
                <img
                  src={image}
                  alt={labels?.[index] ? `${alt} — ${labels[index]}` : alt}
                  className={cn(
                    'size-full',
                    cadrage === 'carre' ? 'object-contain p-4 mix-blend-multiply' : 'object-cover',
                  )}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  decoding="async"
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

        {points && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center md:hidden">
            <div className="flex items-center gap-1.5 rounded-full bg-[#2D0D18]/45 px-2.5 py-1.5 backdrop-blur-xs">
              {list.map((_, index) => (
                <span
                  key={index}
                  className={cn(
                    'block size-1.5 rounded-full transition-all duration-300',
                    index === activeIndex ? 'w-4 bg-white' : 'bg-white/55',
                  )}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {!single && (
        <div className="mt-3">
          <div ref={bandeRef} className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {list.map((image, index) => (
              <button
                key={`${image}-thumb-${index}`}
                type="button"
                onClick={() => onIndexChange(index)}
                aria-label={labels?.[index] ? `Voir ${labels[index]}` : `Voir la photo ${index + 1}`}
                aria-current={activeIndex === index}
                className={cn(
                  'press size-14 sm:size-16 shrink-0 cursor-pointer overflow-hidden rounded-[12px] border-2 bg-white transition-all',
                  activeIndex === index
                    ? 'border-[#581127] shadow-xs'
                    : 'border-[#E8DCE0] opacity-75 hover:opacity-100',
                )}
              >
                <img
                  src={image}
                  alt=""
                  className={cn(
                    'size-full',
                    cadrage === 'carre' ? 'bg-white object-contain p-1' : 'object-cover',
                  )}
                  loading="lazy"
                />
              </button>
            ))}
          </div>

          <p className="mt-1.5 text-[12px] tabular-nums text-[#8A6470]" aria-live="polite">
            {labels?.[activeIndex]
              ? `${labels[activeIndex]} · ${activeIndex + 1} / ${list.length}`
              : `Photo ${activeIndex + 1} / ${list.length}`}
          </p>
        </div>
      )}
    </div>
  );
}
