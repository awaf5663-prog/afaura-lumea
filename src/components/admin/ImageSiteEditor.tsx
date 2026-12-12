import { ImagePlus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/src/components/ui/Button';
import { majSiteImage } from '@/src/hooks/useSiteImage';
import { useToast } from '@/src/hooks/useToast';
import { compressImage } from '@/src/lib/image';
import { db } from '@/src/services';

/** Au-delà, la page se paierait en secondes sur un réseau lent. */
const POIDS_MAX = 900_000;

/** Poids lisible — « 210 Ko » dit quelque chose, « 215040 » non. */
const enKo = (data: string) => `${Math.round((data.length * 3) / 4 / 1024)} Ko`;

export function ImageSiteEditor({
  cle,
  explication,
  intituleVide,
  intitulePlein,
  largeurMax = 1600,
  rogner = true,
  preserverTransparence = false,
  apercu,
}: {
  cle: string;
  explication: string;
  intituleVide: string;
  intitulePlein: string;
  /** Côté le plus long après réduction. Un logo n'a pas besoin de 1600 px. */
  largeurMax?: number;
  /** Désactiver pour les logos et photos déjà cadrées. */
  rogner?: boolean;
  /** Garder le fond transparent (logos PNG/WebP). */
  preserverTransparence?: boolean;
  /** Comment montrer le résultat : chaque emplacement se regarde autrement. */
  apercu: (image: string) => React.ReactNode;
}) {
  const { notify } = useToast();
  const champ = useRef<HTMLInputElement | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [chargement, setChargement] = useState(true);
  const [occupe, setOccupe] = useState(false);

  useEffect(() => {
    let vivant = true;
    db.getSiteImage(cle)
      .then((valeur) => vivant && setImage(valeur))
      .catch(() => vivant && setImage(null))
      .finally(() => vivant && setChargement(false));
    return () => {
      vivant = false;
    };
  }, [cle]);

  const choisir = async (fichier: File | undefined) => {
    if (!fichier) return;
    setOccupe(true);
    try {
      const reduite = await compressImage(fichier, largeurMax, 0.78, {
        rogner,
        preserverTransparence,
      });
      if (reduite.length > POIDS_MAX) {
        notify('Image trop lourde même après réduction. Essayez-en une moins détaillée.', 'error');
        return;
      }
      await db.saveSiteImage(cle, reduite);
      setImage(reduite);
      majSiteImage(cle, reduite);
      notify(`Image enregistrée (${enKo(reduite)}).`);
    } catch (erreur) {
      notify(erreur instanceof Error ? erreur.message : "L'image n'a pas pu être enregistrée.", 'error');
    } finally {
      setOccupe(false);
      if (champ.current) champ.current.value = '';
    }
  };

  const retirer = async () => {
    setOccupe(true);
    try {
      await db.deleteSiteImage(cle);
      setImage(null);
      majSiteImage(cle, null);
      notify("Image retirée. Le site reprend celle d'origine.");
    } catch (erreur) {
      notify(erreur instanceof Error ? erreur.message : "L'image n'a pas pu être retirée.", 'error');
    } finally {
      setOccupe(false);
    }
  };

  return (
    <div>
      {explication && <p className="text-[12.5px] leading-relaxed text-stone">{explication}</p>}

      {chargement ? (
        <p className="mt-4 text-[13px] text-stone">Chargement…</p>
      ) : (
        <>
          {image && (
            <div className={explication ? 'mt-4' : 'mt-2'}>
              {apercu(image)}
              <p className="mt-2 text-[12px] text-stone">Poids envoyé : {enKo(image)}</p>
            </div>
          )}

          <input
            ref={champ}
            type="file"
            accept={preserverTransparence ? 'image/png,image/webp,image/*' : 'image/*'}
            className="hidden"
            onChange={(e) => void choisir(e.target.files?.[0])}
          />

          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon={<ImagePlus className="size-4" />}
              loading={occupe}
              onClick={() => champ.current?.click()}
            >
              {image ? intitulePlein : intituleVide}
            </Button>
            {image && (
              <Button size="sm" variant="ghost" icon={<Trash2 className="size-4" />} onClick={() => void retirer()}>
                Retirer
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
