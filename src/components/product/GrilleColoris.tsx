import { useEffect, useState } from 'react';
import { cn } from '@/src/lib/cn';

/**
 * ─────────────────────────────────────────────────────────────
 *  LA PLANCHE DES COLORIS
 * ─────────────────────────────────────────────────────────────
 *  Chaque teinte sur sa vignette, avec son nom dessous — la planche
 *  qu'on envoie en message privé, mais dans la fiche, et cliquable.
 *
 *  POURQUOI ÇA REMPLACE DES PASTILLES DE TEXTE. « BORDEAUX » écrit dans
 *  une pastille ne dit pas si le bordeaux tire sur le prune ou sur le
 *  rouge. La photo le dit. Les pastilles restent dessous pour les
 *  groupes sans photo — une taille n'a rien à montrer.
 *
 *  LA TEINTE DU FOND EST LUE DANS LA PHOTO, pas saisie à la main. La
 *  boutique ajoute une photo, le carreau se teinte tout seul : un
 *  réglage de plus par coloris serait un réglage de plus à oublier.
 *  Si la lecture échoue — une photo servie par un autre domaine refuse
 *  d'être relue —, le carreau garde le crème de la maison et personne
 *  ne voit la différence.
 */

export interface Coloris {
  /** La valeur de l'option, telle qu'enregistrée. */
  cle: string;
  /** Ce qui s'affiche sous la vignette. */
  nom: string;
  /** La photo de l'article dans cette teinte. */
  photo?: string;
  /** Teinte moyenne connue d'avance (nuancier). Sinon elle est lue. */
  teinte?: string;
  epuise?: boolean;
}

/**
 * La couleur moyenne d'une photo, en évitant les bords.
 *
 * Les bords d'une photo de catalogue sont le fond du studio, pas le
 * vêtement : une cape noire sur fond blanc donnerait un carreau blanc.
 * On ne lit donc que le cœur de l'image.
 */
interface LecturePhoto {
  teinte: string;
  /** La photo est détourée : le vêtement flotte, il n'y a pas de décor. */
  detoure: boolean;
}

function moyenne(image: HTMLImageElement): LecturePhoto | null {
  try {
    const COTE = 24;
    const toile = document.createElement('canvas');
    toile.width = COTE;
    toile.height = COTE;
    const c = toile.getContext('2d', { willReadFrequently: true });
    if (!c) return null;
    c.drawImage(image, 0, 0, COTE, COTE);
    const d = c.getImageData(0, 0, COTE, COTE).data;

    let r = 0;
    let v = 0;
    let b = 0;
    let n = 0;
    const marge = Math.round(COTE * 0.25);
    for (let y = marge; y < COTE - marge; y += 1) {
      for (let x = marge; x < COTE - marge; x += 1) {
        const i = (y * COTE + x) * 4;
        if ((d[i + 3] ?? 0) < 200) continue; // pixel transparent
        r += d[i] ?? 0;
        v += d[i + 1] ?? 0;
        b += d[i + 2] ?? 0;
        n += 1;
      }
    }
    if (!n) return null;

    /*
     * DÉTOURÉE OU NON : la vignette ne se compose pas pareil.
     *
     * Une photo détourée — le vêtement seul, sur rien — doit flotter au
     * milieu du carreau teinté, comme sur une planche de coloris. Une
     * photo de studio, avec son décor, doit au contraire remplir le
     * carreau : la laisser flotter montrerait surtout du vide, et le
     * décor par-dessus la teinte ferait deux fonds l'un sur l'autre.
     *
     * On compte les pixels transparents sur TOUT le carré, bords
     * compris : c'est là qu'un détourage se voit.
     */
    let transparents = 0;
    for (let i = 3; i < d.length; i += 4) if ((d[i] ?? 0) < 32) transparents += 1;
    const detoure = transparents > COTE * COTE * 0.15;

    return {
      teinte: `rgb(${Math.round(r / n)}, ${Math.round(v / n)}, ${Math.round(b / n)})`,
      detoure,
    };
  } catch {
    /* Photo d'un autre domaine : la relire est interdite. Tant pis. */
    return null;
  }
}

function useTeintes(coloris: Coloris[]): Record<string, LecturePhoto> {
  const [teintes, setTeintes] = useState<Record<string, LecturePhoto>>({});

  useEffect(() => {
    let vivant = true;
    const aLire = coloris.filter((c) => c.photo && !c.teinte);
    if (aLire.length === 0) return;

    aLire.forEach((c) => {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => {
        const lu = moyenne(image);
        if (vivant && lu) setTeintes((precedent) => ({ ...precedent, [c.cle]: lu }));
      };
      image.src = c.photo!;
    });

    return () => {
      vivant = false;
    };
    /* La liste est reconstruite à chaque rendu ; seules les clés comptent. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coloris.map((c) => c.cle + (c.photo ? '1' : '0')).join('|')]);

  return teintes;
}

export function GrilleColoris({
  titre,
  coloris,
  valeur,
  onChange,
}: {
  titre: string;
  coloris: Coloris[];
  valeur?: string;
  onChange: (cle: string) => void;
}) {
  const teintes = useTeintes(coloris);
  if (coloris.length === 0) return null;

  return (
    <fieldset>
      <legend className="eyebrow mb-3">{titre}</legend>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {coloris.map((c) => {
          const choisi = valeur === c.cle;
          const lu = teintes[c.cle];
          const teinte = c.teinte ?? lu?.teinte;
          return (
            <button
              key={c.cle}
              type="button"
              aria-pressed={choisi}
              disabled={c.epuise}
              onClick={() => onChange(c.cle)}
              className={cn(
                'press group text-left',
                c.epuise ? 'cursor-not-allowed' : 'cursor-pointer',
              )}
            >
              <span
                className={cn(
                  'relative block aspect-square overflow-hidden rounded-[--radius-md] border transition-all',
                  choisi
                    ? 'border-rosedark ring-2 ring-rosedark/35'
                    : 'border-line group-hover:border-mauve/50',
                )}
                style={{
                  /* Très dilué : la vignette doit rappeler la teinte, pas
                     rivaliser avec le vêtement qu'elle présente. */
                  backgroundColor: teinte
                    ? `color-mix(in srgb, ${teinte} 14%, #FAF3F4)`
                    : '#FAF3F4',
                }}
              >
                {c.photo ? (
                  <img
                    src={c.photo}
                    alt=""
                    loading="lazy"
                    className={cn(
                      'size-full transition-transform duration-300',
                      lu?.detoure ? 'scale-90 object-contain' : 'object-cover',
                      c.epuise ? 'opacity-45' : 'group-hover:scale-[1.04]',
                    )}
                  />
                ) : (
                  /* Pas de photo pour cette teinte : un aplat vaut mieux
                     qu'un carreau vide, et mieux qu'une photo d'à côté. */
                  <span
                    aria-hidden
                    className="absolute inset-6 rounded-[--radius-sm]"
                    style={{ backgroundColor: teinte ?? '#E9DDE1' }}
                  />
                )}

                {c.epuise && (
                  <span className="absolute inset-x-0 bottom-0 bg-ink/70 py-1 text-center text-[10.5px] font-semibold uppercase tracking-wider text-ivory">
                    Épuisé
                  </span>
                )}
              </span>

              <span
                className={cn(
                  'mt-2 block font-serif text-[14px] font-semibold uppercase tracking-wide',
                  c.epuise ? 'text-stone line-through' : 'text-ink',
                )}
              >
                {c.nom}
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
