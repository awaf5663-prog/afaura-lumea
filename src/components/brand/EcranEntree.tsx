import { useEffect, useRef, useState } from 'react';
import { VolumeX } from 'lucide-react';
import { cn } from '@/src/lib/cn';
import { SON_BIENVENUE, couperLeSon, demanderSon, sonCoupe } from '@/src/hooks/useSiteSon';

/** Le nom s'écrit une fois par visite, pas à chaque page ouverte. */
const CLE = 'lumea.entree.v1';

const NOM = 'Afaura';
/** Cadence d'écriture : une lettre toutes les 90 ms. */
const PAS = 90;
/** Temps de lecture une fois le nom écrit. */
const REPOS = 340;
/** Durée du fondu de sortie — la même que dans .entree-sortie. */
const SORTIE = 420;

/**
 * Combien de temps le rideau accepte d'attendre la voix.
 *
 * Il dure 880 ms ; la voix, elle, vient du serveur. Sur une bonne
 * connexion elle arrive avant la fin du mot ; sur une mauvaise, non — et
 * dans ce cas le rideau se lève SANS elle plutôt que de faire patienter
 * une cliente devant un écran rose. Mieux vaut pas de voix qu'un site
 * qui s'ouvre lentement.
 */
const ATTENTE_VOIX = 900;

/** Et combien de temps au maximum on la laisse parler, si elle part. */
const VOIX_MAX = 6000;

function dejaVu(): boolean {
  // Téléphone réglé sur « animations réduites » : on entre directement.
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  } catch {
    /* navigateur sans matchMedia : on continue */
  }
  try {
    return sessionStorage.getItem(CLE) === '1';
  } catch {
    // Stockage bloqué (navigation privée) : on ne montre rien plutôt que de
    // rejouer l'animation à chaque page.
    return true;
  }
}

function noter(): void {
  try {
    sessionStorage.setItem(CLE, '1');
  } catch {
    /* rien à faire : l'écran ne se montrera simplement pas deux fois de suite */
  }
}

/**
 * ─────────────────────────────────────────────────────────────
 *  ÉCRAN D'ENTRÉE
 * ─────────────────────────────────────────────────────────────
 *  Le nom de la boutique s'écrit, une voix accueille, puis la boutique
 *  apparaît.
 *
 *  C'est un rideau posé PAR-DESSUS le site, pas une étape avant lui :
 *  la page se charge derrière pendant que le nom s'écrit. L'écran ne
 *  retarde donc aucun affichage, et il se retire tout seul — ou dès
 *  qu'on le touche.
 *
 *  Il ne se montre qu'une fois par visite, jamais dans l'espace
 *  boutique, et jamais quand le téléphone est réglé sur « animations
 *  réduites ».
 *
 *  ───────────────────────────────────────────────────────────
 *  LA VOIX — ce qu'on peut promettre, et ce qu'on ne peut pas
 *  ───────────────────────────────────────────────────────────
 *  Elle ne se joue QUE si trois conditions sont réunies :
 *
 *    1. la boutique en a déposé une (Administration → Accueil) ;
 *    2. la visiteuse ne l'a pas coupée — ce choix est retenu ;
 *    3. le navigateur l'autorise.
 *
 *  LE POINT 3 N'EST PAS DE NOTRE RESSORT. Chrome, Safari et les
 *  navigateurs des téléphones refusent qu'un site se mette à parler
 *  tout seul tant que la visiteuse n'a rien touché. C'est une règle
 *  d'Apple et de Google, pas un défaut d'ici, et aucune astuce
 *  honnête ne la contourne. En pratique : la voix passe souvent sur
 *  ordinateur et aux visites suivantes, rarement à la toute première
 *  ouverture sur iPhone.
 *
 *  Quand le navigateur refuse, on ne tente rien d'autre : pas de
 *  bouton qui clignote, pas de voix qui démarre trois écrans plus
 *  loin alors que la cliente lit tranquillement. Le rideau se lève en
 *  silence, exactement comme avant.
 *
 *  LE BOUTON « COUPER LE SON » EST UN VRAI BOUTON. Le reste du rideau
 *  est décoratif et masqué aux lecteurs d'écran — le nom du site est
 *  déjà annoncé par l'en-tête. Celui-là, non : une voix qu'on ne peut
 *  pas faire taire n'a rien à faire sur un site.
 */
export function EcranEntree() {
  const [etat, setEtat] = useState<'ecrit' | 'sort' | 'fini'>(() =>
    dejaVu() ? 'fini' : 'ecrit',
  );
  /* Le bouton ne s'affiche que si une voix est effectivement en train de
     parler : proposer de couper un silence n'aurait aucun sens. */
  const [parle, setParle] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);

  /* Arrêter la voix et lever le rideau : le même geste, d'où une seule
     fonction. Elle sert au toucher, au bouton, et à la fin du minuteur. */
  const sortir = useRef(() => {
    const a = audio.current;
    if (a) {
      a.pause();
      a.src = '';
      audio.current = null;
    }
    setParle(false);
    setEtat((precedent) => (precedent === 'ecrit' ? 'sort' : precedent));
  });

  useEffect(() => {
    if (etat === 'fini') return;
    noter();

    const minuteurs: number[] = [];
    let vivant = true;
    const ecrit = NOM.length * PAS + REPOS;
    const depart = Date.now();

    /**
     * Le rideau s'en va : fondu, puis retrait.
     *
     * JAMAIS AVANT QUE LE NOM SOIT ÉCRIT. La voix peut répondre en zéro
     * milliseconde — elle est souvent déjà dans le navigateur — et un
     * refus du navigateur, lui, est instantané. Sans ce garde-fou, le
     * rideau se levait à 886 ms sur un iPhone, c'est-à-dire en plein
     * milieu de « Afaura » : la boutique perdait son entrée pour avoir
     * voulu y ajouter une voix. Le toucher, lui, passe outre — c'est un
     * geste délibéré de la visiteuse, pas un hasard de minuterie.
     */
    const lever = () => {
      if (!vivant) return;
      const reste = ecrit - (Date.now() - depart);
      if (reste > 0) {
        minuteurs.push(window.setTimeout(lever, reste));
        return;
      }
      sortir.current();
      minuteurs.push(window.setTimeout(() => vivant && setEtat('fini'), SORTIE));
    };

    if (sonCoupe()) {
      /* Son coupé : exactement le comportement d'avant la voix. */
      minuteurs.push(window.setTimeout(lever, ecrit));
    } else {
      /* On demande la voix tout de suite — elle est souvent déjà dans le
         navigateur, gardée de la visite précédente — et on laisse au mot
         le temps de s'écrire pendant ce temps-là. */
      const voix = demanderSon(SON_BIENVENUE);
      const limite = new Promise<null>((resoudre) =>
        minuteurs.push(window.setTimeout(() => resoudre(null), ecrit + ATTENTE_VOIX)),
      );

      void Promise.race([voix, limite]).then(async (source) => {
        if (!vivant) return;
        if (!source) {
          lever();
          return;
        }

        const a = new Audio(source);
        a.preload = 'auto';
        audio.current = a;
        try {
          await a.play();
        } catch {
          /* Le navigateur refuse de parler sans geste de la visiteuse.
             On se tait, et le rideau se lève comme d'habitude. */
          audio.current = null;
          lever();
          return;
        }
        if (!vivant) {
          a.pause();
          return;
        }
        setParle(true);
        a.addEventListener('ended', lever, { once: true });
        /* Garde-fou : un fichier abîmé qui ne finit jamais ne doit pas
           retenir la boutique derrière un rideau rose. */
        minuteurs.push(window.setTimeout(lever, VOIX_MAX));
      });

      /* Si la voix n'est pas encore là, le mot reste affiché le temps de
         l'attente ; passé ce délai, la course ci-dessus lève le rideau. */
    }

    return () => {
      vivant = false;
      minuteurs.forEach(window.clearTimeout);
      const a = audio.current;
      if (a) {
        a.pause();
        audio.current = null;
      }
    };
    // Volontairement au montage seulement : la minuterie ne se relance pas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (etat === 'fini') return null;

  return (
    <div
      onClick={() => sortir.current()}
      className={cn(
        'fixed inset-0 z-[120] grid place-items-center bg-[linear-gradient(160deg,#c1498b_0%,#a33370_45%,#5b203f_100%)]',
        etat === 'sort' && 'entree-sortie pointer-events-none',
      )}
    >
      {/* Purement décoratif : les lecteurs d'écran annoncent déjà le nom du
          site dans l'en-tête, inutile de le répéter ici. */}
      <div className="text-center" aria-hidden="true">
        <p className="font-entree text-[clamp(52px,17vw,104px)] font-semibold leading-none tracking-[0.01em] text-[#fdeef5] drop-shadow-[0_3px_0_rgba(91,32,63,0.28)]">
          {NOM.split('').map((lettre, index) => (
            <span
              key={`${lettre}-${index}`}
              className="entree-lettre"
              style={{ animationDelay: `${index * PAS}ms` }}
            >
              {lettre}
            </span>
          ))}
        </p>
        <p
          className="entree-lettre mt-3 text-[13px] uppercase tracking-[0.42em] text-[#f6d7e6]"
          style={{ animationDelay: `${NOM.length * PAS}ms` }}
        >
          Luméa
        </p>
      </div>

      {parle && (
        <button
          type="button"
          onClick={(evenement) => {
            /* Sans cela, le clic traverserait jusqu'au rideau, qui se
               lèverait : couper le son fermerait l'écran d'entrée. */
            evenement.stopPropagation();
            couperLeSon(true);
            sortir.current();
          }}
          className="press absolute bottom-8 inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/30 px-4 py-2.5 text-[12px] font-medium text-[#f6d7e6] backdrop-blur-md transition-colors hover:bg-black/45"
        >
          <VolumeX className="size-4" aria-hidden />
          Couper le son
        </button>
      )}
    </div>
  );
}
