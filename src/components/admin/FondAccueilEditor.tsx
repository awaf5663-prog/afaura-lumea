import { ImagePlus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/src/components/ui/Button';
import { useToast } from '@/src/hooks/useToast';
import { IMAGE_ACCUEIL } from '@/src/hooks/useSiteImage';
import { compressImage } from '@/src/lib/image';
import { db } from '@/src/services';

/** Au-delà, la page d'accueil se paierait en secondes sur un réseau lent. */
const POIDS_MAX = 900_000;

/** Poids lisible — « 210 Ko » dit quelque chose, « 215040 » non. */
const enKo = (data: string) => `${Math.round((data.length * 3) / 4 / 1024)} Ko`;

/**
 * La photo d'arrière-plan de la page d'accueil.
 *
 * Elle ne passe pas par le bouton « Enregistrer les réglages » : elle est
 * rangée dans sa propre table, par son propre chemin, et s'enregistre donc
 * toute seule — comme l'alerte de commande.
 *
 * Elle est réduite dans le navigateur AVANT de partir : une photo de
 * téléphone pèse trois à huit mégaoctets, et la page d'accueil est la
 * première chose qu'une cliente télécharge. Le poids obtenu est affiché,
 * parce qu'un chiffre vaut mieux qu'une promesse.
 *
 * Sans photo, la page d'accueil garde son dégradé bordeaux — ce qui
 * s'affichait avant, et qui ne dépend d'aucun téléchargement.
 */
export function FondAccueilEditor() {
  const { notify } = useToast();
  const champ = useRef<HTMLInputElement | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [chargement, setChargement] = useState(true);
  const [occupe, setOccupe] = useState(false);

  useEffect(() => {
    let vivant = true;
    db.getSiteImage(IMAGE_ACCUEIL)
      .then((valeur) => vivant && setImage(valeur))
      .catch(() => vivant && setImage(null))
      .finally(() => vivant && setChargement(false));
    return () => {
      vivant = false;
    };
  }, []);

  const choisir = async (fichier: File | undefined) => {
    if (!fichier) return;
    setOccupe(true);
    try {
      /* 1600 px de large : la pleine largeur d'un grand écran, sans la
         démesure d'une photo d'appareil photo. */
      const reduite = await compressImage(fichier, 1600, 0.72);
      if (reduite.length > POIDS_MAX) {
        notify('Photo trop lourde même après réduction. Essayez-en une moins détaillée.', 'error');
        return;
      }
      await db.saveSiteImage(IMAGE_ACCUEIL, reduite);
      setImage(reduite);
      notify(`Photo d'arrière-plan enregistrée (${enKo(reduite)}).`);
    } catch (erreur) {
      notify(erreur instanceof Error ? erreur.message : "La photo n'a pas pu être enregistrée.", 'error');
    } finally {
      setOccupe(false);
      if (champ.current) champ.current.value = '';
    }
  };

  const retirer = async () => {
    setOccupe(true);
    try {
      await db.deleteSiteImage(IMAGE_ACCUEIL);
      setImage(null);
      notify("Photo retirée. L'accueil retrouve son dégradé.");
    } catch (erreur) {
      notify(erreur instanceof Error ? erreur.message : "La photo n'a pas pu être retirée.", 'error');
    } finally {
      setOccupe(false);
    }
  };

  return (
    <div>
      <p className="text-[12.5px] leading-relaxed text-stone">
        Elle s'affiche derrière le grand cadre bordeaux de la page d'accueil, sous un voile qui
        garde le texte lisible. Sans photo, le dégradé seul. La photo est réduite ici avant d'être
        envoyée, et elle n'est téléchargée que par la page d'accueil — les autres pages ne la
        voient jamais passer.
      </p>

      {chargement ? (
        <p className="mt-4 text-[13px] text-stone">Chargement…</p>
      ) : (
        <>
          {image && (
            <div className="mt-4">
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[--radius-md] border border-line bg-cream">
                <img src={image} alt="Arrière-plan de l'accueil" className="size-full object-cover" />
                {/* Le même voile que sur le site : ce qu'on voit ici est ce
                    que verra la cliente, pas la photo nue. */}
                <div
                  aria-hidden
                  className="absolute inset-0 bg-[linear-gradient(135deg,rgba(88,17,39,0.90),rgba(126,30,60,0.80)_45%,rgba(61,18,32,0.90))]"
                />
                <p className="absolute inset-x-0 bottom-0 p-3 font-serif text-[15px] text-white">
                  Bienvenue sur l'Espace AFAURA
                </p>
              </div>
              <p className="mt-2 text-[12px] text-stone">Poids envoyé : {enKo(image)}</p>
            </div>
          )}

          <input
            ref={champ}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => void choisir(e.target.files?.[0])}
          />

          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon={<ImagePlus className="size-4" />}
              loading={occupe}
              onClick={() => champ.current?.click()}
            >
              {image ? 'Changer la photo' : 'Choisir une photo'}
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
