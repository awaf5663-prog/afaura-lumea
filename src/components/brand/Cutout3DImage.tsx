import { useEffect, useState } from 'react';
import { cn } from '@/src/lib/cn';

const cutoutCache = new Map<string, string>();
const inFlight = new Map<string, Promise<string>>();

/**
 * Détourage réel côté navigateur : part des 4 bords de l'image studio et retire
 * par propagation (flood-fill BFS) le fond blanc/gris clair extérieur sans jamais
 * toucher aux reflets blancs internes (yeux, écrans, texte sur les colis), puis
 * adoucit la bordure d'un pixel pour un rendu net sur n'importe quel arrière-plan.
 */
function processWhiteCutout(src: string): Promise<string> {
  const cached = cutoutCache.get(src);
  if (cached) return Promise.resolve(cached);

  const existing = inFlight.get(src);
  if (existing) return existing;

  const job = new Promise<string>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (!w || !h) {
          resolve(src);
          return;
        }
        const maxDim = 640;
        const scale = Math.min(1, maxDim / Math.max(w, h));
        const cw = Math.max(1, Math.round(w * scale));
        const ch = Math.max(1, Math.round(h * scale));

        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, cw, ch);
        const imageData = ctx.getImageData(0, 0, cw, ch);
        const data = imageData.data;
        const total = cw * ch;

        const isBackdrop = (idx: number): boolean => {
          const off = idx * 4;
          const r = data[off];
          const g = data[off + 1];
          const b = data[off + 2];
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const lum = (r + g + b) / 3;
          // Fond blanc studio ou ombre très pâle neutre en périphérie
          return lum >= 228 && min >= 215 && max - min <= 26;
        };

        const visited = new Uint8Array(total);
        const bgMask = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const pushIfBg = (x: number, y: number) => {
          if (x < 0 || x >= cw || y < 0 || y >= ch) return;
          const idx = y * cw + x;
          if (visited[idx]) return;
          visited[idx] = 1;
          if (isBackdrop(idx)) {
            bgMask[idx] = 1;
            queue[tail++] = idx;
          }
        };

        // Amorçage strict depuis les 4 bords extérieurs
        for (let x = 0; x < cw; x++) {
          pushIfBg(x, 0);
          pushIfBg(x, ch - 1);
        }
        for (let y = 1; y < ch - 1; y++) {
          pushIfBg(0, y);
          pushIfBg(cw - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          const x = idx % cw;
          const y = (idx - x) / cw;
          pushIfBg(x + 1, y);
          pushIfBg(x - 1, y);
          pushIfBg(x, y + 1);
          pushIfBg(x, y - 1);
        }

        // Application de la transparence réelle + lissage doux sur la bordure
        for (let i = 0; i < total; i++) {
          const off = i * 4;
          if (bgMask[i]) {
            data[off + 3] = 0;
            continue;
          }

          const x = i % cw;
          const y = (i - x) / cw;
          let bgNeighbors = 0;
          if (x > 0 && bgMask[i - 1]) bgNeighbors++;
          if (x < cw - 1 && bgMask[i + 1]) bgNeighbors++;
          if (y > 0 && bgMask[i - cw]) bgNeighbors++;
          if (y < ch - 1 && bgMask[i + cw]) bgNeighbors++;

          if (bgNeighbors > 0) {
            const r = data[off];
            const g = data[off + 1];
            const b = data[off + 2];
            const lum = (r + g + b) / 3;
            const min = Math.min(r, g, b);
            const max = Math.max(r, g, b);
            if (lum > 195 && min > 175 && max - min < 32) {
              const factor = Math.max(0.18, 1 - bgNeighbors * 0.22);
              data[off + 3] = Math.round(data[off + 3] * factor);
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);
        const pngUrl = canvas.toDataURL('image/png');
        cutoutCache.set(src, pngUrl);
        resolve(pngUrl);
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  }).finally(() => {
    inFlight.delete(src);
  });

  inFlight.set(src, job);
  return job;
}

/**
 * Image 3D détourée dynamiquement avec véritable canal alpha transparent :
 * supprime tout arrière-plan blanc/studio pour flotter directement sur le site.
 */
export function Cutout3DImage({
  src,
  alt = '',
  className,
}: {
  src: string;
  alt?: string;
  className?: string;
}) {
  const [cutoutSrc, setCutoutSrc] = useState<string | null>(() => cutoutCache.get(src) ?? null);

  useEffect(() => {
    let cancelled = false;
    const cached = cutoutCache.get(src);
    if (cached) {
      setCutoutSrc(cached);
      return;
    }
    void processWhiteCutout(src).then((result) => {
      if (!cancelled) setCutoutSrc(result);
    });
    return () => {
      cancelled = true;
    };
  }, [src]);

  return (
    <img
      src={cutoutSrc ?? src}
      alt={alt}
      referrerPolicy="no-referrer"
      className={cn(
        cutoutSrc ? 'opacity-100' : 'opacity-0 mix-blend-multiply',
        'transition-opacity duration-200',
        className,
      )}
    />
  );
}
