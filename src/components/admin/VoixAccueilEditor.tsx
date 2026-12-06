import { Mic, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/src/components/ui/Button';
import { useToast } from '@/src/hooks/useToast';
import { SON_BIENVENUE } from '@/src/hooks/useSiteSon';
import { db } from '@/src/services';

/**
 * Même borne que dans le Worker, et pour la même raison : environ
 * 300 Ko, soit une trentaine de secondes de voix en mono. Largement au
 * -dessus d'un « bienvenue », bien en dessous de ce qui ferait attendre
 * un téléphone en 3G.
 */
const POIDS_MAX = 400_000;

const enKo = (data: string) => `${Math.round((data.length * 3) / 4 / 1024)} Ko`;

/**
 * ─────────────────────────────────────────────────────────────
 *  LA VOIX D'ACCUEIL
 * ─────────────────────────────────────────────────────────────
 *  Un fichier son déposé ici est joué sur l'écran d'entrée, pendant que
 *  le nom s'écrit.
 *
 *  LE LECTEUR CI-DESSOUS N'EST PAS UNE COQUETTERIE. Les téléphones ne
 *  lisent pas tous les mêmes formats : un enregistrement WhatsApp (.ogg)
 *  passe sur Android et pas toujours sur iPhone. Plutôt que de l'écrire
 *  en petits caractères, on donne le lecteur : si rien ne sort ici, rien
 *  ne sortira sur le site non plus, et il faut réenregistrer en m4a ou
 *  en mp3.
 *
 *  Aucune conversion n'est faite dans le navigateur : la boutique
 *  entendrait alors quelque chose que ses clientes n'entendent pas.
 */
export function VoixAccueilEditor() {
  const { notify } = useToast();
  const champ = useRef<HTMLInputElement | null>(null);
  const [son, setSon] = useState<string | null>(null);
  const [chargement, setChargement] = useState(true);
  const [occupe, setOccupe] = useState(false);

  useEffect(() => {
    let vivant = true;
    db.getSiteSon(SON_BIENVENUE)
      .then((valeur) => vivant && setSon(valeur))
      .catch(() => vivant && setSon(null))
      .finally(() => vivant && setChargement(false));
    return () => {
      vivant = false;
    };
  }, []);

  const choisir = async (fichier: File | undefined) => {
    if (!fichier) return;
    setOccupe(true);
    try {
      const data = await new Promise<string>((resoudre, rejeter) => {
        const lecteur = new FileReader();
        lecteur.onload = () => resoudre(String(lecteur.result));
        lecteur.onerror = () => rejeter(new Error('Fichier illisible.'));
        lecteur.readAsDataURL(fichier);
      });

      if (!data.startsWith('data:audio/')) {
        notify("Ce fichier n'est pas un son.", 'error');
        return;
      }
      if (data.length > POIDS_MAX) {
        notify(
          `Son trop lourd (${enKo(data)}). Gardez un enregistrement court — « Bienvenue » suffit.`,
          'error',
        );
        return;
      }

      await db.saveSiteSon(SON_BIENVENUE, data);
      setSon(data);
      notify(`Voix enregistrée (${enKo(data)}).`);
    } catch (erreur) {
      notify(
        erreur instanceof Error ? erreur.message : "La voix n'a pas pu être enregistrée.",
        'error',
      );
    } finally {
      setOccupe(false);
      if (champ.current) champ.current.value = '';
    }
  };

  const retirer = async () => {
    setOccupe(true);
    try {
      await db.deleteSiteSon(SON_BIENVENUE);
      setSon(null);
      notify("Voix retirée. L'écran d'entrée redevient silencieux.");
    } catch (erreur) {
      notify(erreur instanceof Error ? erreur.message : "La voix n'a pas pu être retirée.", 'error');
    } finally {
      setOccupe(false);
    }
  };

  return (
    <div>
      <p className="text-[12.5px] leading-relaxed text-stone">
        Un court message de bienvenue, joué pendant que le nom s'écrit à l'ouverture du site.
        Enregistrez-le avec votre téléphone — votre propre voix vaut mieux qu'une voix de
        synthèse. <strong className="font-medium text-ink">Deux à trois secondes suffisent.</strong>
      </p>

      {chargement ? (
        <p className="mt-4 text-[13px] text-stone">Chargement…</p>
      ) : (
        <>
          {son && (
            <div className="mt-4">
              <audio src={son} controls className="w-full max-w-sm" />
              <p className="mt-2 text-[12px] text-stone">
                Poids envoyé : {enKo(son)}. Si ce lecteur ne joue rien, les iPhone ne le liront pas
                non plus : réenregistrez en m4a ou en mp3.
              </p>
            </div>
          )}

          <input
            ref={champ}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => void choisir(e.target.files?.[0])}
          />

          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon={<Mic className="size-4" />}
              loading={occupe}
              onClick={() => champ.current?.click()}
            >
              {son ? 'Remplacer la voix' : 'Déposer la voix'}
            </Button>
            {son && (
              <Button
                size="sm"
                variant="ghost"
                icon={<Trash2 className="size-4" />}
                onClick={() => void retirer()}
              >
                Retirer
              </Button>
            )}
          </div>

          <p className="mt-4 rounded-[--radius-md] bg-cream px-3.5 py-3 text-[12px] leading-relaxed text-stone">
            <strong className="font-medium text-ink">À savoir :</strong> Chrome, Safari et les
            navigateurs des téléphones refusent qu'un site se mette à parler tout seul tant que la
            visiteuse n'a rien touché. C'est une règle d'Apple et de Google, pas un réglage d'ici.
            La voix passe donc souvent sur ordinateur et aux visites suivantes, et rarement à la
            toute première ouverture sur iPhone. Quand le navigateur refuse, le site reste
            simplement silencieux.
          </p>
        </>
      )}
    </div>
  );
}
